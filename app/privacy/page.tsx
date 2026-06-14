import Link from "next/link";
import { ArrowLeft, Shield } from "@/components/seo/SeoIcons";
import { Footer } from "@/components/Footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description: "Learn how we protect and manage your job offer data and workspace calculations.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <>
      <main className="relative min-h-screen py-20 lg:py-28 overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-[-10%] top-[-10%] h-80 w-80 rounded-full bg-brand-teal/5 blur-3xl" />
          <div className="absolute right-[-10%] bottom-[-10%] h-80 w-80 rounded-full bg-brand-gold/5 blur-3xl" />
        </div>

        <div className="mx-auto max-w-4xl px-6 lg:px-8 relative z-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-brand-gold hover:text-brand-gold-soft transition-colors mb-10 group"
          >
            <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-1" />
            Back to homepage
          </Link>

          <header className="mb-12">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-brand-teal/20 bg-brand-teal/8 text-brand-teal mb-4">
              <Shield className="size-5" />
            </div>
            <h1 className="font-display text-4xl tracking-tight text-brand-text sm:text-5xl">
              Privacy Policy
            </h1>
            <p className="mt-4 text-sm text-white/45">
              Last updated: June 13, 2026
            </p>
          </header>

          <article className="surface rounded-[34px] p-6 sm:p-10 text-white/80 space-y-8 leading-8 text-base">
            <section className="space-y-4">
              <h2 className="font-display text-2xl text-brand-text">1. Introduction</h2>
              <p>
                What&apos;s My Offer (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) values your trust and is committed to protecting your privacy. This Privacy Policy explains how we collect, protect, use, and share information in connection with our website, calculations workspace, and early access platform.
              </p>
              <p>
                Because our application processes highly sensitive personal finance data, including salary figures, option grants, tax brackets, and employment locations, we hold ourselves to rigorous privacy and security standards.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-2xl text-brand-text">2. Information We Ingest</h2>
              <p>
                We only collect information necessary to perform our core functions—namely, providing accurate Adjusted Value comparisons, financial reports, and negotiation guidance.
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Workspace Inputs:</strong> Self-reported salary, signing bonuses, commission targets, equity parameters, and employer names.</li>
                <li><strong>Geographic Data:</strong> Current and target office locations, which we use to determine regional tax brackets and cost-of-living adjustments.</li>
                <li><strong>Account Credentials:</strong> Basic email address and authentication details provided during waitlist signups or workspace registration.</li>
                <li><strong>Analytics Data:</strong> Anonymized usage metrics to monitor site performance and optimize application layout.</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-2xl text-brand-text">3. How Your Data is Protected</h2>
              <p>
                All offer parameters, baseline details, and calculation sheets are encrypted in transit using TLS 1.3 and at rest using AES-256 standard encryption.
              </p>
              <p>
                Unlike generic spreadsheet tools, workspace inputs are associated strictly with your secure user token and are not shared with, indexed by, or scraped by third-party search crawlers or public archives.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-2xl text-brand-text">4. Offer Letter Parsing</h2>
              <p>
                When you paste offer letter text, we send it to our configured AI provider (Google Gemini) solely to extract structured compensation fields. Our application does not persist the raw pasted text or uploaded files after parsing completes.
              </p>
              <p>
                Only structured values you review and confirm are saved to your workspace. AI providers may retain inputs temporarily under their own terms — see Google&apos;s Gemini API privacy documentation for details.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-2xl text-brand-text">5. AI Export</h2>
              <p>
                Our AI export feature is designed for user control. We package the quantitative calculations and evaluation signals from your report into structured prompts.
              </p>
              <p>
                These prompts are handled entirely on your local clipboard. We do not automatically send your financial reports directly to external AI models unless you choose to copy and paste them yourself into ChatGPT, Claude, or Gemini. Any interaction you have with external LLMs is subject to the terms and privacy regulations of those respective providers.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-2xl text-brand-text">6. Data Storage, Retention & Deletion</h2>
              <p>
                We store your offer inputs, calculations, and workspace state so we can generate reports, keep your comparison persistent across sessions, and power negotiation tools. This storage is required for the product to function — we do not offer a meaningful anonymous mode for the full workspace.
              </p>
              <p>
                Your compensation data is private to your account. We do not sell it, publish it, or share it with employers, recruiters, or data brokers. We do not use your offer details to train third-party AI models.
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Enrichment providers:</strong> Paid full reports may send city, state, employer name, and role context to third-party data APIs. We cache results; we do not sell your compensation figures.</li>
                <li><strong>Anytime deletion:</strong> Delete individual offers, negotiation drafts, or your entire account from workspace settings.</li>
                <li><strong>After you finish:</strong> When you mark your decision complete, we surface a clear &quot;delete all my data&quot; path so you can wipe everything in one step.</li>
                <li><strong>Effect:</strong> Deleted data is removed from operational systems; backups age out on our standard retention schedule.</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-2xl text-brand-text">7. Contact Us</h2>
              <p>
                If you have any questions or security audits to discuss regarding this policy, please reach out to our compliance operations team at <code className="text-brand-teal">security@whatsmyoffer.app</code>.
              </p>
            </section>
          </article>
        </div>
      </main>
      <Footer />
    </>
  );
}
