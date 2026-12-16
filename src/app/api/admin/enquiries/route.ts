import { canManage } from "@/lib/adminAccess";
import { NextResponse } from "next/server";
import { validPost } from "@/lib/security";
import { createSupabaseAdminClient, createSupabaseServerClient, verifiedUser } from "@/lib/supabase/server";

const ALLOWED_STATUSES = ["New", "Contacted", "Resolved"] as const;

async function requireSuperAdmin() {
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  const { data: callerAuth } = await verifiedUser(supabase);
  if (!callerAuth?.user) return null;
  const { data: callerProfile } = await admin
    .from("user_profiles")
    .select("id, role, active, admin_permissions")
    .eq("id", callerAuth.user.id)
    .maybeSingle();
  if (!callerProfile?.active || !canManage(callerProfile, "enquiries")) return null;
  return { admin, callerId: callerProfile.id };
}

export async function GET() {
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const pages = await readEnquiryPages(ctx.admin);
  if (!pages) return NextResponse.json({ error: "Unable to load enquiries." }, { status: 503 });
  const data = pages;
  return NextResponse.json({
    enquiries: data.map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      subject: row.subject,
      message: row.message,
      status: row.status,
      adminNotes: row.admin_notes || "",
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
  });
}
async function readEnquiryPages(admin: ReturnType<typeof createSupabaseAdminClient>) {
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await admin
      .from("contact_enquiries")
      .select("id, name, phone, email, subject, message, status, admin_notes, created_at, updated_at")
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + 499);
    if (error) return null;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export async function PATCH(request: Request) {
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!validPost(request)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  if (!id) return NextResponse.json({ error: "Missing enquiry ID" }, { status: 400 });

  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof body.status === "string") {
    if (!ALLOWED_STATUSES.includes(body.status as (typeof ALLOWED_STATUSES)[number])) {
      return NextResponse.json({ error: "Invalid status value" }, { status: 400 });
    }
    patch.status = body.status;
  }

  if (typeof body.adminNotes === "string") {
    patch.admin_notes = body.adminNotes.trim().slice(0, 2000);
  }

  const { data, error } = await ctx.admin
    .from("contact_enquiries")
    .update(patch)
    .eq("id", id)
    .select("id, status, admin_notes, updated_at")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });

  return NextResponse.json({ ok: true, enquiry: data });
}
