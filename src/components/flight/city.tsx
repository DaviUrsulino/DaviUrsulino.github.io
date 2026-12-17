"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { inPolygon } from "./world";
import Monuments from "./monuments";

type CityJson = {
  water: number[][][];
  roads: { w: number; p: number[][] }[];
  parks: number[][][];
};

/** Gerador pseudoaleatório determinístico: a cidade sai igual em toda visita. */
export function seeded(seed: number) {
  let r = seed;
  return () => (r = (r * 16807) % 2147483647) / 2147483647;
}

/* ---------- texturas geradas em canvas (sem download) ---------- */

function cerradoTexture() {
  if (typeof document === "undefined") return null;
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#8a8256";
  x.fillRect(0, 0, S, S);
  const rnd = seeded(7);
  for (let i = 0; i < 9000; i++) {
    const g = rnd();
    x.fillStyle = g < 0.45 ? "rgba(98,112,62,.16)" : g < 0.8 ? "rgba(150,132,84,.14)" : "rgba(70,84,48,.18)";
    x.beginPath();
    x.arc(rnd() * S, rnd() * S, 1 + rnd() * 4, 0, Math.PI * 2);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(420, 420);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * Um módulo de fachada: uma janela (vidro com caixilho) sobre uma faixa de concreto (peitoril).
 * O UV dos prédios conta janelas: 1 unidade de u = 3 m de largura, 1 de v = 3,2 m (um andar).
 */
function facadeTexture() {
  if (typeof document === "undefined") return null;
  const S = 64, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#ebe6da";
  x.fillRect(0, 0, S, S);
  const g = x.createLinearGradient(0, 10, 0, 38);
  g.addColorStop(0, "#8ea4bd");
  g.addColorStop(1, "#5b7189");
  x.fillStyle = g;
  x.fillRect(6, 10, 54, 28);
  x.fillStyle = "#e3ded2";
  x.fillRect(32, 10, 2, 28);
  x.fillStyle = "rgba(0,0,0,.14)";
  x.fillRect(6, 38, 54, 2);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Laje de cobertura: cinza com manchas de impermeabilização, casa de máquinas e caixa d'água. */
function roofTexture() {
  if (typeof document === "undefined") return null;
  const S = 128, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#6e6b65";
  x.fillRect(0, 0, S, S);
  const rnd = seeded(5);
  for (let i = 0; i < 260; i++) {
    x.fillStyle = rnd() < 0.5 ? "rgba(60,58,54,.18)" : "rgba(180,176,166,.18)";
    x.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 10, 2 + rnd() * 10);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Materiais compartilhados. `night.value` acende janelas; postes e farol são controlados pela cena. */
export function useCityMaterials() {
  return useMemo(() => {
    const night = { value: 0 };
    const facade = new THREE.MeshStandardMaterial({ map: facadeTexture(), vertexColors: true, roughness: 0.72, metalness: 0.05, flatShading: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
    // Telhado: laje de concreto escurecida, para a cidade não virar um bloco branco visto de cima
    const roof = new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 0.92, flatShading: true, side: THREE.DoubleSide });
    // Janelas acesas à noite: célula aleatória por janela, só na área do vidro, nunca no telhado (uv 0,0).
    facade.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = night;
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uNight;")
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          {
            vec2 cell = floor(vMapUv);
            vec2 f = fract(vMapUv);
            float win = step(0.09, f.x) * step(f.x, 0.94) * step(0.41, f.y) * step(f.y, 0.84);
            float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
            vec3 warm = mix(vec3(1.0, 0.76, 0.42), vec3(0.78, 0.88, 1.0), step(0.75, fract(h * 7.0)));
            totalEmissiveRadiance += warm * win * step(h, 0.4) * uNight * 2.2;
          }`,
        );
    };
    return {
      night,
      facade,
      roof,
      concrete: new THREE.MeshStandardMaterial({ color: "#f2eee6", roughness: 0.55, metalness: 0.02 }),
      concreteDark: new THREE.MeshStandardMaterial({ color: "#cdc7ba", roughness: 0.8 }),
      steel: new THREE.MeshStandardMaterial({ color: "#dfe3e8", roughness: 0.3, metalness: 0.65 }),
      glass: new THREE.MeshStandardMaterial({ color: "#6f93c2", roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.6 }),
      glassDark: new THREE.MeshStandardMaterial({ color: "#26364d", roughness: 0.1, metalness: 0.6 }),
      ground: new THREE.MeshStandardMaterial({ map: cerradoTexture(), roughness: 1 }),
      lawn: new THREE.MeshStandardMaterial({ color: "#6f7d45", roughness: 1 }),
      road: new THREE.MeshStandardMaterial({ color: "#41444c", roughness: 0.9 }),
      tree: new THREE.MeshStandardMaterial({ color: "#4d6a35", roughness: 1, flatShading: true }),
      pool: new THREE.MeshStandardMaterial({ color: "#4f77a8", roughness: 0.05, metalness: 0.7 }),
      lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd59a").multiplyScalar(3), transparent: true, opacity: 0, toneMapped: false }),
      beacon: new THREE.MeshStandardMaterial({ color: "#ff3b2f", emissive: new THREE.Color("#ff3b2f"), emissiveIntensity: 0, toneMapped: false }),
    };
  }, []);
}
export type CityMaterials = ReturnType<typeof useCityMaterials>;

/* ---------- dados ---------- */

function useCityData() {
  const [data, setData] = useState<{ json: CityJson; bin: ArrayBuffer } | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([fetch("/city/city.json").then((r) => r.json()), fetch("/city/buildings.bin").then((r) => r.arrayBuffer())])
      .then(([json, bin]) => alive && setData({ json, bin }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

/** Prédios do OpenStreetMap, já extrudados pelo script: uma única malha, uma única chamada de desenho. */
function buildingsGeometry(bin: ArrayBuffer) {
  const [nv, nw, nr] = new Uint32Array(bin, 0, 4);
  let off = 16;
  const pos16 = new Int16Array(bin, off, nv * 3);
  off += nv * 6;
  const uv16 = new Int16Array(bin, off, nv * 2);
  off += nv * 4;
  const col8 = new Uint8Array(bin, off, nv * 3);
  off += nv * 3;
  off += (4 - (nv * 3) % 4) % 4;
  // Paredes e telhados em grupos separados: cada um com o seu material
  const idx = new Uint32Array(bin.slice(off, off + (nw + nr) * 4));
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = pos16[i] / 10;
  const uv = new Float32Array(nv * 2);
  for (let i = 0; i < uv.length; i++) uv[i] = uv16[i] / 8;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.BufferAttribute(new Uint8Array(col8), 3, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.addGroup(0, nw, 0);
  g.addGroup(nw, nr, 1);
  g.computeBoundingSphere();
  return g;
}

/** Polígonos (x, z) viram uma malha plana no chão. */
function flatPolygons(rings: number[][][], y: number) {
  const parts = rings
    .filter((r) => r.length >= 3)
    .map((r) => {
      const s = new THREE.Shape();
      r.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
      const g = new THREE.ShapeGeometry(s);
      g.rotateX(-Math.PI / 2);
      g.translate(0, y, 0);
      g.deleteAttribute("uv");
      return g;
    });
  return parts.length ? mergeGeometries(parts) : null;
}

/** Vias: cada polilinha vira uma fita com a largura do tipo de via. */
function roadRibbons(roads: CityJson["roads"]) {
  const pos: number[] = [];
  for (const { w, p } of roads) {
    const y = 0.24 + w * 0.02; // vias maiores por cima nos cruzamentos
    for (let i = 0; i < p.length - 1; i++) {
      let [ax, az] = p[i], [bx, bz] = p[i + 1];
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      const ex = (dx / L) * w * 0.5, ez = (dz / L) * w * 0.5;
      if (i > 0) { ax -= ex; az -= ez; }
      if (i < p.length - 2) { bx += ex; bz += ez; }
      const nx = (-dz / L) * w * 0.5, nz = (dx / L) * w * 0.5;
      pos.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, ax - nx, y, az - nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/* ---------- camadas instanciadas ---------- */

function Instanced({ matrices, material, shadows = true, children }: { matrices: THREE.Matrix4[]; material: THREE.Material; shadows?: boolean; children: React.ReactNode }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    matrices.forEach((mt, i) => ref.current!.setMatrixAt(i, mt));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [matrices]);
  if (!matrices.length) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, matrices.length]} material={material} castShadow={shadows} receiveShadow={shadows}>
      {children}
    </instancedMesh>
  );
}

/** Árvores dentro dos parques reais: copa baixa e larga, como no cerrado urbano. */
function treesIn(parks: number[][][], water: number[][][]) {
  const rnd = seeded(11);
  const out: THREE.Matrix4[] = [];
  const o = new THREE.Object3D();
  for (const park of parks) {
    const xs = park.map((p) => p[0]), zs = park.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const n = Math.min(180, Math.round(((x1 - x0) * (z1 - z0)) / 20));
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      if (!inPolygon(x, z, park) || water.some((w) => inPolygon(x, z, w))) continue;
      const s = 0.35 + rnd() * 0.45;
      o.position.set(x, s * 0.9, z);
      o.rotation.set(0, rnd() * 6.28, 0);
      o.scale.set(s * 1.35, s, s * 1.35);
      o.updateMatrix();
      out.push(o.matrix.clone());
    }
  }
  return out;
}

/** Postes nas vias principais, a cada 35 m. */
function lampsOn(roads: CityJson["roads"]) {
  const out: THREE.Matrix4[] = [];
  const o = new THREE.Object3D();
  const STEP = 3.5;
  for (const { w, p } of roads) {
    if (w < 1.6) continue;
    let next = 0;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      for (; next < L; next += STEP) {
        const t = next / L;
        o.position.set(ax + (bx - ax) * t, 0.9, az + (bz - az) * t);
        o.updateMatrix();
        out.push(o.matrix.clone());
      }
      next -= L;
    }
  }
  return out;
}

export default function City({ m, water }: { m: CityMaterials; water: (g: THREE.BufferGeometry) => React.ReactNode }) {
  const data = useCityData();
  const layers = useMemo(() => {
    if (!data) return null;
    const { json, bin } = data;
    return {
      buildings: buildingsGeometry(bin),
      water: flatPolygons(json.water, 0.16),
      parks: flatPolygons(json.parks, 0.07),
      roads: roadRibbons(json.roads),
      trees: treesIn(json.parks, json.water),
      lamps: lampsOn(json.roads),
    };
  }, [data]);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[200, 0, 0]} receiveShadow material={m.ground}>
        <planeGeometry args={[9000, 9000]} />
      </mesh>
      {layers && (
        <>
          {layers.parks && <mesh geometry={layers.parks} material={m.lawn} receiveShadow />}
          <mesh geometry={layers.roads} material={m.road} receiveShadow />
          {layers.water && water(layers.water)}
          <mesh geometry={layers.buildings} material={[m.facade, m.roof]} castShadow receiveShadow />
          <Instanced matrices={layers.trees} material={m.tree}>
            <icosahedronGeometry args={[1, 0]} />
          </Instanced>
          <Instanced matrices={layers.lamps} material={m.lamp} shadows={false}>
            <sphereGeometry args={[0.16, 6, 4]} />
          </Instanced>
        </>
      )}
      <Monuments m={m} />
    </group>
  );
}
