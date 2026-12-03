// Real Profile routes, synthetic local demo data and mocked Instagram RPCs only.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { createServer } from "vite";

process.env.VITE_SUPABASE_URL = "http://127.0.0.1:9";
process.env.VITE_SUPABASE_ANON_KEY = "dummy";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, fs: { allow: [process.cwd(), resolve(dirname(fileURLToPath(import.meta.resolve("vite/package.json"))), "../..")] } },
  plugins: [{
    name: "instagram-profile-fixture",
    enforce: "pre",
    transform(source, id) {
      if (!id.endsWith("/src/components/profile/InstagramProfile.tsx")) return;
      return source
        .replace('import { useAuth } from "../../context/AuthContext";',
          'const useAuth = () => ({authUser: {id:"fixture-viewer"}, isDemo:false});')
        .replace('import { supabase } from "../../lib/supabase";', `
          const supabase = {
            auth: {getSession: async () => ({data:{session:{user:{id:"fixture-viewer"},access_token:"synthetic"}}})},
            rpc: (name,args) => ({setHeader: async () => {
              const { pathname } = window.location;
              if (name==="get_my_instagram_profile_link") return {data:JSON.parse(sessionStorage.ig || "null")};
              if (name==="set_my_instagram_profile_link") {
                sessionStorage.ig=JSON.stringify(args.p_handle ? {handle:args.p_handle, shared:args.p_shared} : null);
                return {};
              }
              const eligible=pathname==="/golfer/g2" && !sessionStorage.deny;
              return {data:eligible ? "jamie.golfs" : null};
            }}),
          };
        `);
    },
  }],
});
await server.listen();
const base = "http://127.0.0.1:" + server.httpServer.address().port;
const browser = await chromium.launch({args:["--no-sandbox"], executablePath:process.env.CHROMIUM_EXECUTABLE});
try {
  const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  await context.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error("pageerror", error));
  page.on("console", (message) => { if (message.type()==="error") console.error("browser", message.text()); });
  page.setDefaultTimeout(9000);
  await page.goto(base);
  await page.evaluate(async () => {
    const {seedData} = await import("/src/lib/storage.ts");
    const data = seedData();
    data.session = {isLoggedIn:true,hasOnboarded:true};
    data.golfers = data.golfers.map(g => ({...g,photoUrl:"",...(g.id==="g2" ? {name:"Jamie Chen",username:"jamie.golfs",avatarInitials:"JC",bio:"Weekend rounds and range sessions in NYC."} : {})}));
    localStorage.setItem("golfme:isDemo","1");
    localStorage.setItem("golfme:data:v8",JSON.stringify(data));
    localStorage.setItem("golfme:locale","en");
  });
  await page.goto(base + "/profile");
  await page.getByText("Add Instagram",{exact:true}).waitFor().catch(async (error) => { console.error(await page.locator("body").innerText()); throw error; });
  const edit = page.getByRole("button",{name:"Edit Instagram",exact:true});
  await page.getByRole("button",{name:"Add Instagram",exact:true}).click();
  const dialog = page.getByRole("dialog",{name:"Instagram"});
  const field = dialog.getByRole("textbox",{name:"Instagram username"});
  const share = dialog.getByRole("checkbox");
  const save = dialog.getByRole("button",{name:"Save",exact:true});
  await field.waitFor();
  assert.equal(await share.isChecked(),false);
  await field.fill("https://untrusted.example");
  assert.equal(await save.isEnabled(),false);
  await field.fill("@jamie.golfs");
  assert.equal(await share.isChecked(),false);
  if (process.env.INSTAGRAM_PREVIEW_DIR) {
    mkdirSync(process.env.INSTAGRAM_PREVIEW_DIR,{recursive:true});
    await page.screenshot({path:process.env.INSTAGRAM_PREVIEW_DIR+"/GolfMe-Instagram-Edit.png",animations:"disabled"});
  }
  await save.click();
  await dialog.waitFor({state:"hidden"});
  assert.deepEqual(await page.evaluate(()=>JSON.parse(sessionStorage.ig)),{handle:"jamie.golfs",shared:false});
  await edit.click();
  await share.check();
  await save.click();
  await dialog.waitFor({state:"hidden"});
  assert.equal((await page.evaluate(()=>JSON.parse(sessionStorage.ig))).shared,true);
  await edit.click();
  await field.fill("new.handle");
  assert.equal(await share.isChecked(),false);
  await dialog.getByRole("button",{name:"Remove link"}).click();
  await dialog.waitFor({state:"hidden"});
  assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.ig)),null);

  await page.getByRole("button",{name:"Edit",exact:true}).click();
  const profileEditor = page.getByRole("dialog",{name:"Edit Profile",exact:true});
  await profileEditor.getByRole("button",{name:"Add Instagram",exact:true}).click();
  await dialog.getByRole("textbox",{name:"Instagram username",exact:true}).waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"hidden"});
  await profileEditor.waitFor();
  await page.keyboard.press("Escape");
  await profileEditor.waitFor({state:"hidden"});

  await page.goto(base+"/golfer/g2");
  const link = page.getByRole("link",{name:"Instagram: @jamie.golfs"});
  await link.waitFor();
  assert.equal(await link.getAttribute("href"),"https://www.instagram.com/jamie.golfs/");
  assert.match(await link.getAttribute("rel"),/noreferrer/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if (process.env.INSTAGRAM_PREVIEW_DIR) {
    await page.screenshot({path:process.env.INSTAGRAM_PREVIEW_DIR+"/GolfMe-Instagram-Profile.png",animations:"disabled"});
  }
  await page.evaluate(()=>{ sessionStorage.deny="1"; window.dispatchEvent(new Event("focus")); });
  await link.waitFor({state:"detached"});
  console.log("PASS: Profile edit, default private, explicit sharing, handle-change reset, removal, eligible link, revoked view and mobile width.");
} finally {
  await browser.close();
  await server.close();
}
