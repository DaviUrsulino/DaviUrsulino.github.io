import type { MetadataRoute } from "next";
import { PROJECTS } from "@/content/projects";
import { LOCALES } from "@/content/types";

export const dynamic = "force-static";
const BASE = "https://daviursulino.github.io";

export default function sitemap(): MetadataRoute.Sitemap {
  return LOCALES.flatMap((lang) => [
    { url: `${BASE}/${lang}/`, priority: 1 },
    { url: `${BASE}/${lang}/caderno/`, priority: 0.5 },
    ...PROJECTS.map((p) => ({ url: `${BASE}/${lang}/projetos/${p.slug}/`, priority: 0.7 })),
  ]);
}
