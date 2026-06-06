import { parseOfferEphemeral } from "@/lib/ai/provider";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { text?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = body.text?.trim();
  if (!text) {
    return NextResponse.json({ error: "Offer text is required" }, { status: 400 });
  }

  const { parsed, metadata } = await parseOfferEphemeral({
    text,
    modelRoute: "flash_lite",
  });

  return NextResponse.json({
    parsed,
    metadata,
  });
}
