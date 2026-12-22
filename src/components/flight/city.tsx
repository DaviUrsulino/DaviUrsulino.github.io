"use client";
/* eslint-disable react-hooks/immutability -- R3F: atualizar uniformes e visibilidade dentro de useFrame é o padrão do React Three Fiber. */

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import Monuments from "./monuments";
import { MONUMENTS } from "./world";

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

/**
 * Textura de variação larga (tileável, 1 repetição = 1800 unidades): quatro ruídos fbm em escalas diferentes,
 * um por canal. Trocar ~12 ruídos por pixel por uma leitura de textura é o maior corte de custo do chão e das fachadas.
 */
function macroTexture() {
  const N = 256, data = new Uint8Array(N * N * 4);
  const lattice = (cells: number, seed: number) => {
    const rnd = seeded(seed), g = new Float32Array(cells * cells);
    for (let i = 0; i < g.length; i++) g[i] = rnd();
    return (u: number, v: number) => {
      const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y);
      const fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const at = (a: number, b: number) => g[(((b % cells) + cells) % cells) * cells + (((a % cells) + cells) % cells)];
      return at(i, j) * (1 - sx) * (1 - sy) + at(i + 1, j) * sx * (1 - sy) + at(i, j + 1) * (1 - sx) * sy + at(i + 1, j + 1) * sx * sy;
    };
  };
  const fbm = (cells: number, seed: number) => {
    const o = [lattice(cells, seed), lattice(cells * 2, seed + 1), lattice(cells * 4, seed + 2)];
    return (u: number, v: number) => (o[0](u, v) * 0.57 + o[1](u, v) * 0.29 + o[2](u, v) * 0.14);
  };
  const chans = [fbm(3, 41), fbm(12, 52), fbm(6, 63), fbm(36, 74)];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) for (let c = 0; c < 4; c++) data[(y * N + x) * 4 + c] = Math.round(Math.min(1, Math.max(0, chans[c](x / N, y / N))) * 255);
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Ruído de valor 2D e fbm em GLSL, usado para variar cor do chão, sujar fachadas e ondular a água sem texturas extras. */
const NOISE_GLSL = `
float nh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float nv(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(nh(i),nh(i+vec2(1,0)),f.x), mix(nh(i+vec2(0,1)),nh(i+vec2(1,1)),f.x), f.y); }
float nfbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*nv(p); p*=2.07; a*=.5; } return v; }
// ruído de valor com derivada analítica: (valor, d/dx, d/dy)
vec3 nd(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f), du=6.*f*(1.-f);
  float a=nh(i), b=nh(i+vec2(1,0)), c=nh(i+vec2(0,1)), d=nh(i+vec2(1,1));
  return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*vec2((b-a)+(a-b-c+d)*u.y, (c-a)+(a-b-c+d)*u.x)); }
float nfbm2(vec2 p){ return nv(p)*.67 + nv(p*2.11+7.3)*.33; }
`;
/** Leitura da textura de variação larga (ver macroTexture). Quem usa precisa ligar o uniforme uMacro. */
const MACRO_GLSL = `uniform sampler2D uMacro;
vec4 macro(vec2 wp){ return texture2D(uMacro, wp / 1800.0); }
`;

type Shader = { vertexShader: string; fragmentShader: string; uniforms: Record<string, { value: unknown }> };

