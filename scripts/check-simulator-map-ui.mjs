// Exercise the actual map and pins with a synthetic course and local map style.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

process.env.VITE_SUPABASE_URL = "http://127.0.0.1:9";
process.env.VITE_SUPABASE_ANON_KEY = "dummy";
const fixture = "/__simulator_map_fixture.tsx";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0 },
  plugins: [{
    name: "simulator-map-fixture",
    enforce: "pre",
    resolveId(id) { if (id === fixture) return id; },
    load(id) {
      if (id !== fixture) return;
      return `import { createRoot } from "react-dom/client";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { LocaleProvider } from "/src/i18n/LocaleContext.tsx";
import { CourseMap } from "/src/pages/CourseMap.tsx";
import "/src/index.css";
const city = new URLSearchParams(location.search).get("city");
const area = city === "hk" ? {label:"Hong Kong",coords:{lat:22.30,lng:114.17}} :
             city === "london" ? {label:"London",coords:{lat:51.51,lng:-0.11}} :
             city === "manchester" ? {label:"Manchester",coords:{lat:53.48,lng:-2.25}} :
             city === "edinburgh" ? {label:"Edinburgh",coords:{lat:55.95,lng:-3.19}} :
             city === "other" ? {label:"Cardiff",coords:{lat:51.48,lng:-3.18}} :
             {label:"New York, NY",coords:{lat:40.74,lng:-73.99}};
createRoot(document.getElementById("root")).render(<LocaleProvider><MemoryRouter initialEntries={[{pathname:"/courses/map",state:{area}}]}><Routes><Route path="/courses/map" element={<CourseMap/>}/></Routes></MemoryRouter></LocaleProvider>);`;
    },
    transform(code, id) {
      if (!id.endsWith("/src/pages/CourseMap.tsx")) return;
      return code.replace('import { useData } from "../context/DataContext";', 'const useData = () => ({currentUser:{}});')
        .replace('import { CourseThumb, type ThumbShown } from "../components/courses/CourseThumb";', 'type ThumbShown = "waiting" | "tiles" | "google" | "wikimedia" | "static"; const CourseThumb = () => null;')
        .replace('import { useNearbyCourses } from "../lib/useCourseSearch";', `const fixtureCourses = [{id:"test-course",name:"Test Golf Course",lat:40.75,lng:-73.98,distanceMiles:2}];
const useNearbyCourses = (area: {label?: string}) => ({
          results: area?.label?.startsWith("New York") ? fixtureCourses : [],
          loading:false,error:null,retry() {}
        });`);
    },
    configureServer(s) {
      s.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/simulator-map-qa?")) return next();
        res.setHeader("Content-Type", "text/html");
        res.end(await s.transformIndexHtml(req.url, `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="${fixture}"></script></body></html>`));
      });
    },
  }],
});
await server.listen();
try {
  const origin = "http://127.0.0.1:" + server.httpServer.address().port;
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}, locale:"en-US", reducedMotion:"reduce"});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", error => { errors.push(error.message); console.error(error.message); });
    await page.route("**/*", route => {
      const url = route.request().url();
      if (url.startsWith(origin + "/")) return route.continue();
      if (url === "https://tiles.openfreemap.org/styles/liberty") {
        return route.fulfill({json:{version:8,sources:{},layers:[{id:"background",type:"background",paint:{"background-color":"#eef1e8"}}]}});
      }
      return route.abort();
    });
    for (const [city, count] of [["nyc",10],["hk",8],["london",4],["manchester",1],["edinburgh",1],["other",0]]) {
      await page.goto(origin + "/simulator-map-qa?city=" + city);
      await page.locator(".maplibregl-canvas").waitFor();
      const simulators = page.locator('[data-map-pin="simulator"]');
      const courses = page.locator('[data-map-pin="course"]');
      if (count) await simulators.first().waitFor();
      assert.equal(await simulators.count(), count);
      assert.equal(await courses.count(), city === "nyc" ? 1 : 0);
      if (city === "nyc") {
        assert.equal(await courses.locator(".text-fairway-600").count(), 1);
        assert.equal(await simulators.locator(".text-violet-600").count(), 10);
        await page.getByRole("button",{name:/Simulator: BKLYN SWING/}).press("Enter");
        await page.getByRole("heading",{name:/BKLYN SWING/}).waitFor();
        assert.match(await page.getByRole("link",{name:"Directions"}).getAttribute("href"), /7613%2013th%20Ave/);
        await page.getByRole("button",{name:"Close",exact:true}).click();
        assert.equal(await page.getByRole("heading",{name:/BKLYN SWING/}).count(),0);
        await page.getByRole("button",{name:"Test Golf Course",exact:true}).press("Enter");
        await page.getByRole("button",{name:/Test Golf Course.*2 mi/}).waitFor();
      }
      if (city === "hk") {
        await page.getByRole("button",{name:/Simulator: GOLFZON · Kowloon Bay/}).press("Enter");
        await page.getByRole("heading",{name:/Kowloon Bay/}).waitFor();
      }
    }
    assert.deepEqual(errors, []);
    console.log("Mobile map passed: 10 NYC, 8 Hong Kong, 6 UK across three metros, no outside-area pins, distinct green/purple markers, and venue details/directions.");
  } finally { await browser.close(); }
} finally { await server.close(); }
