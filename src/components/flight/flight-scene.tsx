"use client";
/* eslint-disable react-hooks/immutability -- R3F: mutar câmera, luzes e materiais dentro de useFrame é o padrão do React Three Fiber (fora do ciclo de render do React). */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { BrightnessContrast, Bloom, EffectComposer, HueSaturation, N8AO, SMAA, TiltShift2, ToneMapping, Vignette } from "@react-three/postprocessing";
import { PerformanceMonitor } from "@react-three/drei";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { CHAPTERS } from "@/content/chapters";
import City, { useCityMaterials, type CityEnv } from "./city";
import { SHOTS } from "./world";
import { DAY_SECONDS, flight, lightOf, rainOf } from "./state";
import Rain from "./rain";
import PhotoTiles, { GOOGLE_TILES_KEY } from "./photo-tiles";

const N = CHAPTERS.length;
/** Hora fixa do modo foto: fim de tarde claro. */
const PHOTO_PHASE = 0.12;
/** Lado do texto por capítulo: o enquadramento empurra o monumento para o lado oposto. */
const SIDE = CHAPTERS.map((c) => (c.kind === "hero" || c.kind === "contact" ? 0 : c.side === "left" ? -1 : 1));
const UP = new THREE.Vector3(0, 1, 0);

/** Curvas de câmera: entre dois monumentos o voo sobe, como um drone, e desce de novo. */
function useFlightPath() {
  return useMemo(() => {
    const pos: THREE.Vector3[] = [];
    const look: THREE.Vector3[] = [];
    CHAPTERS.forEach((c, i) => {
      const s = SHOTS[c.id];
      const p = new THREE.Vector3(...s.pos);
      const l = new THREE.Vector3(...s.look);
      pos.push(p);
      look.push(l);
      const next = CHAPTERS[i + 1];
      if (next) {
        const q = new THREE.Vector3(...SHOTS[next.id].pos);
        const mid = p.clone().lerp(q, 0.5);
        mid.y = Math.max(p.y, q.y) + Math.min(140, p.distanceTo(q) * 0.25);
        pos.push(mid);
        look.push(l.clone().lerp(new THREE.Vector3(...SHOTS[next.id].look), 0.5));
      }
    });
    return {
      pos: new THREE.CatmullRomCurve3(pos, false, "centripetal"),
      look: new THREE.CatmullRomCurve3(look, false, "centripetal"),
      points: pos.length,
    };
  }, []);
}

const SKY = {
  top: [new THREE.Color("#2a5aa8"), new THREE.Color("#173a78"), new THREE.Color("#050b1c")],
  mid: [new THREE.Color("#8fb3e0"), new THREE.Color("#5f78b8"), new THREE.Color("#101d3d")],
  low: [new THREE.Color("#f4dcb8"), new THREE.Color("#f0a46e"), new THREE.Color("#2a2f55")],
};
/** Interpola tarde (0) → pôr do sol (0.5) → noite (1). */
const tri = (arr: THREE.Color[], t: number, out: THREE.Color) =>
  t < 0.5 ? out.copy(arr[0]).lerp(arr[1], t * 2) : out.copy(arr[1]).lerp(arr[2], (t - 0.5) * 2);

const RAIN_GREY = new THREE.Color("#6b7385");

