import { createSupabaseServerClient, verifiedUser } from "@/lib/supabase/server";
import { gateway } from "@/lib/payments";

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
    { name: "Supabase", status: "Connected", detail: "Profile query completed in " + latency + " ms." },
    {
      name: "Razorpay billing",
      status: gateway() ? "Configured" : "Setup required",
      detail: "Platform key and webhook configuration. Test a payment before accepting renewals.",
    },
    {
      name: "Restaurant payments",
      status: "Setup required",
      detail: "Each restaurant needs separate merchant credentials.",
    },
    ...["Swiggy and Zomato", "WhatsApp Business", "Tally"].map((name) => ({
      name,
      status: "Unavailable",
      detail: "No connector is installed.",
    })),
  ];
  try {
    const n = Object.keys(JSON.parse(process.env.RESTAURANT_GATEWAYS || "{}")).filter((k) =>
      gateway(k),
    ).length;
    if (n)
      services[2] = {
        name: "Restaurant payments",
        status: "Configured",
        detail: n + " merchant configurations. Payment delivery has to be verified separately.",
      };
  } catch {
    services[2].status = "Invalid configuration";
  }
  return Response.json(services, { headers: { "Cache-Control": "private, no-store" } });
}
