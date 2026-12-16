import { chromium } from "@playwright/test";
import { startTestApp } from "./fixture.mjs";
import assert from "node:assert/strict";

const base = "http://127.0.0.1:4676";
const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const admin of [false, true]) {
  const app = await startTestApp(base, { admin });
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const desktop = { width: 1360, height: 850 },
    mobile = { width: 390, height: 844 };
  async function check(name, size = desktop) {
    await page.setViewportSize(size);
    await page.evaluate(() => document.fonts.ready);
    if (process.env.UI_SHOTS)
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect?.getTiming().iterations === 1)
            .map((a) => a.finished.catch(() => {})),
        ),
      );
    if (name === "pos-phone" || name === "tv-phone") {
      assert.equal(await page.locator("header").count(), 1);
      assert.ok(
        await page.evaluate(() => !document.elementFromPoint(50, innerHeight - 55)?.closest("header")),
      );
    }
    if (["empty", "tv", "tv-phone", "rotate"].includes(name)) {
      assert.equal(await page.locator("header").count(), 1);
      assert.equal(await page.locator("footer").count(), 1);
      assert.ok(
        await page.evaluate(
          () => document.querySelector("footer").getBoundingClientRect().bottom <= innerHeight + 1,
        ),
        name,
      );
    }
    if (process.env.UI_SHOTS)
      await page.screenshot({
        fullPage: false,
        path: process.env.UI_SHOTS + "/" + name + ".png",
      });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name);
  }
  try {
    await page.goto(base + "/login");
    await page.fill("input[type=email]", "test@example.org");
    await page.fill("input[type=password]", "local-test-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(admin ? "**/super-admin" : "**/portal");
    if (admin) {
      await page.goto(base + "/super-admin/tickets", {
        waitUntil: "networkidle",
      });
      await page.getByPlaceholder("Write a reply...").waitFor();
      await check("queue");
      await check("queue-phone", mobile);
      await page.getByRole("button", { name: /Counter printer setup/ }).click();
      await page.getByPlaceholder("Write a reply...").waitFor();
      await check("thread", mobile);
      continue;
    }
    const tickets = [];
    await page.route("**/rest/v1/support_tickets*", (route) => {
      const request = route.request();
      if (request.method() === "POST") tickets.push(request.postDataJSON());
      if (request.method() === "PATCH") Object.assign(tickets[0], request.postDataJSON());
      return route.fulfill({ json: tickets });
    });
    await page.goto(base + "/owner/support", { waitUntil: "networkidle" });
    await check("help");
    await check("help-phone", mobile);
    await page.getByRole("button", { name: "New ticket" }).click();
    await page.getByRole("dialog").waitFor();
    await check("raise", mobile);
    await page.locator("dialog input[required]").fill("Receipt printer");
    await page.locator("dialog textarea").fill("Paper feed is stuck");
    await page.getByRole("button", { name: "Submit Support Ticket" }).click();
    await page.getByText("Paper feed is stuck", { exact: true }).waitFor();
    await page.getByPlaceholder("Add a follow-up message...").fill("Printer is connected");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await page.getByText("Printer is connected", { exact: true }).waitFor();
    await check("follow-up", mobile);
    await page.setViewportSize(desktop);
    await page.goto(base + "/pos", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "takeaway", exact: true }).click();
    await page.getByRole("button", { name: "Add Soup", exact: true }).first().click();
    await check("pos");
    await check("pos-phone", mobile);
    await check("pos-small", { width: 360, height: 720 });
    await page.setViewportSize(desktop);
    let queue = [];
    await page.route("**/rest/v1/rpc/display_queue*", (route) => route.fulfill({ json: queue }));
    await page.goto(base + "/token-display", { waitUntil: "networkidle" });
    await page.getByText("Waiting for orders").waitFor();
    await check("empty");
    queue = Array.from({ length: 10 }, (_, i) => ({
      id: "order" + i,
      token_number: 101 + i,
      kot_status: i < 7 ? "preparing" : "ready",
      channel: "takeaway",
      status: "new",
    }));
    await page.getByText("#108", { exact: true }).waitFor();
    await check("tv");
    await check("tv-phone", mobile);
    await check("tv-small", { width: 360, height: 720 });
    await page.getByText("#107", { exact: true }).waitFor();
    await check("rotate");
  } finally {
    await page.close();
    app.stop();
  }
}
console.log("PASS support inbox, ticket dialog, POS and rotating queue on desktop and phone");

await browser.close();
