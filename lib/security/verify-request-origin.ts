import { env } from "@/lib/env";

const LOCAL_DEV_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  try {
    origins.add(new URL(env.NEXT_PUBLIC_SITE_URL).origin);
  } catch {
    origins.add("https://whatsmyoffer.app");
  }
  if (process.env.NODE_ENV === "development") {
    for (const origin of LOCAL_DEV_ORIGINS) origins.add(origin);
  }
  if (process.env.NODE_ENV === "test" || process.env.VITEST === "true") {
    for (const origin of LOCAL_DEV_ORIGINS) origins.add(origin);
    origins.add("http://localhost");
    origins.add("http://127.0.0.1");
  }
  return origins;
}

/**
 * CSRF defense for cookie-authenticated API routes.
 * Requires application/json and a matching Origin or Referer.
 */
export function verifySameOriginRequest(request: Request): boolean {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return false;
  }

  const allowed = getAllowedOrigins();

  const origin = request.headers.get("origin");
  if (origin) {
    return allowed.has(origin);
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return allowed.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return false;
}

export function csrfForbiddenResponse() {
  return Response.json({ error: "Forbidden" }, { status: 403 });
}
