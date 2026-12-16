import { chromium } from "@playwright/test";
import { startTestApp } from "./fixture.mjs";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
const base = "http://127.0.0.1:4676";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const failures = [];
try {
  for (const role of ["super_admin", "owner", "sub_admin"]) {
    const admin = role !== "owner";
    const app = await startTestApp(base, { admin, delegate: role === "sub_admin" });
    const page = await browser.newPage();
    page.setDefaultTimeout(7000);
    let issues = [];
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) issues.push(r.status() + new URL(r.url()).pathname);
    });
    try {
      await page.goto(base + "/login");
      await page.fill("input[type=email]", "test@example.org");
      await page.fill("input[type=password]", "local-test-password");
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.waitForURL(
        "**/" + (role === "sub_admin" ? "super-admin/tickets" : admin ? "super-admin" : "portal"),
      );
      if (role === "sub_admin") {
        assert.equal((await page.request.get(base + "/super-admin/sub-admins")).status(), 403);
        await page.getByRole("heading", { name: "Support Ticket Queue" }).waitFor();
        assert.equal(new URL(page.url()).pathname, "/super-admin/tickets");
        assert.equal(await page.locator('a[href="/super-admin/sub-admins"]').count(), 0);
        for (const route of ["users", "sub-admins", "site-settings", "enquiries", "health"])
          assert.equal((await page.request.get(base + "/api/admin/" + route)).status(), 403);
        console.log("PASS delegated access and denied administration routes");
        continue;
      }
      const root = admin ? "/super-admin" : "/owner";
      for (const file of readdirSync("src/app" + root, { recursive: true }).sort()) {
        if (!/(^|\/)page\.tsx$/.test(file)) continue;
        const path = root + ("/" + file).slice(0, -9);
        issues = [];
        try {
          await page.goto(base + path, { waitUntil: "networkidle" });
          assert.equal(new URL(page.url()).pathname, path);
          await page.locator("h1,h2").first().waitFor();
          assert.deepEqual(issues, []);
          assert.equal(await page.getByText(/Unable to refresh|Application error/).count(), 0);
          console.log("PASS", path);
        } catch (e) {
          failures.push(path + " " + e.message.slice(0, 240));
        }
      }
      if (!admin) {
        await page.goto(base + "/owner/coupons");
        await page.getByPlaceholder(/Code \(e.g./).fill("TESTFLAT");
        await page.getByLabel("Discount type").selectOption("flat");
        await page.getByPlaceholder("Min Order ₹").fill("0");
        await page.getByRole("button", { name: "Launch Coupon" }).click();
        await page.getByText("Coupon saved.").waitFor();
        assert.equal(app.calls.coupon.min_order, 0);
        assert.equal(app.calls.coupon.description, "₹15 off on orders");
        await page.reload();
        await page.getByText("TESTFLAT", { exact: true }).waitFor();
        await page.goto(base + "/owner/reports");
        await page.getByText(/Net received ₹80.00/).waitFor();
        console.log("PASS persisted flat coupon, zero minimum and net refund totals");
      }
    } finally {
      await page.close();
      app.stop();
    }
  }
} finally {
  await browser.close();
}
assert.deepEqual(failures, []);
