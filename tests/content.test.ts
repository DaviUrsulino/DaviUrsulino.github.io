import { describe, expect, it } from "vitest";
import { PROJECTS } from "../src/content/projects";
import { AREAS, NOTES, START, UI } from "../src/content/site";
import { LOCALES } from "../src/content/types";

const slugs = new Set(PROJECTS.map((p) => p.slug));
const noteIds = new Set(NOTES.map((n) => n.id));

/** Percorre qualquer objeto e devolve todo texto bilíngue ({pt, en}). */
function bilingual(v: unknown, path = "", out: [string, Record<string, string>][] = []) {
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("pt" in o && "en" in o) out.push([path, o as Record<string, string>]);
    else for (const [k, c] of Object.entries(o)) bilingual(c, `${path}.${k}`, out);
  }
  return out;
}

describe("conteúdo", () => {
  it("slugs são únicos e seguros para URL", () => {
    expect(slugs.size).toBe(PROJECTS.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });

  it("todo texto existe nos dois idiomas", () => {
    const all = bilingual({ PROJECTS, AREAS, NOTES, START, UI });
    expect(all.length).toBeGreaterThan(100);
    for (const [path, t] of all) for (const l of LOCALES) expect(t[l]?.trim(), `${path}.${l}`).toBeTruthy();
  });

  it("referências entre projetos, notas e rotas apontam para algo que existe", () => {
    for (const p of PROJECTS) {
      for (const r of p.related) expect(slugs.has(r), `${p.slug} → ${r}`).toBe(true);
      expect(p.related).not.toContain(p.slug);
      for (const c of p.concepts) expect(noteIds.has(c), `${p.slug} → nota ${c}`).toBe(true);
      expect(AREAS.some((a) => a.id === p.area)).toBe(true);
    }
    for (const s of START) expect(slugs.has(s.slug), `comece por → ${s.slug}`).toBe(true);
  });

  it("todo projeto tem pipeline de 3 a 6 etapas e pelo menos um caminho seguinte", () => {
    for (const p of PROJECTS) {
      expect(p.stages.length, p.slug).toBeGreaterThanOrEqual(3);
      expect(p.stages.length, p.slug).toBeLessThanOrEqual(6);
      expect(p.related.length, p.slug).toBeGreaterThan(0);
    }
  });

  it("todo conceito do caderno é usado por algum projeto", () => {
    const used = new Set(PROJECTS.flatMap((p) => p.concepts));
    for (const n of NOTES) expect(used.has(n.id), n.id).toBe(true);
  });

  it("links externos usam https", () => {
    for (const p of PROJECTS) for (const l of p.links) expect(l.href).toMatch(/^https:\/\//);
  });
});