/** Injeta a posição de mundo (varying vWP) e, opcionalmente, o atributo por prédio aB (varying vB). */
function withWorldPos(sh: Shader, building = false, instanced = false) {
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", `#include <common>\nvarying vec3 vWP;${building ? "\nattribute vec4 aB;\nvarying vec4 vB;" : ""}`)
    .replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\nvWP = (modelMatrix * ${instanced ? "instanceMatrix * " : ""}vec4(transformed, 1.0)).xyz;${building ? "\nvB = aB;" : ""}`,
    );
}

/** Uniformes compartilhados: relógio, cores do céu (usadas pela água e pelo vidro), sol e posição da câmera. */
function makeEnv() {
  const macro = macroTexture();
  return {
    uT: { value: 0 },
    uNight: { value: 0 },
    uTop: { value: new THREE.Color("#2a5aa8") },
    uMid: { value: new THREE.Color("#8fb3e0") },
    uLow: { value: new THREE.Color("#f4dcb8") },
    uSun: { value: new THREE.Vector3(-0.6, 0.6, 0.3).normalize() },
    uSunCol: { value: new THREE.Color("#ffd9a8") },
    uCam: { value: new THREE.Vector3() },
    uMacro: { value: macro },
  };
}
export type CityEnv = ReturnType<typeof makeEnv>;

/** Água: normal procedural animada + Fresnel que reflete o céu. Serve ao lago e aos espelhos d'água. */
function waterMaterial(env: CityEnv, o: { color: string; amp: number; scale: number; key: string }) {
  const mat = new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.3, metalness: 0 });
  mat.customProgramCacheKey = () => o.key;
  mat.onBeforeCompile = (sh: Shader) => {
    Object.assign(sh.uniforms, { uMacro: env.uMacro, uT: env.uT, uNight: env.uNight, uSkyTop: env.uTop, uSkyMid: env.uMid, uSkyLow: env.uLow, uSun: env.uSun, uSunCol: env.uSunCol });
    withWorldPos(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWP;\nuniform float uT,uNight;\nuniform vec3 uSkyTop,uSkyMid,uSkyLow,uSun,uSunCol;\n${NOISE_GLSL}${MACRO_GLSL}`)
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        vec3 wnW = vec3(0.0, 1.0, 0.0);
        {
          vec2 p = vWP.xz * ${o.scale.toFixed(3)};
          vec2 g = vec2(0.0);
          for (int i = 0; i < 3; i++) {
            float k = pow(2.15, float(i));
            vec2 q = p * k + vec2(uT * (0.05 + 0.03 * float(i)), -uT * 0.035 * k * 0.4) + float(i) * 13.7;
            g += nd(q).yz / k * 0.5;
          }
          // com a distância as ondas somem: o brilho fica por conta do Fresnel
          float fade = exp(-length(vViewPosition) * 0.0035);
          wnW = normalize(vec3(-g.x * ${o.amp.toFixed(3)} * fade, 1.0, -g.y * ${o.amp.toFixed(3)} * fade));
          normal = normalize((viewMatrix * vec4(wnW, 0.0)).xyz);
        }`,
      )
      .replace(
        "#include <opaque_fragment>",
        `{
          vec3 V = normalize(cameraPosition - vWP);
          float fr = 0.06 + 0.94 * pow(1.0 - clamp(dot(wnW, V), 0.0, 1.0), 4.0);
          vec3 R = reflect(-V, wnW);
          float ry = max(R.y, 0.0);
          vec3 sky = mix(uSkyLow, uSkyMid, smoothstep(0.0, 0.3, ry));
          sky = mix(sky, uSkyTop, smoothstep(0.25, 1.0, ry));
          float sd = max(dot(R, uSun), 0.0);
          sky += uSunCol * (pow(sd, 260.0) * 4.0 + pow(sd, 40.0) * 0.1) * (1.0 - uNight * 0.95);
          // tom da água varia levemente (profundidade, algas)
          outgoingLight *= 0.92 + 0.16 * macro(vWP.xz).a * ${o.amp > 0.3 ? '1.0' : '0.0'};
          outgoingLight = mix(outgoingLight, sky, clamp(fr * 0.95, 0.0, 1.0));
        }
        #include <opaque_fragment>`,
      );
  };
  return mat;
}

/** Copa e tronco: duas bolotas irregulares (suaves) sobre um tronco curto. Origem no pé da árvore. */
function treeGeometry(lobes: number, detail: number) {
  const parts: THREE.BufferGeometry[] = [];
  const defs = [
    { r: 0.52, o: [0, 0.78, 0], s: 1 },
    { r: 0.36, o: [0.3, 0.62, 0.18], s: 2 },
    { r: 0.3, o: [-0.26, 0.58, -0.2], s: 3 },
  ].slice(0, lobes);
  for (const { r, o, s } of defs) {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    g = mergeVertices(g, 1e-4);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + 0.17 * Math.sin(x * 3.7 + s * 1.3) * Math.cos(z * 3.1 + y * 2.2 + s) + 0.1 * Math.sin(y * 5.3 + x * 2.1 + s * 2.1);
      p.setXYZ(i, x * k * r * 1.15 + o[0], y * k * r * 0.82 + o[1], z * k * r * 1.15 + o[2]);
    }
    // sem o fundo da copa: nunca é visto e custa triângulos
    const ix = g.index!.array as Uint32Array | Uint16Array;
    const keep: number[] = [];
    for (let i = 0; i < ix.length; i += 3) {
      if (Math.min(p.getY(ix[i]), p.getY(ix[i + 1]), p.getY(ix[i + 2])) > o[1] - r * 0.55) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    }
    g.setIndex(keep);
    g.computeVertexNormals();
    const n = p.count;
    const col = new Float32Array(n * 3).fill(1);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    parts.push(g);
  }
  const trunk = new THREE.CylinderGeometry(0.035, 0.06, 0.5, 5, 1);
  trunk.translate(0, 0.25, 0);
  trunk.deleteAttribute("uv");
  const tc = new Float32Array(trunk.attributes.position.count * 3);
  for (let i = 0; i < tc.length; i += 3) { tc[i] = 0.34; tc[i + 1] = 0.25; tc[i + 2] = 0.19; }
  trunk.setAttribute("color", new THREE.BufferAttribute(tc, 3));
  parts.push(trunk);
  return mergeGeometries(parts)!;
}

