import { createHmac } from "node:crypto";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { mkdirSync } from "node:fs";
import { startTestApp } from "./fixture.mjs";
const base = "http://127.0.0.1:4676";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const app = await startTestApp(base);
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  let template,
    order,
    attempt = 0;
  const api = async (path, data, headers = {}) =>
    fetch(base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", origin: base, ...headers },
      body: JSON.stringify(data),
    });
  assert.equal((await fetch(base + "/owner", { redirect: "manual" })).status, 307);
  assert.equal((await api("/api/admin/bootstrap", {})).status, 403);
  assert.equal((await api("/api/auth/register", {})).status, 400);
  const lead = {
    name: "Test owner",
    restaurantName: "Test Diner",
    email: "test@example.org",
    phone: "9000000000",
    plan: "Growth Suite",
    cycle: "monthly",
  };
  assert.ok((await api("/api/auth/register", lead)).ok);
  assert.equal(app.calls.invite?.email, lead.email);
  assert.equal(app.calls.activate?.package, lead.plan);
  assert.match(app.calls.lead.outlet_count, /monthly$/);
  const event = {
    event: "payment_link.paid",
    payload: {
      payment_link: {
        entity: {
          status: "paid",
          currency: "INR",
          amount: 2124000,
          amount_paid: 2124000,
          notes: { kind: "subscription", cycle: "annual", outlet: "fixture" },
        },
      },
      payment: { entity: { id: "pay_test", currency: "INR", status: "captured", amount: 2124000 } },
    },
  };
  const webhook = () =>
    api("/api/payments/webhook", event, {
      "x-razorpay-signature": createHmac("sha256", "local-webhook")
        .update(JSON.stringify(event))
        .digest("hex"),
    });
  assert.equal((await api("/api/payments/webhook", event)).status, 400);
  event.payload.payment.entity.amount = 100;
  assert.equal((await webhook()).status, 400);
  assert.equal(app.calls.renew, undefined);
  event.payload.payment.entity.amount = 2124000;
  assert.ok((await webhook()).ok);
  assert.equal(app.calls.renew.payment_ref, "pay_test");
  console.log("PASS authentication, registration invitation, renewal signature and amount checks");
  const errors = [];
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
  const menuItems = ["bistro", "cafe", "lounge"].map((key, i) => ({
    id: String(i),
    outletId: outlet.id,
    categoryId: "cat-starters",
    name: ["Smash Burger", "Butter Croissant", "House Curry"][i],
    image: "/themes/" + key + ".jpg",
    price: 240,
    description: "From our kitchen",
    channelPrices: { takeaway: 240, dineIn: 240 },
    available: true,
    vegType: "veg",
    variants: [],
    addons: [],
    station: "Main Kitchen",
  }));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", async (d) => {
    errors.push(d.message());
    await d.dismiss();
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === "http://127.0.0.1:4667") return route.continue();
    if (url.origin !== base) return route.abort();
    if (url.pathname === "/api/store")
      return route.fulfill({
        json: {
          brandOutlets: [{ ...outlet, websiteConfig: { template } }],
          menuItems,
          tables: [],
          orders: [],
          reservations: [],
          storefrontAccounts: [],
          coupons: [],
        },
      });
    if (url.pathname === "/api/orders") {
      order = route.request().postDataJSON();
      if(order.localCompleted)return route.continue();
      if (order.channel === "POS"&&!order.localCompleted) {
        if (!attempt++) return route.fulfill({ status: 503, json: { error: "Temporary outage" } });
        return route.continue();
      }
      return route.fulfill({ json: { ...order, orderNumber: "RK-TEST-1" } });
    }
    return route.continue();
  });
  const out = process.env.SHOTS || join(tmpdir(), "rk-shots");
  mkdirSync(out, { recursive: true });
  for (const width of [1360, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (template of ["street-bistro", "royal-dine", "minimal-cafe", "midnight-lounge"]) {
      if (page.url().startsWith(base)) await page.evaluate(() => sessionStorage.clear());
      await page.goto(base + "/r/test", { waitUntil: "domcontentloaded" });
      await page.locator(".rk-stage." + template + " h1").waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await document.querySelector(".rk-cover img").decode();
      });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      console.log(template, width, "overflow", overflow);
      await page.screenshot({ path: out + "/" + template + "-" + width + ".png" });
      assert.equal(overflow, 0);
      if (template === "midnight-lounge") await page.getByLabel("Next photo").click();
      await page.locator(".rk-links a").first().click();
      await page.locator(".rk-item button").first().click();
      await page.getByLabel("Cart, 1 items").first().click();
      await page.locator("#storefront-checkout").waitFor();
    }
  }
  await page.getByPlaceholder("Full Name *", { exact: true }).fill("Test buyer");
  await page.getByPlaceholder("10-Digit Mobile Number *").fill("9999999999");
  await page.getByPlaceholder("Complete Delivery Address *").fill("Testing location");
  await page.locator('[form="storefront-checkout"]').click();
  await page
    .getByText(/Order RK-TEST-1/)
    .first()
    .waitFor();
  assert.equal(order.paymentStatus, "pending");
  assert.equal(order.total, 272);
  app.outlet.website_config.published = false;
  assert.equal((await fetch(base + "/api/store?slug=test")).status, 404);
  assert.equal((await api("/api/orders", order)).status, 403);
  app.outlet.website_config.published = true;
  assert.equal((await api("/api/orders", { ...order, total: 1 })).status, 409);
  assert.equal(app.calls.submit, undefined);
  const actual = await api("/api/orders", order);
  assert.equal(actual.status, 200, JSON.stringify(await actual.clone().json()));
  assert.equal(app.calls.submit.ticket.total, 272);
  assert.match(actual.headers.get("set-cookie"), /HttpOnly/i);
  for (const width of [390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  }

  await page.goto(base + "/pricing");
  await page.getByText("Book Free Trial", { exact: true }).first().click();
  await page.waitForURL(/contact\?plan=Core/);
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto(base + "/login");
  await page.locator("input[type=email]").fill("test@example.org");
  await page.getByText("Forgot password?").click();
  await page.getByText(/Check your email for a password reset link/).waitFor();
  assert.equal(app.calls.recovery.email, "test@example.org");
  await page.locator("input[type=password]").fill("local-test-password");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await page.waitForURL("**/portal");
  await page.goto(base + "/owner/settings");
  for (const design of ["royal-dine", "midnight-lounge", "street-bistro", "minimal-cafe"]) {
    await page.locator('[data-design="' + design + '"]').click();
    await page.getByText("Publish design").click();
    await page.getByText("Published ✓").waitFor();
    assert.equal(app.outlet.website_config.template, design);
    assert.equal(
      (await (await fetch(base + "/api/store?slug=test")).json()).brandOutlets[0].websiteConfig.template,
      design,
    );
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: out + "/admin.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto(base + "/owner/menu");
  await page.getByRole("button", { name: "Edit dish" }).first().click();
  await page.getByLabel("Description", { exact: true }).fill("Roasted tomato soup");
  await page.getByRole("button", { name: "Save Dish" }).click();
  await page.getByRole("button", { name: "Save Dish" }).waitFor({ state: "hidden" });
  assert.equal(app.calls.menu.description, "Roasted tomato soup");
  assert.equal(app.calls.menu.outlet_id, "fixture");
  await page.goto(base + "/owner/operations");
  await page.getByRole("button", { name: "Suppliers", exact: true }).click();
  await page.getByLabel("Supplier name", { exact: true }).fill("Test supplier");
  await page.getByRole("button", { name: "Save supplier", exact: true }).click();
  await page.getByRole("status").getByText("Saved successfully.").waitFor();
  assert.equal(app.calls.supplier.name, "Test supplier");
  assert.equal(app.calls.supplier.outlet_id, "fixture");
  await page.getByRole("button",{name:"Local Counter",exact:true}).click();
  const localSale={id:crypto.randomUUID(),outletId:"fixture",type:"takeaway",channel:"POS",items:[{menuItemId:"0",name:"Soup",price:240,quantity:1}],paymentStatus:"paid",paymentMode:"Cash",kotStatus:"bumped",discountAmount:0,total:272};
  await page.getByLabel("Import completed local sales").setInputFiles({name:"local-sales.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify([localSale]))});
  await page.getByRole("status").getByText(/Imported 1 bills/).waitFor();
  assert.equal(app.calls.submit.ticket.status,"completed");
  assert.equal(app.calls.submit.ticket.kot_status,"bumped");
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
  assert.match(await page.locator("#pos-receipt").innerText(), /Provisional/);
  await page.emulateMedia({ media: "print" });
  assert.ok(await page.locator("#pos-receipt").isVisible());
  assert.equal(await page.getByText("KOT to KDS").isVisible(), false);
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
  assert.equal(order.id, queued.id);
  assert.equal(order.paymentMode, "Cash");
  assert.equal(app.calls.submit.ticket.request_id, queued.id);
  console.log("PASS offline queue, receipt print layout and retry after reconnection");
  assert.deepEqual(errors, []);
  console.log(
    "PASS storefront, checkout validation, recovery, design publishing, menu edit, POS and pricing handoff",
  );
} finally {
  app.stop();
  await browser.close();
}
