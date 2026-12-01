
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright-core";

// Run against Vite preview built with VITE_SUPABASE_URL=http://127.0.0.1:54321
// and a dummy anon key. All remote requests are intercepted.
const origin = process.env.GOLFME_TEST_URL ?? "http://127.0.0.1:4179";
const apiOrigin = process.env.GOLFME_TEST_API_URL ?? "http://127.0.0.1:54321";
const id = "00000000-0000-0000-0000-000000000010";
const user = { id, aud:"authenticated", role:"authenticated", email:"fixture@example.invalid", app_metadata:{}, user_metadata:{}, created_at:"2026-11-20T00:00:00Z" };
const profile = { id, name:"Fixture Golfer", username:"fixture", bio:"", has_onboarded:true, onboarding_tutorial_completed:true, language:"en", favorite_courses:[], vibes:[], availability:[], preferred_courses:[], push_enabled:false, first_round_prompt_dismissed_at:"2026-11-20T00:00:00Z" };
for (const [name,engine] of [["Chromium",chromium],["WebKit",webkit]]) {
  const executablePath = process.env[name === "WebKit" ? "WEBKIT_PATH" : "CHROMIUM_PATH"];
  const browser = await engine.launch(executablePath ? { executablePath } : {});
  try {
    const page = await browser.newPage({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
    await page.addInitScript((user)=>localStorage.setItem("sb-127-auth-token", JSON.stringify({access_token:"fixture-token",refresh_token:"fixture-refresh",expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:"bearer",user})),user);
    page.setDefaultTimeout(8000);
    let reads=0, title = "Original Community post", fail=false;
    await page.routeWebSocket("**/*", () => {});
    await page.route("**/*",async route=>{
      const url=new URL(route.request().url());
      if(url.origin===origin) return route.continue();
      if(url.origin!==apiOrigin) return route.abort();
      let body=[];
      if(url.pathname==="/auth/v1/user") body=user;
      else if(url.pathname==="/rest/v1/profiles") body=route.request().headers().accept?.includes("object") ? profile : [profile];
      else if(url.pathname==="/rest/v1/community_posts"){
        if (!url.searchParams.has("or") && !url.searchParams.has("limit")) reads++;
        await new Promise(resolve=>setTimeout(resolve,120));
        if(fail) return route.fulfill({status:500,json:{message:"Fixture unavailable"}});
        body=url.searchParams.has("or") ? [] : [{id:"00000000-0000-0000-0000-000000000020",author_id:id,text:title,type:"text",category:"General",created_at:"2026-11-20T00:00:00Z"}];
      }
      return route.fulfill({status:200,json:body});
    });
    page.on("pageerror",e=>console.error(e));
    await page.goto(origin);
    await page.getByText(title,{exact:true}).first().waitFor({timeout:15000}).catch(async (error)=>{console.log(page.url(), reads, await page.locator("body").innerText()); throw error;});
    const home = page.getByRole("link",{name:"Home",exact:true}).filter({visible:true});
    const spinner = page.getByText("Refreshing Community…",{exact:true});
    await page.evaluate(()=>{document.body.style.minHeight="2400px"; window.scrollTo(0,700)});
    await page.waitForFunction(()=>window.scrollY>100);
    let prior=reads;
    const historyBefore = await page.evaluate(()=>history.length);
    title="New post via Home";
    await home.tap();
    await spinner.waitFor();
    await page.getByText(title,{exact:true}).first().waitFor();
    await spinner.waitFor({state:"hidden"});
    assert.equal(await page.evaluate(()=>window.scrollY),0);
    assert.equal(await page.evaluate(()=>history.length),historyBefore);
    assert.ok(reads>prior);
    async function swipe({target="header",dx=0,dy=105,cancelable=false,cancel=false}={}){
      await page.evaluate(({target,dx,dy,cancelable,cancel})=>{
        const element=document.querySelector(target);
        const fire=(type,x,y,active)=>{
          const point={identifier:1,clientX:x,clientY:y,target:element};
          const e=new Event(type,{bubbles:true,cancelable:type==="touchmove"&&cancelable});
          Object.defineProperties(e,{touches:{value:active?[point]:[]},changedTouches:{value:[point]}});
          element.dispatchEvent(e);
        };
        fire("touchstart",100,100,true);
        fire("touchmove",100+dx,100+dy,true);
        fire(cancel?"touchcancel":"touchend",100+dx,100+dy,false);
      },{target,dx,dy,cancelable,cancel});
    }
    title="New post via pull";
    await swipe();
    await spinner.waitFor();
    await page.getByText(title,{exact:true}).first().waitFor();
    await spinner.waitFor({state:"hidden"});
    // Canceled, short, horizontal and mid-page gestures must not show a manual refresh.
    prior=reads;
    await swipe({cancel:true});
    await swipe({dy:18});
    await swipe({dx:105,dy:15});
    await page.evaluate(()=>window.scrollTo(0,450));
    await page.waitForFunction(()=>window.scrollY>100);
    await swipe();
    await page.waitForTimeout(250);
    assert.equal(reads,prior);
    assert.equal(await spinner.count(),0);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
    await page.waitForFunction(()=>window.scrollY<=1);
    // Inline autoplay videos allow a top pull; native video controls don't.
    await page.evaluate(()=>document.querySelector("main").prepend(document.createElement("video")));
    title="New post from inline video";
    await swipe({target:"main video",cancelable:true});
    await page.getByText(title,{exact:true}).first().waitFor();
    await spinner.waitFor({state:"hidden"});
    await page.evaluate(()=>{document.querySelector("main video").controls=true;});
    prior=reads;
    await swipe({target:"main video",cancelable:true});
    await page.waitForTimeout(250);
    assert.equal(reads,prior);
    fail=true;
    await home.tap();
    await spinner.waitFor();
    await spinner.waitFor({state:"hidden"});
    await page.getByText(title,{exact:true}).first().waitFor();
    fail=false;
    const play=page.getByRole("link",{name:"Play",exact:true}).filter({visible:true});
    await play.tap();
    await page.waitForURL((url)=>url.pathname==="/find");
    title="New post upon returning Home";
    await home.tap();
    await page.waitForURL((url)=>url.pathname==="/");
    await page.getByText(title,{exact:true}).first().waitFor();
    await spinner.waitFor({state:"hidden"});
    console.log(name+": Home tap moves to top and refreshes in place; top pull on header and inline video; ignores canceled/short/horizontal/mid-page/native video-control gestures; failed refresh preserves posts.");
  } finally {await browser.close();}
}
