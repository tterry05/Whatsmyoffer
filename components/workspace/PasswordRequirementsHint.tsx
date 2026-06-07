import { PASSWORD_REQUIREMENTS_SUMMARY } from "@/lib/auth/password-policy";

export function PasswordRequirementsHint() {
  return (
    <p className="text-xs text-brand-muted" id="password-requirements">
      {PASSWORD_REQUIREMENTS_SUMMARY}
    </p>
  );
}
