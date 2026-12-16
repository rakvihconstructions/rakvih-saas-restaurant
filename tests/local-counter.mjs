import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { startCounter } from "../local-counter/server.mjs";
const folder = mkdtempSync(join(tmpdir(), "counter-test-"));
let app = startCounter({
  directory: folder,
  outlet: "local-outlet",
  password: "local-test-password",
  port: 0,
});
await once(app.server, "listening");
const base = "http://127.0.0.1:" + app.server.address().port;
let cookie = "";
async function api(path, data) {
  const res = await fetch(base + path, {
    method: data ? "POST" : "GET",
    headers: { "Content-Type": "application/json",Connection:"close", cookie, origin: base },
    body: data ? JSON.stringify(data) : undefined,
  });
  const c = res.headers.get("set-cookie");
  if (c) cookie = c.split(";")[0];
  return res;
}
try {
  assert.equal((await api("/state")).status, 401);
  assert.ok((await api("/login", { id: "manager", password: "local-test-password" })).ok);
  assert.ok(
    (
      await api("/catalog", {
        outlet: { id: "local-outlet", gstRate: 5 },
        menuItems: [
          {
            id: "dish",
            outletId: "local-outlet",
            name: "Soup",
            price: 100,
            available: true,
            stockQuantity: 4,
            vegType: "veg",
            station: "Kitchen",
          },
        ],
        tables: [{ id: "table", outletId: "local-outlet", number: "T1" }],
      })
    ).ok,
  );
  const req = {
    requestId: crypto.randomUUID(),
    type: "dine-in",
    tableId: "table",
    items: [{ menuItemId: "dish", quantity: 2 }],
  };
  const t = await (await api("/order", req)).json();
  assert.equal(t.total, 210);
  const remaining = async () => (await (await api("/state")).json()).catalog.menuItems[0].stockQuantity;
  assert.equal(await remaining(),2);
  const extra = {...req, type:"takeaway", tableId:undefined, requestId:crypto.randomUUID()};
  const second = await (await api("/order",extra)).json();
  assert.equal(await remaining(),0);
  assert.equal((await api("/order",{...extra,requestId:crypto.randomUUID()})).status,400);
  assert.ok((await api("/status",{id:second.id,action:"cancel"})).ok);
  assert.equal(await remaining(),2);
  assert.equal((await api("/status",{id:second.id,action:"cancel"})).status,400);
  assert.equal((await (await api("/order", req)).json()).id, t.id);
  assert.equal((await api("/order", { ...req, requestId: crypto.randomUUID() })).status, 400);
  assert.ok(
    (await api("/users", { id: "chef", role: "chef", name: "Chef", password: "chef-test-password" })).ok,
  );
  const managerCookie = cookie;
  await api("/login", { id: "chef", password: "chef-test-password" });
  assert.equal((await api("/status", { id: t.id, action: "settle", mode: "Cash" })).status, 400);
  for (const kotStatus of ["preparing", "ready", "bumped"])
    assert.ok((await api("/status", { id: t.id, kotStatus })).ok);
  cookie = managerCookie;
  assert.ok((await api("/status", { id: t.id, action: "settle", mode: "Cash" })).ok);
  assert.equal((await api("/status", { id: t.id, action: "settle", mode: "Cash" })).status, 400);
  assert.equal((await (await api("/export", {})).json()).length, 1);
  assert.equal(
    (
      await api("/ack", {
        id: t.id,
        receipt: { id: "cloud-1", outletId: "wrong", total: 210, paymentStatus: "paid" },
      })
    ).status,
    400,
  );
  assert.ok(
    (
      await api("/ack", {
        id: t.id,
        receipt: { id: "cloud-1", outletId: "local-outlet", total: 210, paymentStatus: "paid" },
      })
    ).ok,
  );
  assert.equal((await (await api("/export", {})).json()).length, 0);
  if (process.env.COUNTER_BROWSER === "1") {
    const { chromium } = await import("@playwright/test");
    const browser = await chromium.launch({ channel: "chrome", headless: true });
    try {
      const page = await browser.newPage();
      await page.goto(base);
      await page.locator('input[name="id"]').fill("manager");
      await page.locator('input[name="password"]').fill("local-test-password");
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.getByRole("button", { name: /Soup/ }).click();
      await page.getByRole("button", { name: "Save order", exact: true }).click();
      await page.getByRole("button", { name: "Record payment" }).waitFor();
      assert.equal((await (await api("/state")).json()).orders.length, 2);
    } finally {
      await browser.close();
    }
    console.log("PASS local counter browser sign-in and order entry");
  }
  await app.close();
  app=startCounter({directory:folder,outlet:"local-outlet",port:Number(new URL(base).port)});
  await once(app.server,"listening");
  const recovered=await (await api("/state")).json();
  assert.equal(recovered.orders.filter(o=>o.synced).length,1);
  assert.equal(recovered.catalog.menuItems[0].name,"Soup");
  console.log("PASS local counter persistence after restart");
  console.log(
    "PASS local counter authentication, pricing, roles, duplicate orders, table conflicts, KDS, settlement and sync acknowledgment",
  );
} finally {
  await app.close();
  rmSync(folder, { recursive: true, force: true });
}
