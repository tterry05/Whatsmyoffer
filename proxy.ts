import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  redirectWithSessionCookies,
  updateSession,
} from "@/lib/supabase/proxy";
import { EARLY_ACCESS_HREF } from "@/lib/feature-flags/constants";
import { isGoLiveEnabledEdge } from "@/lib/feature-flags/read";
import { logger } from "@/lib/logging/logger";
import { sanitizeRedirectPath } from "@/lib/auth/safe-redirect";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function proxy(request: NextRequest) {
  const { response: sessionResponse, isAuthenticated } =
    await updateSession(request);

  const pathname = request.nextUrl.pathname;

  // OAuth/email PKCE callback — exchange happens in app/auth/callback/route.ts
  if (pathname.startsWith("/auth")) {
    return sessionResponse;
  }

  const isProtectedRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/workspace") ||
    pathname.startsWith("/report") ||
    pathname.startsWith("/settings");

  const isLoginEntryRoute =
    pathname === "/login" || pathname === "/login/forgot-password";

  const isResetPasswordRoute = pathname === "/login/reset-password";

  const goLive = await isGoLiveEnabledEdge();

  if (!goLive) {
    const isGatedApiRoute =
      pathname.startsWith("/api/reports") ||
      pathname.startsWith("/api/parse-offer") ||
      pathname.startsWith("/api/stripe/checkout") ||
      pathname.startsWith("/api/negotiation") ||
      pathname.startsWith("/api/exports") ||
      pathname.startsWith("/api/account");

    if (isGatedApiRoute) {
      return NextResponse.json(
        { error: "Workspace access is not available yet." },
        { status: 503 }
      );
    }

    if (isProtectedRoute || isLoginEntryRoute) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = EARLY_ACCESS_HREF;
      redirectUrl.search = "";
      return redirectWithSessionCookies(redirectUrl, sessionResponse);
    }
  }

  if (isLoginEntryRoute) {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`login:${ip}`, 30, 5 * 60 * 1000);
    if (!rl.ok) {
      return new NextResponse("Too many requests", {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSec) },
      });
    }
  }

  if (isAuthenticated && pathname === "/") {
    if (goLive) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/workspace";
      redirectUrl.search = "";
      return redirectWithSessionCookies(redirectUrl, sessionResponse);
    }
  }

  const redirectCountStr = request.cookies.get("auth_redirect_count")?.value;
  let redirectCount = redirectCountStr ? parseInt(redirectCountStr, 10) : 0;
  if (isNaN(redirectCount)) {
    redirectCount = 0;
  }

  if (!isAuthenticated && isProtectedRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("next", pathname);

    redirectCount++;
    if (redirectCount > 5) {
      logger.warn("auth_redirect_loop_detected", {
        count: redirectCount,
        pathname,
        target: "/login",
      });
    }

    const redirectResponse = redirectWithSessionCookies(
      redirectUrl,
      sessionResponse
    );
    redirectResponse.cookies.set("auth_redirect_count", String(redirectCount), {
      maxAge: 10,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
    return redirectResponse;
  }

  if (isAuthenticated && isLoginEntryRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = sanitizeRedirectPath(
      request.nextUrl.searchParams.get("next")
    );
    redirectUrl.searchParams.delete("next");

    redirectCount++;
    if (redirectCount > 5) {
      logger.warn("auth_redirect_loop_detected", {
        count: redirectCount,
        pathname,
        target: redirectUrl.pathname,
      });
    }

    const redirectResponse = redirectWithSessionCookies(
      redirectUrl,
      sessionResponse
    );
    redirectResponse.cookies.set("auth_redirect_count", String(redirectCount), {
      maxAge: 10,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
    return redirectResponse;
  }

  if (isAuthenticated && isProtectedRoute) {
    sessionResponse.cookies.delete("auth_redirect_count");
  }

  if (isAuthenticated && isResetPasswordRoute) {
    return sessionResponse;
  }

  return sessionResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
