// Run against Vite preview built with localhost:9 and a dummy anon key.
// All requests off the local preview are mocked or blocked.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const origin = process.env.GOLFME_TEST_URL ?? "http://127.0.0.1:4194";
const api = "http://127.0.0.1:9";
const rolesPath = "/rest/v1/rpc/my_active_roles";
const id = "00000000-0000-0000-0000-000000000010";
const user = { id, aud: "authenticated", role: "authenticated", email: "fixture@example.invalid", app_metadata: {}, user_metadata: {}, created_at: "2026-11-20T00:00:00Z" };
const profile = { id, name: "Fixture Golfer", username: "fixture", bio: "", has_onboarded: true, onboarding_tutorial_completed: true, language: "en", favorite_courses: [], vibes: [], availability: [], preferred_courses: [], push_enabled: false, first_round_prompt_dismissed_at: "2026-11-20T00:00:00Z" };
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  for (const [account, width] of [["admin", 1440], ["admin", 390], ["admin", 320], ["member", 390], ["role-error", 390], ["signed-out", 390]]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    let privilegedReads = 0;
    let roleConfirmed = false;
    let earlyPrivilegedReads = 0;
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", msg => { if (msg.text().includes("unexpected render error")) errors.push(msg.text()); });
    if (account !== "signed-out") {
      await page.addInitScript(user => localStorage.setItem("sb-127-auth-token", JSON.stringify({ access_token: "fixture-token", refresh_token: "fixture-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: "bearer", user })), user);
    }
    await page.routeWebSocket("**/*", () => {});
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      if (url.origin !== api) return route.abort();
      let json = [];
      if (url.pathname === "/auth/v1/user") json = user;
      if (url.pathname === "/rest/v1/profiles") json = route.request().headers().accept?.includes("object") ? profile : [profile];
      if (url.pathname === rolesPath) {
        await new Promise(resolve => setTimeout(resolve, 150));
        if (account === "role-error") return route.fulfill({ status: 500, json: { message: "Fixture unavailable" } });
        if (account === "admin") { json = ["admin"]; roleConfirmed = true; }
      }
      if (url.pathname.startsWith("/rest/v1/rpc/admin_")) {
        privilegedReads++;
        if (!roleConfirmed) earlyPrivilegedReads++;
      }
      if (url.pathname.endsWith("/admin_safety_status")) json = { detector_enabled: true, last_run_at: null, unconfirmed_retention_days: 60, confirmed_retention_days: 90, rules: [], open_counts: {} };
      const analytics = {
        activity: { coverage: {}, stickiness_30d: { avg_dau: 0, unique_users: 0 }, by_source: { round_join: 0, dm: 0, round_message: 0 }, daily: [] },
        retention: { coverage: {}, cohorts: [], d1: {}, d7: {}, d30: {}, first_activity: {} },
        golf_calls: { coverage: {}, fill: {}, played: {} },
        social: { coverage: {} },
        caddie: { coverage: {} },
        exclusions: { excluded_total: 0, listed: [], by_role: [] },
      };
      const name = url.pathname.split("/").at(-1).replace(/^admin_analytics_/, "");
      if (url.pathname.includes("/admin_analytics_") && Object.hasOwn(analytics, name)) json = analytics[name];
      return route.fulfill({ status: 200, json });
    });
    await page.goto(origin + "/admin/dashboard");
    const title = page.getByRole("heading", { name: "Admin Hub", exact: true });
    if (account === "admin") {
      await title.waitFor({ timeout: 7000 }).catch(async error => { console.error(page.url(), errors, (await page.locator("body").innerText()).slice(0, 1200)); throw error; });
      assert.ok(privilegedReads > 0 || await page.waitForResponse(response => response.url().includes("/rpc/admin_list_users"), { timeout: 5000 }));
      const nav = page.getByRole("navigation", { name: "Admin tools" });
      const links = nav.locator('a[href^="#"]');
      assert.equal(await links.count(), 7);
      assert.equal(await nav.getByRole("link", { name: /Coach reviewers/ }).getAttribute("href"), "/admin/coach-reviewers");
      for (const link of await links.all()) {
        const hash = await link.getAttribute("href");
        assert.equal(await page.locator(hash).count(), 1, hash);
        await link.click();
        assert.equal(new URL(page.url()).hash, hash);
        await page.waitForFunction(hash => {
          const box = document.querySelector(hash).getBoundingClientRect();
          return box.top < innerHeight && box.bottom > 0;
        }, hash);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      assert.equal(await nav.evaluate(el => el.scrollWidth <= el.clientWidth), true);
      if (process.env.ADMIN_HUB_QA_OUT) await page.screenshot({ path: process.env.ADMIN_HUB_QA_OUT + "/admin-hub-" + width + ".png" });
    } else {
      await page.waitForURL(url => url.pathname !== "/admin/dashboard");
      assert.equal(await title.count(), 0);
      assert.equal(privilegedReads, 0);
    }
    assert.equal(earlyPrivilegedReads, 0);
    assert.deepEqual(errors, []);
    console.log(account + " at " + width + "px passed");
    await page.close();
  }
} finally {
  await browser.close();
}
