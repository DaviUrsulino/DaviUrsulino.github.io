"use client";

import { useRef } from "react";
import { TilesAttributionOverlay, TilesPlugin, TilesRenderer } from "3d-tiles-renderer/r3f";
import { GoogleCloudAuthPlugin, ReorientationPlugin } from "3d-tiles-renderer/plugins";
import { GROUND_HEIGHT, ORIGIN } from "./world";

/**
 * Chave do Google Map Tiles API. É pública por natureza (vai ao navegador): a proteção real é
 * a restrição por domínio e a cota diária configuradas no Google Cloud. Sem chave, a cena usa a maquete.
 */
export const GOOGLE_TILES_KEY = process.env.NEXT_PUBLIC_GOOGLE_TILES_KEY ?? "";

const DEG = Math.PI / 180;
const MAX_ERRORS = 8;
// Constantes de módulo: o TilesPlugin recria o plugin se os args mudarem de identidade
const AUTH_ARGS = [{ apiToken: GOOGLE_TILES_KEY, autoRefreshToken: true }];
const ORIENT_ARGS = [{ lat: ORIGIN.lat * DEG, lon: ORIGIN.lon * DEG, height: GROUND_HEIGHT, recenter: true }];

/**
 * Brasília real em fotogrametria (Google Photorealistic 3D Tiles), no mesmo referencial da maquete:
 * 1 unidade = 10 m, x = leste, z = sul, origem na Rodoviária, y = altura sobre o platô.
 * Se o tileset não carregar (chave ausente, domínio não autorizado, cota esgotada), chama `onFail`
 * e a cena volta para a maquete do OpenStreetMap.
 */
export default function PhotoTiles({ onFail, coarse }: { onFail: () => void; coarse: boolean }) {
  const loaded = useRef(false);
  const errors = useRef(0);
  const fail = () => {
    errors.current += 1;
    if (!loaded.current || errors.current >= MAX_ERRORS) onFail();
  };
  return (
    <group scale={0.1}>
      <TilesRenderer key={GOOGLE_TILES_KEY} errorTarget={coarse ? 24 : 14} onLoadTileset={() => { loaded.current = true; }} onLoadError={fail}>
        <TilesPlugin plugin={GoogleCloudAuthPlugin} args={AUTH_ARGS} />
        <TilesPlugin plugin={ReorientationPlugin} args={ORIENT_ARGS} />
        {/* Crédito exigido pelos termos do Google: logo e fontes das imagens, sempre visíveis */}
        <TilesAttributionOverlay style={{ position: "fixed", left: "50%", bottom: 6, transform: "translateX(-50%)", zIndex: 40, fontSize: 11, color: "rgba(255,255,255,.85)", textShadow: "0 1px 2px rgba(0,0,0,.7)", pointerEvents: "none", whiteSpace: "nowrap" }} />
      </TilesRenderer>
    </group>
  );
}
