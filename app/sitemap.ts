import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site";
import { guides } from "@/lib/content/guides";
import { comparisons } from "@/lib/content/comparisons";

const staticRoutes = ["/", "/privacy", "/terms"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const baseUrl = siteUrl.endsWith("/") ? siteUrl.slice(0, -1) : siteUrl;

  // Static routes
  const staticEntries = staticRoutes.map((path, index) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency: index === 0 ? ("weekly" as const) : ("monthly" as const),
    priority: index === 0 ? 1.0 : 0.5,
  }));

  // Hub routes
  const hubs = [
    { url: `${baseUrl}/guides`, lastModified, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${baseUrl}/compare`, lastModified, changeFrequency: "weekly" as const, priority: 0.8 },
  ];

  // Dynamic guides
  const guideEntries = guides.map((guide) => ({
    url: `${baseUrl}/guides/${guide.slug}`,
    lastModified: new Date(guide.lastUpdated),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  // Dynamic comparisons
  const comparisonEntries = comparisons.map((comp) => ({
    url: `${baseUrl}/compare/${comp.slug}`,
    lastModified: new Date(comp.lastUpdated),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticEntries, ...hubs, ...guideEntries, ...comparisonEntries];
}
