#!/usr/bin/env python3
"""
Converte dados do OpenStreetMap (Overpass JSON) na cidade da cena 3D.

Entrada: arquivo Overpass com prédios, água, vias e parques do Plano Piloto.
Saída (public/city/):
  buildings.bin  geometria dos prédios já extrudados (Int16 posições + Int16 uv + Uint32 índices)
  city.json      lago, vias, parques e posição real dos monumentos, em unidades da cena

Projeção: equiretangular local centrada na Rodoviária. 1 unidade = 10 m. x = leste, z = sul.
Dados © colaboradores do OpenStreetMap, licença ODbL.
"""
import json, math, struct, sys
from pathlib import Path

LAT0, LON0 = -15.7939, -47.8828
M_PER_DEG_LAT = 110_540.0
M_PER_DEG_LON = 111_320.0 * math.cos(math.radians(LAT0))
UNIT = 10.0  # metros por unidade
Q = 10       # quantização: posições salvas em décimos de unidade (1 m)

# Monumentos modelados à mão: o prédio do OSM sai, o modelo entra na posição dele.
MONUMENTS = {
    "catedral": "Catedral Metropolitana Nossa Senhora Aparecida",
    "congresso": "Congresso Nacional do Brasil",
    "museu": "Museu Nacional Honestino Guimarães",
    "teatro": "Teatro Nacional Cláudio Santoro",
    "torre": "Torre de TV",
    "itamaraty": "Palácio Itamaraty",
    "alvorada": "Palácio da Alvorada",
    "rodoviaria": "Rodoviária do Plano Piloto",
    "panteao": "Panteão da Pátria e da Libertade Tancredo Neves",
    "planalto": "Palácio do Planalto",
    "stf": "Supremo Tribunal Federal",
    "biblioteca-unb": "Biblioteca Central da UnB",
}
# Prédios removidos além do monumento: anexos e o que o modelo já representa.
DROP_NAMES = {"Palácio do Congresso Nacional Anexo"}


def proj(lat, lon):
    return ((lon - LON0) * M_PER_DEG_LON / UNIT, -(lat - LAT0) * M_PER_DEG_LAT / UNIT)


def ring_of(geom):
    return [proj(p["lat"], p["lon"]) for p in geom]


def stitch(parts):
    """Emenda trechos de um multipolígono (ways 'outer') em anéis fechados, casando as pontas."""
    parts = [list(p) for p in parts if len(p) > 1]
    rings = []
    while parts:
        ring = parts.pop(0)
        changed = True
        while changed and ring[0] != ring[-1]:
            changed = False
            for i, p in enumerate(parts):
                if p[0] == ring[-1]:
                    ring += p[1:]
                elif p[-1] == ring[-1]:
                    ring += p[::-1][1:]
                elif p[-1] == ring[0]:
                    ring = p[:-1] + ring
                elif p[0] == ring[0]:
                    ring = p[::-1][:-1] + ring
                else:
                    continue
                parts.pop(i)
                changed = True
                break
        if ring[0] == ring[-1] and len(ring) > 3:
            rings.append(ring[:-1])
    return rings


def area(r):
    a = 0.0
    for i in range(len(r)):
        x1, z1 = r[i]; x2, z2 = r[(i + 1) % len(r)]
        a += x1 * z2 - x2 * z1
    return a / 2


def centroid(r):
    xs = [p[0] for p in r]; zs = [p[1] for p in r]
    return sum(xs) / len(xs), sum(zs) / len(zs)


def simplify(r, eps):
    """Douglas-Peucker em anel aberto."""
    if len(r) < 4:
        return r
    def dp(pts):
        if len(pts) < 3:
            return pts
        (x1, z1), (x2, z2) = pts[0], pts[-1]
        dx, dz = x2 - x1, z2 - z1
        L = math.hypot(dx, dz) or 1e-9
        best, idx = 0.0, 0
        for i in range(1, len(pts) - 1):
            d = abs(dz * pts[i][0] - dx * pts[i][1] + x2 * z1 - z2 * x1) / L
            if d > best:
                best, idx = d, i
        if best > eps:
            return dp(pts[: idx + 1])[:-1] + dp(pts[idx:])
        return [pts[0], pts[-1]]
    # Anel fechado: corta no ponto mais distante do primeiro e simplifica as duas metades
    far = max(range(len(r)), key=lambda i: (r[i][0] - r[0][0]) ** 2 + (r[i][1] - r[0][1]) ** 2)
    out = dp(r[: far + 1])[:-1] + dp(r[far:] + [r[0]])[:-1]
    return out if len(out) >= 3 else r


