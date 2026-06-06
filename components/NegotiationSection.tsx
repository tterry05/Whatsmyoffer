"use client";

import { useMemo, useState } from "react";
import { Send } from "lucide-react";

import {
  buildNegotiationEmail,
  defaultLevers,
  type NegotiationAudience,
  type NegotiationTone,
} from "@/lib/negotiation-emails";

const audiences: NegotiationAudience[] = ["Hiring manager", "HR / Recruiter", "Startup founder"];
const tones: NegotiationTone[] = ["Direct & confident", "Collegial", "Grateful but firm"];

export function NegotiationSection() {
  const [audience, setAudience] = useState<NegotiationAudience>("Hiring manager");
  const [tone, setTone] = useState<NegotiationTone>("Direct & confident");
  const [levers, setLevers] = useState(defaultLevers);

  const email = useMemo(() => buildNegotiationEmail(audience, tone, levers), [audience, tone, levers]);

  function toggleLever(id: string) {
    setLevers((prev) => prev.map((l) => (l.id === id ? { ...l, checked: !l.checked } : l)));
  }

  return (
    <section id="negotiate" className="border-t border-white/8 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.34em] text-white/42">Negotiation draft</p>
          <h2 className="mt-3 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
            Say the right thing. Rooted in real numbers.
          </h2>
          <p className="mt-4 text-base leading-7 text-white/60">
            WhatsMyOffer writes your negotiation email from your adjusted value data —
            specific, calm, and grounded in math, not sentiment.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-6">
            <div>
              <label className="text-[9px] font-semibold uppercase tracking-[0.3em] text-white/42">
                Writing to
              </label>
              <div className="-mx-6 mt-2.5 flex overflow-x-auto gap-2 px-6 pb-2 scrollbar-none snap-x snap-mandatory lg:mx-0 lg:px-0 lg:pb-0 lg:flex-col">
                {audiences.map((aud) => (
                  <button
                    key={aud}
                    type="button"
                    aria-pressed={audience === aud}
                    onClick={() => setAudience(aud)}
                    className={`w-[145px] shrink-0 snap-start lg:w-auto rounded-xl border px-4 py-2.5 text-center lg:text-left text-sm transition-all ${
                      audience === aud
                        ? "border-brand-gold/30 bg-brand-gold/8 text-brand-text"
                        : "border-white/10 bg-white/4 text-white/55 hover:bg-white/7"
                    }`}
                  >
                    {aud}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[9px] font-semibold uppercase tracking-[0.3em] text-white/42">
                Tone
              </label>
              <div className="-mx-6 mt-2.5 flex overflow-x-auto gap-2 px-6 pb-2 scrollbar-none snap-x snap-mandatory lg:mx-0 lg:px-0 lg:pb-0 lg:flex-col">
                {tones.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={tone === t}
                    onClick={() => setTone(t)}
                    className={`w-[165px] shrink-0 snap-start lg:w-auto rounded-xl border px-4 py-2.5 text-center lg:text-left text-sm transition-all ${
                      tone === t
                        ? "border-brand-teal/30 bg-brand-teal/8 text-brand-text"
                        : "border-white/10 bg-white/4 text-white/55 hover:bg-white/7"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[9px] font-semibold uppercase tracking-[0.3em] text-white/42">
                Negotiation levers
              </label>
              <div className="mt-2.5 space-y-2.5">
                {levers.map((lever) => (
                  <button
                    key={lever.id}
                    type="button"
                    onClick={() => toggleLever(lever.id)}
                    className="flex w-full cursor-pointer items-center gap-3 text-left text-sm text-white/70 transition-colors hover:text-white/90"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-all ${
                        lever.checked
                          ? "border-brand-gold/50 bg-brand-gold/20 text-brand-gold"
                          : "border-white/20 bg-white/5"
                      }`}
                    >
                      {lever.checked && (
                        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 fill-current" aria-hidden>
                          <path d="M2 5 L4 7 L8 3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                    {lever.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div key={`${audience}-${tone}-${levers.map((l) => l.checked).join("")}`} className="surface flex flex-col overflow-hidden rounded-[24px] transition-opacity duration-300">
            <div className="border-b border-white/8 px-6 py-4">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-brand-rose/70" />
                <span className="h-3 w-3 rounded-full bg-brand-gold/70" />
                <span className="h-3 w-3 rounded-full bg-brand-teal/70" />
                <span className="ml-2 text-[10px] text-white/35">New message</span>
              </div>
              <div className="mt-4 space-y-2 text-[11px] text-white/45">
                <div className="flex gap-3">
                  <span className="w-8 text-right text-white/30">To</span>
                  <span>{email.to}</span>
                </div>
                <div className="flex gap-3">
                  <span className="w-8 text-right text-white/30">Re</span>
                  <span>{email.subject}</span>
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <p className="whitespace-pre-line text-[12px] leading-6 text-white/70">{email.body}</p>
            </div>
            <div className="border-t border-white/8 px-6 py-3">
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(email.body).catch(() => {})}
                className="inline-flex items-center gap-2 rounded-full border border-brand-gold/20 bg-brand-gold/8 px-4 py-2 text-[11px] font-medium text-brand-gold transition-all hover:bg-brand-gold/15"
              >
                <Send className="size-3.5" />
                Copy draft
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
