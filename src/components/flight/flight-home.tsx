"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, useCan3D } from "./use-can-3d";
import type { Locale } from "@/content/types";
import { CHAPTERS } from "@/content/chapters";
import { flight } from "./state";
import MiniMap from "./mini-map";
import AmbientControls from "./ambient-controls";
import { AboutPanel, AcademicPanel, HeroPanel, HubPanel, MorePanel, ProjectPanel } from "./panels";

const FlightScene = dynamic(() => import("./flight-scene"), { ssr: false, loading: () => null });

/**
 * Converte o scroll em capítulo (float). A câmera viaja enquanto a seção seguinte sobe
 * pelos últimos 70% da tela, e fica parada enquanto o painel do capítulo é lido.
 */
function useChapterScroll(sections: React.RefObject<(HTMLElement | null)[]>) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = innerHeight;
      const els = sections.current;
      let f = 0;
      for (let i = 1; i < els.length; i++) {
        const top = els[i]!.getBoundingClientRect().top;
        const p = Math.min(1, Math.max(0, (vh * 0.85 - top) / (vh * 0.7)));
        f += p * p * (3 - 2 * p); // suavização
      }
      flight.chapter = f;
      flight.reduce = prefersReducedMotion();
      setActive(Math.round(f));
    };
    const on = () => (raf ||= requestAnimationFrame(update));
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    update();
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, [sections]);
  return active;
}

export default function FlightHome({ lang }: { lang: Locale }) {
  const can3D = useCan3D();
  const refs = useRef<(HTMLElement | null)[]>([]);
  const active = useChapterScroll(refs);

  return (
    <>
      <div className="dusk fixed inset-0 -z-0" aria-hidden="true">
        {can3D === "yes" && <FlightScene />}
        {/* Vinheta para leitura: escurece bordas e base sem apagar a cena */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_60%_40%,transparent_50%,rgba(11,24,48,.6))]" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[55vw] bg-gradient-to-r from-[rgba(11,24,48,.42)] to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-[rgba(11,24,48,.38)] md:hidden" />
      </div>

      <main className="relative z-10">
        {CHAPTERS.map((c, i) => {
          const n = i;
          const panel =
            c.kind === "hero" ? <HeroPanel lang={lang} /> :
            c.kind === "about" ? <AboutPanel c={c} lang={lang} n={n} /> :
            c.kind === "hub" ? <HubPanel c={c} lang={lang} n={n} /> :
            c.kind === "project" ? <ProjectPanel c={c} lang={lang} n={n} /> :
            c.kind === "more" ? <MorePanel c={c} lang={lang} n={n} /> :
            c.kind === "academic" ? <AcademicPanel c={c} lang={lang} n={n} /> : null;
          const tall = c.kind === "about" || c.kind === "hub" || c.kind === "academic";
          return (
            <section
              key={c.id}
              id={c.id}
              ref={(el) => { refs.current[i] = el; }}
              aria-label={c.kind === "hero" ? undefined : c.monument[lang]}
              className={`relative flex px-[clamp(16px,4vw,56px)] ${
                c.kind === "hero" ? "min-h-[130svh] items-end pb-[18svh]" :
                c.kind === "contact" ? "min-h-[30svh]" :
                `${tall ? "min-h-[130svh] py-[14svh]" : "min-h-[140svh] py-[16svh]"} items-start`
              } ${c.side === "right" && c.kind !== "project" ? "justify-end" : ""}`}
            >
              <div className={c.kind === "hero" ? "sticky bottom-[14svh]" : tall ? "w-full" : "sticky top-[12svh] w-full"}>
                <div className={c.side === "right" && c.kind !== "project" ? "ml-auto w-fit" : ""}>{panel}</div>
              </div>
            </section>
          );
        })}
      </main>

      {can3D === "yes" && <AmbientControls lang={lang} />}
      <MiniMap lang={lang} active={active} onJump={(i) => refs.current[i]?.scrollIntoView({ behavior: flight.reduce ? "auto" : "smooth" })} />
    </>
  );
}
