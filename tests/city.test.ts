import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODEL_RADIUS, MONUMENTS, SHOTS, inPolygon, type MonumentKey } from "../src/components/flight/world";

const city = JSON.parse(readFileSync("public/city/city.json", "utf8")) as { water: number[][][] };
const area = (w: number[][]) => Math.abs(w.reduce((a, [x, z], i) => { const [x2, z2] = w[(i + 1) % w.length]; return a + x * z2 - x2 * z; }, 0) / 2);
/** Só corpos d'água grandes (lago, > 10 ha). Espelhos d'água decorativos, como o do Congresso, ficam de fora. */
const lakes = city.water.filter((w) => area(w) > 1000);
const inWater = (x: number, z: number) => lakes.some((w) => inPolygon(x, z, w));
const models = Object.entries(MODEL_RADIUS) as [MonumentKey, number][];

describe("cidade real", () => {
  it("todo modelo feito à mão tem posição vinda do OpenStreetMap", () => {
    for (const [k] of models) expect(MONUMENTS[k], k).toBeDefined();
  });

  it("nenhum modelo invade outro", () => {
    const clashes: string[] = [];
    for (let i = 0; i < models.length; i++)
      for (let j = i + 1; j < models.length; j++) {
        const [a, ra] = models[i], [b, rb] = models[j];
        const d = Math.hypot(MONUMENTS[a].x - MONUMENTS[b].x, MONUMENTS[a].z - MONUMENTS[b].z);
        if (d < ra + rb) clashes.push(`${a} × ${b} (${(d - ra - rb).toFixed(1)})`);
      }
    expect(clashes).toEqual([]);
  });

  it("nenhum modelo cai na água", () => {
    const wet = models.filter(([k, r]) => {
      const m = MONUMENTS[k];
      return [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) => inWater(m.x + dx, m.z + dz));
    }).map(([k]) => k);
    expect(wet).toEqual([]);
  });

  it("as cabeceiras da Ponte JK ficam em terra e o meio sobre o lago", () => {
    const p = MONUMENTS.ponte;
    const end = (s: number) => [p.x + Math.cos(p.angle) * p.r * s, p.z + Math.sin(p.angle) * p.r * s];
    const [ax, az] = end(1.05), [bx, bz] = end(-1.05);
    expect(inWater(ax, az)).toBe(false);
    expect(inWater(bx, bz)).toBe(false);
    expect(inWater(p.x, p.z)).toBe(true);
  });

  it("nenhuma câmera nasce embaixo do chão ou dentro da água rasa de um monumento", () => {
    for (const [id, s] of Object.entries(SHOTS)) expect(s.pos[1], id).toBeGreaterThan(2);
  });
});
