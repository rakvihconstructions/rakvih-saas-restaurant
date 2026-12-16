import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { startTestApp } from "./fixture.mjs";

const base = "http://127.0.0.1:4676";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const app = await startTestApp(base, { admin: true });
try {
  const page = await browser.newPage({ acceptDownloads: true });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  let accessChanges = 0;
  let accountActive = true;
  await page.route("**/api/admin/users", (route) => {
    if (route.request().method() === "PATCH") {
      accessChanges++;
      accountActive = route.request().postDataJSON().active;
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({
      json: {
        users: [
          {
            id: "other",
            email: "pat@example.test",
            fullName: "Pat Owner",
            role: "owner",
            outletId: "fixture",
            active: accountActive,
          },
        ],
      },
    });
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const open = async (section, heading) => {
    await page.goto(base + "/super-admin" + (section ? "/" + section : ""));
    await page.getByRole("heading", { name: heading, exact: true }).waitFor();
  };
  await page.goto(base + "/login");
  await page.locator('input[type="email"]').fill("test@example.org");
  await page.locator('input[type="password"]').fill("local-test-password");
  await button("Sign in").click();
  await page.waitForURL("**/super-admin");
  const platformLogo = page.getByRole("img", { name: "Rakvih Software SaaS", exact: true }).first();
  assert.equal(await platformLogo.getAttribute("src"), "/images/rakvih-saas-logo-3.png");
  await platformLogo.evaluate((image) => image.decode());
  assert.equal(await platformLogo.evaluate((image) => image.naturalWidth), 2172);
  await page.getByRole("link", { name: "View system health" }).click();
  await button("Run Health Check").click();
  await page.getByText("Connected", { exact: true }).first().waitFor();
  await open("sales", "Demo Requests & Paid Onboarding");
  await button("Activate Plan").click();
  assert.equal(app.calls.paid, undefined);
  await page.getByPlaceholder(/UPI-435/).fill("UTR-DEMO-123");
  await button("Activate Paid Plan & Generate WhatsApp Link").click();
  await page.getByRole("heading", { name: "Paid Plan Active — Send Link on WhatsApp" }).waitFor();
  assert.equal(app.calls.paid.payment_ref, "manual:UTR-DEMO-123");
  assert.equal(app.calls.paid.amount, 2124000);

  await open("outlets", "Brands & Outlets");
  await button("Suspend").click();
  await button("Cancel").click();
  assert.equal(app.outlet.status, "trial");
  await button("Suspend").click();
  await button("Suspend outlet").click();
  await page.getByText("Indiranagar suspended.", { exact: true }).waitFor();
  assert.equal(app.outlet.status, "suspended");
  await button("Restore").click();
  await button("Restore outlet").click();
  await page.getByText("Indiranagar restored.", { exact: true }).waitFor();

  await open("subscriptions", "Subscriptions & Portal Access Control");
  await page.getByRole("button", { name: /Self-Order Kiosk/ }).click();
  assert.deepEqual(app.outlet.addons, []);
  await button("Enable module").click();
  await page.getByText("Self-Order Kiosk enabled for The Copper Spoon.", { exact: true }).waitFor();
  assert.deepEqual(app.outlet.addons, ["Self-Order Kiosk"]);

  await open("invoices", "Subscription Invoices");
  await button("Review payment").click();
  assert.ok(!(await button("Record verified payment").isEnabled()));
  await page.getByRole("textbox", { name: "Transaction reference" }).fill("SUP-UTR-12345");
  await page.getByRole("checkbox", { name: /verified receipt/i }).check();
  await button("Record verified payment").click();
  await page.getByText("Payment recorded and subscription renewed.", { exact: true }).waitFor();
  assert.equal(app.calls.renew.payment_ref, "manual:SUP-UTR-12345");

  await open("settings", "Website & Brand CMS");
  await button("Save Website Settings").click();
  await page.getByText(/content saved to database/).waitFor();
  assert.equal(app.calls.cms.brand_name, "Rakvih Software");
  await button("Accounts and two-step sign-in").click();
  await button("Revoke access").click();
  await button("Cancel").click();
  assert.equal(accessChanges, 0);
  await button("Revoke access").click();
  await page.getByRole("dialog").getByRole("button", { name: "Revoke access", exact: true }).click();
  await button("Restore access").waitFor();
  assert.equal(accessChanges, 1);
  await button("Save Changes").click();
  await button("Save settings").click();
  await button("Saved to Supabase").waitFor();

  await open("announcements", "Platform Announcements");
  await page.getByPlaceholder(/Swiggy Menu/).fill("Maintenance");
  await page.getByPlaceholder(/Write a clear update/).fill("Scheduled restart at midnight.");
  await button("Preview announcement").click();
  assert.equal(app.calls.announcement, undefined);
  await button("Publish announcement").click();
  await page.getByText("Announcement published.", { exact: true }).waitFor();
  assert.equal(app.calls.announcement.title, "Maintenance");

  await open("tickets", "Support Ticket Queue");
  await page.getByRole("button", { name: /Counter printer setup/ }).click();
  await page.getByPlaceholder("Write a reply...").fill("Please share the printer model.");
  await button("Reply").click();
  await page.getByText("Reply sent.", { exact: true }).waitFor();
  await page.getByText("Please share the printer model.", { exact: true }).waitFor();
  await page.getByRole("combobox", { name: "Filter ticket status" }).selectOption("Resolved");
  await page.getByText("No tickets match these filters.", { exact: true }).waitFor();
  await open("audit-logs", "Platform Audit Logs");
  await page.getByRole("combobox", { name: "Filter by actor" }).selectOption("Test owner");
  await page.getByText("Outlet provisioned", { exact: true }).waitFor();
  await open("reports", "Platform Reports");
  await page.getByRole("cell", { name: "manual:test-ledger" }).waitFor();
  const [download] = await Promise.all([page.waitForEvent("download"), button("Export CSV").click()]);
  assert.equal(download.suggestedFilename(), "rakvih-subscription-payments.csv");
  await page.getByRole("combobox", { name: "Billing cycle" }).selectOption("monthly");
  await page.getByText("No recorded payments match these filters.", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS Super Admin navigation, approval, outlet access, add-ons, payment, settings, account access, announcements, support, audit and reports",
  );
} finally {
  app.stop();
  await browser.close();
}
