export const LOCALES = ["pt", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Texto nos dois idiomas. Todo texto visível do site passa por aqui. */
export type L = Record<Locale, string>;

export type AreaId = "ia-video" | "sistemas" | "produto" | "jogos" | "academico";

export type StageKind = "input" | "process" | "ai" | "output";

/** Etapa de um pipeline. Pertence a um projeto (composição). */
export type Stage = {
  label: L;
  tool: string;
  /** O que sai desta etapa. */
  artifact: L;
  kind: StageKind;
  /** Mídia opcional mostrada quando a etapa está ativa. */
  media?: Media;
};

export type Media =
  | { type: "video"; src: string; poster: string; aspect: "9/16" | "16/9"; alt: L }
  | { type: "image"; src: string; aspect: string; alt: L; fit?: "cover" | "contain" };

export type Link = { label: L; href: string };

export type Project = {
  slug: string;
  name: string;
  area: AreaId;
  year: string;
  /** Contexto: autoral, trabalho, acadêmico. */
  context: L;
  role: L;
  tagline: L;
  problem: L;
  solution: L;
  stages: Stage[];
  decisions: L[];
  quality: L[];
  stack: string[];
  links: Link[];
  /** Slugs relacionados: alimentam o "próximo caminho". */
  related: string[];
  /** IDs de notas do Caderno aplicadas no projeto. */
  concepts: string[];
  cover?: Media;
  /** Código em repositório privado (empresa ou produto pago). */
  privateRepo?: boolean;
  /** Marca do produto, quando existe. */
  logo?: { src: string; width: number; height: number };
  /** Forma do objeto 3D no mapa. */
  form: "tower" | "arch" | "ring" | "stack" | "dome" | "slab" | "prism";
  status: L;
};

export type Area = { id: AreaId; name: L; blurb: L };


export type Note = { id: string; title: L; source: string; body: L };
