import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { startTestApp } from "./fixture.mjs";

const base = "http://127.0.0.1:4676";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const app = await startTestApp(base);
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const shots = process.env.SHOTS || join(tmpdir(), "rk-shots");
  mkdirSync(shots, { recursive: true });
  for (const width of [390, 1360]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/features", "/outlets", "/pricing", "/contact"]) {
      await page.goto(base + path, { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", { level: 1 }).waitFor();
      const platformLogo = page.getByRole("img", { name: "Rakvih Software SaaS", exact: true }).first();
      assert.equal(await platformLogo.getAttribute("src"), "/images/rakvih-saas-logo-3.png");
      await platformLogo.evaluate((image) => image.decode());
      assert.equal(await platformLogo.evaluate((image) => image.naturalWidth), 2172);
      if (path === "/outlets") {
        const photos = page.locator('main img[src^="/images/outlets/"]');
        assert.equal(await photos.count(), 5);
        const sources = [];
        for (const photo of await photos.all()) {
          await photo.scrollIntoViewIfNeeded();
          await photo.evaluate((image) => image.decode());
          assert.equal(await photo.evaluate((image) => image.naturalWidth), 1100);
          sources.push(await photo.getAttribute("src"));
        }
        assert.equal(new Set(sources).size, 5);
        await page.locator("main").screenshot({ path: join(shots, "outlet-photos-" + width + ".png") });
        await page.goto(base + "/outlets");
        await page.screenshot({ path: join(shots, "outlet-logo-" + width + ".png") });
      }
      if (path === "/features") {
        assert.equal(await page.locator("#all-features h3").count(), 21);
        assert.equal(await page.getByRole("table").getByRole("row").count(), 13);
        assert.equal(/Swiggy|Zomato|Razorpay|loyalty|CRM|QR ordering/i.test(await page.locator("main").innerText()), false);
        for (const image of await page.locator('main img[src^="/images/features/"]').all()) {
          await image.scrollIntoViewIfNeeded();
          await image.evaluate((element) => element.decode());
          assert.equal(await image.evaluate((element) => element.naturalWidth), 1280);
        }
        await page.goto(base + "/features");
        await page.screenshot({ path: join(shots, "features-hero-" + width + ".png") });
        await page.getByRole("link", { name: "Compare plans", exact: true }).first().click();
        await page.waitForURL("**/features#compare-plans");
        if (width === 390) {
          const comparison = page.getByRole("region", { name: "Scrollable software plan comparison" });
          assert.ok(await comparison.evaluate((element) => { element.scrollLeft = 100; return element.scrollLeft; }) > 0);
          await comparison.evaluate((element) => { element.scrollLeft = 0; });
        }
        await page.locator("#compare-plans").screenshot({ path: join(shots, "features-plans-" + width + ".png") });
        assert.equal(await page.getByRole("link", { name: "View plans & pricing", exact: true }).getAttribute("href"), "/pricing");
        await page.locator("#billing").screenshot({ path: join(shots, "features-detail-" + width + ".png") });
      }
      if (path === "/") await page.screenshot({ path: join(shots, "software-home-" + width + ".png") });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        0,
        path + " overflow",
      );
      assert.equal(await page.getByRole("link", { name: "Integrations", exact: true }).count(), 0);
      assert.equal(await page.getByRole("link", { name: "Login", exact: true }).count(), 0);
    }
    await page.screenshot({ path: join(shots, "contact-" + width + ".png") });
  }
  // Restored walkthrough follows both stage selection and scrolling.
  await page.goto(base);
  const story = page.locator("section").filter({ has: page.getByText("Platform Walkthrough", { exact: true }) });
  await story.getByRole("button", { name: "View Counter Billing", exact: true }).scrollIntoViewIfNeeded();
  for (const stage of ["Counter Billing", "Kitchen & Service", "Stock & Preparation", "Owner Reports & Closing"]) {
    const control = story.getByRole("button", { name: "View " + stage, exact: true });
    await control.click();
    await page.waitForFunction((name) => document.querySelector(`button[aria-label="View ${name}"]`)?.getAttribute("aria-pressed") === "true", stage);
  }
  const stockStep = story.getByRole("button", { name: "Explore Stock & Preparation", exact: true });
  await stockStep.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForFunction(() => document.querySelector('[aria-label="Explore Stock & Preparation"]')?.getAttribute("aria-pressed") === "true");
  await stockStep.focus();
  await stockStep.press("Enter");
  await story.screenshot({ path: join(shots, "platform-walkthrough.png") });
  for (const width of [390, 1360]) {
    await page.setViewportSize({ width, height: 900 });
    const team = page.locator("section").filter({ has: page.getByRole("heading", { name: "A workspace for your team.", exact: true }) });
    for (const role of ["Cashier POS", "Waiter app", "Kitchen display", "Owner dashboard"]) {
      const tab = team.getByRole("tab", { name: role, exact: true });
      await tab.click();
      assert.equal(await tab.getAttribute("aria-selected"), "true");
      assert.equal(await team.getByRole("tabpanel").getAttribute("aria-labelledby"), await tab.getAttribute("id"));
    }
    await team.getByRole("tab", { name: "Owner dashboard", exact: true }).press("ArrowRight");
    assert.equal(await team.getByRole("tab", { name: "Cashier POS", exact: true }).getAttribute("aria-selected"), "true");
    await team.screenshot({ path: join(shots, "team-workspace-" + width + ".png") });
    const plans = page.locator("section").filter({ has: page.getByRole("heading", { name: "Choose software that fits your restaurant.", exact: true }) });
    assert.equal(await plans.getByRole("link", { name: "View software plans" }).getAttribute("href"), "/pricing");
    await plans.screenshot({ path: join(shots, "software-plans-" + width + ".png") });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await page.getByRole("link", { name: "Explore POS billing", exact: true }).hover();
    assert.equal(await page.getByRole("link", { name: "Explore POS billing", exact: true }).getAttribute("href"), "/features");
    await page.locator("section").filter({ has: page.getByRole("heading", { name: "One place to manage your counter, kitchen and restaurant.", exact: true }) }).screenshot({ path: join(shots, "feature-cards-" + width + ".png") });
  }
  const motionPage = await browser.newPage({ reducedMotion: "no-preference", viewport: { width: 1360, height: 900 } });
  await motionPage.goto(base);
  const firstCard = motionPage.locator("article").filter({ has: motionPage.getByRole("link", { name: "Explore POS billing", exact: true }) });
  await firstCard.scrollIntoViewIfNeeded();
  const resting = await firstCard.evaluate((element) => getComputedStyle(element).transform);
  const box = await firstCard.boundingBox();
  await motionPage.mouse.move(box.x + 25, box.y + 25);
  await motionPage.waitForFunction((initial) => getComputedStyle(document.querySelector("article")).transform !== initial, resting);
  await motionPage.close();
  await page.goto(base + "/contact");
  let registrationRequests = 0;
  page.on("request", (req) => {
    if (req.url().includes("/api/auth/register")) registrationRequests++;
  });
  await page.getByRole("textbox", { name: "Your name", exact: true }).fill("Test visitor");
  await page.getByRole("textbox", { name: "Email address", exact: true }).fill("test@example.test");
  await page
    .getByRole("textbox", { name: "Your message", exact: true })
    .fill("Question about restaurant POS.");
  await page.getByRole("button", { name: "Submit enquiry" }).click();
  await page
    .getByRole("status")
    .getByText(/contact form is a preview/)
    .waitFor();
  assert.equal(registrationRequests, 0);
  assert.equal(
    (
      await page.request.post(base + "/api/orders", {
        headers: { "Content-Type": "application/json" },
        data: {
          id: crypto.randomUUID(),
          outletId: "fixture",
          channel: "Storefront",
          items: [{ menuItemId: "0", price: 240, quantity: 1 }],
        },
      })
    ).status(),
    410,
  );
  assert.equal(
    (
      await page.request.post(base + "/api/store", { data: { action: "register", outletId: "fixture" } })
    ).status(),
    410,
  );
  assert.equal((await page.request.post(base + "/api/payments/webhook", { data: {} })).status(), 410);
  assert.equal((await page.request.patch(base + "/api/orders", { data: {} })).status(), 410);
  await page.goto(base + "/integrations");
  await page.waitForURL("**/features");

  let template = "street-bistro",
    attempts = 0;
  const outlet = {
    id: "fixture",
    slug: "test",
    brandName: "The Copper Spoon",
    city: "Bengaluru",
    outletName: "Indiranagar",
    plan: "Growth Suite",
    status: "active",
    addons: [],
    gstRate: 5,
  };
  const menu = [
    {
      id: "0",
      outletId: "fixture",
      name: "Soup",
      price: 240,
      image: "/themes/bistro.jpg",
      available: true,
      description: "Roasted tomato soup",
      categoryId: "cat-starters",
      vegType: "veg",
      variants: [],
      addons: [],
      station: "Main Kitchen",
      channelPrices: { takeaway: 240, dineIn: 240 },
    },
  ];
  await page.route("**/api/store?*", (route) =>
    route.fulfill({
      json: {
        brandOutlets: [{ ...outlet, websiteConfig: { template } }],
        menuItems: menu,
        orders: [],
        tables: [],
        reservations: [],
        storefrontAccounts: [],
        coupons: [],
      },
    }),
  );
  for (template of ["street-bistro", "royal-dine", "minimal-cafe", "midnight-lounge"]) {
    await page.goto(base + "/r/test");
    await page.locator(".rk-stage." + template + " h1").waitFor();
    assert.equal(await page.getByRole("button", { name: /Cart|Sign in/ }).count(), 0);
    await page.getByRole("link", { name: "Menu", exact: true }).click();
    await page.getByRole("heading", { name: "Soup", exact: true }).waitFor();
    assert.equal(await page.getByRole("button", { name: /Add|Order/ }).count(), 0);
  }

  await page.goto(base + "/login");
  await page.locator('input[type="email"]').fill("test@example.org");
  await page.locator('input[type="password"]').fill("local-test-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("**/portal");
  assert.equal(await page.getByRole("heading", { name: "QR Table Ordering" }).count(), 0);
  await page.goto(base + "/owner/customers");
  await page.getByRole("heading", { name: "Customers", exact: true }).waitFor();
  assert.equal(await page.getByText(/Loyalty Points|Platinum|CRM/).count(), 0);
  await page.goto(base + "/owner/menu");
  await page.getByRole("button", { name: "Add Category", exact: true }).waitFor();
  await page.getByRole("link", { name: "Menu List", exact: true }).click();
  await page.getByRole("link", { name: "Edit", exact: true }).first().click();
  await page.getByRole("textbox", { name: "Description (optional)", exact: true }).fill("Updated soup");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.waitForURL("**/owner/menu/list");
  assert.equal(app.calls.menu.description, "Updated soup");
  await page.route("**/api/orders", (route) => {
    if (route.request().method() === "POST" && !attempts++)
      return route.fulfill({ status: 503, json: { error: "Temporary outage" } });
    return route.continue();
  });
  await page.goto(base + "/pos");
  await page
    .getByText(/The Copper Spoon POS/)
    .first()
    .waitFor();
  await page.getByRole("button", { name: "takeaway", exact: true }).click();
  await page.getByRole("button", { name: "Live", exact: true }).click();
  await page.getByAltText("Soup", { exact: true }).first().click();
  await page.getByRole("button", { name: "Cash", exact: true }).click();
  await page.getByRole("button", { name: "Settle & Print" }).click();
  await page.locator("#pos-receipt").waitFor();
  await page.emulateMedia({ media: "print" });
  assert.ok(await page.locator("#pos-receipt").isVisible());
  await page.emulateMedia({ media: "screen" });
  const pending = () =>
    page.evaluate(() =>
      JSON.parse(
        localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith("rk_pending_"))) || "[]",
      ),
    );
  const [queued] = await pending();
  assert.equal(queued.total, 272);
  await page.locator("button:has(svg.lucide-x)").last().click();
  await page.getByText("Sync (1)", { exact: true }).click();
  await page.getByText(/Synced 0 offline/).waitFor();
  assert.equal((await pending())[0].id, queued.id);
  await page.getByText("Sync (1)", { exact: true }).click();
  await page.getByText("Sync (1)", { exact: true }).waitFor({ state: "hidden" });
  assert.deepEqual(await pending(), []);
  assert.equal(app.calls.submit.ticket.request_id, queued.id);
  assert.deepEqual(errors, []);
  console.log(
    "PASS software marketing, contact preview, removed public ordering/integrations, brochure themes, customer directory, POS and offline retry",
  );
} finally {
  app.stop();
  await browser.close();
}
