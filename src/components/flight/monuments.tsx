"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { CityMaterials } from "./city";
import { AXIS, MONUMENTS, type MonumentKey } from "./world";

/**
 * Monumentos modelados à mão, em escala real (1 unidade = 10 m), na posição do OpenStreetMap.
 * Referencial local: +x ao longo do Eixo Monumental, para o Congresso; +z para o lado sul.
 */
function Place({ k, children, rotate = -AXIS }: { k: MonumentKey; children: React.ReactNode; rotate?: number }) {
  const p = MONUMENTS[k];
  return (
    <group position={[p.x, 0, p.z]} rotation-y={rotate}>
      {children}
    </group>
  );
}

/** Caixa com UV em módulos de janela (3 m x 3,2 m), para a pele de vidro; topo e fundo usam o canto liso da textura. */
function curtainBox(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const width = [d, d, 0, 0, w, w];
  for (let f = 0; f < 6; f++)
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      if (f === 2 || f === 3) uv.setXY(k, 0.02, 0.02);
      else uv.setXY(k, (uv.getX(k) * width[f]) / 0.3, (uv.getY(k) * h) / 0.32);
    }
  return g;
}

/** Gramado ou calçada sob um monumento (placa fina no chão). */
function Pad({ x = 0, z = 0, w, d, y = 0.07, mat, round = false }: { x?: number; z?: number; w: number; d?: number; y?: number; mat: THREE.Material; round?: boolean }) {
  return (
    <mesh position={[x, y, z]} rotation-x={-Math.PI / 2} material={mat} receiveShadow>
      {round ? <circleGeometry args={[w, 48]} /> : <planeGeometry args={[w, d ?? w]} />}
    </mesh>
  );
}

/** Coluna do Alvorada / Planalto: vela invertida, afinando no meio e abrindo nas pontas. */
function sailColumn(h: number) {
  const s = new THREE.Shape();
  const w = h * 0.2;
  s.moveTo(-0.03, h); s.lineTo(0.03, h);
  s.bezierCurveTo(0.05, h * 0.65, w * 1.2, h * 0.18, w, 0);
  s.lineTo(w * 0.66, 0);
  s.bezierCurveTo(w * 0.72, h * 0.16, 0.02, h * 0.48, 0, h * 0.7);
  s.bezierCurveTo(-0.02, h * 0.48, -w * 0.72, h * 0.16, -w * 0.66, 0);
  s.lineTo(-w, 0);
  s.bezierCurveTo(-w * 1.2, h * 0.18, -0.05, h * 0.65, -0.03, h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -0.03);
  return g;
}

/* ---------- Catedral: 16 pilares hiperbólicos, vitral, espelho d'água e campanário ---------- */
function Catedral({ m }: { m: CityMaterials }) {
  const { rib, glass } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(3.0, 0, 0),
      new THREE.Vector3(1.75, 1.3, 0),
      new THREE.Vector3(0.95, 2.6, 0),
      new THREE.Vector3(1.05, 3.4, 0),
      new THREE.Vector3(1.55, 4.0, 0),
      new THREE.Vector3(1.85, 4.25, 0),
    ]);
    const rib = new THREE.TubeGeometry(curve, 48, 0.17, 8, false);
    const pts = [[2.85, 0], [1.65, 1.3], [0.9, 2.6], [1.0, 3.4], [1.5, 4.0], [1.78, 4.2]].map(([x, y]) => new THREE.Vector2(x, y));
    return { rib, glass: new THREE.LatheGeometry(pts, 48) };
  }, []);
  return (
    <Place k="catedral">
      <Pad w={9} round mat={m.lawn} />
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} geometry={rib} rotation-y={(i / 16) * Math.PI * 2} material={m.concrete} castShadow />
      ))}
      <mesh geometry={glass} material={m.glass} />
      {/* Coroa: anel de concreto onde os pilares se encontram, e a cruz */}
      <mesh position={[0, 4.22, 0]} rotation-x={Math.PI / 2} material={m.concrete} castShadow>
        <torusGeometry args={[1.82, 0.07, 8, 48]} />
      </mesh>
      <mesh position={[0, 4.75, 0]} material={m.steel}>
        <boxGeometry args={[0.04, 1.0, 0.04]} />
      </mesh>
      <mesh position={[0, 4.95, 0]} material={m.steel}>
        <boxGeometry args={[0.4, 0.04, 0.04]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation-x={-Math.PI / 2} material={m.pool}>
        <ringGeometry args={[3.15, 4.6, 64]} />
      </mesh>
      <mesh position={[0, 0.04, 0]} rotation-x={-Math.PI / 2} material={m.concreteDark}>
        <circleGeometry args={[4.8, 64]} />
      </mesh>
      {/* Campanário: quatro pilares finos e a travessa dos sinos */}
      <group position={[-3.6, 0, -3.2]}>
        {[[-0.22, -0.12], [0.22, -0.12], [-0.22, 0.12], [0.22, 0.12]].map(([dx, dz], i) => (
          <mesh key={i} position={[dx, 2, dz]} material={m.concrete} castShadow>
            <boxGeometry args={[0.07, 4, 0.07]} />
          </mesh>
        ))}
        <mesh position={[0, 3.6, 0]} material={m.concreteDark} castShadow>
          <boxGeometry args={[0.6, 0.12, 0.38]} />
        </mesh>
      </group>
    </Place>
  );
}

