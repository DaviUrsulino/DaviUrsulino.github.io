import type { Locale } from "@/content/types";
import { CONTACT, UI } from "@/content/site";
import { t } from "@/lib/i18n";

/** Contato: fim de toda página. Na home, fica sobre a cidade à noite. */
export default function SiteFooter({ lang }: { lang: Locale }) {
  const links = [
    ["GitHub", CONTACT.github],
    ["LinkedIn", CONTACT.linkedin],
    ["Instagram", CONTACT.instagram],
  ] as const;
  return (
    <footer id="contato" className="relative z-10 flex min-h-[100svh] flex-col justify-center bg-gradient-to-b from-transparent via-paper/80 to-paper px-[clamp(16px,4vw,56px)] pb-10 pt-28">
      <h2 className="max-w-[12ch] text-[clamp(52px,9.5vw,150px)] leading-[0.86]">{t(UI.contactLine, lang)}</h2>
      <p className="mt-7 max-w-[44ch] text-[clamp(18px,1.6vw,21px)] text-ink-2">{t(UI.contactSub, lang)}</p>
      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
        <a href={`mailto:${CONTACT.email}`} className="inline-flex min-h-[48px] items-center rounded-full bg-sun px-6 text-[17px] font-semibold text-paper hover:brightness-110">
          {t(UI.sendEmail, lang)} →
        </a>
        <a href={CONTACT.cv} download className="inline-flex min-h-[48px] items-center rounded-full border border-ink/30 px-6 text-[17px] font-semibold hover:border-sun hover:text-sun">
          {t(UI.downloadCv, lang)} ↓
        </a>
        <a href={`mailto:${CONTACT.email}`} className="break-all font-[family-name:var(--font-display)] text-[clamp(18px,2vw,26px)] font-semibold tracking-[-0.02em] text-ink underline decoration-ink/30 underline-offset-[0.22em] hover:text-sun">
          {CONTACT.email}
        </a>
      </div>
      <ul className="mt-16 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-rule pt-6 text-[15px]">
        {links.map(([label, url]) => (
          <li key={label}>
            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center font-medium hover:text-cobalt">
              {label} ↗
            </a>
          </li>
        ))}
        <li className="text-ink-3 sm:ml-auto">
          © 2026 Davi Ursulino de Oliveira · {t({ pt: "Mapa da cidade", en: "City map" }, lang)} ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline decoration-ink/30 underline-offset-2 hover:text-cobalt">
            {t({ pt: "colaboradores do OpenStreetMap", en: "OpenStreetMap contributors" }, lang)}
          </a>
        </li>
      </ul>
    </footer>
  );
}