function Sky({ time, wet, env }: { time: React.RefObject<number>; wet: React.RefObject<number>; env: CityEnv }) {
  const u = useMemo(() => ({ uTop: env.uTop, uMid: env.uMid, uLow: env.uLow, uT: env.uT, uSun: env.uSun, uNight: env.uNight, uCloud: { value: 0.35 } }), [env]);
  useFrame(() => {
    const w = wet.current;
    tri(SKY.top, time.current, env.uTop.value).lerp(RAIN_GREY, w * 0.55);
    tri(SKY.mid, time.current, env.uMid.value).lerp(RAIN_GREY, w * 0.6);
    tri(SKY.low, time.current, env.uLow.value).lerp(RAIN_GREY, w * 0.5);
    u.uCloud.value = 0.32 + w * 0.6;
  });
  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[5000, 32, 16]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
        uniforms={u}
        vertexShader={`varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`}
        fragmentShader={`uniform vec3 uTop,uMid,uLow,uSun; uniform float uT,uCloud,uNight; varying vec3 vP;
          float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
          float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
          float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*n2(p); p*=2.03; a*=.5; } return v; }
          void main(){
            vec3 dir = normalize(vP);
            float h = dir.y;
            // gradiente em três tons, com uma faixa de bruma colada no horizonte
            vec3 c = mix(uLow, uMid, smoothstep(-0.02, 0.2, h));
            c = mix(c, uTop, smoothstep(0.18, 0.8, h));
            float sd = max(dot(dir, normalize(uSun)), 0.0);
            vec3 sunTint = mix(vec3(1.0, 0.82, 0.58), vec3(1.0, 0.95, 0.85), smoothstep(0.0, 0.5, uSun.y));
            float day = 1.0 - uNight;
            // halo largo do sol, mais forte perto do horizonte, e o disco
            c += sunTint * (pow(sd, 6.0) * 0.28 + pow(sd, 48.0) * 0.45) * day * (1.0 - smoothstep(0.0, 0.5, h) * 0.5);
            c += sunTint * smoothstep(0.9993, 0.9998, sd) * 2.2 * day * step(0.0, h);
            // estrelas à noite
            vec2 sp = floor(dir.xz / max(0.2, dir.y + 0.3) * 260.);
            float star = step(0.9975, h21(sp)) * uNight * smoothstep(0.05, 0.3, h);
            c += star * 0.9;
            // nuvens: plano projetado acima da câmera, derivando com o vento
            if (h > 0.0) {
              vec2 q = dir.xz / (h + 0.12) * 1.6 + vec2(uT * 0.006, uT * 0.002);
              float d = fbm(q);
              float cover = smoothstep(1.0 - uCloud, 1.0 - uCloud + 0.28, d) * smoothstep(0.0, 0.18, h);
              // base mais escura e topo iluminado na direção do sol
              vec3 cloudLit = mix(uLow * 1.1, vec3(1.0), 0.45) * (1.0 - uNight * 0.8) + sunTint * pow(sd, 3.0) * 0.25 * day;
              vec3 cloudShade = mix(uMid, uTop, 0.5) * 0.8;
              c = mix(c, mix(cloudShade, cloudLit, smoothstep(0.38, 0.9, d)), cover * 0.88);
            }
            gl_FragColor=vec4(c,1.);
          }`}
      />
    </mesh>
  );
}

/** Medição para depuração: com ?debug (ou em dev) expõe chamadas e triângulos por quadro em __flight.stats. */
function Stats() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useMemo(() => {
    if (!flight.debug) return;
    gl.info.autoReset = false;
    (flight as unknown as { three: unknown }).three = { scene, gl };
  }, [gl, scene]);
  useFrame(() => {
    if (!flight.debug) return;
    const r = gl.info.render;
    (flight as unknown as { stats: unknown }).stats = { calls: r.calls, triangles: r.triangles, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures };
    gl.info.reset();
  }, -1);
  return null;
}

