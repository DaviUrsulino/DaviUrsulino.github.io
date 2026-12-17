import Link from "next/link";
import type { Locale } from "@/content/types";
import { UI } from "@/content/site";
import { href, t } from "@/lib/i18n";
import LangSwitch from "./lang-switch";

/** Marcas de canto em vez de barra de navegação: a tela fica para a cena. */
export default function SiteHeader({ lang }: { lang: Locale }) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between bg-gradient-to-b from-[rgba(11,24,48,.55)] to-transparent px-[clamp(12px,4vw,56px)] pb-6 pt-3 text-[15px]">
      <Link href={href(lang)} className="pointer-events-auto inline-flex min-h-[44px] items-center font-[family-name:var(--font-display)] text-[18px] font-bold tracking-[-0.03em]">
        Davi Ursulino
      </Link>
      <nav aria-label={t({ pt: "Principal", en: "Main" }, lang)} className="pointer-events-auto flex items-center gap-1 font-medium sm:gap-3">
        <Link className="inline-flex min-h-[44px] items-center px-2 hover:text-cobalt" href={href(lang, "caderno")}>{t(UI.notebook, lang)}</Link>
        <a className="inline-flex min-h-[44px] items-center px-2 hover:text-cobalt" href="#contato">{t(UI.contact, lang)}</a>
        <LangSwitch lang={lang} />
      </nav>
    </header>
  );
}
