// Read-only deployment preflight. Receives credentials from the environment, never prints them.
const { NEXT_PUBLIC_SUPABASE_URL: base, SUPABASE_SERVICE_ROLE_KEY: key } =
  process.env;
if (!base || !key || !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(base))
  throw Error("Provide the Supabase project URL and server credentials.");
const headers = {
  apikey: key,
  ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}),
};
const tests = {
  user_profiles: "id,role,admin_title,admin_permissions,active",
  brand_outlets: "id,website_config,plan,subscription_ends_at,trial_ends_at",
  contact_enquiries: "status,admin_notes",
  site_settings: "hero_slides,home_content",
  menu_items: "stock_quantity",
  menu_categories: "parent_id,outlet_id",
  orders: "id,order_items(id),order_refunds(amount)",
  coupons: "min_order,max_uses,expires_at",
  staff_members: "auth_user_id",
  stock_movements: "quantity,source",
  billing_events: "reference,paid_at,amount_paise",
  support_tickets: "messages,status,category",
};
let failed = false;
for (const [table, fields] of Object.entries(tests)) {
  const response = await fetch(
    new URL(
      "/rest/v1/" + table + "?limit=1&select=" + encodeURIComponent(fields),
      base,
    ),
    {
      method: "HEAD",
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    },
  );
  console.log(response.ok ? "PASS" : "CHECK", table, response.status);
  if (!response.ok) failed = true;
}
const revision = await fetch(
  new URL("/rest/v1/orders?select=sync_revision&limit=1", base),
  {
    method: "HEAD",
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  },
);
console.log(
  revision.ok ? "PASS" : "CHECK",
  "orders.sync_revision",
  revision.status,
);
if (!revision.ok) failed = true;
const bucket = await fetch(new URL("/storage/v1/bucket/menu-photos", base), {
  headers,
  redirect: "error",
  signal: AbortSignal.timeout(15000),
});
const ready = bucket.ok && (await bucket.json()).public === true;
console.log(
  ready ? "PASS" : "CHECK",
  "menu-photos public bucket",
  bucket.status,
);
if (!ready || failed) process.exitCode = 1;
