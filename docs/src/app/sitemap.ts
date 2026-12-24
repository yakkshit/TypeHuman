import type { MetadataRoute } from "next";
import { ALL_DOC_SECTIONS } from "@/data/docsRegistry";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://typehuman.cedzlabs.com";
  const docPages = ALL_DOC_SECTIONS.map((s) => ({
    url: `${base}/doc/${s.slug}/`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.85
  }));

  return [
    { url: `${base}/`, lastModified: new Date(), changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/doc/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    ...docPages,
    { url: `${base}/examples/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/benchmarks/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/ide/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/symbols/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/playground/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/community/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/llm/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 }
  ];
}
