"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale, Media, Stage } from "@/content/types";
import { t } from "@/lib/i18n";
import MediaFrame from "./media-frame";

const KIND: Record<Stage["kind"], { pt: string; en: string }> = {
  input: { pt: "entrada", en: "input" },
  process: { pt: "processo", en: "process" },
  ai: { pt: "IA", en: "AI" },
  output: { pt: "saída", en: "output" },
};

/**
 * Pipeline guiado pelo scroll: a seção fica presa na tela e cada trecho de rolagem ativa uma etapa.
 * Sem JavaScript ou com menos movimento, todas as etapas aparecem como lista legível.
 */
export default function Pipeline({ stages, lang, fallback }: { stages: Stage[]; lang: Locale; fallback?: Media }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - innerHeight;
      const p = span > 0 ? Math.min(0.9999, Math.max(0, -r.top / span)) : 0;
      setActive(Math.floor(p * stages.length));
    };
    const onScroll = () => (raf ||= requestAnimationFrame(update));
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    update();
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [stages.length]);

  const stage = stages[active];
  // Mídia da etapa ativa, ou a última mídia vista antes dela, ou a capa do projeto.
  const media = stages.slice(0, active + 1).reverse().find((s) => s.media)?.media ?? fallback;

  return (
    <div ref={wrap} style={{ height: `${Math.max(2, stages.length) * 70 + 30}vh` }} className="relative">
      <div className="sticky top-0 grid h-[100svh] items-center gap-8 px-[clamp(16px,4vw,56px)] py-20 md:grid-cols-[minmax(280px,1fr)_1.3fr]">
        <ol className="relative">
          {stages.map((s, i) => {
            const state = i < active ? "done" : i === active ? "now" : "next";
            return (
              <li
                key={i}
                aria-current={state === "now" ? "step" : undefined}
                className={`grid grid-cols-[48px_1fr] gap-x-3 border-b border-rule py-3.5 transition-colors duration-500 ${state === "next" ? "text-ink-3" : "text-ink"}`}
              >
                <span className={`font-[family-name:var(--font-display)] text-[15px] font-bold leading-[1.9] ${state === "now" ? "text-cobalt" : ""}`}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className={`block font-[family-name:var(--font-display)] text-[clamp(20px,2.2vw,28px)] font-bold leading-tight tracking-[-0.025em] ${state === "now" ? "text-cobalt" : ""}`}>
                    {t(s.label, lang)}
                  </span>
                  <span className={`grid overflow-hidden transition-[grid-template-rows] duration-500 ${state === "now" ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <span className="min-h-0 text-[15px] text-ink-2">
                      <span className="mt-1 block">{s.tool} · {KIND[s.kind][lang]}</span>
                      <span className="block">→ {t(s.artifact, lang)}</span>
                    </span>
                  </span>
                </span>
              </li>
            );
          })}
        </ol>

        <div className="relative hidden h-full max-h-[78svh] items-center justify-center md:flex" aria-hidden="true">
          {media ? (
            <div className="h-full" style={{ aspectRatio: media.aspect, maxWidth: "100%" }}>
              <MediaFrame key={media.src} media={media} lang={lang} className="h-full shadow-[0_40px_80px_-40px_rgba(14,35,71,.55)]" />
            </div>
          ) : (
            <StageDiagram stages={stages} active={active} lang={lang} />
          )}
          <p className="absolute bottom-0 right-0 rounded-sm bg-paper px-3 py-1.5 text-[14px] font-medium">
            {t(stage.artifact, lang)}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Diagrama quando a etapa não tem mídia: os nós do fluxo, com o artefato de cada um. */
function StageDiagram({ stages, active, lang }: { stages: Stage[]; active: number; lang: Locale }) {
  return (
    <div className="relative grid w-full gap-3">
      {stages.map((s, i) => {
        const now = i === active;
        const done = i < active;
        return (
          <div
            key={i}
            className={`flex items-center justify-between rounded-[6px] border px-5 py-4 transition-all duration-500 ${
              now ? "translate-x-0 border-cobalt-solid bg-cobalt-solid text-white" : done ? "border-ink/40 bg-paper-2 text-ink" : "translate-x-3 border-dashed border-ink/25 text-ink-3"
            }`}
            style={{ marginLeft: `${i * 4}%` }}
          >
            <span className="font-[family-name:var(--font-display)] text-[clamp(18px,1.8vw,24px)] font-bold tracking-[-0.02em]">{s.tool}</span>
            <span className={`text-[14px] font-medium ${now ? "text-white/85" : ""}`}>{t(s.artifact, lang)}</span>
          </div>
        );
      })}
    </div>
  );
}
