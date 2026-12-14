import { verifiedUser, createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { validPost } from "@/lib/security";
import { getOutletAccessState } from "@/lib/subscription";

async function memberships() {
  const {
    data: { user },
  } = await verifiedUser(await createSupabaseServerClient());
  if (!user) return null;
  const db = createSupabaseAdminClient();
  const { data: p } = await db
    .from("user_profiles")
    .select("id,outlet_id")
    .eq("id", user.id)
    .eq("active", true)
    .eq("role", "owner")
    .maybeSingle();
  if (!p) return null;
  const { data } = await db.from("owner_outlets").select("outlet_id").eq("user_id", p.id);
  const { data: outlets } = await db
    .from("brand_outlets")
    .select("id,brand_name,outlet_name,status,trial_ends_at,subscription_ends_at")
    .in(
      "id",
      (data || []).map((m) => m.outlet_id),
    );
  return { db, p, outlets: outlets || [] };
}
export async function GET() {
  const ctx = await memberships();
  if (!ctx) return Response.json([], { status: 403 });
  return Response.json(
    ctx.outlets.map((o) => ({
      id: o.id,
      label: o.brand_name + " · " + o.outlet_name,
      enabled: getOutletAccessState(o).allowed,
      current: ctx.p.outlet_id === o.id,
    })),
  );
}
export async function POST(req: Request) {
  if (!validPost(req)) return new Response(null, { status: 400 });
  const ctx = await memberships(),
    { id } = await req.json();
  if (!ctx || !ctx.outlets.some((o) => o.id === id && getOutletAccessState(o).allowed))
    return new Response(null, { status: 403 });
  const { error } = await ctx.db
    .from("user_profiles")
    .update({ outlet_id: id })
    .eq("id", ctx.p.id)
    .eq("active", true)
    .eq("role", "owner")
    .select("id")
    .single();
  return Response.json({ ok: !error }, { status: error ? 409 : 200 });
}
