import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site";

const routes = ["/", "/privacy", "/terms"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return routes.map((path, index) => ({
    url: new URL(path, siteUrl).toString(),
    lastModified,
    changeFrequency: index === 0 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : 0.5,
  }));
}
