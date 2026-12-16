import { createSupabaseServerClient, verifiedUser } from "@/lib/supabase/server";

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
  const services = [{name:"Supabase",status:"Connected",detail:"Database profile query completed in "+latency+" ms."}];
  return Response.json(services, { headers: { "Cache-Control": "private, no-store" } });
}