def earcut(r):
    """Ear clipping simples (polígonos pequenos). r em sentido anti-horário."""
    idx = list(range(len(r)))
    tris = []
    def is_ear(i0, i1, i2):
        (ax, az), (bx, bz), (cx, cz) = r[i0], r[i1], r[i2]
        if (bx - ax) * (cz - az) - (bz - az) * (cx - ax) <= 0:
            return False
        for j in idx:
            if j in (i0, i1, i2):
                continue
            px, pz = r[j]
            d1 = (bx - ax) * (pz - az) - (bz - az) * (px - ax)
            d2 = (cx - bx) * (pz - bz) - (cz - bz) * (px - bx)
            d3 = (ax - cx) * (pz - cz) - (az - cz) * (px - cx)
            if d1 >= 0 and d2 >= 0 and d3 >= 0:
                return False
        return True
    guard = 0
    while len(idx) > 3 and guard < 2000:
        guard += 1
        for k in range(len(idx)):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            if is_ear(i0, i1, i2):
                tris.append((i0, i1, i2)); idx.pop(k); break
        else:
            break  # polígono degenerado: o que sobrou vira leque
    for k in range(1, len(idx) - 1):
        tris.append((idx[0], idx[k], idx[k + 1]))
    return tris


def height_of(t):
    h = t.get("height", "").replace("m", "").strip()
    try:
        return max(3.0, float(h))
    except ValueError:
        pass
    try:
        return max(3.0, float(t.get("building:levels")) * 3.2)
    except (TypeError, ValueError):
        return 6.0


