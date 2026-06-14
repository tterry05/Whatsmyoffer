import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronRight, Scale, ShieldAlert, ThumbsDown, ThumbsUp } from "@/components/seo/SeoIcons";

import { comparisons, cities } from "@/lib/content/comparisons";
import { pageMetadata, safeJsonLd } from "@/lib/seo";
import { ContentHeader } from "@/components/seo/ContentHeader";
import { ContentFooter } from "@/components/seo/ContentFooter";

type Props = {
  params: Promise<{ slug: string }>;
};

// Generate Static Params for SSG
export async function generateStaticParams() {
  return comparisons.map((comp) => ({
    slug: comp.slug,
  }));
}

// Generate Metadata for dynamic routes
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const comp = comparisons.find((c) => c.slug === slug);

  if (!comp) {
    return {};
  }

  return {
    ...pageMetadata({
      title: comp.metaTitle,
      description: comp.metaDescription,
      path: `/compare/${comp.slug}`,
    }),
    keywords: comp.keywords,
  };
}

export default async function ComparisonPage({ params }: Props) {
  const { slug } = await params;
  const comp = comparisons.find((c) => c.slug === slug);

  if (!comp) {
    notFound();
  }

  const cityAData = cities[comp.cityA];
  const cityBData = cities[comp.cityB];

  // Related comparisons list
  const relatedComparisons = comparisons.filter((c) => c.slug !== comp.slug);

  // Build JSON-LD schemas
  const siteUrl = "https://whatsmyoffer.app";
  const breadcrumbListJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": siteUrl,
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Compare",
        "item": `${siteUrl}/compare`,
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": `${cityAData.name} vs. ${cityBData.name}`,
        "item": `${siteUrl}/compare/${comp.slug}`,
      },
    ],
  };

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": comp.title,
    "description": comp.metaDescription,
    "image": `${siteUrl}/icon`,
    "datePublished": `${comp.lastUpdated}T08:00:00+00:00`,
    "dateModified": `${comp.lastUpdated}T08:00:00+00:00`,
    "author": {
      "@type": "Organization",
      "name": "What's My Offer Team",
      "url": siteUrl,
    },
    "publisher": {
      "@type": "Organization",
      "name": "What's My Offer",
      "logo": {
        "@type": "ImageObject",
        "url": `${siteUrl}/icon`,
      },
    },
  };

  // Format currency helper
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbListJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(articleJsonLd) }}
      />

      <div className="min-h-screen flex flex-col bg-brand-ink">
        <ContentHeader />

        <main className="flex-grow mx-auto w-full max-w-7xl px-6 py-8 lg:px-8">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 text-[10px] text-white/40 mb-8">
            <Link href="/" className="transition-colors hover:text-brand-gold">Home</Link>
            <ChevronRight className="size-3 text-white/20" />
            <Link href="/compare" className="transition-colors hover:text-brand-gold">Compare</Link>
            <ChevronRight className="size-3 text-white/20" />
            <span className="text-white/60 truncate">{cityAData.name} vs. {cityBData.name}</span>
          </nav>

          {/* H1 Title */}
          <header className="mb-8 border-b border-white/8 pb-8">
            <div className="flex items-center gap-2 text-xs text-brand-gold mb-3 font-semibold uppercase tracking-wider">
              <Scale className="size-4" />
              Head-to-Head Relocation Math
            </div>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl tracking-tight text-brand-text leading-tight mb-4">
              {comp.title}
            </h1>
            <p className="text-xs text-white/40 font-sans">
              Last updated: {comp.lastUpdated} | Modeled comparison analysis
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Main Content Area (8 cols) */}
            <div className="lg:col-span-8 space-y-8">
              {/* TL;DR Box */}
              <div className="border border-brand-teal/20 bg-brand-teal/5 rounded-xl p-5 sm:p-6 soft-glow">
                <h3 className="font-display text-sm font-bold text-brand-teal uppercase tracking-wider mb-2">
                  Matchup Summary (TL;DR)
                </h3>
                <p className="text-xs sm:text-sm text-brand-text leading-relaxed font-sans">
                  {comp.tldr}
                </p>
              </div>

              {/* Comparative Math Table */}
              <section className="scroll-mt-20">
                <h2 className="font-display text-lg sm:text-xl tracking-tight text-brand-text mb-4">
                  Adjusted Value Breakdown: {formatCurrency(comp.mathExample.income)} Baseline
                </h2>
                <p className="text-xs text-brand-muted mb-4 leading-relaxed font-sans">
                  Below is a comparison modeling the take-home purchasing power differences on a standard {formatCurrency(comp.mathExample.income)} package. This models progressive state taxes, local rent drags, and local indices.
                </p>

                <div className="overflow-x-auto border border-white/8 rounded-xl bg-[#0a0c10]/40">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-white/8 bg-white/4">
                        <th className="p-4">Comparison Matrix</th>
                        <th className="p-4 text-brand-rose">{cityAData.name}, {cityAData.state}</th>
                        <th className="p-4 text-brand-teal">{cityBData.name}, {cityBData.state}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-white/4">
                        <td className="p-4 font-semibold">Gross Income</td>
                        <td className="p-4">{formatCurrency(comp.mathExample.income)}</td>
                        <td className="p-4">{formatCurrency(comp.mathExample.income)}</td>
                      </tr>
                      <tr className="border-b border-white/4 bg-white/1">
                        <td className="p-4 font-semibold">State Tax Drag (Modeled)</td>
                        <td className="p-4 text-brand-rose">-{formatCurrency(comp.mathExample.taxA)}</td>
                        <td className="p-4 text-brand-teal">-{formatCurrency(comp.mathExample.taxB)}</td>
                      </tr>
                      <tr className="border-b border-white/4">
                        <td className="p-4 font-semibold">Cost of Living Index</td>
                        <td className="p-4">{cityAData.colIndex} (Average = 100)</td>
                        <td className="p-4">{cityBData.colIndex} (Average = 100)</td>
                      </tr>
                      <tr className="border-b border-white/4 bg-white/1">
                        <td className="p-4 font-semibold">Local Purchasing Drag</td>
                        <td className="p-4 text-brand-rose">-{formatCurrency(comp.mathExample.colA)}</td>
                        <td className="p-4 text-brand-teal">-{formatCurrency(comp.mathExample.colB)}</td>
                      </tr>
                      <tr className="bg-brand-gold/10 font-bold border-b border-white/8">
                        <td className="p-4 text-brand-gold">Adjusted Value</td>
                        <td className="p-4 text-brand-rose">{formatCurrency(comp.mathExample.adjustedA)}</td>
                        <td className="p-4 text-brand-teal">{formatCurrency(comp.mathExample.adjustedB)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Narrative Analysis */}
              <section className="scroll-mt-20">
                <h2 className="font-display text-lg sm:text-xl tracking-tight text-brand-text mb-4 border-b border-white/5 pb-2">
                  Matchup Analysis & Purchasing Power Narrative
                </h2>
                <p className="text-xs sm:text-sm text-brand-muted leading-relaxed font-sans">
                  {comp.narrative}
                </p>
              </section>

              {/* City Pros & Cons Side-by-Side */}
              <section className="grid gap-6 md:grid-cols-2">
                {/* City A Pros/Cons */}
                <div className="border border-white/5 bg-[#0a0c10]/20 rounded-xl p-5">
                  <h3 className="font-display text-sm font-semibold text-brand-rose mb-4 flex items-center gap-1.5">
                    Living in {cityAData.name}
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-[10px] uppercase font-bold tracking-wider text-brand-teal mb-2 flex items-center gap-1">
                        <ThumbsUp className="size-3" /> Advantages
                      </h4>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-brand-muted font-sans">
                        {cityAData.pros.map((pro, i) => <li key={i}>{pro}</li>)}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-[10px] uppercase font-bold tracking-wider text-brand-rose mb-2 flex items-center gap-1">
                        <ThumbsDown className="size-3" /> Drawbacks
                      </h4>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-brand-muted font-sans">
                        {cityAData.cons.map((con, i) => <li key={i}>{con}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* City B Pros/Cons */}
                <div className="border border-white/5 bg-[#0a0c10]/20 rounded-xl p-5">
                  <h3 className="font-display text-sm font-semibold text-brand-teal mb-4 flex items-center gap-1.5">
                    Living in {cityBData.name}
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <h4 className="text-[10px] uppercase font-bold tracking-wider text-brand-teal mb-2 flex items-center gap-1">
                        <ThumbsUp className="size-3" /> Advantages
                      </h4>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-brand-muted font-sans">
                        {cityBData.pros.map((pro, i) => <li key={i}>{pro}</li>)}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-[10px] uppercase font-bold tracking-wider text-brand-rose mb-2 flex items-center gap-1">
                        <ThumbsDown className="size-3" /> Drawbacks
                      </h4>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-brand-muted font-sans">
                        {cityBData.cons.map((con, i) => <li key={i}>{con}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              </section>

              {/* Legal Disclaimer */}
              <div className="border-t border-white/6 pt-6 text-[10px] text-white/20 italic font-sans leading-relaxed flex items-start gap-2">
                <ShieldAlert className="size-4 shrink-0 text-white/30" />
                <span>
                  Disclosures: The above head-to-head comparison models purchasing power adjustments using generalized, state-wide and municipal average rates (progressive bracket assumptions, regional C2ER cost of living averages, and common local lease multipliers). It does not reflect personal tax situations or local property valuation differences. Consult a certified tax or financial planner for critical decisions.
                </span>
              </div>
            </div>

            {/* Sidebar (4 cols) */}
            <aside className="lg:col-span-4 space-y-6">
              {/* Return link */}
              <Link
                href="/compare"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-gold hover:text-brand-gold-soft transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                Back to matchups
              </Link>

              {/* Product CTA */}
              <div className="border border-brand-gold/30 bg-[#0a0c10]/80 rounded-xl p-5 text-center relative overflow-hidden soft-glow">
                <div className="absolute top-0 right-0 h-16 w-16 bg-brand-gold/10 blur-xl pointer-events-none" />
                <h4 className="font-display text-base text-brand-text mb-2">
                  Need a Custom Report?
                </h4>
                <p className="text-xs text-brand-muted leading-relaxed mb-5">
                  Calculate Adjusted Value based on your actual salary packages, specific tax brackets, 401k match options, and commute times.
                </p>
                <Link
                  href="/login?next=/workspace"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-gold py-2 text-xs font-semibold text-brand-ink transition-all hover:bg-brand-gold-soft"
                >
                  Model My Offers
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              {/* Other matchups list */}
              {relatedComparisons.length > 0 && (
                <div className="border border-white/8 bg-[#0a0c10]/30 rounded-xl p-5">
                  <h4 className="text-[10px] font-bold tracking-wider text-white/30 uppercase mb-4">
                    Other Matchups
                  </h4>
                  <ul className="space-y-4">
                    {relatedComparisons.map((rc) => (
                      <li key={rc.slug} className="group border-b border-white/5 pb-3 last:border-b-0 last:pb-0">
                        <Link
                          href={`/compare/${rc.slug}`}
                          className="text-xs font-medium text-brand-text group-hover:text-brand-gold transition-colors line-clamp-2 leading-snug"
                        >
                          {cities[rc.cityA].name} vs. {cities[rc.cityB].name} Salary
                        </Link>
                        <p className="text-[10px] text-white/30 mt-1">{rc.lastUpdated}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </div>
        </main>

        <ContentFooter />
      </div>
    </>
  );
}
