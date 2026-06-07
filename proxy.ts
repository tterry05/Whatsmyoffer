import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/url";
import { logger } from "@/lib/logging/logger";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();

  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Get current user session
  let user = null;
  try {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    user = authUser;
  } catch {
    // Treat as unauthenticated if auth fetch fails
  }

  const pathname = request.nextUrl.pathname;

  // Paths requiring authentication
  const isProtectedRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/workspace") ||
    pathname.startsWith("/report") ||
    pathname.startsWith("/settings");

  // Paths for login / password recovery (reset-password keeps session from email link)
  const isLoginEntryRoute =
    pathname === "/login" || pathname === "/login/forgot-password";

  const isResetPasswordRoute = pathname === "/login/reset-password";

  const redirectCountStr = request.cookies.get("auth_redirect_count")?.value;
  let redirectCount = redirectCountStr ? parseInt(redirectCountStr, 10) : 0;
  if (isNaN(redirectCount)) {
    redirectCount = 0;
  }

  if (!user && isProtectedRoute) {
    // Redirect to login with ?next={pathname}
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

    const redirectResponse = NextResponse.redirect(redirectUrl);
    redirectResponse.cookies.set("auth_redirect_count", String(redirectCount), {
      maxAge: 10,
    });
    return redirectResponse;
  }

  if (user && isLoginEntryRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = request.nextUrl.searchParams.get("next") || "/workspace";
    redirectUrl.searchParams.delete("next");
    
    redirectCount++;
    if (redirectCount > 5) {
      logger.warn("auth_redirect_loop_detected", {
        count: redirectCount,
        pathname,
        target: redirectUrl.pathname,
      });
    }

    const redirectResponse = NextResponse.redirect(redirectUrl);
    redirectResponse.cookies.set("auth_redirect_count", String(redirectCount), {
      maxAge: 10,
    });
    return redirectResponse;
  }

  if (user && isProtectedRoute) {
    response.cookies.delete("auth_redirect_count");
  }

  if (user && isResetPasswordRoute) {
    return response;
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/workspace/:path*",
    "/report/:path*",
    "/settings",
    "/login",
    "/login/:path*",
  ],
};
