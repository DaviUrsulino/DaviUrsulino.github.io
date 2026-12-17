"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale, Media } from "@/content/types";

const LABEL = {
  pause: { pt: "Pausar vídeo", en: "Pause video" },
  play: { pt: "Tocar vídeo", en: "Play video" },
};

/**
 * Vídeo mudo em loop que só toca quando está visível (economiza CPU e bateria).
 * Tem botão de pausar sempre disponível (WCAG 2.2.2) e respeita prefers-reduced-motion.
 */
export default function MediaFrame({ media, lang, className = "" }: { media: Media; lang: Locale; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wantPlay = userPaused === null ? !reduce : !userPaused;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && wantPlay) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.3 });
    io.observe(v);
    return () => io.disconnect();
  }, [userPaused]);

  const style = { aspectRatio: media.aspect };
  if (media.type === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={media.src}
        alt={media.alt[lang]}
        style={style}
        className={`block w-full rounded-[10px] ${media.fit === "contain" ? "bg-white object-contain" : "object-cover"} ${className}`}
        loading="lazy"
      />
    );
  }
  return (
    <div className="relative">
      <video
        ref={ref}
        src={media.src}
        poster={media.poster}
        aria-label={media.alt[lang]}
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        style={style}
        className={`block w-full rounded-[10px] bg-black/40 object-cover ${className}`}
      />
      <button
        type="button"
        onClick={() => {
          const v = ref.current!;
          if (playing) { v.pause(); setUserPaused(true); } else { v.play().catch(() => {}); setUserPaused(false); }
        }}
        aria-label={(playing ? LABEL.pause : LABEL.play)[lang]}
        className="glass absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full text-[15px] text-ink hover:text-cobalt"
      >
        <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
      </button>
    </div>
  );
}