def main(src, out_dir):
    data = json.load(open(src))["elements"]
    out_dir.mkdir(parents=True, exist_ok=True)
    monuments, buildings, water, roads, parks = {}, [], [], [], []
    by_name = {v: k for k, v in MONUMENTS.items()}

    for el in data:
        t = el.get("tags", {})
        rings = []
        if el["type"] == "way" and "geometry" in el:
            rings = [ring_of(el["geometry"])]
        elif el["type"] == "relation":
            parts = [ring_of(m["geometry"]) for m in el.get("members", []) if m.get("role") == "outer" and "geometry" in m]
            rings = stitch(parts)
        if not rings:
            continue
        if "building" in t:
            name = t.get("name", "")
            r = rings[0]
            if len(r) > 1 and r[0] == r[-1]:
                r = r[:-1]
            if name in by_name and by_name[name] not in monuments:
                cx, cz = centroid(r)
                monuments[by_name[name]] = {"x": round(cx, 2), "z": round(cz, 2), "r": round(math.sqrt(abs(area(r)) / math.pi), 2)}
                continue
            if name in DROP_NAMES or name in by_name:
                continue
            if abs(area(r)) * UNIT * UNIT < 220:  # menos de 220 m²: casa térrea, guarita, quiosque
                continue
            buildings.append((r, height_of(t) / UNIT))
        elif t.get("natural") == "water":
            for r in rings:
                if abs(area(r)) > 50:  # só corpos d'água relevantes (> 0,5 ha)
                    water.append([[round(x, 1), round(z, 1)] for x, z in simplify(r, 0.6)])
        elif "highway" in t:
            kind = t["highway"].replace("_link", "")
            w = {"motorway": 2.4, "trunk": 2.2, "primary": 1.6, "secondary": 1.1, "tertiary": 0.8}.get(kind, 0.8)
            pts = simplify(rings[0], 0.25)
            roads.append({"w": w, "p": [[round(x, 1), round(z, 1)] for x, z in pts]})
        elif t.get("leisure") == "park":
            r = rings[0]
            if abs(area(r)) > 4:
                parks.append([[round(x, 1), round(z, 1)] for x, z in simplify(r, 0.5)])

    # Prédios: tira os que caem dentro do raio de um monumento (anexos, duplicatas)
    def near_monument(r):
        cx, cz = centroid(r)
        return any(math.hypot(cx - m["x"], cz - m["z"]) < m["r"] * 1.15 + 1.5 for m in monuments.values())

    pos, uv, idx, roof_idx, col = [], [], [], [], []
    # Tons de fachada reais de Brasília: concreto aparente, pastilha bege, cinza, vidro azulado, granito
    PALETTE = [(236, 232, 222), (228, 219, 200), (214, 214, 210), (196, 208, 222), (222, 210, 196), (205, 200, 190), (240, 238, 232)]
    kept = 0
    seen = {}
    buildings.sort(key=lambda b: -b[1])  # o mais alto vence quando há duplicata
    for r, h in buildings:
        if near_monument(r):
            continue
        cx, cz = centroid(r)
        a_ = abs(area(r))
        key = (round(cx / 1.5), round(cz / 1.5))
        if any(abs(a_ - other) < 0.35 * a_ for other in seen.get(key, [])):
            continue
        seen.setdefault(key, []).append(a_)
        r = simplify(r, 0.35)
        if area(r) < 0:  # garante sentido anti-horário visto de cima (x leste, z sul => inverte)
            r = r[::-1]
        n = len(r)
        if n < 3:
            continue
        base = len(pos) // 3
        tone = PALETTE[(kept * 2654435761) % len(PALETTE)]
        # paredes: anel de baixo e de cima, u acumula o perímetro em metros/3 (uma coluna de janela ~3 m).
        # u começa num deslocamento pseudoaleatório por prédio, para as janelas acesas não se repetirem.
        u = float((kept * 7919) % 211)
        for i in range(n + 1):
            x, z = r[i % n]
            if i:
                px, pz = r[(i - 1) % n]
                u += math.hypot(x - px, z - pz) * UNIT / 3.0
            pos += [x, 0.0, z, x, h, z]
            uv += [u, 0.0, u, h * UNIT / 3.2]
            col += [*tone, *tone]
        # Sentido das paredes: a normal (z,-x da aresta) tem de apontar para fora do centroide
        (x0, z0), (x1, z1) = r[0], r[1]
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        nx, nz = (z1 - z0), -(x1 - x0)
        outward = (mx - cx) * nx + (mz - cz) * nz > 0
        for i in range(n):
            a, b = base + i * 2, base + (i + 1) * 2
            idx += [a, b, a + 1, b, b + 1, a + 1] if outward else [a, a + 1, b, b, a + 1, b + 1]
        # telhado
        roof = len(pos) // 3
        for x, z in r:
            pos += [x, h, z]
            uv += [x * UNIT / 12, z * UNIT / 12]  # telhado: textura em metros do mundo (1 repetição = 12 m)
            col += [*tone]
        for a, b, c in earcut(r):
            roof_idx += [roof + a, roof + c, roof + b]
        kept += 1

    with open(out_dir / "buildings.bin", "wb") as f:
        f.write(struct.pack("<IIII", len(pos) // 3, len(idx), len(roof_idx), kept))
        f.write(struct.pack(f"<{len(pos)}h", *[max(-32767, min(32767, round(v * Q))) for v in pos]))
        f.write(struct.pack(f"<{len(uv)}h", *[max(-32767, min(32767, round(v * 8))) for v in uv]))
        f.write(bytes(col))
        f.write(b"\0" * ((4 - len(col) % 4) % 4))  # alinha os índices Uint32
        f.write(struct.pack(f"<{len(idx)}I", *idx))
        f.write(struct.pack(f"<{len(roof_idx)}I", *roof_idx))

    # Pontos de referência que não são prédios no OSM
    for k, (lat, lon) in {"unb": (-15.7631, -47.8687)}.items():
        x, z = proj(lat, lon)
        monuments[k] = {"x": round(x, 2), "z": round(z, 2), "r": 0}
    # Ponte JK: centro e direção a partir das cabeceiras reais do OSM
    (ax_, az_), (bx_, bz_) = proj(-15.828741, -47.8271651), proj(-15.8193003, -47.8325683)
    monuments["ponte"] = {"x": round((ax_ + bx_) / 2, 2), "z": round((az_ + bz_) / 2, 2), "r": round(math.hypot(bx_ - ax_, bz_ - az_) / 2, 2),
                          "angle": round(math.atan2(bz_ - az_, bx_ - ax_), 4)}
    rod, con = monuments["rodoviaria"], monuments["congresso"]
    axis = math.atan2(con["z"] - rod["z"], con["x"] - rod["x"])
    # Contorno do lago simplificado para o mini-mapa (maior corpo d'água por área)
    lake = max(water, key=lambda w: abs(area([tuple(p) for p in w])))
    lake_small = [[round(x), round(z)] for x, z in simplify([tuple(p) for p in lake], 6)]
    ts = Path(__file__).resolve().parent.parent / "src/components/flight/city-data.ts"
    ts.write_text(
        "// Gerado por scripts/build-city.py a partir do OpenStreetMap (ODbL). Não editar à mão.\n"
        f"export const MONUMENTS_REAL = {json.dumps(monuments)} as const;\n"
        f"/** Ângulo do Eixo Monumental (Rodoviária → Congresso), em radianos, no plano x/z. */\n"
        f"export const AXIS = {axis:.5f};\n"
        f"export const LAKE_OUTLINE: [number, number][] = {json.dumps(lake_small)};\n"
    )
    json.dump({"unit_m": UNIT, "monuments": monuments, "water": water, "roads": roads, "parks": parks},
              open(out_dir / "city.json", "w"), separators=(",", ":"))
    print(f"monumentos {sorted(monuments)}  prédios {kept}  vértices {len(pos)//3}  paredes {len(idx)} telhados {len(roof_idx)}  água {len(water)}  vias {len(roads)}  parques {len(parks)}")


if __name__ == "__main__":
    main(sys.argv[1], Path(sys.argv[2]))
