import type { MetadataRoute } from "next";
import { SITE } from "@/config/event";
import { getDataset, getProfileEntries } from "@/lib/data/results";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = getDataset().generatedAt;
  const pages = ["", "/resultados", "/premiacion", "/la-causa", "/evento", "/auspiciadores", "/contacto", "/privacidad"].map((p) => ({
    url: `${SITE.url}${p}`,
    lastModified,
  }));
  // Athlete pages are listed only when indexing is authorized for them.
  const athletes = getProfileEntries()
    .filter((e) => e.indexable)
    .map((e) => ({ url: `${SITE.url}/resultados/${e.entryId}`, lastModified }));
  return [...pages, ...athletes];
}
