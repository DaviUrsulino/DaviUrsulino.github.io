"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/content/types";
import { t } from "@/lib/i18n";
import { flight } from "./state";

const RAIN_LABEL = {
  auto: { pt: "Chuva: automática", en: "Rain: automatic" },
  on: { pt: "Chuva: ligada", en: "Rain: on" },
  off: { pt: "Chuva: desligada", en: "Rain: off" },
} as const;
const NEXT_RAIN = { auto: "on", on: "off", off: "auto" } as const;

/** Hora de Brasília no ciclo: pôr do sol perto das 18h. */
const clock = (phase: number) => {
  const h = (phase * 24 + 7) % 24;
  return `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
};

/** Controles do ambiente: relógio, pausar o ciclo (WCAG 2.2.2) e chuva. */
export default function AmbientControls({ lang }: { lang: Locale }) {
  const [, tick] = useState(0);
  const [paused, setPaused] = useState(flight.paused);
  const [rain, setRain] = useState(flight.rain);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  if (flight.photo) return null;
  const btn = "min-h-[40px] rounded-full border border-rule px-3 hover:border-cobalt hover:text-cobalt";
  return (
    <div role="group" aria-label={t({ pt: "Ambiente", en: "Ambience" }, lang)} className="glass fixed bottom-4 left-[clamp(12px,3vw,40px)] z-30 hidden items-center gap-2 rounded-full py-1.5 pl-4 pr-1.5 text-[13px] font-medium sm:flex">
      <span className="tabular-nums text-ink-2" aria-label={t({ pt: "Hora na cidade", en: "Time in the city" }, lang)}>
        {clock(flight.phase)}
      </span>
      <button
        type="button"
        className={btn}
        aria-pressed={paused}
        onClick={() => { flight.paused = !flight.paused; setPaused(flight.paused); }}
      >
        {paused ? t({ pt: "▶ Retomar o dia", en: "▶ Resume day" }, lang) : t({ pt: "Ⅱ Pausar o dia", en: "Ⅱ Pause day" }, lang)}
      </button>
      <button
        type="button"
        className={btn}
        onClick={() => { flight.rain = NEXT_RAIN[flight.rain]; setRain(flight.rain); }}
      >
        {t(RAIN_LABEL[rain], lang)}
      </button>
    </div>
  );
}
