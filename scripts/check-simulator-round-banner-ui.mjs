// Real Play route, synthetic authentication and simulator rows; no production writes.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tutorialTestPlugin } from "./tutorial-test-plugin.mjs";

process.env.VITE_SUPABASE_URL = "http://127.0.0.1:9";
process.env.VITE_SUPABASE_ANON_KEY = "dummy";
const liveFixture = { round: null, joined: false, joinCalls: 0 };
const server = await createServer({
  server: {host:"127.0.0.1",port:0,fs:{allow:[process.cwd(),resolve(dirname(fileURLToPath(import.meta.resolve("vite/package.json"))),"../..")]}},
  plugins: [tutorialTestPlugin(), {
    name:"simulator-round-banner-fixture",
    enforce:"pre",
    configureServer(vite) {
      vite.middlewares.use("/__simulator-round-test", async (req, res) => {
        let body = "";
        for await (const chunk of req) body += chunk;
        const { name, args, role } = JSON.parse(body);
        let result = { data: null, error: null };
        if (name === "create_simulator_round_v2" && role === "host") {
          liveFixture.round = {
            id: "11223344-1111-4111-8111-111122223339", venue_id: args.venue_id,
            starts_at: args.starts_at, capacity: args.capacity, duration_minutes: args.duration_minutes, bay_total_minor:args.bay_total_minor, vibe:args.round_vibe,
            host:{id:"11223344-1111-4111-8111-111122223390",name:"Jamie Park",handicap:12,avatar_initials:"JP",photo_url:null,avatar_color:null},
          };
          result.data = liveFixture.round.id;
        } else if (name === "list_simulator_sessions" || name === "list_simulator_rounds_v2" || name === "list_open_simulator_rounds_v2") {
          result.data = liveFixture.round && (name === "list_open_simulator_rounds_v2" || args.city === "nyc" || (name === "list_simulator_rounds_v2" && args.city === null && role === "host")) ? [{
            ...liveFixture.round, occupied: liveFixture.joined ? 2 : 1,
            is_host: role === "host", joined: role === "host" || liveFixture.joined,
            own_recovery_label: role === "host" || liveFixture.joined ? "blue-1" : null,
          }] : [];
        } else if (name === "join_simulator_session" && role === "guest" && args.session_id === liveFixture.round?.id) {
          liveFixture.joinCalls += 1;
          liveFixture.joined = true;
        } else if (name === "leave_simulator_session" && role === "guest" && args.session_id === liveFixture.round?.id) {
          liveFixture.joined = false;
        } else {
          result.error = {message: "unexpected_fixture_rpc"};
        }
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify(result));
      });
    },
    transform(source,id) {
      if (!id.endsWith("/src/lib/simulatorApiContext.ts")) return;
      return source.replace('export function useSimulatorApi(scope',`
const fixtureApi = createSimulatorSessions(async (name, args) => {
  const newRole = new URLSearchParams(window.location.search).get("simFixtureRole");
  if (newRole) sessionStorage.setItem("simFixtureRole", newRole);
  const role = sessionStorage.getItem("simFixtureRole");
  if (role) return await (await fetch("/__simulator-round-test", {
    method: "POST", body: JSON.stringify({name, args, role}),
  })).json();
  const hk = args.city === "hk" || (args.city == null && name === "list_simulator_rounds_v2");
  if (new URLSearchParams(window.location.search).has("fixtureHost")) sessionStorage.setItem("fixtureSimulatorHost", "1");
  const hostFixture = sessionStorage.getItem("fixtureSimulatorHost") === "1";
  if (name === "cancel_simulator_session") {
    window.__simulatorCancelled = args.session_id;
    return { data: null, error: null };
  }
  if (name === "list_open_simulator_rounds_v2") return {data:[false,true].filter(h => !h || window.__simulatorCancelled !== "11223344-1111-4111-8111-111122223333").map(h => ({
    id: h ? "11223344-1111-4111-8111-111122223333" : "11223344-1111-4111-8111-111122223334",
    venue_id: h ? "golfzon-admiralty" : "five-iron-long-island-city", starts_at: new Date(Date.now()+3*86400000).toISOString(),
    duration_minutes:90,capacity:4,occupied:2,joined:h&&hostFixture,is_host:h&&hostFixture,
  })),error:null};
  if (!["list_simulator_sessions", "list_simulator_rounds_v2"].includes(name)) throw new Error("Unexpected fixture RPC " + name);
  if(!args.city && !(name==="list_simulator_rounds_v2" && hostFixture)) return {data:[],error:null};
  if (args.city && !["hk","nyc"].includes(args.city)) return {data:[],error:null};
  const host = hk && hostFixture;
  const id = hk ? "11223344-1111-4111-8111-111122223333" : "11223344-1111-4111-8111-111122223334";
  return { data: window.__simulatorCancelled === id ? [] : [{
    id,
    venue_id: hk ? "golfzon-admiralty" : "five-iron-long-island-city",
    starts_at: new Date(Date.now() + 3 * 86400000).toISOString(), duration_minutes: 90,
    capacity: 4, occupied: 2, joined: host, is_host: host, own_recovery_label: host ? "gold-2" : null
  }], error: null };
},true,true);
export function useSimulatorApi(scope`).replace(
 'if (import.meta.env.DEV && injected) return injected;',
 'return scope === "discovery" ? fixtureApi : null;'
 );
    }
  }]
});
await server.listen();
const base = "http://127.0.0.1:" + server.httpServer.address().port;
let browser;
try {
  browser = await chromium.launch({args:["--no-sandbox"],executablePath:process.env.CHROMIUM_EXECUTABLE});
  const context = await browser.newContext({viewport:{width:390,height:940},deviceScaleFactor:2,locale:"en-US",timezoneId:"America/New_York",reducedMotion:"reduce",isMobile:true,hasTouch:true});
  await context.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto(base);
  const seedAccount = async (page) => {
    await page.goto(base);
    await page.evaluate(async () => {
    const {seedData} = await import("/src/lib/storage.ts");
    const data = seedData();
    data.session = {isLoggedIn:true,hasOnboarded:true};
    const round = data.golfCalls[0];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(12,0,0,0);
    data.golfCalls = [{...round,id:"hosted-course-fixture",hostId:data.currentUserId, course:"Skyway Golf Course", areaLabel:"Jersey City, New Jersey",
      status:"open", dateISO:tomorrow.toISOString(), timeLabel:"11",
      joinedGolferIds:[data.currentUserId]}];
    const guestHost = data.golfers.find(g => g.id !== data.currentUserId);
    data.golfCalls.push({...data.golfCalls[0], id:"available-course-fixture", course:"Bethpage Yellow",
      hostId:guestHost.id,joinedGolferIds:[guestHost.id],timeLabel:"11:00 AM",joinMode:"instant",
      pendingRequestIds:[],totalSpots:4,estimatedPricePerPerson:50});
    data.golfers = data.golfers.map(g => ({...g,photoUrl:"",vibes:["Competitive"],handicap:13,playingAreaCoords:{lat:40.75,lng:-73.98}}));
    localStorage.setItem("golfme:isDemo","1");
    localStorage.setItem("golfme:data:v8",JSON.stringify(data));
    localStorage.setItem("golfme:locale","en");
    });
  };
  await seedAccount(page);
  const exampleRequests = [];
  page.on("request", (request) => { if (request.url().includes("indoor-golf-example")) exampleRequests.push(request.url()); });
  const viewportIsNotOverflowing = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  for (const [loc, heading, query, file] of [
    ["New York, NY","Five Iron Golf · Long Island City","","GolfMe Simulator Round - New York.png"],
    ["Hong Kong","GOLFZON · Admiralty","&fixtureHost=1","GolfMe Hosted Simulator Round - Hong Kong.png"],
  ]) {
    await page.goto(base + "/find?tab=" + (query ? "rounds" : "simulators") + "&loc=" + encodeURIComponent(loc) + query);
    const noticeClose=page.locator('section[aria-labelledby="whats-new-title"]').getByRole("button",{name:"Close",exact:true});
    if (await noticeClose.isVisible()) await noticeClose.click();
    const card=page.locator("article[data-session-id]").filter({has:page.getByRole("heading",{name:heading,exact:true})});
    await card.getByRole("heading",{name:heading,exact:true}).waitFor();
    await card.getByRole("link",{name:"View round",exact:true}).waitFor();
    assert.equal(await card.locator("img").count(),0);
    assert.equal(await card.getByText(/Example photo|SwingZone/).count(),0);
    assert.equal(await viewportIsNotOverflowing(),true);
    if (process.env.SIMULATOR_SCREENSHOTS) {
      await card.evaluate(el => el.scrollIntoView({block:"end",behavior:"instant"}));
      await page.evaluate(() => window.scrollBy(0, 78));
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path:process.env.SIMULATOR_SCREENSHOTS + "/" + file});
    }
  }
  await page.goto(base + "/golf-calls/new?session=simulator&loc=Los+Angeles%2C+CA");
  const venueOptions = page.locator("select").first().getByRole("option");
  await venueOptions.filter({hasText:"Swing Factory Golf"}).waitFor({state:"attached"});
  assert.equal(await venueOptions.count(),5);
  await page.goBack();
  const hosted = page.getByRole("region", {name:"Rounds you're hosting"});
  const simulator = hosted.locator("article[data-session-id]");
  const course = hosted.getByText("Skyway Golf Course", {exact:true});
  await course.waitFor();
  assert.equal(await simulator.evaluate((card) => card.previousElementSibling?.textContent.includes("Skyway Golf Course")), true);
  assert.equal(await hosted.getByRole("heading", {name:"Rounds you're hosting"}).count(),1);
  await page.getByText("Five Iron Golf · Long Island City", {exact:true}).waitFor();
  await hosted.getByText("Tomorrow · 11:00 AM",{exact:true}).waitFor();
  await hosted.getByText("Course",{exact:true}).waitFor();
  await hosted.locator('img[src="/courses/skyway-round-photo.webp"]').waitFor();
  await hosted.getByRole("link",{name:"CC BY-SA 4.0",exact:true}).waitFor();
  await hosted.getByText("Simulator",{exact:true}).waitFor();
  if (process.env.HOSTED_SCREENSHOT) {
    await page.setViewportSize({width:390,height:1180});
    await hosted.locator("img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode().catch(() => {}))));
    await hosted.evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
    await page.evaluate(()=>window.scrollBy(0,-75));
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:process.env.HOSTED_SCREENSHOT});
    await page.setViewportSize({width:390,height:940});
  }
  assert.equal(await page.getByRole("button",{name:"Manage simulator sessions",exact:true}).count(),0);
  assert.equal(await simulator.getByText("Manage this session", {exact:true}).count(),0);
  await simulator.getByRole("link",{name:"View round",exact:true}).click();
  await page.waitForURL("**/golf-calls/simulator/hk/*");
  await page.getByRole("heading",{level:1,name:"GOLFZON · Admiralty",exact:true}).waitFor();
  await page.getByText("GolfMe group (2/4)",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Back",exact:true}).click();
  await simulator.waitFor();
  const search = page.locator('input[type="search"]');
  await search.fill("Admiralty");
  await course.waitFor({state:"detached"});
  await simulator.waitFor();
  await search.clear();
  await course.waitFor();
  await course.click();
  await page.waitForURL("**/golf-calls/hosted-course-fixture");
  await page.goBack();
  await simulator.waitFor();
  await page.getByRole("button", {name:"Simulators", exact:true}).click();
  await page.getByText("No upcoming sessions in Hong Kong yet.", {exact:true}).waitFor();
  assert.equal(await page.getByText("GOLFZON · Admiralty", {exact:true}).count(),0);
  await page.getByRole("link", {name:"Rounds you're hosting", exact:true}).click();
  await simulator.waitFor();
  await simulator.getByRole("link",{name:"View round",exact:true}).click();
  const detail = page.locator("article[data-session-id]");
  const unpriced = detail.getByText("Estimated price", {exact:true}).locator("..");
  await unpriced.getByText("Not provided by host", {exact:true}).waitFor();
  assert.equal(await detail.getByRole("region",{name:"Booking",exact:true}).count(),1);
  await detail.getByRole("button",{name:"Cancel session",exact:true}).click();
  const dialog = page.getByRole("dialog", {name:"Review cancellation"});
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await detail.waitFor();
  assert.equal(await page.evaluate(() => window.__simulatorCancelled),undefined);
  await detail.getByRole("button",{name:"Cancel session",exact:true}).click();
  await dialog.getByRole("button",{name:"Cancel session",exact:true}).click();
  await simulator.waitFor({state:"detached"});
  await course.waitFor();
  assert.ok(exampleRequests.length>0, "The simulator details load the local interior artwork");
  const host = page;
  const guestContext = await browser.newContext({viewport:{width:390,height:940},locale:"en-US",timezoneId:"America/New_York",isMobile:true,hasTouch:true});
  await guestContext.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
  const guest = await guestContext.newPage();
  await seedAccount(guest);
  await host.goto(base + "/golf-calls/new?session=simulator&loc=New+York&simFixtureRole=host");
  await host.getByRole("heading", {name:"Host a simulator session", exact:true}).waitFor();
  await host.locator("select").first().selectOption("five-iron-grand-central");
  const starts = new Date(Date.now() + 2 * 86400000).toISOString().slice(0,10);
  await host.locator('[name="date"]').fill(starts);
  await host.locator('[name="time"]').fill("11:00");
  await host.locator('[name="capacity"]').selectOption("2");
  await host.locator('[name="bayTotal"]').fill("100.50");
  const vibe = host.getByRole("button",{name:"Competitive",exact:true});
  await vibe.click();
  assert.equal(await vibe.getAttribute("aria-pressed"),"true");
  if (process.env.SIMULATOR_VIBE_FORM_SCREENSHOT) {
    await vibe.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await host.evaluate(()=>document.fonts.ready);
    await host.screenshot({path:process.env.SIMULATOR_VIBE_FORM_SCREENSHOT,animations:"disabled"});
  }
  await host.locator('input[type="checkbox"]').check();
  await host.getByRole("button",{name:"Post simulator session",exact:true}).click();
  await host.getByRole("link",{name:"Rounds you're hosting",exact:true}).click();
  const id = liveFixture.round.id;
  const round = (page) => page.locator('article[data-session-id="' + id + '"]');
  await host.getByRole("region",{name:"Rounds you're hosting"}).locator('article[data-session-id="' + id + '"]').waitFor();
  await host.goto(base + "/find?tab=rounds&loc=Los+Angeles%2C+CA");
  await round(host).getByRole("link",{name:"View round",exact:true}).click();
  await host.waitForURL("**/golf-calls/simulator/nyc/*");
  await round(host).getByRole("button",{name:"Cancel session",exact:true}).waitFor();
  assert.equal(await round(host).getByRole("button",{name:"Recovery code",exact:true}).count(),0);
  for (const area of ["Hong Kong", "Reykjavik", "New York"]) {
    await guest.goto(base + "/find?tab=rounds&loc=" + encodeURIComponent(area) + "&simFixtureRole=guest");
    const guestNotice=guest.locator('section[aria-labelledby="whats-new-title"]').getByRole("button",{name:"Close",exact:true});
    if (await guestNotice.isVisible()) await guestNotice.click();
    await round(guest).getByRole("heading",{name:"Five Iron Golf · Grand Central",exact:true}).waitFor();
  }
  await guest.goto(base + "/find?tab=rounds&loc=Hong+Kong&simFixtureRole=guest");
  await round(guest).getByRole("heading",{name:"Five Iron Golf · Grand Central",exact:true}).waitFor();
  assert.equal(liveFixture.round.bay_total_minor,10050);
  assert.equal(liveFixture.round.vibe,"Competitive");
  await round(guest).getByText("Competitive",{exact:true}).waitFor();
  await round(guest).getByRole("link",{name:/hosted by Jamie Park/i}).waitFor();
  await round(guest).getByText("12 handicap",{exact:true}).waitFor();
  await round(guest).getByText(/\$100\.5(?:0)? \/pp/).waitFor();
  assert.equal(await guest.getByRole("region",{name:"Rounds you're hosting"}).locator('article[data-session-id="' + id + '"]').count(),0);
  const simulatorAction = round(guest).getByRole("button",{name:"Join Round",exact:true});
  const courseCard = round(guest).locator("..").getByRole("button").filter({has:guest.getByText("Bethpage Yellow",{exact:true})});
  const courseAction = courseCard.getByRole("button",{name:"Join Round",exact:true});
  await courseAction.waitFor();
  await courseCard.getByText("Course",{exact:true}).waitFor();
  await round(guest).getByText("Simulator",{exact:true}).waitFor();
  for (const [width, height, file] of [
    [1400, 1050, process.env.AVAILABLE_DESKTOP_SCREENSHOT],
    [390, 950, process.env.AVAILABLE_MOBILE_SCREENSHOT],
  ]) {
    await guest.setViewportSize({width,height});
    assert.ok(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(
      await simulatorAction.evaluate(el => el.className),
      await courseAction.evaluate(el => el.className),
      "Simulator and course CTAs use the same button design"
    );
    if (width > 1000) {
      const simBox = await simulatorAction.boundingBox();
      const courseBox = await courseAction.boundingBox();
      assert.ok(Math.abs(simBox.y - courseBox.y) < 2, "Desktop actions align across cards");
    }
    if (file) {
      const grid = round(guest).locator("..");
      await guest.evaluate(() => document.fonts.ready);
      if (width < 600) {
        await grid.evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
        const bounds = await grid.boundingBox();
        assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= height - 55,
          "Mobile cards can scroll fully above the bottom navigation");
      }
      await grid.screenshot({path:file, animations:"disabled"});
    }
  }
  assert.equal(liveFixture.joined,false);
  await simulatorAction.press("Enter");
  const joinDialog = guest.getByRole("dialog",{name:"You're joining",exact:true});
  await joinDialog.getByText(/GolfMe does not reserve bays/).waitFor();
  assert.equal(liveFixture.joinCalls,0);
  await joinDialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await joinDialog.waitFor({state:"hidden"});
  assert.equal(liveFixture.joinCalls,0);
  const pricePage = await browser.newContext({
    viewport:{width:390,height:810}, locale:"en-US", timezoneId:"America/New_York",
    isMobile:true, hasTouch:true, reducedMotion:"no-preference",
    ...(process.env.SIMULATOR_SPLIT_VIDEO ? {recordVideo:{dir:process.env.SIMULATOR_SPLIT_VIDEO,size:{width:390,height:810}}} : {}),
  });
  await pricePage.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
  const watcher=await pricePage.newPage();
  await seedAccount(watcher);
  await watcher.addInitScript(() => {
    window.splitRolls=0;
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.closest('[aria-live="polite"]') && this.textContent.includes("/pp")) window.splitRolls++;
      return original.apply(this,args);
    };
  });
  await watcher.goto(base + "/golf-calls/simulator/nyc/" + id + "?simFixtureRole=host");
  await round(watcher).getByText(/\$100\.5(?:0)? \/pp/).waitFor();
  const priceVideo = watcher.video();
  await simulatorAction.click();
  await joinDialog.getByRole("button",{name:"Confirm Join",exact:true}).click();
  await round(watcher).getByText(/\$50\.25 \/pp/).waitFor({timeout:5000});
  assert.equal(await round(watcher).getByText("Split 2 ways",{exact:true}).count(),0);
  assert.equal(await watcher.evaluate(() => window.splitRolls),2, "Old price rolls off and new price rolls in");
  if (priceVideo) {
    await watcher.waitForTimeout(600);
    await watcher.close();
    await priceVideo.saveAs(process.env.SIMULATOR_SPLIT_VIDEO + "/split.webm");
  }
  await pricePage.close();
  await guest.waitForURL("**/golf-calls/simulator/nyc/*");
  await guest.getByText("GolfMe group (2/2)",{exact:true}).waitFor();
  assert.equal(liveFixture.joinCalls,1);
  assert.equal(await round(guest).getByRole("button",{name:"Recovery code",exact:true}).count(),0);
  const hero = round(guest).getByRole("img",{name:"Stock photo of an indoor golf simulator bay"});
  await hero.waitFor();
  assert.equal(await hero.getAttribute("src"),"/simulators/indoor-golf-example-1080.jpg");
  await hero.evaluate(img=>img.decode());
  const heroBox=await hero.boundingBox();
  const titleBox=await round(guest).getByRole("heading",{level:1}).boundingBox();
  assert.ok(heroBox.y+heroBox.height<titleBox.y, "Interior artwork sits above the venue title");
  assert.equal(await round(guest).getByText("Example photo",{exact:true}).count(),0);
  await round(guest).getByText(/Same golf vibe/).waitFor();
  await round(guest).getByText(/Similar handicap/).waitFor();
  await round(guest).getByText("Competitive",{exact:true}).waitFor();
  assert.equal(await round(guest).getByRole("link",{name:/Jamie Park/}).getAttribute("href"),"/golfer/11223344-1111-4111-8111-111122223390");
  const compactPrice = round(guest).locator("[data-simulator-price]");
  await compactPrice.getByText("$50.25 /pp",{exact:true}).waitFor();
  const priceTile = compactPrice.locator("../..");
  await priceTile.getByText("Estimated price",{exact:true}).waitFor();
  const info = priceTile.locator("..");
  await info.getByText("When",{exact:true}).waitFor();
  const [whenBox, priceBox] = await Promise.all([info.getByText("When",{exact:true}).boundingBox(),compactPrice.boundingBox()]);
  assert.ok(Math.abs(whenBox.y-priceBox.y)<70 && whenBox.x<priceBox.x, "Time and price share a row like course details");
  assert.equal(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if (process.env.SIMULATOR_DETAIL_SCREENSHOT) {
    await guest.evaluate(() => document.fonts.ready);
    await guest.setViewportSize({width:390,height:1140});
    await guest.evaluate(() => window.scrollTo({top:0,behavior:"instant"}));
    await guest.screenshot({path:process.env.SIMULATOR_DETAIL_SCREENSHOT,animations:"disabled"});
  }
  await round(guest).getByRole("button",{name:"Leave session",exact:true}).waitFor();
  assert.equal(liveFixture.joined,true);
  await guest.reload();
  await guest.getByRole("heading",{level:1,name:"Five Iron Golf · Grand Central",exact:true}).waitFor();
  await round(guest).getByRole("button",{name:"Leave session",exact:true}).click();
  await round(guest).getByRole("button",{name:"Join Round",exact:true}).waitFor();
  assert.equal(liveFixture.joined,false);
  await guestContext.close();
  console.log("PASS two mobile sessions: host submission, separate guest sees it in Rounds, joins, reloads and leaves; cross-region and unsupported-city guests can see it.");
  console.log("PASS mobile Play: interior artwork only on simulator details, course photo and credit preserved, one hosted list, navigation, filtering and simulator cancellation.");
} finally {
  await browser?.close();
  await server.close();
}
