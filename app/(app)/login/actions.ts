"use server";

import { validatePassword } from "@/lib/auth/password-policy";
import { createClient } from "@/lib/supabase/server";

export type AuthActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string };

export async function signUpWithPasswordAction(
  email: string,
  password: string,
  emailRedirectTo: string
): Promise<AuthActionResult> {
  const validation = validatePassword(password);
  if (!validation.ok) {
    return { ok: false, error: validation.message };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo },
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
