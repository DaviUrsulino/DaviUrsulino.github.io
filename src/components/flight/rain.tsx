"use client";
/* eslint-disable react-hooks/immutability -- R3F: atualizar buffer e material dentro de useFrame. */

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const COUNT = 2600;
const BOX = { x: 90, y: 60, z: 90 };

/** Posições iniciais das gotas: determinísticas, calculadas uma vez no módulo. */
const SEED = (() => {
  let r = 97;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const out = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    out[i * 3] = (rnd() - 0.5) * BOX.x;
    out[i * 3 + 1] = rnd() * BOX.y;
    out[i * 3 + 2] = (rnd() - 0.5) * BOX.z;
  }
  return out;
})();

/** Chuva: riscos finos num volume que acompanha a câmera. `amount` 0..1 controla opacidade. */
export default function Rain({ amount }: { amount: React.RefObject<number> }) {
  const ref = useRef<THREE.LineSegments>(null);
  const { geo, mat, drops } = useMemo(() => {
    const drops = SEED.slice();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 6), 3));
    const mat = new THREE.LineBasicMaterial({ color: "#c9d6ea", transparent: true, opacity: 0, depthWrite: false });
    return { geo, mat, drops };
  }, []);

  useFrame(({ camera }, dt) => {
    const a = amount.current;
    mat.opacity = a * 0.45;
    if (!ref.current) return;
    ref.current.visible = a > 0.02;
    if (!ref.current.visible) return;
    const pos = geo.attributes.position.array as Float32Array;
    const fall = Math.min(dt, 0.05) * 70;
    for (let i = 0; i < COUNT; i++) {
      let y = drops[i * 3 + 1] - fall;
      if (y < 0) y += BOX.y;
      drops[i * 3 + 1] = y;
      const x = camera.position.x + drops[i * 3];
      const z = camera.position.z + drops[i * 3 + 2];
      const wy = camera.position.y - BOX.y * 0.55 + y;
      pos.set([x, wy, z, x - 0.25, wy - 1.6, z], i * 6);
    }
    geo.attributes.position.needsUpdate = true;
  });

  return <lineSegments ref={ref} geometry={geo} material={mat} frustumCulled={false} />;
}
