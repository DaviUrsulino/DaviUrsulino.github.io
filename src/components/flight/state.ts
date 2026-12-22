/**
 * Estado do voo compartilhado entre o DOM (scroll, botões) e o WebGL (câmera, clima).
 * Objeto mutável de propósito: a cena lê a cada quadro sem re-render do React.
 */
export const flight = {
  /** Capítulo atual em ponto flutuante: 2.5 = no meio do caminho entre o 3º e o 4º. */
  chapter: 0,
  reduce: false,
  /** Fase do dia, 0..1. Um ciclo completo dura DAY_SECONDS. Começa no fim da tarde. */
  phase: 0.4,
  /** Ambiente pausado pelo visitante (WCAG 2.2.2: pausar movimento automático). */
  paused: false,
  /** Chuva: automática pelo ciclo, sempre ligada ou desligada. */
  rain: "auto" as "auto" | "on" | "off",
  /** Modo foto: Google 3D Tiles no lugar da maquete (sem ciclo de dia nem chuva). */
  photo: false,
  /** Medição ligada (?debug ou dev): a cena publica calls/triângulos em `stats`. */
  debug: false,
};

export const DAY_SECONDS = 300;

/** Fase do dia → luz: 0 = dia claro, 0.5 = pôr do sol, 1 = noite. Amanhece no fim do ciclo. */
export function lightOf(phase: number) {
  const ramp = (a: number, b: number) => Math.min(1, Math.max(0, (phase - a) / (b - a)));
  if (phase < 0.3) return 0.1 * ramp(0, 0.3);
  if (phase < 0.46) return 0.1 + 0.4 * ramp(0.3, 0.46);
  if (phase < 0.58) return 0.5 + 0.5 * ramp(0.46, 0.58);
  if (phase < 0.85) return 1;
  return 1 - ramp(0.85, 1);
}

/** Chuva automática: uma pancada à tarde e outra de madrugada. Retorna 0..1. */
export function rainOf(phase: number) {
  if (flight.rain === "on") return 1;
  if (flight.rain === "off") return 0;
  const bump = (c: number, w: number) => Math.max(0, 1 - Math.abs(phase - c) / w);
  return Math.min(1, Math.max(bump(0.18, 0.07), bump(0.72, 0.08)) * 1.6);
}

// Em desenvolvimento, ou com ?debug na URL: permite mudar hora e clima pelo console (testes visuais).
// Expõe só o estado do ambiente; nada sensível.
if (typeof window !== "undefined" && (process.env.NODE_ENV !== "production" || location.search.includes("debug"))) {
  flight.debug = true;
  (window as unknown as { __flight: typeof flight }).__flight = flight;
}
