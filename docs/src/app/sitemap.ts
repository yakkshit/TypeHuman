import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://typehuman.cedzlabs.com";
  return [
    { url: `${base}/`, lastModified: new Date(), changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/doc/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/examples/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/symbols/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/playground/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/llm/`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 }
  ];
}
