import { env } from "@/lib/env";

export const DEFAULT_REDIRECT_PATH = "/workspace";

const DEV_HOSTS = new Set(["localhost:3000", "127.0.0.1:3000"]);

function getAllowedRedirectHosts(): Set<string> {
  const hosts = new Set<string>();
  try {
    hosts.add(new URL(env.NEXT_PUBLIC_SITE_URL).host);
  } catch {
    hosts.add("whatsmyoffer.app");
  }
  if (process.env.NODE_ENV === "development") {
    for (const host of DEV_HOSTS) hosts.add(host);
  }
  return hosts;
}

/** Allow only same-site relative paths. Rejects protocol-relative, backslash, and userinfo tricks. */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = DEFAULT_REDIRECT_PATH
): string {
  const candidate = raw?.trim();
  if (!candidate) return fallback;

  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\") ||
    candidate.includes("@")
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, "https://redirect-validator.invalid");
    if (parsed.origin !== "https://redirect-validator.invalid") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export type RedirectUrlResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

/** Validate full URLs passed to Supabase (emailRedirectTo, OAuth redirectTo). */
export function sanitizeRedirectUrl(raw: string): RedirectUrlResult {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { ok: false, error: "Invalid redirect URL" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Invalid redirect URL" };
  }

  const allowedHosts = getAllowedRedirectHosts();
  if (!allowedHosts.has(parsed.host)) {
    return { ok: false, error: "Invalid redirect URL" };
  }

  const next = parsed.searchParams.get("next");
  if (next !== null) {
    const safeNext = sanitizeRedirectPath(next);
    parsed.searchParams.set("next", safeNext);
  }

  return { ok: true, url: parsed.toString() };
}

export function buildAuthCallbackUrl(nextPath: string): string {
  const site = env.NEXT_PUBLIC_SITE_URL;
  const safeNext = sanitizeRedirectPath(nextPath);
  const url = new URL("/auth/callback", site);
  url.searchParams.set("next", safeNext);
  return url.toString();
}
