import type { MetadataRoute } from "next";
import { SITE_URL } from "@tracker/shared";
import { countries, topics } from "@/lib/data";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/countries", "/topics", "/commitments", "/search", "/compare", "/method", ...topics.topics.map(t => `/topics/${t.id}`)];
  return [...pages.map(page => ({ url: SITE_URL + page })), ...countries.map(c => ({ url: `${SITE_URL}/countries/${c.slug}`, lastModified: c.last_checked }))];
}