/** Material das árvores. `mode` near: só perto da câmera (com sombra); far: o resto, numa malha mínima. */
function treeMaterial(env: CityEnv, mode: "near" | "far") {
  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, vertexColors: true });
  mat.customProgramCacheKey = () => `tree-${mode}`;
  const R2 = 270 * 270;
  mat.onBeforeCompile = (sh: Shader) => {
    sh.uniforms.uCam = env.uCam;
    withWorldPos(sh, false, true);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uCam;\nvarying float vLY;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vLY = position.y;
        {
          vec3 ip = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vec3 dd = ip - uCam;
          float d2 = dot(dd, dd);
          // as duas malhas se complementam: sem sobreposição e sem furo na fronteira
          ${mode === "near" ? `if (d2 > ${R2.toFixed(1)}) transformed *= 0.0;` : `if (d2 < ${(R2 * 0.92).toFixed(1)}) transformed *= 0.0;`}
        }`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWP;\nvarying float vLY;\n${NOISE_GLSL}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          // copa mais escura embaixo e por dentro, mais clara no topo; salpicado de folhas
          diffuseColor.rgb *= 0.5 + 0.7 * smoothstep(0.1, 1.3, vLY);
          float leaf = nv(vWP.xz * 7.0 + vWP.y * 5.0);
          diffuseColor.rgb *= 0.78 + 0.44 * leaf;
        }`,
      );
  };
  return mat;
}