/* ---------- Museu Nacional: cúpula baixa, arco de entrada e duas rampas retas ---------- */
function Museu({ m }: { m: CityMaterials }) {
  return (
    <Place k="museu">
      <mesh scale={[1, 0.66, 1]} material={m.concrete} castShadow receiveShadow>
        <sphereGeometry args={[4, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* arco de entrada, no lado do Eixo */}
      <mesh position={[3.95, 0.05, 0]} rotation-y={Math.PI / 2} material={m.glassDark}>
        <circleGeometry args={[0.8, 24, 0, Math.PI]} />
      </mesh>
      {/* rampa de descida, reta, até o chão */}
      <mesh position={[6.7, 0.5, 0]} rotation-z={-0.16} material={m.concrete} castShadow receiveShadow>
        <boxGeometry args={[6.2, 0.1, 0.6]} />
      </mesh>
      {/* passarela elevada, que sai da cúpula e termina no ar */}
      <mesh position={[-5.7, 1.12, 0.4]} material={m.concrete} castShadow>
        <boxGeometry args={[4.6, 0.1, 0.8]} />
      </mesh>
      <mesh position={[-7.9, 0.55, 0.4]} material={m.concrete} castShadow>
        <boxGeometry args={[0.25, 1.1, 0.5]} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation-x={-Math.PI / 2} material={m.concreteDark}>
        <circleGeometry args={[4.6, 64]} />
      </mesh>
    </Place>
  );
}

/* ---------- Teatro Nacional: pirâmide truncada alongada ---------- */
function Teatro({ m }: { m: CityMaterials }) {
  const geo = useMemo(() => {
    // tronco de pirâmide retangular: base 11 x 7, topo 3 x 1, altura 4,2
    const b = [5.5, 3.5], t = [1.5, 0.5], h = 4.2;
    const v = [
      [-b[0], 0, -b[1]], [b[0], 0, -b[1]], [b[0], 0, b[1]], [-b[0], 0, b[1]],
      [-t[0], h, -t[1]], [t[0], h, -t[1]], [t[0], h, t[1]], [-t[0], h, t[1]],
    ];
    const f = [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7]];
    const pos: number[] = [];
    for (const tri of f) for (const i of tri) pos.push(...v[i]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <Place k="teatro">
      <mesh geometry={geo} material={m.concrete} castShadow receiveShadow />
    </Place>
  );
}

/* ---------- Torre de TV: tripé de concreto, mirante largo com vidro e mastro de treliça ---------- */
function TorreTV({ m }: { m: CityMaterials }) {
  const lattice = useMemo(() => {
    // treliça: 4 banzos que afinam, anéis a cada nível e diagonais em X em cada face
    const y0 = 7.5, y1 = 20, n = 13, w0 = 0.72, w1 = 0.1;
    const w = (i: number) => w0 + (w1 - w0) * (i / n);
    const y = (i: number) => y0 + ((y1 - y0) * i) / n;
    const c: number[] = [];
    const seg = (a: number[], b: number[]) => c.push(...a, ...b);
    const corners = (i: number) => [[-w(i), y(i), -w(i)], [w(i), y(i), -w(i)], [w(i), y(i), w(i)], [-w(i), y(i), w(i)]];
    for (let i = 0; i <= n; i++) {
      const q = corners(i);
      for (let k = 0; k < 4; k++) seg(q[k], q[(k + 1) % 4]);
      if (i < n) {
        const r = corners(i + 1);
        for (let k = 0; k < 4; k++) {
          seg(q[k], r[k]);
          seg(q[k], r[(k + 1) % 4]);
          seg(q[(k + 1) % 4], r[k]);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(c, 3));
    return g;
  }, []);
  return (
    <Place k="torre">
      {/* três apoios de concreto que seguram o mirante */}
      {[0, 1, 2].map((i) => {
        const a = (i * 2 * Math.PI) / 3 + Math.PI / 6;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.35, 3.1, Math.sin(a) * 1.35]} rotation-y={-a} material={m.concrete} castShadow>
            <boxGeometry args={[0.55, 6.2, 0.95]} />
          </mesh>
        );
      })}
      {/* mirante: laje, faixa de vidro e cobertura */}
      <mesh position={[0, 6.45, 0]} material={m.concreteDark} castShadow>
        <boxGeometry args={[4.2, 0.5, 3.4]} />
      </mesh>
      <mesh position={[0, 6.98, 0]} material={m.glassMid}>
        <boxGeometry args={[4.1, 0.56, 3.3]} />
      </mesh>
      <mesh position={[0, 7.33, 0]} material={m.concrete} castShadow>
        <boxGeometry args={[4.3, 0.16, 3.5]} />
      </mesh>
      {/* mastro: núcleo escuro + treliça de aço */}
      <mesh position={[0, 13.75, 0]} material={m.glassDark}>
        <cylinderGeometry args={[0.07, 0.2, 12.5, 6]} />
      </mesh>
      <lineSegments geometry={lattice}>
        <lineBasicMaterial color="#6d737b" />
      </lineSegments>
      {[11, 15.5].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={m.steel} castShadow>
          <boxGeometry args={[0.8 - (y - 8) * 0.04, 0.14, 0.8 - (y - 8) * 0.04]} />
        </mesh>
      ))}
      {/* antena listrada de vermelho e branco */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 20.3 + i * 0.6, 0]}>
          <cylinderGeometry args={[0.05 - i * 0.008, 0.06 - i * 0.008, 0.6, 6]} />
          <meshStandardMaterial color={i % 2 ? "#f1efe9" : "#d6402c"} roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 22.9, 0]} material={m.beacon}>
        <sphereGeometry args={[0.1, 12, 8]} />
      </mesh>
    </Place>
  );
}

