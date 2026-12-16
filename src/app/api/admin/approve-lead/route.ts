import { canManage } from "@/lib/adminAccess";
import { verifiedUser } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

import { provision } from "@/lib/provision";

export async function POST(request: Request) {
  try {
    const serverClient = await createSupabaseServerClient();
    const {
      data: { user },
    } = await verifiedUser(serverClient);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    const { data: caller } = await admin
      .from("user_profiles")
      .select("role, full_name, active, admin_permissions")
      .eq("id", user.id)
      .maybeSingle();

    if (!caller || !caller.active || (!canManage(caller, "sales") && !canManage(caller, "outlets"))) {
      return NextResponse.json({ error: "Forbidden: Super Admin access required." }, { status: 403 });
    }

    const body = await request.json();
    const cycle = body.cycle === "monthly" ? "monthly" : "annual";
    const paymentRef = typeof body.paymentRef === "string" ? body.paymentRef.trim() : "";

    if (!canManage(caller, body.direct === true ? "outlets" : "sales"))
      return new NextResponse(null, { status: 403 });
    if (paymentRef.length < 5) throw Error("A verified payment reference is required.");
    if (body.direct === true) {
      const email = String(body.ownerEmail || "")
          .toLowerCase()
          .trim(),
        slug = String(body.slug || "").trim(),
        ownerName = String(body.ownerName || body.brandName || "").trim(),
        phone = String(body.phone || "").trim();
      if (
        !/^[a-z0-9-]{1,80}$/.test(slug) ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        !body.brandName ||
        !body.outletName ||
        !ownerName
      )
        throw Error("Check restaurant details, owner name, and email");
      if (phone && phone.replace(/\D/g, "").length < 10)
        throw Error("Enter a valid 10-digit WhatsApp / phone number");
      const { data: taken } = await admin.from("brand_outlets").select("id").eq("slug", slug).maybeSingle();
      if (taken) throw Error("That website address is in use.");
      const id = crypto.randomUUID();
      const { error } = await admin.from("demo_leads").insert({
        id,
        email,
        name: ownerName,
        restaurant_name: body.brandName,
        phone,
        city: body.city || "India",
        outlet_count: `${body.plan} · ${cycle}`,
        outlet_type: body.outletType || "Fine Dine",
      });
      if (error) throw Error("Could not create restaurant request");
      return NextResponse.json(
        await provision(id, body.plan, {
          slug,
          branch: body.outletName,
          cycle,
          paymentRef,
          extraAddons: Array.isArray(body.addons) ? body.addons : undefined,
        }),
      );
    }

    return NextResponse.json(
      await provision(String(body.leadId), String(body.plan), {
        cycle,
        paymentRef,
      }),
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Activation failed" },
      { status: 400 },
    );
  }
}
