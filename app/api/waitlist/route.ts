import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/security/rate-limit";
import { logger } from "@/lib/logging/logger";

const bodySchema = z.object({
  email: z.string().trim().email().max(320),
  source: z.string().trim().min(1).max(64).optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`waitlist:${ip}`, 10, 10 * 60 * 1000);
  if (!rl.ok) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const source = parsed.data.source ?? "early-access";

  const admin = createAdminClient();
  const { error } = await admin.from("waitlist_signups").insert({ email, source });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({
        message: "You're already on the list. We'll be in touch when we launch.",
      });
    }

    logger.error("waitlist_signup_failed", { error: error.message, source });
    return NextResponse.json({ error: "Could not join the waitlist. Please try again." }, { status: 500 });
  }

  return NextResponse.json({
    message: "You're on the list. We'll email you when we launch.",
  });
}
