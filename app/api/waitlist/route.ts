import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: { email?: string };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();

  if (!email || !emailPattern.test(email)) {
    return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
  }

  try {
    const supabase = createAdminClient();

    const { error } = await supabase.from("waitlist_signups").insert({
      email,
      source: "landing",
    });

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ ok: true });
      }

      console.error("[waitlist] insert failed", error.message);
      return NextResponse.json({ error: "Unable to join the waitlist right now." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[waitlist] unexpected error", error);
    return NextResponse.json({ error: "Waitlist is not configured yet." }, { status: 503 });
  }
}
