import type { MetadataRoute } from "next";

import { getCatalog } from "@/lib/catalog";
import { canonicalUrl } from "@/lib/site";

export const dynamic = "force-static";

const PUBLIC_ROUTES = [
  "/",
  "/learn",
  "/review",
  "/glossary",
  "/placement",
  "/sources",
  "/about",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = PUBLIC_ROUTES.map((route) => ({
    url: canonicalUrl(route),
    changeFrequency: "weekly" as const,
    priority: route === "/" ? 1 : 0.7,
  }));
  const lessons = getCatalog().lessons.map((l) => ({
    url: canonicalUrl(`/lesson/${l.slug}`),
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));
  return [...pages, ...lessons];
}