/** Materiais compartilhados. `night.value` acende janelas; postes e farol são controlados pela cena. */
export function useCityMaterials() {
  return useMemo(() => {
    const env = makeEnv();
    const night = env.uNight;

    const facade = new THREE.MeshStandardMaterial({ map: facadeTexture(), vertexColors: true, roughness: 0.72, metalness: 0.05, flatShading: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
    facade.customProgramCacheKey = () => "facade";
    facade.onBeforeCompile = (sh: Shader) => {
      Object.assign(sh.uniforms, { uMacro: env.uMacro, uNight: env.uNight, uSky: env.uMid });
      withWorldPos(sh, true);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uNight;\nuniform vec3 uSky;\nvarying vec3 vWP;\nvarying vec4 vB;\n" + NOISE_GLSL + MACRO_GLSL)
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          if (vB.w > 0.5) {
            // telhado: classe por prédio (concreto, manta branca, telha, metal, piche), equipamentos e manchas pelo mundo
            float s = vB.x;
            vec3 col = vec3(0.17, 0.165, 0.155);
            col = mix(col, vec3(0.4, 0.4, 0.38), step(0.5, s));
            col = mix(col, vec3(0.24, 0.085, 0.05), step(0.66, s));
            col = mix(col, vec3(0.1, 0.15, 0.16), step(0.78, s));
            col = mix(col, vec3(0.05, 0.05, 0.055), step(0.88, s));
            col *= 0.8 + 0.4 * vB.y;
            vec2 q = vWP.xz * 1.1111;
            vec2 ci = floor(q), cf = fract(q);
            float hh = nh(ci + floor(vB.x * 97.0));
            // casa de máquinas / ar-condicionado
            vec2 c0 = vec2(nh(ci + 3.1), nh(ci + 7.7)) * 0.4 + 0.1;
            vec2 sz = vec2(0.16 + 0.26 * nh(ci + 1.3), 0.14 + 0.26 * nh(ci + 9.1));
            vec2 d = abs(cf - c0 - sz * 0.5) - sz * 0.5;
            float dm = max(d.x, d.y);
            float box = step(dm, 0.0) * step(0.55, hh);
            col = mix(col, vec3(0.2, 0.2, 0.2), box);
            col = mix(col, col * 1.6 + 0.02, box * step(-0.035, dm) * 0.7);
            // caixa d'água redonda
            float tank = step(length(cf - vec2(0.72, 0.3)), 0.12) * step(0.9, hh);
            col = mix(col, vec3(0.45, 0.47, 0.5), tank);
            // manchas de umidade e remendos
            col *= 0.82 + 0.34 * nfbm2(q * 2.5 + vB.x * 30.0);
            diffuseColor.rgb = col;
          } else {
            // térreo e base mais escuros (sujeira, sombra de marquise), ficando limpo com a altura
            float base = smoothstep(0.0, 0.9, vWP.y);
            diffuseColor.rgb *= mix(0.66, 1.0, base);
            // manchas de escorrimento verticais, estáveis por prédio e coluna de janela
            float streak = nv(vec2(vMapUv.x * 1.7, vWP.y * 0.55 + floor(vMapUv.x) * 3.1));
            diffuseColor.rgb *= 1.0 - 0.16 * smoothstep(0.45, 0.95, streak);
            // variação larga de tom pela cidade (poluição, tinta, idade) e de um prédio para o outro
            diffuseColor.rgb *= 0.9 + 0.2 * macro(vWP.xz).a;
            diffuseColor.rgb *= 0.88 + 0.24 * vB.y;
            // poucas torres comerciais (acima de ~7 andares) viram pele de vidro: cinza-esverdeado, grafite ou bronze (Brasília é concreto claro, não vidro azul)
            float tall = step(2.0, vB.z * 12.0);
            float glassy = tall * step(vB.x, 0.18);
            vec2 f0 = fract(vMapUv);
            float gm = step(0.03, f0.x) * step(f0.x, 0.97) * step(0.1, f0.y) * step(f0.y, 0.9) * glassy;
            vec3 gc = vec3(0.1, 0.12, 0.12);
            gc = mix(gc, vec3(0.09, 0.11, 0.1), step(0.25, vB.y));
            gc = mix(gc, vec3(0.1, 0.11, 0.13), step(0.5, vB.y));
            gc = mix(gc, vec3(0.17, 0.12, 0.08), step(0.75, vB.y));
            gc *= 0.75 + 0.7 * nv(vec2(floor(vMapUv.x * 0.5), floor(vMapUv.y * 0.5)) * 0.9 + vB.x * 40.0);
            diffuseColor.rgb = mix(diffuseColor.rgb, gc, gm);
          }`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          {
            float glassy2 = step(2.0, vB.z * 12.0) * step(vB.x, 0.18);
            roughnessFactor = mix(mix(roughnessFactor, 0.2, glassy2), 0.92, step(0.5, vB.w));
          }`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          {
            vec2 cell = floor(vMapUv);
            vec2 f = fract(vMapUv);
            float glassy = step(2.0, vB.z * 12.0) * step(vB.x, 0.18);
            float roofMask = 1.0 - step(0.5, vB.w);
            float win = roofMask * mix(step(0.09, f.x) * step(f.x, 0.94) * step(0.41, f.y) * step(f.y, 0.84),
                            step(0.03, f.x) * step(f.x, 0.97) * step(0.1, f.y) * step(f.y, 0.9), glassy);
            float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
            // reflexo do céu nos vidros, mais forte em ângulo rasante
            float fres = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
            totalEmissiveRadiance += uSky * (0.04 + 0.22 * fres) * win * (0.25 + 0.75 * glassy) * (1.0 - uNight);
            vec3 warm = mix(vec3(1.0, 0.76, 0.42), vec3(0.78, 0.88, 1.0), step(0.75, fract(h * 7.0)));
            totalEmissiveRadiance += warm * win * step(h, 0.4) * uNight * 2.2;
          }`,
        );
    };

    // Gramados da Esplanada dos Ministérios: faixa entre a Catedral e o Congresso, no Eixo Monumental
    const cat = MONUMENTS.catedral, con = MONUMENTS.congresso;
    const ax = Math.atan2(con.z - cat.z, con.x - cat.x);
    const esplanada = { value: new THREE.Vector4(cat.x + Math.cos(ax) * 8, cat.z + Math.sin(ax) * 8, con.x - Math.cos(ax) * 16, con.z - Math.sin(ax) * 16) };
    const ground = new THREE.MeshStandardMaterial({ map: cerradoTexture(), roughness: 1 });
    ground.customProgramCacheKey = () => "ground";
    ground.onBeforeCompile = (sh: Shader) => {
      sh.uniforms.uEsp = esplanada;
      sh.uniforms.uMacro = env.uMacro;
      withWorldPos(sh);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;\nuniform vec4 uEsp;\n" + NOISE_GLSL + MACRO_GLSL)
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          {
            // a textura só dá o grão; a cor vem da paleta do cerrado variando em manchas largas
            float grain = mix(1.0, clamp(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) / 0.22, 0.6, 1.4), 1.0 - smoothstep(0.02, 0.2, length(fwidth(vWP.xz)) * 0.1));
            vec4 mc = macro(vWP.xz);
            float big = mc.r;
            float mid = mc.g;
            float soil = smoothstep(0.5, 0.72, mc.b);
            vec3 dry = vec3(0.25, 0.21, 0.125);
            vec3 green = vec3(0.1, 0.145, 0.06);
            vec3 red = vec3(0.24, 0.12, 0.065);
            vec3 c = mix(dry, green, smoothstep(0.35, 0.7, big));
            c = mix(c, red, soil * 0.55);
            c *= 0.8 + 0.4 * mid;
            // gramado da Esplanada, com a borda irregular
            vec2 pa = uEsp.xy, pb = uEsp.zw, pp = vWP.xz - pa, ab = pb - pa;
            float tt = clamp(dot(pp, ab) / dot(ab, ab), 0.0, 1.0);
            float de = length(pp - ab * tt) + (nv(vWP.xz * 0.12) - 0.5) * 3.0;
            float esp = 1.0 - smoothstep(14.0, 17.0, de);
            c = mix(c, mix(vec3(0.075, 0.13, 0.04), vec3(0.15, 0.19, 0.065), nv(vWP.xz * 0.03)) * (0.88 + 0.24 * nv(vWP.xz * 0.5)), esp);
            diffuseColor.rgb = c * mix(1.0, grain, 0.45);
          }`,
        );
    };

    // Gramados dos parques: verde de capim aparado, manchado
    const lawn = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
    lawn.customProgramCacheKey = () => "lawn";
    lawn.onBeforeCompile = (sh: Shader) => {
      sh.uniforms.uMacro = env.uMacro;
      withWorldPos(sh);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;\n" + NOISE_GLSL + MACRO_GLSL)
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          {
            float a = macro(vWP.xz).a;
            float b = nv(vWP.xz * 0.5);
            vec3 c = mix(vec3(0.075, 0.13, 0.04), vec3(0.17, 0.2, 0.07), smoothstep(0.3, 0.75, a));
            diffuseColor.rgb = c * (0.88 + 0.24 * b);
          }`,
        );
    };

    // Asfalto: tom variável, trilhas de pneu, faixa central tracejada e bordas; some com a distância
    const road = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 });
    road.customProgramCacheKey = () => "road";
    road.onBeforeCompile = (sh: Shader) => {
      withWorldPos(sh);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 aR;\nvarying vec3 vR;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvR = aR;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;\nvarying vec3 vR;\n" + NOISE_GLSL)
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          {
            float cx = vR.x, along = vR.y, w = vR.z;
            float fw = max(fwidth(cx), 1e-4);
            // ruído fino some com a distância (senão cintila): fq = tamanho do pixel em ciclos
            float fq = length(fwidth(vWP.xz));
            float fine = 1.0 - smoothstep(0.15, 0.6, fq * 7.0);
            vec3 asph = mix(vec3(0.045, 0.047, 0.052), vec3(0.09, 0.09, 0.092), mix(0.5, nv(vWP.xz * 0.9), 1.0 - smoothstep(0.2, 0.8, fq * 3.0)));
            asph *= 1.0 + (nv(vWP.xz * 7.0) - 0.5) * 0.3 * fine;
            // trilhas de pneu mais escuras e lisas nas vias maiores
            float track = (1.0 - smoothstep(0.0, 0.1, abs(abs(cx) - 0.4))) * step(1.0, w);
            asph *= 1.0 - 0.22 * track;
            float vis = 1.0 - smoothstep(0.06, 0.3, fw);
            float lw = max(0.028, fw * 0.9);
            float edge = 1.0 - smoothstep(lw, lw + fw, abs(abs(cx) - 0.9));
            float dash = step(fract(along / 12.0), 0.42);
            float centre = 1.0 - smoothstep(lw, lw + fw, abs(cx));
            // vias expressas: canteiro central cinza e faixas laterais tracejadas
            float big = step(2.1, w);
            float lanes = (1.0 - smoothstep(lw, lw + fw, abs(abs(cx) - 0.5))) * dash * big;
            vec3 white = vec3(0.6, 0.6, 0.58);
            vec3 col = asph;
            col = mix(col, white, edge * vis * 0.75);
            col = mix(col, white, centre * dash * vis * (1.0 - big) * 0.8);
            col = mix(col, vec3(0.2, 0.2, 0.19), (1.0 - smoothstep(0.06, 0.06 + fw, abs(cx))) * big);
            col = mix(col, white, lanes * vis * 0.7);
            diffuseColor.rgb = col;
          }`,
        );
    };

    return {
      night,
      env,
      facade,
      concrete: new THREE.MeshStandardMaterial({ color: "#f2eee6", roughness: 0.55, metalness: 0.02 }),
      concreteDark: new THREE.MeshStandardMaterial({ color: "#cdc7ba", roughness: 0.8 }),
      steel: new THREE.MeshStandardMaterial({ color: "#dfe3e8", roughness: 0.42, metalness: 0.2 }),
      glass: new THREE.MeshStandardMaterial({ color: "#86a9a6", roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.55 }),
      glassDark: new THREE.MeshStandardMaterial({ color: "#26364d", roughness: 0.1, metalness: 0.6 }),
      // vidro claro que reflete o céu: fachadas térreas dos palácios
      glassMid: (() => {
        const g = new THREE.MeshStandardMaterial({ color: "#b6c3bf", roughness: 0.14, metalness: 0.1 });
        g.customProgramCacheKey = () => "glassMid";
        g.onBeforeCompile = (sh: Shader) => {
          sh.uniforms.uSky = env.uMid;
          sh.fragmentShader = sh.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform vec3 uSky;")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            totalEmissiveRadiance += uSky * (0.05 + 0.32 * pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0));`);
        };
        return g;
      })(),
      // pele de vidro modular das torres (Congresso, Rodoviária): mesma janela das fachadas, sem variação por prédio
      tower: new THREE.MeshStandardMaterial({ map: facadeTexture(), roughness: 0.45, metalness: 0.1 }),
      asphalt: new THREE.MeshStandardMaterial({ color: "#2a2c31", roughness: 0.9 }),
      ground,
      lawn,
      road,
      treeNear: treeMaterial(env, "near"),
      treeFar: treeMaterial(env, "far"),
      water: waterMaterial(env, { color: "#2b6078", amp: 0.7, scale: 0.35, key: "lake" }),
      pool: waterMaterial(env, { color: "#2f6280", amp: 0.07, scale: 0.9, key: "pool" }),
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

const TILE = 200; // unidades (2 km): cada bloco de prédios é uma malha com sua própria esfera de corte

/**
 * Prédios do OpenStreetMap, já extrudados pelo script, repartidos em blocos espaciais:
 * a câmera e a sombra só desenham os blocos que enxergam. Cada prédio ganha um id (aB) para variar o material.
 * Também devolve a grade de ocupação para plantar árvores sem atravessar prédios.
 */
function buildingTiles(bin: ArrayBuffer) {
  const [nv, nw, nr] = new Uint32Array(bin, 0, 4);
  let off = 16;
  const pos16 = new Int16Array(bin, off, nv * 3);
  off += nv * 6;
  const uv16 = new Int16Array(bin, off, nv * 2);
  off += nv * 4;
  const col8 = new Uint8Array(bin, off, nv * 3);
  off += nv * 3;
  off += (4 - ((nv * 3) % 4)) % 4;
  const idx = new Uint32Array(bin.slice(off, off + (nw + nr) * 4));
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = pos16[i] / 10;
  const uv = new Float32Array(nv * 2);
  for (let i = 0; i < uv.length; i++) uv[i] = uv16[i] / 8;

  // Cada prédio = n+1 pares (base, topo) de parede, depois n vértices de telhado
  const isPair = (k: number) =>
    k + 1 < nv && pos16[k * 3 + 1] === 0 && pos16[(k + 1) * 3 + 1] > 0 && pos16[k * 3] === pos16[(k + 1) * 3] && pos16[k * 3 + 2] === pos16[(k + 1) * 3 + 2];
  const blds: { v0: number; v1: number; cx: number; cz: number; h: number; x0: number; x1: number; z0: number; z1: number; w0: number; w1: number; r0: number; r1: number }[] = [];
  const aB = new Uint8Array(nv * 4);
  let pw = 0, pr = nw;
  for (let i = 0; i < nv; ) {
    const v0 = i;
    let c = 0;
    while (isPair(i)) { i += 2; c++; }
    i += Math.max(0, c - 1);
    if (c === 0) i = Math.max(i, v0 + 1); // dado inesperado: não trava
    const v1 = Math.min(i, nv);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = v0; k < v1; k++) {
      const x = pos[k * 3], z = pos[k * 3 + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const h = v0 + 1 < nv ? pos[(v0 + 1) * 3 + 1] : 1;
    const w0 = pw; while (pw < nw && idx[pw] < v1) pw += 3;
    const r0 = pr; while (pr < nw + nr && idx[pr] < v1) pr += 3;
    const b = blds.length;
    const h1 = (Math.imul(b + 1, 2654435761) >>> 0) / 4294967295;
    const h2 = (Math.imul(b + 7, 2246822519) >>> 0) / 4294967295;
    const hb = Math.min(255, Math.round((h / 12) * 255));
    for (let k = v0; k < v1; k++) { aB[k * 4] = h1 * 255; aB[k * 4 + 1] = h2 * 255; aB[k * 4 + 2] = hb; aB[k * 4 + 3] = k < v0 + 2 * c ? 0 : 255; } // w: 0 parede, 1 telhado
    blds.push({ v0, v1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, h, x0, x1, z0, z1, w0, w1: pw, r0, r1: pr });
  }

  const attrs = {
    position: new THREE.BufferAttribute(pos, 3),
    uv: new THREE.BufferAttribute(uv, 2),
    color: new THREE.BufferAttribute(new Uint8Array(col8), 3, true),
    aB: new THREE.BufferAttribute(aB, 4, true),
  };

  const tiles = new Map<string, number[]>();
  blds.forEach((b, i) => {
    const key = `${Math.floor(b.cx / TILE)},${Math.floor(b.cz / TILE)}`;
    (tiles.get(key) ?? tiles.set(key, []).get(key)!).push(i);
  });
  const geos: THREE.BufferGeometry[] = [];
  for (const list of tiles.values()) {
    let wn = 0, rn = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, hm = 0;
    for (const i of list) {
      const b = blds[i];
      wn += b.w1 - b.w0; rn += b.r1 - b.r0;
      x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1); hm = Math.max(hm, b.h);
    }
    const ti = new Uint32Array(wn + rn);
    let o = 0;
    for (const i of list) { const b = blds[i]; ti.set(idx.subarray(b.w0, b.w1), o); o += b.w1 - b.w0; }
    for (const i of list) { const b = blds[i]; ti.set(idx.subarray(b.r0, b.r1), o); o += b.r1 - b.r0; }
    const g = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, a);
    g.setIndex(new THREE.BufferAttribute(ti, 1));
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cy = hm / 2;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.hypot(x1 - x0, z1 - z0, hm) / 2 + 1);
    geos.push(g);
  }

  // Ocupação (1 unidade = 10 m): telhados marcam a caixa de cada triângulo
  const occ = new Occupancy();
  for (let i = nw; i < nw + nr; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const xs = [pos[a * 3], pos[b * 3], pos[c * 3]], zs = [pos[a * 3 + 2], pos[b * 3 + 2], pos[c * 3 + 2]];
    occ.box(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), OCC_BUILDING);
  }
  return { geos, occ };
}

/* ---------- grade de ocupação: onde há prédio, via, água ou parque (para plantar árvores) ---------- */

const OCC_BUILDING = 1, OCC_ROAD = 2, OCC_WATER = 4, OCC_PARK = 8;
const OX = -500, OZ = -900, OW = 1800, OH = 1800;

class Occupancy {
  cells = new Uint8Array(OW * OH);
  at(x: number, z: number) {
    const i = Math.floor(x - OX), j = Math.floor(z - OZ);
    return i < 0 || j < 0 || i >= OW || j >= OH ? OCC_WATER : this.cells[j * OW + i];
  }
  mark(x: number, z: number, f: number) {
    const i = Math.floor(x - OX), j = Math.floor(z - OZ);
    if (i >= 0 && j >= 0 && i < OW && j < OH) this.cells[j * OW + i] |= f;
  }
  box(x0: number, z0: number, x1: number, z1: number, f: number) {
    const i0 = Math.max(0, Math.floor(x0 - OX)), i1 = Math.min(OW - 1, Math.floor(x1 - OX));
    const j0 = Math.max(0, Math.floor(z0 - OZ)), j1 = Math.min(OH - 1, Math.floor(z1 - OZ));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.cells[j * OW + i] |= f;
  }
  /** Preenche um polígono por varredura de linhas. */
  polygon(ring: number[][], f: number) {
    let zmin = 1e9, zmax = -1e9;
    for (const [, z] of ring) { zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
    for (let j = Math.max(0, Math.floor(zmin - OZ)); j <= Math.min(OH - 1, Math.floor(zmax - OZ)); j++) {
      const z = j + OZ + 0.5, xs: number[] = [];
      for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
        const [xa, za] = ring[a], [xb, zb] = ring[b];
        if (za > z !== zb > z) xs.push(xa + ((z - za) / (zb - za)) * (xb - xa));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let i = Math.max(0, Math.floor(xs[k] - OX)); i <= Math.min(OW - 1, Math.floor(xs[k + 1] - OX)); i++) this.cells[j * OW + i] |= f;
    }
  }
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

/** Vias: cada polilinha vira uma fita com a largura do tipo de via; aR = (lado -1..1, distância ao longo em metros, largura). */
function roadRibbons(roads: CityJson["roads"]) {
  const pos: number[] = [];
  const aR: number[] = [];
  for (const { w, p } of roads) {
    const y = 0.12 + w * 0.015; // vias maiores por cima nos cruzamentos
    let s = 0;
    for (let i = 0; i < p.length - 1; i++) {
      let [ax, az] = p[i], [bx, bz] = p[i + 1];
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      const ex = (dx / L) * w * 0.5, ez = (dz / L) * w * 0.5;
      let sa = s, sb = s + L;
      if (i > 0) { ax -= ex; az -= ez; sa -= w * 0.5; }
      if (i < p.length - 2) { bx += ex; bz += ez; sb += w * 0.5; }
      s += L;
      const nx = (-dz / L) * w * 0.5, nz = (dx / L) * w * 0.5;
      pos.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, ax - nx, y, az - nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz);
      const A = sa * 10, B = sb * 10;
      aR.push(1, A, w, 1, B, w, -1, A, w, -1, A, w, 1, B, w, -1, B, w);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aR", new THREE.Float32BufferAttribute(aR, 3));
  const nrm = new Float32Array(pos.length);
  for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
  g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
  return g;
}

/* ---------- árvores ---------- */

type TreeSpot = { x: number; z: number; s: number; r: number; c: THREE.Color };

/**
 * Onde plantar: parques reais (densos), calçadas das vias principais e o miolo residencial
 * (superquadras arborizadas), sempre fora de prédios, vias e água.
 */
function plantTrees(json: CityJson, occ: Occupancy) {
  const rnd = seeded(11);
  for (const w of json.water) occ.polygon(w, OCC_WATER);
  for (const { w, p } of json.roads) {
    const r = w * 0.5 + 0.25;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1];
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.5));
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
        occ.box(x - r, z - r, x + r, z + r, OCC_ROAD);
      }
    }
  }
  const parkOcc = new Occupancy();
  for (const pk of json.parks) parkOcc.polygon(pk, OCC_PARK);

  const out: TreeSpot[] = [];
  const col = new THREE.Color();
  const put = (x: number, z: number, big = 1) => {
    const s = (0.5 + rnd() * 0.5) * big;
    // copas em tons de verde, oliva e um pouco de ipê seco: cada árvore é diferente
    col.setHSL(0.17 + rnd() * 0.12, 0.3 + rnd() * 0.3, 0.2 + rnd() * 0.18);
    out.push({ x, z, s, r: rnd() * 6.28, c: col.clone() });
  };
  const free = (x: number, z: number, mask = OCC_BUILDING | OCC_ROAD | OCC_WATER) => !(occ.at(x, z) & mask);

  // Candidatos por classe; depois cada classe é rarefeita até o orçamento (o custo é triângulo, não terreno).
  const thin = (list: number[][], budget: number, big: number) => {
    const p = Math.min(1, budget / Math.max(1, list.length));
    for (const [x, z] of list) if (rnd() < p) put(x, z, big);
  };

  // 1) parques reais
  const parks: number[][] = [];
  for (let j = 0; j < OH; j++) for (let i = 0; i < OW; i++) {
    if (!parkOcc.cells[j * OW + i] || rnd() > 0.4) continue;
    const x = OX + i + rnd(), z = OZ + j + rnd();
    if (free(x, z)) parks.push([x, z]);
  }
  thin(parks, 9000, 1.1);

  // 2) calçadas: duas fileiras ao longo das vias de 11 m ou mais
  const walks: number[][] = [];
  for (const { w, p } of json.roads) {
    if (w < 1.1) continue;
    const off = w * 0.5 + 0.55;
    let carry = 0;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1];
      const L = Math.hypot(bx - ax, bz - az) || 1;
      const nx = -(bz - az) / L, nz = (bx - ax) / L;
      let d = carry;
      for (; d < L; d += 2.6 + rnd() * 1.4) {
        const x = ax + ((bx - ax) * d) / L, z = az + ((bz - az) * d) / L;
        for (const side of [-1, 1]) {
          const tx = x + nx * off * side, tz = z + nz * off * side;
          if (free(tx, tz)) walks.push([tx, tz]);
        }
      }
      carry = d - L;
    }
  }
  thin(walks, 6500, 0.95);

  // 3) miolo residencial: onde há prédios (superquadras) e sobra chão livre
  const B = 8, bw = Math.ceil(OW / B), bh = Math.ceil(OH / B);
  const dens = new Uint16Array(bw * bh);
  for (let j = 0; j < OH; j++) for (let i = 0; i < OW; i++)
    if (occ.cells[j * OW + i] & OCC_BUILDING) dens[Math.floor(j / B) * bw + Math.floor(i / B)]++;
  const fill: number[][] = [];
  for (let j = 0; j < OH; j++) for (let i = 0; i < OW; i++) {
    if (occ.cells[j * OW + i] || parkOcc.cells[j * OW + i]) continue;
    const d = dens[Math.floor(j / B) * bw + Math.floor(i / B)];
    if (d >= 5 && d <= 40 && rnd() < 0.5) fill.push([OX + i + rnd(), OZ + j + rnd()]);
  }
  thin(fill, 9000, 0.9);
  return out;
}

