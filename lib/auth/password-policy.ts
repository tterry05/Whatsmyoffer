/** Matches Supabase Auth allowed symbol set for password strength rules. */
const PASSWORD_SYMBOL_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/;

export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_REQUIREMENTS_SUMMARY =
  "At least 8 characters with 1 uppercase letter, 1 lowercase letter, and 1 symbol.";

export type PasswordValidationResult =
  | { ok: true }
  | { ok: false; message: string };

export function validatePassword(password: string): PasswordValidationResult {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    };
  }

  if (!/[A-Z]/.test(password)) {
    return { ok: false, message: "Password must include at least one uppercase letter." };
  }

  if (!/[a-z]/.test(password)) {
    return { ok: false, message: "Password must include at least one lowercase letter." };
  }

  if (!PASSWORD_SYMBOL_REGEX.test(password)) {
    return {
      ok: false,
      message:
        "Password must include at least one symbol (for example ! @ # $ % ^ & *).",
    };
  }

  return { ok: true };
}
