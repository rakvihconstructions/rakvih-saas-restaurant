import { NextResponse } from "next/server";
import { validPost, limited } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const ALLOWED_SUBJECTS = [
  "General Enquiry",
  "Pricing & Plans",
  "Hardware & Setup",
  "Partnership",
  "Existing Outlet Support",
  "Other",
] as const;

export async function POST(request: Request) {
  try {
    if (!validPost(request) || (await limited(request, "contact_enquiry", 10, 3600))) {
      return NextResponse.json({ error: "Please try again later." }, { status: 429 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const rawSubject = String(body.subject || "General Enquiry").trim();
    const subject = ALLOWED_SUBJECTS.includes(rawSubject as (typeof ALLOWED_SUBJECTS)[number])
      ? rawSubject
      : rawSubject.slice(0, 120) || "General Enquiry";
    const message = String(body.message || "").trim();

    if (
      !name ||
      !message ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      phone.replace(/\D/g, "").length < 10 ||
      name.length > 150 ||
      email.length > 150 ||
      phone.length > 40 ||
      message.length > 2000
    ) {
      return NextResponse.json(
        { error: "Please enter your name, a valid phone number, email address, and your message." },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();
    const id = crypto.randomUUID();

    const { error: insertErr } = await admin.from("contact_enquiries").insert({
      id,
      name,
      phone,
      email,
      subject,
      message,
      status: "New",
      admin_notes: "",
    });

    if (insertErr) {
      console.error("[/api/enquiries] insert error:", insertErr);
      return NextResponse.json(
        { error: "Could not save your enquiry right now. Please try again." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("[/api/enquiries]", err);
    return NextResponse.json({ error: "Could not submit your enquiry." }, { status: 500 });
  }
}
