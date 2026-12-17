import { useSyncExternalStore } from "react";

/** WebGL disponível e sem pedido de menos movimento. Lido uma vez no cliente; no servidor é "unknown". */
let cached: "yes" | "no" | null = null;
function detect(): "yes" | "no" {
  if (cached) return cached;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const c = document.createElement("canvas");
  const gl = !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  cached = gl && !reduce ? "yes" : "no";
  return cached;
}

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useCan3D() {
  return useSyncExternalStore(
    () => () => {},
    detect,
    () => "unknown" as const,
  );
}
