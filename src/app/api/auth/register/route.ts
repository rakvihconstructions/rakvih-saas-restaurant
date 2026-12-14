import { validPost, limited } from "@/lib/security";
import { provision } from "@/lib/provision";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const ALLOWED_PLANS = ["Core POS", "Growth Suite", "Enterprise"] as const;

export async function POST(request: Request) {
  try {
    if (!validPost(request) || (await limited(request, "registration", 8, 3600)))
      return NextResponse.json({ error: "Please try again later." }, { status: 429 });
    const body = await request.json();
    const brandName = String(body.brandName || body.restaurantName || "").trim();
    const city = String(body.city || "").trim();
    const outletType = String(body.outletType || "Fine Dine").trim();
    const ownerName = String(body.ownerName || body.fullName || body.name || "").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const phone = String(body.phone || "").trim();
    const rawPlan = String(body.plan || "Growth Suite").trim();
    const selectedPlan = ALLOWED_PLANS.includes(rawPlan as (typeof ALLOWED_PLANS)[number])
      ? rawPlan
      : "Growth Suite";
    const outlets = String(body.outletCount || "1 Outlet").trim();

    if (
      !brandName ||
      !ownerName ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      phone.replace(/\D/g, "").length < 10 ||
      [email, phone, ownerName, brandName, city, outlets, outletType].some((t) => t.length > 150)
    ) {
      return NextResponse.json(
        { error: "Please fill in your name, restaurant name, phone number, and work email." },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();

    const leadId = crypto.randomUUID();
    const { error: insertErr } = await admin.from("demo_leads").insert({
      id: leadId,
      name: ownerName,
      restaurant_name: brandName,
      phone,
      email,
      city: city || "India",
      outlet_count: `${selectedPlan} · ${outlets} · ${body.cycle === "monthly" ? "monthly" : "annual"}`,
      outlet_type: outletType,
      status: "New",
      created_label: "Just now",
    });

    if (insertErr) {
      return NextResponse.json({ error: "Could not save the request." }, { status: 500 });
    }

    if (process.env.AUTO_APPROVE_TRIALS === "true") {
      try {
        await provision(leadId);
      } catch {
        console.warn("Trial requires manual follow-up", leadId);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[/api/auth/register]", err);
    return NextResponse.json({ error: "Could not submit trial request." }, { status: 500 });
  }
}
