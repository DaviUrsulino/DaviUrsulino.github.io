"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/content/types";
import { CHAPTERS } from "@/content/chapters";
import { PROJECTS } from "@/content/projects";
import { UI } from "@/content/site";
import { t } from "@/lib/i18n";
import { CHAPTER_SPOT, LAKE_OUTLINE, MONUMENTS } from "./world";

const lake = LAKE_OUTLINE.map(([x, z]) => `${x},${z}`).join(" ");
const T = MONUMENTS.torre, C = MONUMENTS.congresso;

/** O que cada capítulo mostra, para o índice do mapa: "Catedral · Arquivo Sombrio". */
const subtitle = (id: string, lang: Locale) => {
  const c = CHAPTERS.find((x) => x.id === id)!;
  if (c.slug) return PROJECTS.find((p) => p.slug === c.slug)?.name ?? "";
  const map: Record<string, { pt: string; en: string }> = {
    inicio: { pt: "Início", en: "Start" },
    sobre: UI.aboutTitle,
    caminhos: UI.hubTitle,
    mais: UI.moreTitle,
    unb: UI.academicTitle,
    noite: UI.contact,
  };
  return map[id] ? t(map[id], lang) : "";
};

/**
 * Mapa do voo: fechado mostra só onde o visitante está, numa pílula no canto.
 * Aberto mostra a planta do Plano Piloto e os capítulos com nome, para pular a qualquer um.
 */
export default function MiniMap({ lang, active, onJump }: { lang: Locale; active: number; onJump: (i: number) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLElement>(null);
  const current = CHAPTERS[active];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    addEventListener("keydown", onKey);
    addEventListener("mousedown", onDown);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("mousedown", onDown);
    };
  }, [open]);

  return (
    <nav ref={box} aria-label={t(UI.cityMap, lang)} className="fixed bottom-4 right-[clamp(12px,3vw,40px)] z-30 flex select-none flex-col items-end">
      {open && (
        <div id="mapa-voo" className="glass mb-2 w-[min(320px,calc(100vw-24px))] rounded-[6px] p-4">
          <svg viewBox="-220 -460 940 920" className="mx-auto h-[150px] w-[150px]" aria-hidden="true">
            <polygon points={lake} fill="#3b5e8c" opacity=".7" />
            <line x1={T.x} y1={T.z} x2={C.x} y2={C.z} stroke="#f3efe6" strokeOpacity=".6" strokeWidth="10" strokeLinecap="round" />
            {CHAPTERS.map((c, i) => {
              const spot = CHAPTER_SPOT[c.id];
              if (!spot) return null;
              const on = i === active;
              return <circle key={c.id} cx={spot.x} cy={spot.z} r={on ? 30 : 16} fill={on ? "#f0b27a" : "#f3efe6"} opacity={on ? 1 : 0.8} />;
            })}
          </svg>
          <ol className="mt-3 max-h-[46svh] overflow-y-auto">
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => { onJump(i); setOpen(false); }}
                  aria-current={i === active ? "location" : undefined}
                  className={`grid min-h-[44px] w-full grid-cols-[28px_1fr] items-center gap-x-2 rounded-[4px] px-2 text-left text-[15px] ${i === active ? "bg-ink/10" : "hover:bg-ink/5"}`}
                >
                  <span className={`text-[13px] tabular-nums ${i === active ? "text-sun" : "text-ink-3"}`}>{String(i).padStart(2, "0")}</span>
                  <span>
                    <span className="font-semibold">{t(c.monument, lang)}</span>
                    <span className="text-ink-2"> · {subtitle(c.id, lang)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mapa-voo"
        aria-label={`${t(UI.youAreHere, lang)} ${t(current.monument, lang)}. ${t(UI.cityMap, lang)}`}
        onClick={() => setOpen((v) => !v)}
        className="glass flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] hover:text-cobalt"
      >
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-sun" />
        <span className="hidden text-ink-2 sm:inline">{t(UI.youAreHere, lang)}</span>
        <span className="font-semibold" aria-live="polite">{t(current.monument, lang)}</span>
        <span aria-hidden="true" className="text-ink-3">{open ? "×" : "▴"}</span>
      </button>
    </nav>
  );
}