/** Blocos de árvores: cada um é uma malha instanciada com a copa detalhada, ligada só perto da câmera. */
function treeLayers(spots: TreeSpot[], m: CityMaterials) {
  const near = treeGeometry(2, 1);
  const far = (() => {
    const g = new THREE.OctahedronGeometry(0.62, 0);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    g.translate(0, 0.75, 0);
    g.scale(1.1, 0.9, 1.1);
    const col = new Float32Array(g.attributes.position.count * 3).fill(1);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return mergeVertices(g, 1e-4);
  })();
  far.computeVertexNormals();
  const o = new THREE.Object3D();
  const place = (mesh: THREE.InstancedMesh, list: TreeSpot[]) => {
    list.forEach((t, i) => {
      o.position.set(t.x, 0, t.z);
      o.rotation.set(0, t.r, 0);
      o.scale.set(t.s * 0.8, t.s * 0.75, t.s * 0.8);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, t.c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  const group = new THREE.Group();
  const farMesh = new THREE.InstancedMesh(far, m.treeFar, spots.length);
  place(farMesh, spots);
  farMesh.frustumCulled = false;
  group.add(farMesh);

  const T = 120;
  const byTile = new Map<string, TreeSpot[]>();
  for (const t of spots) {
    const k = `${Math.floor(t.x / T)},${Math.floor(t.z / T)}`;
    (byTile.get(k) ?? byTile.set(k, []).get(k)!).push(t);
  }
  const tiles: { mesh: THREE.InstancedMesh; x: number; z: number }[] = [];
  for (const [k, list] of byTile) {
    const [tx, tz] = k.split(",").map(Number);
    const mesh = new THREE.InstancedMesh(near, m.treeNear, list.length);
    place(mesh, list);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    tiles.push({ mesh, x: (tx + 0.5) * T, z: (tz + 0.5) * T });
  }
  return { group, tiles, far: farMesh, geos: [near, far] };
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

export default function City({ m }: { m: CityMaterials }) {
  const data = useCityData();
  const lampsRef = useRef<THREE.InstancedMesh>(null);
  const layers = useMemo(() => {
    if (!data) return null;
    const { json, bin } = data;
    const { geos, occ } = buildingTiles(bin);
    return {
      buildings: geos,
      water: flatPolygons(json.water, 0.16),
      parks: flatPolygons(json.parks, 0.05),
      roads: roadRibbons(json.roads),
      trees: treeLayers(plantTrees(json, occ), m),
      lamps: lampsOn(json.roads),
    };
  }, [data, m]);

  useEffect(() => {
    const mesh = lampsRef.current;
    if (!mesh || !layers) return;
    layers.lamps.forEach((mt, i) => mesh.setMatrixAt(i, mt));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [layers]);

  useFrame(({ camera }) => {
    m.env.uCam.value.copy(camera.position);
    if (!layers) return;
    const { x, z } = camera.position;
    for (const t of layers.trees.tiles) t.mesh.visible = Math.hypot(t.x - x, camera.position.y, t.z - z) < 345;
    if (lampsRef.current) lampsRef.current.visible = m.night.value > 0.02;
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[200, 0, 0]} receiveShadow material={m.ground}>
        <planeGeometry args={[9000, 9000]} />
      </mesh>
      {layers && (
        <>
          {layers.parks && <mesh geometry={layers.parks} material={m.lawn} receiveShadow />}
          <mesh geometry={layers.roads} material={m.road} receiveShadow />
          {layers.water && <mesh geometry={layers.water} material={m.water} />}
          {layers.buildings.map((g, i) => (
            <mesh key={i} geometry={g} material={m.facade} castShadow receiveShadow />
          ))}
          <primitive object={layers.trees.group} />
          {layers.lamps.length > 0 && (
            <instancedMesh ref={lampsRef} args={[undefined, undefined, layers.lamps.length]} material={m.lamp} visible={false}>
              <sphereGeometry args={[0.16, 5, 3]} />
            </instancedMesh>
          )}
        </>
      )}
      <Monuments m={m} />
    </group>
  );
}
