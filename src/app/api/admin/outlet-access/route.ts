import { canManage } from "@/lib/adminAccess";
import { validPost } from "@/lib/security";
import { createSupabaseAdminClient, createSupabaseServerClient, verifiedUser } from "@/lib/supabase/server";
export async function POST(request: Request) {
  if (!validPost(request)) return new Response(null, { status: 400 });
  const {
    data: { user },
  } = await verifiedUser(await createSupabaseServerClient());
  if (!user) return new Response(null, { status: 401 });
  const db = createSupabaseAdminClient();
  const { data } = await db
    .from("user_profiles")
    .select("role,active,admin_permissions")
    .eq("id", user.id)
    .single();
  if (!canManage(data, "outlets")) return new Response(null, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body?.id || !body.previous || !body.status) return new Response(null, { status: 400 });
  const { error } = await db.rpc("change_outlet_access", {
    outlet: body.id,
    previous: body.previous,
    next_status: body.status,
    actor_name: user.email || user.id,
  });
  return Response.json({ ok: !error }, { status: error ? 409 : 200 });
}
