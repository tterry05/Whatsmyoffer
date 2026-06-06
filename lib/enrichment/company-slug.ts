import companyAliases from "@/lib/enrichment/company-aliases.json";
import { createAdminClient } from "@/lib/supabase/admin";

export interface CompanyEntity {
  slug: string;
  displayName: string;
  glassdoorEmployerId: string | null;
  blindCompanyId: string | null;
  levelsCompanySlug: string | null;
  resolutionSource: string | null;
}

export function normalizeCompanySlug(companyName: string): string {
  return companyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function resolveAliasSlug(companyName: string): string {
  const slug = normalizeCompanySlug(companyName);
  const aliases = companyAliases as Record<string, string[]>;

  for (const [canonical, variants] of Object.entries(aliases)) {
    if (slug === canonical) {
      return canonical;
    }
    for (const variant of variants) {
      if (slug === normalizeCompanySlug(variant)) {
        return canonical;
      }
    }
  }

  return slug;
}

export async function resolveCompanyEntity(
  companyName: string
): Promise<CompanyEntity> {
  const slug = resolveAliasSlug(companyName);
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("company_entities")
    .select(
      "slug, display_name, glassdoor_employer_id, blind_company_id, levels_company_slug, resolution_source"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to resolve company entity: ${error.message}`);
  }

  if (data) {
    return {
      slug: data.slug,
      displayName: data.display_name,
      glassdoorEmployerId: data.glassdoor_employer_id,
      blindCompanyId: data.blind_company_id,
      levelsCompanySlug: data.levels_company_slug,
      resolutionSource: data.resolution_source,
    };
  }

  return {
    slug,
    displayName: companyName,
    glassdoorEmployerId: null,
    blindCompanyId: null,
    levelsCompanySlug: null,
    resolutionSource: null,
  };
}

export async function upsertCompanyEntity(input: {
  slug: string;
  displayName: string;
  glassdoorEmployerId?: string | null;
  blindCompanyId?: string | null;
  levelsCompanySlug?: string | null;
  resolutionSource: string;
}): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("company_entities").upsert(
    {
      slug: input.slug,
      display_name: input.displayName,
      glassdoor_employer_id: input.glassdoorEmployerId ?? null,
      blind_company_id: input.blindCompanyId ?? null,
      levels_company_slug: input.levelsCompanySlug ?? null,
      resolution_source: input.resolutionSource,
      resolved_at: new Date().toISOString(),
    },
    { onConflict: "slug" }
  );

  if (error) {
    throw new Error(`Failed to upsert company entity: ${error.message}`);
  }
}
