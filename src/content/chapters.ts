import type { L, Project } from "./types";

/** Monumentos do voo. A câmera visita na ordem; cada um carrega um capítulo de conteúdo. */
export type ChapterKind = "hero" | "about" | "hub" | "project" | "more" | "academic" | "contact";

export type Chapter = {
  id: string;
  monument: L;
  kind: ChapterKind;
  /** Para kind "project". */
  slug?: string;
  /** Lado do painel de texto. */
  side: "left" | "right";
};

export const CHAPTERS: Chapter[] = [
  { id: "inicio", kind: "hero", side: "left", monument: { pt: "Plano Piloto", en: "Plano Piloto" } },
  { id: "sobre", kind: "about", side: "left", monument: { pt: "Torre de TV", en: "TV Tower" } },
  { id: "caminhos", kind: "hub", side: "right", monument: { pt: "Rodoviária", en: "Bus Station" } },
  { id: "arquivo-sombrio", kind: "project", slug: "arquivo-sombrio", side: "left", monument: { pt: "Catedral", en: "Cathedral" } },
  { id: "bicho-solto", kind: "project", slug: "bicho-solto", side: "right", monument: { pt: "Museu Nacional", en: "National Museum" } },
  { id: "podcut", kind: "project", slug: "podcut", side: "left", monument: { pt: "Esplanada dos Ministérios", en: "Ministries Esplanade" } },
  { id: "desilenciar", kind: "project", slug: "desilenciar", side: "right", monument: { pt: "Itamaraty", en: "Itamaraty Palace" } },
  { id: "editor-viral", kind: "project", slug: "editor-viral", side: "left", monument: { pt: "Congresso Nacional", en: "National Congress" } },
  { id: "pixel-guerra", kind: "project", slug: "pixel-guerra", side: "right", monument: { pt: "Palácio da Alvorada", en: "Alvorada Palace" } },
  { id: "mais", kind: "more", side: "left", monument: { pt: "Ponte JK", en: "JK Bridge" } },
  { id: "unb", kind: "academic", side: "right", monument: { pt: "UnB", en: "UnB" } },
  { id: "noite", kind: "contact", side: "left", monument: { pt: "Vista do alto", en: "View from above" } },
];

/** Capítulo do voo que "abriga" um projeto: o próprio, ou o do grupo dele. */
export function chapterFor(p: Project) {
  const own = CHAPTERS.findIndex((c) => c.slug === p.slug);
  if (own >= 0) return own;
  const id = p.area === "academico" ? "unb" : "mais";
  return CHAPTERS.findIndex((c) => c.id === id);
}
