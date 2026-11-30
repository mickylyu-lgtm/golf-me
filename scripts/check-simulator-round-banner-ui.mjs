// Real Play route, synthetic authentication and simulator rows; no production writes.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tutorialTestPlugin } from "./tutorial-test-plugin.mjs";

process.env.VITE_SUPABASE_URL = "http://127.0.0.1:9";
process.env.VITE_SUPABASE_ANON_KEY = "dummy";
const server = await createServer({
  server: {host:"127.0.0.1",port:0,fs:{allow:[process.cwd(),resolve(dirname(fileURLToPath(import.meta.resolve("vite/package.json"))),"../..")]}},
  plugins: [tutorialTestPlugin(), {
    name:"simulator-round-banner-fixture",
    enforce:"pre",
    transform(source,id) {
      if (!id.endsWith("/src/lib/simulatorApiContext.ts")) return;
      return source.replace('export function useSimulatorApi(scope',`
const fixtureApi = createSimulatorSessions(async (name, args) => {
  const hk = args.city === "hk";
  if (new URLSearchParams(window.location.search).has("fixtureHost")) sessionStorage.setItem("fixtureSimulatorHost", "1");
  const hostFixture = sessionStorage.getItem("fixtureSimulatorHost") === "1";
  if (name === "cancel_simulator_session") {
    window.__simulatorCancelled = args.session_id;
    return { data: null, error: null };
  }
  if (name !== "list_simulator_sessions") throw new Error("Unexpected fixture RPC " + name);
  if(!args.city) return {data:[],error:null};
  const host = hk && hostFixture;
  const id = hk ? "11223344-1111-4111-8111-111122223333" : "11223344-1111-4111-8111-111122223334";
  return { data: window.__simulatorCancelled === id ? [] : [{
    id,
    venue_id: hk ? "golfzon-admiralty" : "five-iron-long-island-city",
    starts_at: new Date(Date.now() + 3 * 86400000).toISOString(), duration_minutes: 90,
    capacity: 4, occupied: 2, joined: host, is_host: host, own_recovery_label: host ? "gold-2" : null
  }], error: null };
});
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
    data.golfers = data.golfers.map(g => ({...g,photoUrl:""}));
    localStorage.setItem("golfme:isDemo","1");
    localStorage.setItem("golfme:data:v8",JSON.stringify(data));
    localStorage.setItem("golfme:locale","en");
  });
  const banner = page.getByTestId("simulator-round-banner");
  const viewportIsNotOverflowing = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  for (const [loc, heading, query, action, file] of [
    ["New York, NY","Five Iron Golf · Long Island City","","Join session","GolfMe Simulator Round - New York.png"],
    ["Hong Kong","GOLFZON · Admiralty","&fixtureHost=1","Cancel session","GolfMe Hosted Simulator Round - Hong Kong.png"],
  ]) {
    await page.goto(base + "/find?tab=" + (query ? "rounds" : "simulators") + "&loc=" + encodeURIComponent(loc) + query);
    const noticeClose=page.locator('section[aria-labelledby="whats-new-title"]').getByRole("button",{name:"Close",exact:true});
    if (await noticeClose.isVisible()) await noticeClose.click();
    const card=page.locator("article[data-session-id]");
    await card.getByRole("heading",{name:heading,exact:true}).waitFor();
    await card.getByRole("button",{name:query ? "View round" : action,exact:true}).waitFor();
    assert.equal(await banner.getByText("Example photo",{exact:true}).count(),1);
    await banner.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('[data-testid="simulator-round-banner"] img')?.naturalWidth === 1080);
    assert.equal(await banner.locator("img").getAttribute("alt"),"");
    assert.equal(await viewportIsNotOverflowing(),true);
    if (process.env.SIMULATOR_SCREENSHOTS) {
      await card.evaluate(el => el.scrollIntoView({block:"end",behavior:"instant"}));
      await page.evaluate(() => window.scrollBy(0, 78));
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path:process.env.SIMULATOR_SCREENSHOTS + "/" + file});
    }
  }
  const hosted = page.getByRole("region", {name:"Rounds you're hosting"});
  const simulator = hosted.locator("article[data-session-id]");
  const course = hosted.getByText("Skyway Golf Course", {exact:true});
  await course.waitFor();
  assert.equal(await simulator.evaluate((card) => card.previousElementSibling?.textContent.includes("Skyway Golf Course")), true);
  assert.equal(await hosted.getByRole("heading", {name:"Rounds you're hosting"}).count(),1);
  assert.equal(await page.getByText("Five Iron Golf · Long Island City", {exact:true}).count(),0);
  await hosted.getByText("Tomorrow · 11:00 AM",{exact:true}).waitFor();
  await hosted.getByText("Course",{exact:true}).waitFor();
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
  await simulator.getByRole("button",{name:"View round",exact:true}).click();
  await simulator.getByText("Manage this session", {exact:true}).click();
  await simulator.getByText("Your private label: Gold 2.",{exact:true}).waitFor();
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
  await page.route("**/simulators/indoor-golf-example-1080.jpg",route=>route.abort("failed"));
  await page.reload();
  await banner.scrollIntoViewIfNeeded();
  await banner.locator("img").waitFor({state:"detached"});
  assert.equal(await banner.locator("svg").count(),1);
  assert.equal(await banner.getByText("Example photo",{exact:true}).count(),0);
  await simulator.getByRole("button",{name:"View round",exact:true}).click();
  await simulator.getByRole("button",{name:"Cancel session",exact:true}).click();
  const dialog = page.getByRole("dialog", {name:"Review cancellation"});
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await simulator.waitFor();
  assert.equal(await page.evaluate(() => window.__simulatorCancelled),undefined);
  await simulator.getByRole("button",{name:"Cancel session",exact:true}).click();
  await dialog.getByRole("button",{name:"Cancel session",exact:true}).click();
  await simulator.waitFor({state:"detached"});
  await course.waitFor();
  console.log("PASS mobile Play: one hosted list, both round types, search, course navigation, simulator details and cancellation, discovery separation and photo fallback.");
} finally {
  await browser?.close();
  await server.close();
}
