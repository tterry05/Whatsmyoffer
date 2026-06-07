import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { logger } from "@/lib/logging/logger";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") ?? "/workspace";
  const origin = requestUrl.origin;

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      logger.error("auth_callback_exchange_failed", { error, next });
    } else {
      const safeNext = next.startsWith("/") ? next : "/workspace";
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  } else {
    logger.warn("auth_callback_code_missing", { next, origin });
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
