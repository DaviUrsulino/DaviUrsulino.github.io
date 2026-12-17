"use client";

import { usePathname } from "next/navigation";
import type { Locale } from "@/content/types";
import { UI } from "@/content/site";
import { other, t } from "@/lib/i18n";

/** Troca só o primeiro segmento da URL, mantendo a página atual. */
export default function LangSwitch({ lang }: { lang: Locale }) {
  const path = usePathname() ?? `/${lang}/`;
  const to = other(lang);
  const target = path.replace(/^\/(pt|en)(?=\/|$)/, `/${to}`);
  return (
    <a
      href={target}
      hrefLang={to === "pt" ? "pt-BR" : "en"}
      lang={to === "pt" ? "pt-BR" : "en"}
      aria-label={t(UI.langSwitch, lang)}
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 underline decoration-ink/30 underline-offset-4 hover:text-cobalt hover:decoration-cobalt"
    >
      <span className="hidden sm:inline">{t(UI.langSwitch, lang)}</span>
      <span className="sm:hidden" aria-hidden="true">{to.toUpperCase()}</span>
    </a>
  );
}
