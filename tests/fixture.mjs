import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
export async function startTestApp(base, { admin = false, delegate = false } = {}) {
  const categories = [
    { id: "cat-starters", name: "Starters", parent_id: null, outlet_id: null, icon: "Flame" },
  ];
  const outlet = {
    id: "fixture",
    brand_name: "The Copper Spoon",
    outlet_name: "Indiranagar",
    city: "Bengaluru",
    slug: "test",
    status: "trial",
    plan: "Growth Suite",
    trial_ends_at: new Date(Date.now() + 30 * 86400000).toISOString(),
    addons: [],
    annual_fee: 18000,
    billing_cycle: "annual",
    payment_status: "due",
    renewal_date: "1 January 2027",
    gst_rate: 5,
    website_config: {},
  };
  const user = {
    id: "00000000-0000-0000-0000-000000000042",
    email: "test@example.org",
    aud: "authenticated",
    user_metadata: {},
    app_metadata: {},
  };
  const profile = {
    ...user,
    full_name: "Test owner",
    outlet_id: admin ? null : outlet.id,
    admin_permissions: delegate ? ["tickets"] : [],
    role: delegate ? "sub_admin" : admin ? "super_admin" : "owner",
    active: true,
  };
  const calls = {};
  const supportTicket = {
    id: "ticket-1",
    outlet_id: outlet.id,
    outlet_name: outlet.brand_name,
    subject: "Counter printer setup",
    status: "Open",
    priority: "High",
    category: "Hardware",
    messages: [],
  };
  const provider = createServer(async (req, res) => {
    const path = new URL(req.url, "http://127.0.0.1").pathname;
    res.setHeader("Access-Control-Allow-Origin", base);
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Authorization,apikey,prefer,content-type,x-client-info,x-supabase-api-version,content-profile,accept-profile",
    );
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, PATCH, OPTIONS");
    res.setHeader("Content-Type", "application/json");
    if (req.method === "OPTIONS") return res.end();
    const send = (x) => res.end(JSON.stringify(x));
    const read = async () => {
      let s = "";
      for await (const part of req) s += part;
      return JSON.parse(s || "{}");
    };
    if (path === "/rest/v1/rpc/change_outlet_access") {
      const payload = await read();
      if (payload.previous !== outlet.status) {
        res.statusCode = 409;
        return send({});
      }
      outlet.status = payload.next_status;
      return send(null);
    }
    if (path === "/rest/v1/site_settings") {
      if (req.method === "POST") calls.cms = await read();
      return send(calls.cms || { id: "default" });
    }
    if (path === "/rest/v1/contact_enquiries" && req.method === "POST") {
      calls.enquiry = await read();
      return send({});
    }
    if (path === "/rest/v1/coupons") {
      if (req.method === "POST") calls.coupon = await read();
      return send(calls.coupon ? [calls.coupon] : []);
    }
    if (path === "/rest/v1/orders" && req.url.includes("order_refunds"))
      return send([
        {
          id: "bill-refund",
          outlet_id: "fixture",
          created_at_ms: Date.now(),
          status: "completed",
          payment_status: "paid",
          total: 100,
          order_number: "BILL-1",
          order_items: [],
          order_refunds: [{ amount: 20 }],
          sync_revision: "a",
        },
      ]);
    if (admin && path === "/rest/v1/billing_events")
      return send([
        {
          reference: "manual:test-ledger",
          outlet_id: outlet.id,
          paid_at: "2026-12-10T10:00:00Z",
          cycle: "annual",
          amount_paise: 2124000,
        },
      ]);
    if (admin && path === "/rest/v1/support_tickets") {
      if (req.method === "PATCH") Object.assign(supportTicket, await read());
      return send([supportTicket]);
    }
    if (admin && path === "/rest/v1/audit_logs")
      return send([
        {
          id: "audit-1",
          actor: "Test owner",
          action: "Outlet provisioned",
          target: outlet.brand_name,
          timestamp_label: "15 Dec 2026",
        },
      ]);
    if (admin && path === "/rest/v1/platform_announcements" && req.method === "POST") {
      calls.announcement = await read();
      return send([calls.announcement]);
    }
    if (!admin && path === "/rest/v1/platform_announcements")
      return send([
        {
          id: "maintenance",
          title: "Kitchen maintenance notice",
          body: "Restart at midnight.",
          active: true,
          audience: "Growth Suite & Enterprise",
        },
        {
          id: "enterprise",
          title: "Enterprise private rollout",
          body: "Coming soon.",
          active: true,
          audience: "Enterprise Only",
        },
      ]);
    if (admin && path === "/rest/v1/platform_announcements")
      return send(calls.announcement ? [calls.announcement] : []);
    if (admin && path === "/rest/v1/platform_settings" && req.method === "POST") {
      calls.settings = await read();
      return send([calls.settings]);
    }
    if (path === "/rest/v1/rpc/session_verified" || path === "/rest/v1/rpc/consume_limit") return send(true);
    if (path === "/rest/v1/suppliers" && req.method === "POST") {
      calls.supplier = await read();
      return send([calls.supplier]);
    }
    if (path === "/auth/v1/recover") {
      calls.recovery = await read();
      return send({});
    }
    if (path === "/auth/v1/invite") {
      calls.invite = await read();
      return send(user);
    }
    if (path === "/rest/v1/demo_leads") {
      if (req.method === "POST") {
        calls.lead = await read();
        return send({});
      }
      return send(
        calls.lead
          ? [calls.lead]
          : admin
            ? [
                {
                  id: "lead-1",
                  name: "Pat",
                  email: "pat@example.test",
                  restaurant_name: "Test Kitchen",
                  status: "New",
                  city: "Chennai",
                  outlet_count: "Growth Suite",
                  outlet_type: "Fine Dine",
                },
              ]
            : [],
      );
    }
    if (path === "/rest/v1/rpc/activate_paid_restaurant") {
      calls.paid = await read();
      return send({ ...outlet, status: "active" });
    }
    if (path === "/rest/v1/rpc/activate_restaurant") {
      calls.activate = await read();
      return send(outlet);
    }
    if (path === "/rest/v1/rpc/record_renewal") {
      calls.renew = await read();
      return send("2027-01-01");
    }
    if (path === "/rest/v1/menu_categories") {
      if (req.method !== "POST") return send(categories);
      const group = await read();
      categories.push(group);
      return send([group]);
    }
    if (path === "/rest/v1/menu_items" && req.method === "POST") {
      calls.menu = { stock_quantity: null, ...calls.menu, ...(await read()) };
      return send([calls.menu]);
    }
    if (path === "/rest/v1/menu_items" && req.method === "PATCH" && calls.menu) {
      Object.assign(calls.menu, await read());
      return send([calls.menu]);
    }
    if (path === "/rest/v1/menu_items")
      return send([
        ...(calls.menu ? [calls.menu] : []),
        ...(calls.menu?.id === "0"
          ? []
          : [
              {
                id: "0",
                outlet_id: "fixture",
                price: 240,
                name: "Soup",
                veg_type: "veg",
                available: true,
                station: "Kitchen",
                category_id: "cat-starters",
                stock_quantity: null,
              },
            ]),
      ]);
    if (path === "/rest/v1/rpc/place_ticket") {
      calls.submit = await read();
      return send({ ...calls.submit.ticket, id: "order-42", order_number: "RK-TEST-1", token_number: 1 });
    }
    if (path === "/rest/v1/order_items") return send(calls.submit?.lines || []);
    if (path === "/auth/v1/token")
      return send({
        access_token: "fixture-session",
        refresh_token: "fixture-refresh",
        expires_in: 3600,
        token_type: "bearer",
        user,
      });
    if (path === "/auth/v1/user") return send(user);
    if (path === "/rest/v1/brand_outlets" && req.method === "PATCH") {
      let json = "";
      for await (const part of req) json += part;
      Object.assign(outlet, JSON.parse(json));
    }
    const obj =
      path === "/rest/v1/user_profiles" ? profile : path === "/rest/v1/brand_outlets" ? outlet : null;
    return send(req.headers.accept?.includes("object+json") ? obj : obj ? [obj] : []);
  });
  provider.listen(4667, "127.0.0.1");
  await once(provider, "listening");
  const cwd = process.env.TEST_BUILD || process.cwd();
  const server = spawn(
    process.execPath,
    [resolve("node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", new URL(base).port],
    {
      cwd,
      stdio: "inherit",
      env: {
        NEXT_MANUAL_SIG_HANDLE: "true",
        AUTO_APPROVE_TRIALS: "true",
        RAZORPAY_KEY_ID: "fixture",
        RAZORPAY_KEY_SECRET: "fixture",
        RAZORPAY_WEBHOOK_SECRET: "local-webhook",
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        NEXT_TELEMETRY_DISABLED: "1",
        SITE_URL: base,
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:4667",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-test",
        SUPABASE_SERVICE_ROLE_KEY: "local-test-private",
      },
    },
  );
  const stop = () => {
    server.kill();
    provider.closeAllConnections();
    provider.close();
  };
  for (let i = 0; i < 60; i++) {
    await new Promise((done) => setTimeout(done, 100));
    if (server.exitCode !== null) break;
    if (await fetch(base + "/login").catch(() => false)) return { outlet, stop, calls };
  }
  stop();
  throw Error("Test server did not start");
}
