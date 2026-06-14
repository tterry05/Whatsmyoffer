import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { logger } from "@/lib/logging/logger";
import { sanitizeRedirectPath } from "@/lib/auth/safe-redirect";
import { EARLY_ACCESS_HREF } from "@/lib/feature-flags/constants";
import { isGoLiveEnabled } from "@/lib/feature-flags/read";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeRedirectPath(searchParams.get("next"));

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      logger.error("auth_callback_exchange_failed", { error, next });
    } else {
      const goLive = await isGoLiveEnabled();
      const destination = goLive ? next : EARLY_ACCESS_HREF;
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${destination}`);
      }
      if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${destination}`);
      }
      return NextResponse.redirect(`${origin}${destination}`);
    }
  } else {
    logger.warn("auth_callback_code_missing", { next, origin });
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
