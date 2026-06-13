import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Calendar, ChevronRight } from "@/components/seo/SeoIcons";

import { guides } from "@/lib/content/guides";
import { pageMetadata, safeJsonLd } from "@/lib/seo";
import { sanitizeGuideHtml } from "@/lib/content/sanitize-html";
import { ContentHeader } from "@/components/seo/ContentHeader";
import { ContentFooter } from "@/components/seo/ContentFooter";

type Props = {
  params: Promise<{ slug: string }>;
};

// Generate Static Params for SSG
export async function generateStaticParams() {
  return guides.map((guide) => ({
    slug: guide.slug,
  }));
}

// Generate Metadata for dynamic routes
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);

  if (!guide) {
    return {};
  }

  return {
    ...pageMetadata({
      title: guide.metaTitle,
      description: guide.metaDescription,
      path: `/guides/${guide.slug}`,
    }),
    keywords: guide.keywords,
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);

  if (!guide) {
    notFound();
  }

  // Generate related guides list
  const relatedGuides = guides.filter((g) => guide.relatedSlugs.includes(g.slug));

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
        "name": "Guides",
        "item": `${siteUrl}/guides`,
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": guide.title,
        "item": `${siteUrl}/guides/${guide.slug}`,
      },
    ],
  };

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": guide.title,
    "description": guide.metaDescription,
    "image": `${siteUrl}/icon`,
    "datePublished": `${guide.lastUpdated}T08:00:00+00:00`,
    "dateModified": `${guide.lastUpdated}T08:00:00+00:00`,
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

  const faqPageJsonLd = guide.faqs.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": guide.faqs.map((faq) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer,
      },
    })),
  } : null;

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
      {faqPageJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(faqPageJsonLd) }}
        />
      )}

      <div className="min-h-screen flex flex-col bg-brand-ink">
        <ContentHeader />

        <main className="flex-grow mx-auto w-full max-w-7xl px-6 py-8 lg:px-8">
          {/* Breadcrumbs Navigation */}
          <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 text-[10px] text-white/40 mb-8">
            <Link href="/" className="transition-colors hover:text-brand-gold">Home</Link>
            <ChevronRight className="size-3 text-white/20" />
            <Link href="/guides" className="transition-colors hover:text-brand-gold">Guides</Link>
            <ChevronRight className="size-3 text-white/20" />
            <span className="text-white/60 truncate">{guide.title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Table of Contents (TOC) - Desktop only */}
            <aside className="hidden lg:block lg:col-span-3 sticky top-20 self-start border-r border-white/5 pr-6 max-h-[80vh] overflow-y-auto scrollbar-none">
              <Link
                href="/guides"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-gold hover:text-brand-gold-soft mb-6 transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                Back to all guides
              </Link>
              
              <h4 className="text-[10px] font-bold tracking-wider text-white/30 uppercase mb-4">
                On This Page
              </h4>
              <nav aria-label="Table of contents">
                <ul className="space-y-3">
                  <li>
                    <a
                      href="#tldr"
                      className="text-xs text-white/60 transition-colors hover:text-brand-gold block border-l border-transparent pl-3"
                    >
                      Summary (TL;DR)
                    </a>
                  </li>
                  {guide.sections.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="text-xs text-white/60 transition-colors hover:text-brand-gold block border-l border-transparent pl-3 line-clamp-2"
                      >
                        {section.heading}
                      </a>
                    </li>
                  ))}
                  {guide.faqs.length > 0 && (
                    <li>
                      <a
                        href="#faqs"
                        className="text-xs text-white/60 transition-colors hover:text-brand-gold block border-l border-transparent pl-3"
                      >
                        Frequently Asked Questions
                      </a>
                    </li>
                  )}
                </ul>
              </nav>
            </aside>

            {/* Middle Column: Main Article Body */}
            <article className="lg:col-span-6">
              <header className="mb-8 border-b border-white/8 pb-8">
                <div className="flex flex-wrap items-center gap-4 text-xs text-white/40 mb-4">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-brand-gold" />
                    Last updated: {guide.lastUpdated}
                  </span>
                  <span>•</span>
                  <span>Modeled Guidance</span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl md:text-4xl tracking-tight text-brand-text leading-tight mb-4">
                  {guide.title}
                </h1>
              </header>

              {/* TL;DR Box */}
              <div id="tldr" className="mb-8 border border-brand-gold/20 bg-brand-gold/5 rounded-xl p-5 sm:p-6 soft-glow relative overflow-hidden">
                <div className="absolute top-0 right-0 h-24 w-24 bg-brand-gold/5 blur-xl pointer-events-none" />
                <h3 className="font-display text-sm font-bold text-brand-gold uppercase tracking-wider mb-2">
                  TL;DR / Quick Take
                </h3>
                <p className="text-xs sm:text-sm text-brand-text leading-relaxed font-sans">
                  {guide.tldr}
                </p>
              </div>

              {/* Guide Content Sections */}
              <div className="space-y-10">
                {guide.sections.map((section) => (
                  <section key={section.id} id={section.id} className="scroll-mt-20">
                    <h2 className="font-display text-xl sm:text-2xl tracking-tight text-brand-text mb-4 border-b border-white/5 pb-2">
                      {section.heading}
                    </h2>
                    <div
                      className="text-sm text-brand-muted leading-relaxed space-y-4 font-sans prose prose-invert"
                      dangerouslySetInnerHTML={{ __html: sanitizeGuideHtml(section.content) }}
                    />
                  </section>
                ))}
              </div>

              {/* FAQ Section */}
              {guide.faqs.length > 0 && (
                <section id="faqs" className="mt-12 border-t border-white/8 pt-12 scroll-mt-20">
                  <h2 className="font-display text-xl sm:text-2xl tracking-tight text-brand-text mb-6">
                    Frequently Asked Questions
                  </h2>
                  <div className="space-y-6">
                    {guide.faqs.map((faq, idx) => (
                      <div key={idx} className="border border-white/8 bg-[#0a0c10]/30 rounded-xl p-5">
                        <h3 className="font-semibold text-sm sm:text-base text-brand-text mb-2">
                          {faq.question}
                        </h3>
                        <p className="text-xs sm:text-sm text-brand-muted leading-relaxed font-sans">
                          {faq.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Disclosures */}
              <div className="mt-12 border-t border-white/6 pt-6 text-[10px] text-white/20 italic font-sans leading-relaxed">
                Disclosures: What&apos;s My Offer provides modeled projections and comparative analysis based on historical aggregates (including the Tax Foundation, C2ER cost-of-living indices, and Bureau of Labor Statistics surveys). The information presented is for educational and decision-support purposes only and does not constitute formal tax, legal, or financial advice.
              </div>
            </article>

            {/* Right Column: CTA and Related Content */}
            <aside className="lg:col-span-3 space-y-6">
              {/* Product CTA Card */}
              <div className="border border-brand-gold/30 bg-[#0a0c10]/80 rounded-xl p-5 text-center relative overflow-hidden soft-glow">
                <div className="absolute top-0 right-0 h-16 w-16 bg-brand-gold/10 blur-xl pointer-events-none" />
                <h4 className="font-display text-base text-brand-text mb-2">
                  Compare Your Live Offers
                </h4>
                <p className="text-xs text-brand-muted leading-relaxed mb-5">
                  Input your package details and let the engine model your Adjusted Value. Generate custom negotiation scripts instantly.
                </p>
                <Link
                  href="/login?next=/workspace"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-gold py-2 text-xs font-semibold text-brand-ink transition-all hover:bg-brand-gold-soft"
                >
                  Unlock Workspace
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              {/* Related Guides Card */}
              {relatedGuides.length > 0 && (
                <div className="border border-white/8 bg-[#0a0c10]/30 rounded-xl p-5">
                  <h4 className="text-[10px] font-bold tracking-wider text-white/30 uppercase mb-4">
                    Related Articles
                  </h4>
                  <ul className="space-y-4">
                    {relatedGuides.map((rg) => (
                      <li key={rg.slug} className="group border-b border-white/5 pb-3 last:border-b-0 last:pb-0">
                        <Link
                          href={`/guides/${rg.slug}`}
                          className="text-xs font-medium text-brand-text group-hover:text-brand-gold transition-colors line-clamp-2 leading-snug"
                        >
                          {rg.title}
                        </Link>
                        <p className="text-[10px] text-white/30 mt-1">{rg.lastUpdated}</p>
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
