"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useCan3D } from "./use-can-3d";
import { flight } from "./state";

const FlightScene = dynamic(() => import("./flight-scene"), { ssr: false, loading: () => null });

/** Fundo da página de projeto: o monumento do projeto, parado, com a página por cima. */
export default function ProjectBackdrop({ chapter }: { chapter: number }) {
  const on = useCan3D() === "yes";
  useEffect(() => {
    flight.reduce = true; // sem voo: a câmera já nasce no monumento
    flight.chapter = chapter;
  }, [chapter]);
  return (
    <div aria-hidden="true" className={`absolute inset-x-0 top-0 -z-0 h-[115svh] overflow-hidden dusk`}>
      {on && <FlightScene />}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,24,48,.35)_0%,rgba(11,24,48,.55)_45%,var(--paper)_92%)]" />
      <div className="absolute inset-y-0 left-0 w-[70vw] bg-gradient-to-r from-[rgba(11,24,48,.6)] to-transparent" />
    </div>
  );
}