/* ---------- Rodoviária: plataforma de concreto com vão central, mureta e nível inferior recuado ---------- */
function Rodoviaria({ m }: { m: CityMaterials }) {
  // Duas lajes laterais deixam o vão do Eixo Monumental passar por baixo, no meio
  return (
    <Place k="rodoviaria">
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 2.4, 0, 0]}>
          <mesh position={[0, 0.95, 0]} material={m.concreteDark} castShadow receiveShadow>
            <boxGeometry args={[2.8, 0.3, 27]} />
          </mesh>
          <mesh position={[s * 1.35, 1.25, 0]} material={m.concrete} castShadow>
            <boxGeometry args={[0.1, 0.3, 27]} />
          </mesh>
          {Array.from({ length: 10 }, (_, i) => (
            <mesh key={i} position={[0, 0.4, -12.2 + i * 2.7]} material={m.concrete} castShadow>
              <boxGeometry args={[0.35, 0.8, 0.35]} />
            </mesh>
          ))}
          {/* plataformas de embarque no nível de baixo, com cobertura de vidro */}
          <mesh position={[0, 0.06, 0]} material={m.road} receiveShadow>
            <boxGeometry args={[2.4, 0.12, 25]} />
          </mesh>
        </group>
      ))}
      {/* passarelas que costuram as duas lajes por cima do vão */}
      {[-9, -3, 3, 9].map((z) => (
        <mesh key={z} position={[0, 0.95, z]} material={m.concreteDark} castShadow>
          <boxGeometry args={[2.2, 0.25, 1.4]} />
        </mesh>
      ))}
      <mesh position={[0, 0.55, 0]} material={m.glassMid}>
        <boxGeometry args={[1.8, 0.7, 24]} />
      </mesh>
    </Place>
  );
}

