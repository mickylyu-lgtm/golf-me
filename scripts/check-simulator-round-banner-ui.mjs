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
  if (name !== "list_simulator_sessions") throw new Error("Unexpected fixture RPC " + name);
  const hk = args.city === "hk";
  const host = new URLSearchParams(window.location.search).has("fixtureHost");
  return { data: [{
    id: "11223344-1111-4111-8111-111122223333",
    venue_id: hk ? "golfzon-admiralty" : "five-iron-long-island-city",
    starts_at: "2026-12-04T23:30:00Z", duration_minutes: 90,
    capacity: 4, occupied: 2, joined: host, is_host: host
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
  const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:"en-US",reducedMotion:"reduce",isMobile:true,hasTouch:true});
  await context.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto(base);
  await page.evaluate(async () => {
    const {seedData} = await import("/src/lib/storage.ts");
    const data = seedData();
    data.session = {isLoggedIn:true,hasOnboarded:true};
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
    await page.goto(base + "/find?tab=simulators&loc=" + encodeURIComponent(loc) + query);
    const noticeClose=page.locator('section[aria-labelledby="whats-new-title"]').getByRole("button",{name:"Close",exact:true});
    if (await noticeClose.isVisible()) await noticeClose.click();
    const card=page.locator("article[data-session-id]");
    await card.getByRole("heading",{name:heading,exact:true}).waitFor();
    await card.getByRole("button",{name:action,exact:true}).waitFor();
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
  await page.route("**/simulators/indoor-golf-example-1080.jpg",route=>route.abort("failed"));
  await page.reload();
  await banner.scrollIntoViewIfNeeded();
  await banner.locator("img").waitFor({state:"detached"});
  assert.equal(await banner.locator("svg").count(),1);
  assert.equal(await banner.getByText("Example photo",{exact:true}).count(),0);
  await page.locator("article[data-session-id]").getByRole("button",{name:"Cancel session",exact:true}).waitFor();
  console.log("PASS Play → Simulators mobile: NYC guest and HK host cards, image label and source, successful decode, no horizontal overflow, graceful photo failure.");
} finally {
  await browser?.close();
  await server.close();
}
