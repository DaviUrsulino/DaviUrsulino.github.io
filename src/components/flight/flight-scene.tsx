"use client";
/* eslint-disable react-hooks/immutability -- R3F: mutar câmera, luzes e materiais dentro de useFrame é o padrão do React Three Fiber (fora do ciclo de render do React). */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { CHAPTERS } from "@/content/chapters";
import City, { useCityMaterials } from "./city";
import { SHOTS } from "./world";
import { DAY_SECONDS, flight, lightOf, rainOf } from "./state";
import Rain from "./rain";

const N = CHAPTERS.length;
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

function Sky({ time, wet }: { time: React.RefObject<number>; wet: React.RefObject<number> }) {
  const u = useMemo(
    () => ({
      uTop: { value: new THREE.Color() },
      uMid: { value: new THREE.Color() },
      uLow: { value: new THREE.Color() },
      uT: { value: 0 },
      uCloud: { value: 0.35 },
      uNight: { value: 0 },
    }),
    [],
  );
  useFrame((state) => {
    const w = wet.current;
    tri(SKY.top, time.current, u.uTop.value).lerp(RAIN_GREY, w * 0.55);
    tri(SKY.mid, time.current, u.uMid.value).lerp(RAIN_GREY, w * 0.6);
    tri(SKY.low, time.current, u.uLow.value).lerp(RAIN_GREY, w * 0.5);
    u.uT.value = state.clock.elapsedTime;
    u.uCloud.value = 0.32 + w * 0.6;
    u.uNight.value = THREE.MathUtils.smoothstep(time.current, 0.6, 1);
  });
  return (
    <mesh renderOrder={-1}>
      <sphereGeometry args={[5000, 48, 24]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
        uniforms={u}
        vertexShader={`varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`}
        fragmentShader={`uniform vec3 uTop,uMid,uLow; uniform float uT,uCloud,uNight; varying vec3 vP;
          float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
          float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
          float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n2(p); p*=2.03; a*=.5; } return v; }
          void main(){
            float h=vP.y;
            vec3 c=mix(uLow,uMid,smoothstep(-0.02,0.16,h)); c=mix(c,uTop,smoothstep(0.16,0.75,h));
            // estrelas à noite
            vec2 sp = floor(vP.xz / max(0.2, vP.y + 0.3) * 260.);
            float star = step(0.9975, h21(sp)) * uNight * smoothstep(0.05, 0.3, h);
            c += star * 0.9;
            // nuvens: plano projetado acima da câmera, derivando com o vento
            if (h > 0.0) {
              vec2 q = vP.xz / (h + 0.12) * 1.6 + vec2(uT * 0.006, uT * 0.002);
              float d = fbm(q);
              float cover = smoothstep(1.0 - uCloud, 1.0 - uCloud + 0.28, d) * smoothstep(0.0, 0.18, h);
              vec3 cloudLit = mix(uLow * 1.08, vec3(1.0), 0.35) * (1.0 - uNight * 0.8);
              vec3 cloudShade = mix(uMid, uTop, 0.5) * 0.85;
              c = mix(c, mix(cloudShade, cloudLit, smoothstep(0.4, 0.9, d)), cover * 0.85);
            }
            gl_FragColor=vec4(c,1.);
          }`}
      />
    </mesh>
  );
}

function World() {
  const m = useCityMaterials();
  // Água: brilho especular do céu sem renderizar a cidade duas vezes (o reflexo planar custava um quadro inteiro)
  const water = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a6798", roughness: 0.22, metalness: 0.15 }), []);
  const path = useFlightPath();
  const { camera, size } = useThree();
  const fog = useRef<THREE.Fog>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const time = useRef(0);
  const wet = useRef(0);
  const u = useRef(0);
  const lookV = useRef(new THREE.Vector3());
  const p = useMemo(() => new THREE.Vector3(), []);
  const fogColor = useMemo(() => new THREE.Color(), []);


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
    if (!flight.paused && !flight.reduce) flight.phase = (flight.phase + dt / DAY_SECONDS) % 1;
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
      sun.current.intensity = THREE.MathUtils.lerp(3.2, 0.12, night) * (1 - wet.current * 0.6);
      sun.current.color.setHSL(0.09, 0.8, THREE.MathUtils.lerp(0.86, 0.6, time.current));
      // A sombra acompanha o ponto para onde a câmera olha: frustum pequeno, sombra nítida na cidade inteira
      const tgt = lookV.current;
      const elev = THREE.MathUtils.lerp(0.9, 0.22, time.current);
      sun.current.position.set(tgt.x - 160 * Math.cos(elev), 160 * Math.sin(elev) + 20, tgt.z + 60);
      sun.current.target.position.set(tgt.x, 0, tgt.z);
      sun.current.target.updateMatrixWorld();
      const span = THREE.MathUtils.clamp(camera.position.y * 1.4, 40, 260);
      const sc = sun.current.shadow.camera;
      if (sc.right !== span) {
        sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span;
        sc.updateProjectionMatrix();
      }
    }
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(1.15, 0.28, night);
    m.night.value = night;
    m.lamp.opacity = night;
    m.ground.roughness = 1 - wet.current * 0.45;
    m.beacon.emissiveIntensity = 0.6 + night * 3 * (0.6 + 0.4 * Math.sin(t * 3));
  });

  return (
    <>
      <fog ref={fog} attach="fog" args={["#e8d2b4", 700, 3600]} />
      <Sky time={time} wet={wet} />
      <hemisphereLight ref={hemi} args={["#cfe0ff", "#7d6f55", 1.15]} />
      <directionalLight
        ref={sun}
        position={[-120, 140, 90]}
        intensity={3.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-camera-far={600}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
      />
      <City
        m={m}
        water={(geo) => (
          <mesh geometry={geo} material={water} />
        )}
      />
      <Rain amount={wet} />
    </>
  );
}

/** Pós-processamento: oclusão de ambiente tira o aspecto de massinha, bloom acende a noite. */
function Post() {
  const { size } = useThree();
  const small = size.width < 760;
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {small ? <></> : <N8AO aoRadius={6} distanceFalloff={1.2} intensity={2.4} halfRes quality="medium" />}
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.9} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
      <Vignette offset={0.3} darkness={0.45} />
    </EffectComposer>
  );
}

export default function FlightScene() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.25]}
      gl={{ antialias: false, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }}
      camera={{ position: SHOTS.inicio.pos, fov: 40, near: 0.5, far: 12000 }}
      frameloop="always"
    >
      <World />
      <Post />
    </Canvas>
  );
}