function World({ shadowSize, photo, onPhotoFail }: { shadowSize: number; photo: boolean; onPhotoFail: () => void }) {
  const m = useCityMaterials();
  const path = useFlightPath();
  const { camera, size, gl } = useThree();
  const frame = useRef(0);
  const fog = useRef<THREE.Fog>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const time = useRef(0);
  const wet = useRef(0);
  const u = useRef(0);
  const lookV = useRef(new THREE.Vector3());
  const p = useMemo(() => new THREE.Vector3(), []);
  const fogColor = useMemo(() => new THREE.Color(), []);

  // Mudou a resolução do mapa de sombra: descarta o mapa antigo para o three criar outro
  useEffect(() => {
    const sh = sun.current?.shadow;
    if (sh?.map) { sh.map.dispose(); sh.map = null; }
  }, [shadowSize]);


  useFrame((state, dt) => {
    // Capítulo atual (float) vira parâmetro da curva: cada capítulo ocupa 2 pontos (ele + meio do caminho)
    const target = Math.min(N - 1, Math.max(0, flight.chapter));
    const k = flight.reduce ? 1 : 1 - Math.exp(-dt * 3.2);
    u.current += (target - u.current) * k;
    const param = Math.min(1, (u.current * 2) / (path.points - 1));
    path.pos.getPoint(param, p);
    path.look.getPoint(param, lookV.current);

    // Leve deriva e parallax do ponteiro para a cena respirar
    const t = state.clock.elapsedTime;
    const drift = flight.reduce ? 0 : 1;
    camera.position.set(p.x + Math.sin(t * 0.21) * 0.8 * drift + state.pointer.x * 1.4 * drift, p.y + Math.sin(t * 0.17) * 0.4 * drift + state.pointer.y * 0.6 * drift, p.z);
    // Desloca o olhar para o lado do texto, então o monumento aparece do outro lado (só em telas largas)
    if (size.width >= 1024) {
      const i0 = Math.floor(u.current), i1 = Math.min(N - 1, i0 + 1), fr = u.current - i0;
      const side = THREE.MathUtils.lerp(SIDE[i0], SIDE[i1], fr);
      const fwd = lookV.current.clone().sub(camera.position);
      const right = fwd.clone().cross(UP).normalize();
      lookV.current.addScaledVector(right, side * fwd.length() * 0.3);
    }
    camera.lookAt(lookV.current);
    const cam = camera as THREE.PerspectiveCamera;
    const fov = size.width < 760 ? 58 : 40;
    // Plano de corte próximo acompanha a altura: no alto, a precisão de profundidade vai para longe e o chão para de piscar
    const near = THREE.MathUtils.clamp(cam.position.y * 0.04, 0.3, 18);
    if (cam.fov !== fov || Math.abs(cam.near - near) > near * 0.15) { cam.fov = fov; cam.near = near; cam.updateProjectionMatrix(); }

    // Relógio do ambiente: um dia inteiro a cada DAY_SECONDS, independente do scroll
    if (photo) flight.phase = PHOTO_PHASE; // a foto é de dia: sem ciclo, sem chuva
    else if (!flight.paused && !flight.reduce) flight.phase = (flight.phase + dt / DAY_SECONDS) % 1;
    time.current = lightOf(flight.phase);
    wet.current += (rainOf(flight.phase) - wet.current) * Math.min(1, dt * 0.8);
    const night = THREE.MathUtils.smoothstep(time.current, 0.62, 0.95);
    tri(SKY.low, time.current, fogColor).lerp(RAIN_GREY, wet.current * 0.5);
    if (fog.current) {
      fog.current.color.copy(fogColor);
      fog.current.near = THREE.MathUtils.lerp(700, 120, wet.current);
      fog.current.far = THREE.MathUtils.lerp(3600, 900, wet.current);
    }
    if (sun.current) {
      sun.current.intensity = photo ? 0.5 : THREE.MathUtils.lerp(3.2, 0.12, night) * (1 - wet.current * 0.6);
      sun.current.color.setHSL(0.085, THREE.MathUtils.lerp(0.45, 0.85, time.current), THREE.MathUtils.lerp(0.9, 0.62, time.current));
      m.env.uSunCol.value.copy(sun.current.color);
      // A sombra acompanha o ponto para onde a câmera olha: frustum pequeno, sombra nítida na cidade inteira
      const tgt = lookV.current;
      const elev = THREE.MathUtils.lerp(0.9, 0.22, time.current);
      sun.current.position.set(tgt.x - 160 * Math.cos(elev), 160 * Math.sin(elev) + 20, tgt.z + 60);
      sun.current.target.position.set(tgt.x, 0, tgt.z);
      sun.current.target.updateMatrixWorld();
      m.env.uSun.value.set(-Math.cos(elev) * 160, Math.sin(elev) * 160 + 20, 60).normalize();
      const span = THREE.MathUtils.clamp(camera.position.y * 1.4, 40, 260);
      const sc = sun.current.shadow.camera;
      if (sc.right !== span) {
        sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span;
        sc.updateProjectionMatrix();
      }
    }
    // Lá do alto a sombra mal aparece e custa quase um segundo quadro da cidade inteira: atualiza só de vez em quando
    frame.current++;
    const high = camera.position.y > 260;
    gl.shadowMap.autoUpdate = !high;
    if (high && frame.current % 24 === 0) gl.shadowMap.needsUpdate = true;
    if (hemi.current) hemi.current.intensity = photo ? 1.05 : THREE.MathUtils.lerp(1.15, 0.28, night);
    m.night.value = night;
    m.lamp.opacity = night;
    m.ground.roughness = 1 - wet.current * 0.45;
    m.road.roughness = 0.9 - wet.current * 0.55;
    m.env.uT.value = t;
    m.beacon.emissiveIntensity = 0.6 + night * 3 * (0.6 + 0.4 * Math.sin(t * 3));
  });

  return (
    <>
      <fog ref={fog} attach="fog" args={["#e8d2b4", 700, 3600]} />
      <Sky time={time} wet={wet} env={m.env} />
      <hemisphereLight ref={hemi} args={["#cfe0ff", "#6f6a58", 1.15]} />
      <directionalLight
        ref={sun}
        position={[-120, 140, 90]}
        intensity={3.2}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-camera-far={600}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
      />
      {photo ? <PhotoTiles onFail={onPhotoFail} coarse={size.width < 760} /> : <><City m={m} /><Rain amount={wet} /></>}
    </>
  );
}

