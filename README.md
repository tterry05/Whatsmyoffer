# What's My Offer

US job-offer comparison product — **Adjusted Value** after taxes, cost of living, benefits, and negotiation signals.

This repository is the application codebase. It currently ships the public marketing site and will expand into the full product per [`../docs/PRD.md`](../docs/PRD.md).

## Setup

```bash
npm install --legacy-peer-deps
npm run dev
```

## Docs

| File | Purpose |
|------|---------|
| [`AGENTS.md`](AGENTS.md) | Instructions for any coding agent |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Structure and evolution |
| [`docs/CONVENTIONS.md`](docs/CONVENTIONS.md) | Data, map, SEO, code rules |
| [`docs/DEMO_DATA_AUDIT.md`](docs/DEMO_DATA_AUDIT.md) | Demo financial data audit instructions |
| [`docs/DEMO_DATA_AUDIT_AGENT_PROMPT.md`](docs/DEMO_DATA_AUDIT_AGENT_PROMPT.md) | Copy-paste prompt for audit agent |
| [`docs/STATUS.md`](docs/STATUS.md) | Current state and open items |

## Deploy

```bash
npm run build
npx vercel --prod
```

Set `NEXT_PUBLIC_SITE_URL=https://whatsmyoffer.app` in Vercel.
