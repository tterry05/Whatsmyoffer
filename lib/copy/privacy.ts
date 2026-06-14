export const PRIVACY_POLICY_PATH = "/privacy" as const;

export const PRIVACY_TRUST_BULLETS = [
  "Private to your account",
  "Never sold to employers or recruiters",
  "Delete anytime from settings",
] as const;

export const PARSE_PRIVACY_NOTICE = {
  title: "Your offer letter stays yours",
  body:
    "Pasted text is sent to our AI provider for extraction only. We do not store the raw letter — only the structured fields you review and save. Provider-side retention may apply per their terms.",
  policyHref: PRIVACY_POLICY_PATH,
  policyLabel: "Privacy policy",
} as const;

export const ENRICHMENT_DATA_NOTICE =
  "Full reports send city, state, employer name, and role context to third-party data providers (tax, cost of living, company signals). Results are cached for performance. Your compensation data is not sold or shared with employers.";

export const NEGOTIATION_PRIVACY_NOTICE =
  "Drafts are private to your account. Review before sending — generated text is decision support, not legal or HR advice.";

export const REPORT_PRIVACY_NOTICE =
  "This report is a private snapshot for your account. Figures are modeled estimates, not tax or financial advice.";

export const COMPLETION_DATA_NOTICE =
  "Finished your decision? You can permanently delete all workspaces, offers, and reports from settings.";

export const SETTINGS_DELETE_SUMMARY =
  "Permanently removes your account, workspaces, offers, reports, and Decision Pass history. Backups age out per infrastructure retention policy.";