/* ---------- Congresso: plataforma, torres gêmeas, cúpula do Senado e cuia da Câmara ---------- */
function Congresso({ m }: { m: CityMaterials }) {
  const tower = useMemo(() => curtainBox(2.6, 9.8, 0.9), []);
  return (
    <Place k="congresso">
      {/* espelho d'água a oeste, voltado para a Esplanada */}
      <mesh position={[-9, 0.08, 0]} rotation-x={-Math.PI / 2} material={m.pool}>
        <planeGeometry args={[6, 22]} />
      </mesh>
      <Pad x={-2} w={22} d={30} mat={m.concreteDark} y={0.05} />
      {/* plataforma longa, perpendicular ao eixo, com o gramado do terraço por cima */}
      <mesh position={[0, 0.5, 0]} material={m.concrete} castShadow receiveShadow>
        <boxGeometry args={[7, 1, 22]} />
      </mesh>
      <Pad x={0} w={6.4} d={21.4} y={1.012} mat={m.lawn} />
      <mesh position={[-4.6, 0.5, 0]} rotation-z={-0.2} material={m.concrete} receiveShadow>
        <boxGeometry args={[3, 0.12, 2.4]} />
      </mesh>
      {/* torres gêmeas (28 andares), ligadas por passarelas, um pouco a leste */}
      {[-0.75, 0.75].map((dz) => (
        <mesh key={dz} position={[2.2, 5.9, dz]} geometry={tower} material={m.tower} castShadow />
      ))}
      {[6.5, 8.2].map((y) => (
        <mesh key={y} position={[2.2, y, 0]} material={m.concreteDark}>
          <boxGeometry args={[2.4, 0.5, 0.6]} />
        </mesh>
      ))}
      {/* Senado: cúpula ao norte, com a faixa de vidro na base */}
      <mesh position={[-0.6, 1, -5.6]} scale={[1, 0.62, 1]} material={m.concrete} castShadow>
        <sphereGeometry args={[2, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[-0.6, 1.02, -5.6]} material={m.glassMid}>
        <cylinderGeometry args={[2.02, 2.02, 0.16, 48, 1, true]} />
      </mesh>
      {/* Câmara: cuia invertida ao sul, sobre pedestal de vidro */}
      <mesh position={[-0.6, 1.45, 5.6]} material={m.glassMid}>
        <cylinderGeometry args={[1.1, 1.3, 0.9, 32]} />
      </mesh>
      <mesh position={[-0.6, 2.75, 5.6]} scale={[1, 0.46, 1]} material={m.concrete} castShadow>
        <sphereGeometry args={[3.1, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      </mesh>
      {/* antenas no topo das torres */}
      {[-0.75, 0.75].map((dz) => (
        <mesh key={dz} position={[2.2, 11.1, dz]} material={m.steel}>
          <cylinderGeometry args={[0.012, 0.02, 1.2, 4]} />
        </mesh>
      ))}
    </Place>
  );
}

/* ---------- Palácios de colunas: Alvorada e Planalto ---------- */
function ColumnPalace({ k, length, depth, height, cols, m, pool = true, chapel = false }: { k: MonumentKey; length: number; depth: number; height: number; cols: number; m: CityMaterials; pool?: boolean; chapel?: boolean }) {
  const col = useMemo(() => sailColumn(height), [height]);
  return (
    <Place k={k}>
      <Pad w={length + 8} d={depth + 9} x={0} z={pool ? 1.2 : 0} mat={m.lawn} />
      <Pad w={length + 3} d={depth + 2.2} mat={m.concreteDark} y={0.09} />
      {pool && (
        <mesh position={[0, 0.05, depth / 2 + 1.6]} rotation-x={-Math.PI / 2} material={m.pool}>
          <planeGeometry args={[length + 2, 2.4]} />
        </mesh>
      )}
      <mesh position={[0, 0.1, 0]} material={m.concreteDark} receiveShadow>
        <boxGeometry args={[length + 0.6, 0.2, depth + 0.6]} />
      </mesh>
      <mesh position={[0, height * 0.5, -0.3]} material={m.glassMid}>
        <boxGeometry args={[length - 1, height * 0.82, depth - 1.2]} />
      </mesh>
      <mesh position={[0, height + 0.08, 0]} material={m.concrete} castShadow>
        <boxGeometry args={[length + 0.5, 0.16, depth + 0.5]} />
      </mesh>
      {chapel && (
        /* Capela do Alvorada: parede curva branca, mais alta que o palácio, no canto oeste */
        <mesh position={[-length / 2 - 0.4, height * 0.78, -depth / 2 - 0.1]} rotation-y={Math.PI * 0.5} castShadow>
          <cylinderGeometry args={[1.5, 1.5, height * 1.56, 28, 1, true, 0, Math.PI * 1.15]} />
          <meshStandardMaterial color="#f2eee6" roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
      {[-1, 1].map((side) =>
        Array.from({ length: cols }, (_, i) => (
          <mesh key={`${side}-${i}`} geometry={col} position={[-length / 2 + 0.4 + (i * (length - 0.8)) / (cols - 1), 0.2, (side * depth) / 2]} material={m.concrete} castShadow />
        )),
      )}
    </Place>
  );
}

/* ---------- Itamaraty: caixa de vidro atrás de arcos, sobre o espelho d'água ---------- */
function Itamaraty({ m }: { m: CityMaterials }) {
  const arch = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.32, 0); s.lineTo(-0.32, 2.1); s.lineTo(0.32, 2.1); s.lineTo(0.32, 0); s.lineTo(0.24, 0);
    s.absarc(0, 1.5, 0.24, 0, Math.PI, false);
    s.lineTo(-0.24, 0); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 12 });
  }, []);
  const n = 13, side = 8.4;
  return (
    <Place k="itamaraty">
      <mesh position={[0, 0.06, 0]} rotation-x={-Math.PI / 2} material={m.pool}>
        <planeGeometry args={[14, 14]} />
      </mesh>
      <Pad w={20} mat={m.lawn} y={0.03} />
      <mesh position={[0, 1.1, 0]} material={m.glassDark}>
        <boxGeometry args={[7, 2, 7]} />
      </mesh>
      {/* "Meteoro", de Bruno Giorgi, no espelho d'água */}
      <mesh position={[0, 0.5, side / 2 + 2.6]} material={m.concrete} castShadow>
        <torusKnotGeometry args={[0.42, 0.15, 64, 10, 2, 3]} />
      </mesh>
      <mesh position={[0, 2.2, 0]} material={m.concrete} castShadow>
        <boxGeometry args={[side + 0.2, 0.22, side + 0.2]} />
      </mesh>
      {[0, 1, 2, 3].map((f) => (
        <group key={f} rotation-y={(f * Math.PI) / 2}>
          {Array.from({ length: n }, (_, i) => (
            <mesh key={i} geometry={arch} position={[-side / 2 + 0.32 + (i * (side - 0.64)) / (n - 1), 0, side / 2]} material={m.concrete} castShadow />
          ))}
        </group>
      ))}
    </Place>
  );
}

