# project-context
- This app is not launched yet — zero users, zero production data. No backward compatibility is ever needed. Data migrations, schema changes, and breaking changes can be applied directly without compatibility layers. Old code and old data formats can be discarded without ceremony. Confidence: 0.90

# workflow
- Prefer autonomous action over seeking approval for each step; act with extreme independence. Confidence: 0.85
- When working on marketing/content tasks, leverage the remotion-best-practices, marketing-psychology, and tiktok-marketing skills as essential to the workflow. Confidence: 0.80
- Work sequentially: one logical unit at a time, git commit after each unit before moving to the next. Confidence: 0.75

# design
- Match the app's existing UI style for any generated visual content or marketing materials. Confidence: 0.75

# tiktok-marketing
See [tiktok-marketing/taste.md](tiktok-marketing/taste.md)
# documentation
- Always include documentation in the final project output. Confidence: 0.65

# nextjs
- Next.js 16 uses proxy.ts (not middleware.ts). The exported function is proxy(), not middleware(). Audits referencing middleware.ts as the correct convention are outdated. Confidence: 0.80
