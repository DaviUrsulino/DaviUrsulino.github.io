/**
 * Geografia da cena, a partir do Brasília real (OpenStreetMap, ver scripts/build-city.py).
 * 1 unidade = 10 m. x = leste, z = sul (o norte fica em -z). Origem na Rodoviária.
 * Compartilhado entre a cena 3D, o mini-mapa e os testes.
 */
import { AXIS, LAKE_OUTLINE, MONUMENTS_REAL } from "./city-data";

/** Origem do referencial (Rodoviária do Plano Piloto), igual a LAT0/LON0 de scripts/build-city.py. */
export const ORIGIN = { lat: -15.7939, lon: -47.8828 };
/** Altura do platô sobre o elipsoide WGS84, em metros (~1.172 m acima do mar menos a ondulação do geoide). Ajuste fino com os tiles. */
export const GROUND_HEIGHT = 1164;

export type V3 = [number, number, number];
export type MonumentKey = keyof typeof MONUMENTS_REAL;

export { AXIS, LAKE_OUTLINE };
export const MONUMENTS = MONUMENTS_REAL;

/** Converte coordenadas no referencial do Eixo Monumental (u ao longo do eixo, v para o sul) em x/z. */
export function fromAxis(u: number, v: number, ox = 0, oz = 0): [number, number] {
  const c = Math.cos(AXIS), s = Math.sin(AXIS);
  return [ox + u * c - v * s, oz + u * s + v * c];
}

const at = (k: MonumentKey) => MONUMENTS[k];

/** Centro da Esplanada dos Ministérios: entre a Catedral e o Congresso, sobre o eixo. */
export const ESPLANADA = (() => {
  const a = at("catedral"), b = at("congresso");
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 - 8 };
})();

/**
 * Enquadramento de cada capítulo: alvo, distância, altura e ângulo de visada relativo ao eixo.
 * yaw 0 = câmera a oeste do alvo olhando para leste, ao longo do eixo.
 */
type Shot = { x: number; z: number; dist: number; height: number; yaw: number; lookY: number };
const shot = (k: MonumentKey | { x: number; z: number }, dist: number, height: number, yawDeg: number, lookY = 1): Shot => {
  const p = typeof k === "string" ? at(k) : k;
  return { x: p.x, z: p.z, dist, height, yaw: (yawDeg * Math.PI) / 180, lookY };
};

const SHOT_DEF: Record<string, Shot> = {
  inicio: shot({ x: 60, z: -10 }, 640, 470, -95, 0),
  sobre: shot("torre", 34, 14, 155, 11),
  caminhos: shot("rodoviaria", 48, 26, 215, 0),
  "arquivo-sombrio": shot("catedral", 16, 5, 200, 2.2),
  "bicho-solto": shot("museu", 17, 6, 160, 1.2),
  podcut: shot(ESPLANADA, 46, 16, 185, 3),
  desilenciar: shot("itamaraty", 19, 6, 140, 1),
  "editor-viral": shot("congresso", 36, 10, -12, 5),
  fabrika: shot("alvorada", 22, 5, 120, 1),
  mais: shot("ponte", 95, 30, 60, 3),
  unb: shot("unb", 70, 30, 200, 0),
  noite: shot({ x: 220, z: 0 }, 420, 170, 215, 0),
};

/** Posição e alvo da câmera para cada capítulo, derivados de SHOT_DEF. */
export const SHOTS: Record<string, { pos: V3; look: V3 }> = Object.fromEntries(
  Object.entries(SHOT_DEF).map(([id, s]) => {
    const [ox, oz] = fromAxis(-Math.cos(s.yaw) * s.dist, -Math.sin(s.yaw) * s.dist);
    return [id, { pos: [s.x + ox, s.height, s.z + oz] as V3, look: [s.x, s.lookY, s.z] as V3 }];
  }),
);

/** Monumento de cada capítulo (para o mini-mapa). O início e o contato mostram a cidade inteira. */
export const CHAPTER_SPOT: Record<string, { x: number; z: number } | null> = {
  inicio: null,
  sobre: at("torre"),
  caminhos: at("rodoviaria"),
  "arquivo-sombrio": at("catedral"),
  "bicho-solto": at("museu"),
  podcut: ESPLANADA,
  desilenciar: at("itamaraty"),
  "editor-viral": at("congresso"),
  fabrika: at("alvorada"),
  mais: at("ponte"),
  unb: at("unb"),
  noite: null,
};

/** Ponto dentro de um polígono (ray casting). */
export function inPolygon(px: number, pz: number, poly: readonly (readonly number[])[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Área que cada modelo feito à mão ocupa no chão (raio, em unidades).
 * O teste de colisão garante que nenhum modelo invade outro nem cai no lago.
 */
export const MODEL_RADIUS: Partial<Record<MonumentKey, number>> = {
  torre: 3,
  rodoviaria: 14,
  teatro: 6,
  catedral: 4.8,
  museu: 4.6,
  congresso: 12.5,
  itamaraty: 7.5,
  planalto: 6,
  stf: 4.5,
  panteao: 2,
  alvorada: 9,
};
