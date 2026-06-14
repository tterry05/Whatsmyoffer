"use server";

import { validatePassword } from "@/lib/auth/password-policy";
import { sanitizeRedirectUrl } from "@/lib/auth/safe-redirect";
import { assertGoLiveEnabled } from "@/lib/feature-flags/guard";
import { createClient } from "@/lib/supabase/server";

export type AuthActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string };

export async function signUpWithPasswordAction(
  email: string,
  password: string,
  emailRedirectTo: string,
  captchaToken?: string
): Promise<AuthActionResult> {
  try {
    await assertGoLiveEnabled();
  } catch {
    return { ok: false, error: "Workspace sign-up is not available yet. Join the waitlist instead." };
  }

  const validation = validatePassword(password);
  if (!validation.ok) {
    return { ok: false, error: validation.message };
  }

  const redirectValidation = sanitizeRedirectUrl(emailRedirectTo);
  if (!redirectValidation.ok) {
    return { ok: false, error: redirectValidation.error };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: redirectValidation.url,
      captchaToken: captchaToken || undefined,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    message: "Success! Please check your email to confirm your account.",
  };
}

export async function updatePasswordAction(password: string): Promise<AuthActionResult> {
  const validation = validatePassword(password);
  if (!validation.ok) {
    return { ok: false, error: validation.message };
  }

  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { ok: false, error: "Your reset session has expired. Request a new link." };
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, message: "Password updated." };
}

export async function changePasswordAction(
  currentPassword: string,
  newPassword: string
): Promise<AuthActionResult> {
  if (!currentPassword.trim()) {
    return { ok: false, error: "Current password is required." };
  }

  const validation = validatePassword(newPassword);
  if (!validation.ok) {
    return { ok: false, error: validation.message };
  }

  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user?.email) {
    return { ok: false, error: "You must be signed in to change your password." };
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });

  if (signInError) {
    return { ok: false, error: "Current password is incorrect." };
  }

  return updatePasswordAction(newPassword);
}