/**
 * Níveis de qualidade: 2 = tudo; 1 = sem oclusão de ambiente; 0 = sem tilt-shift, bloom nem sombras, resolução menor.
 * O PerformanceMonitor desce e sobe sozinho conforme o tempo de quadro do aparelho.
 */
type Tier = 0 | 1 | 2;
const initialTier = (): Tier => {
  if (typeof window === "undefined") return 2;
  const q = new URLSearchParams(location.search).get("tier");
  if (q === "0" || q === "1" || q === "2") return Number(q) as Tier;
  const weak = matchMedia("(pointer: coarse)").matches || innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) <= 4;
  return weak ? 1 : 2;
};

/** Pós-processamento: oclusão de ambiente tira o aspecto de massinha, bloom acende a noite, correção de cor fecha o conjunto. */
function Post({ tier }: { tier: Tier }) {
  const { size } = useThree();
  const wide = size.width >= 760;
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {tier === 2 && wide ? <N8AO screenSpaceRadius aoRadius={30} distanceFalloff={0.25} intensity={2.2} halfRes quality="medium" /> : <></>}
      {tier >= 1 ? <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.9} /> : <></>}
      {tier >= 1 && wide ? <TiltShift2 blur={0.15} taper={0.6} start={[0.5, 0.45]} end={[0.5, 0.95]} samples={8} /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <HueSaturation saturation={-0.06} />
      <BrightnessContrast brightness={0.0} contrast={0.07} />
      <SMAA />
      <Vignette offset={0.3} darkness={0.45} />
    </EffectComposer>
  );
}

export default function FlightScene() {
  const [tier, setTier] = useState<Tier>(initialTier);
  // Foto real quando há chave; qualquer falha (domínio, cota, rede) devolve a maquete
  const [photoFailed, setPhotoFailed] = useState(false);
  const photo = GOOGLE_TILES_KEY !== "" && !photoFailed;
  useEffect(() => { flight.photo = photo; }, [photo]);
  const locked = useMemo(() => typeof window !== "undefined" && new URLSearchParams(location.search).has("tier"), []);
  const small = typeof window !== "undefined" && innerWidth < 760;
  // Nos primeiros segundos o quadro cai por causa de compilação de shaders e download da cidade: não conta como aparelho lento
  const born = useRef(0);
  useEffect(() => { born.current = performance.now(); }, []);
  const settled = () => performance.now() - born.current > 7000;
  return (
    <Canvas
      shadows={tier > 0}
      dpr={tier === 2 ? [1, 1.25] : tier === 1 ? 1 : 0.8}
      gl={{ antialias: false, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }}
      camera={{ position: SHOTS.inicio.pos, fov: 40, near: 0.5, far: 12000 }}
      frameloop="always"
    >
      {!locked && (
        <PerformanceMonitor
          ms={250}
          iterations={6}
          bounds={(refreshrate) => (refreshrate > 90 ? [50, 90] : [40, 58])}
          flipflops={2}
          onDecline={() => settled() && setTier((t) => Math.max(0, t - 1) as Tier)}
          onIncline={() => settled() && setTier((t) => Math.min(initialTier() === 2 ? 2 : 1, t + 1) as Tier)}
        />
      )}
      <World shadowSize={small || tier < 2 ? 1024 : 2048} photo={photo} onPhotoFail={() => setPhotoFailed(true)} />
      <Stats />
      <Post tier={tier} />
    </Canvas>
  );
}