/* ---------- STF e Panteão ---------- */
function Panteao({ m }: { m: CityMaterials }) {
  return (
    <Place k="panteao">
      <mesh position={[0, 0.6, 0]} material={m.concrete} castShadow>
        <boxGeometry args={[1, 1.2, 2.6]} />
      </mesh>
      {/* cobertura em forma de pomba: duas asas inclinadas */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 1.35, s * 0.9]} rotation-x={s * 0.22} material={m.concrete} castShadow>
          <boxGeometry args={[1.6, 0.1, 1.9]} />
        </mesh>
      ))}
    </Place>
  );
}

/* ---------- Ponte JK: três arcos de aço assimétricos cruzando o tabuleiro ---------- */
function PonteJK({ m }: { m: CityMaterials }) {
  const p = MONUMENTS.ponte;
  const { arch, cables } = useMemo(() => {
    const span = 24, h = 6;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      // o arco sai de um lado do tabuleiro e pousa do outro: cruza na diagonal
      pts.push(new THREE.Vector3(-span / 2 + t * span, Math.sin(t * Math.PI) * h, (t - 0.5) * 2.6));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const arch = new THREE.TubeGeometry(curve, 72, 0.33, 8, false);
    // estais: do arco até a borda do tabuleiro
    const c: number[] = [];
    for (let i = 3; i < 46; i += 2) {
      const a = pts[i];
      for (const side of [-1.05, 1.05]) c.push(a.x, a.y, a.z, a.x, 0.05, side);
    }
    const cables = new THREE.BufferGeometry();
    cables.setAttribute("position", new THREE.Float32BufferAttribute(c, 3));
    return { arch, cables };
  }, []);
  return (
    <group position={[p.x, 0, p.z]} rotation-y={-p.angle}>
      <group position={[0, 1.4, 0]}>
        <mesh material={m.concrete} castShadow receiveShadow>
          <boxGeometry args={[p.r * 2.1, 0.3, 2.4]} />
        </mesh>
        <mesh position={[0, 0.16, 0]} material={m.asphalt} receiveShadow>
          <boxGeometry args={[p.r * 2.1, 0.02, 1.9]} />
        </mesh>
        {[-26, 0, 26].map((x) => (
          <group key={x} position={[x, 0, 0]} scale={[1, 1, x === 0 ? -1 : 1]}>
            <mesh geometry={arch} material={m.steel} castShadow />
            <lineSegments geometry={cables}>
              <lineBasicMaterial color="#c9cfd8" transparent opacity={0.7} />
            </lineSegments>
          </group>
        ))}
      </group>
      {/* pilares do tabuleiro */}
      {Array.from({ length: 13 }, (_, i) => (
        <mesh key={i} position={[-p.r + (i * p.r * 2) / 12, 0.7, 0]} material={m.concreteDark}>
          <boxGeometry args={[0.5, 1.4, 1.6]} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- UnB: o Minhocão (ICC), 700 m de laje curva ---------- */
function UnB({ m }: { m: CityMaterials }) {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40 - 0.5;
      pts.push(new THREE.Vector3(Math.sin(t * 0.5) * 2 - 1, 0, t * 70));
    }
    const shape = new THREE.Shape();
    shape.moveTo(-1.6, 0); shape.lineTo(1.6, 0); shape.lineTo(1.6, 1.3); shape.lineTo(-1.6, 1.3); shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { steps: 80, extrudePath: new THREE.CatmullRomCurve3(pts), bevelEnabled: false });
  }, []);
  return (
    <Place k="unb" rotate={0}>
      <mesh geometry={geo} material={m.concrete} castShadow receiveShadow />
    </Place>
  );
}

export default function Monuments({ m }: { m: CityMaterials }) {
  return (
    <group>
      <TorreTV m={m} />
      <Rodoviaria m={m} />
      <Teatro m={m} />
      <Catedral m={m} />
      <Museu m={m} />
      <Itamaraty m={m} />
      <Congresso m={m} />
      <ColumnPalace k="planalto" length={10} depth={4.2} height={1.6} cols={9} m={m} pool={false} />
      <ColumnPalace k="stf" length={6.5} depth={3} height={1.4} cols={7} m={m} pool={false} />
      <ColumnPalace k="alvorada" length={12} depth={3.6} height={1.5} cols={11} m={m} chapel />
      <Panteao m={m} />
      <PonteJK m={m} />
      <UnB m={m} />
    </group>
  );
}
