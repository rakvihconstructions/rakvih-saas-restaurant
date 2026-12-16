import { siteOrigin } from "@/lib/siteOrigin";
import { createSupabaseAdminClient, createSupabaseServerClient, verifiedUser } from "@/lib/supabase/server";

export async function GET() {
  const db = await createSupabaseServerClient();
  const {
    data: { user },
  } = await verifiedUser(db);
  if (!user) return new Response(null, { status: 401 });
  const start = performance.now();
  const { data } = await db.from("user_profiles").select("role,active").eq("id", user.id).single();
  if (!data?.active || data.role !== "super_admin") return new Response(null, { status: 403 });
  const latency = Math.round(performance.now() - start);
  const services = [
    {
      name: "Supabase",
      status: "Connected",
      detail: "Database profile query completed in " + latency + " ms.",
    },
  ];
  const admin = createSupabaseAdminClient();
  const tables = [
    "brand_outlets",
    "site_settings",
    "contact_enquiries",
    "billing_events",
    "menu_items",
    "orders",
    "order_refunds",
    "support_tickets",
  ];
  const checks = await Promise.all(
    tables.map(async (table) => {
      const { error } = await admin
        .from(table)
        .select(table === "orders" ? "sync_revision" : "*", { head: true })
        .limit(1);
      return error ? table : null;
    }),
  );
  const missing = checks.filter(Boolean);
  const { data: bucket, error: storageError } = await admin.storage.getBucket("menu-photos");
  services.push(
    {
      name: "Panel tables",
      status: missing.length ? "Check migration" : "Connected",
      detail: missing.length ? missing.join(", ") : "All eight read checks passed.",
    },
    {
      name: "Account setup links",
      status: siteOrigin() ? "Configured" : "Missing",
      detail: siteOrigin() || "Set SITE_URL to the deployment origin.",
    },
    {
      name: "Menu photos",
      status: !storageError && bucket?.public ? "Configured" : "Check bucket",
      detail: "menu-photos must exist and allow public display.",
    },
    {
      name: "Email and live updates",
      status: "Manual check",
      detail: "Confirm invitation delivery and cross-device updates in staging.",
    },
  );
  return Response.json(services, { headers: { "Cache-Control": "private, no-store" } });
}
