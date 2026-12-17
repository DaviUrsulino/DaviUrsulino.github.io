import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROJECTS } from "@/content/projects";
import { NOTES, UI } from "@/content/site";
import { href, isLocale, t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/caderno">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.notebook, lang), description: t(UI.notebookLede, lang) } : {};
}

export default async function Notebook({ params }: PageProps<"/[lang]/caderno">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sources = [...new Set(NOTES.map((n) => n.source))];
  const pad = "px-[clamp(16px,4vw,56px)]";

  return (
    <main className={`${pad} pb-[clamp(72px,10vw,140px)] pt-[clamp(110px,16vh,170px)]`}>
      <h1 className="text-[clamp(56px,10vw,160px)] leading-[0.86]">{t(UI.notebook, lang)}</h1>
      <p className="mt-6 max-w-[44ch] text-[clamp(19px,1.8vw,23px)] text-ink-2">{t(UI.notebookLede, lang)}</p>

      <div className="mt-[clamp(48px,7vw,96px)] space-y-16">
        {sources.map((src) => (
          <section key={src} aria-labelledby={src} className="grid gap-6 md:grid-cols-[260px_1fr]">
            <h2 id={src} className="kicker text-cobalt">{src}</h2>
            <ul className="border-t border-ink">
              {NOTES.filter((n) => n.source === src).map((n) => {
                const used = PROJECTS.filter((p) => p.concepts.includes(n.id));
                return (
                  <li key={n.id} id={n.id} className="grid scroll-mt-24 gap-x-8 gap-y-2 border-b border-rule py-6 target:bg-cobalt/5 lg:grid-cols-[1fr_1.2fr_1fr]">
                    <h3 className="text-[26px] leading-tight">{t(n.title, lang)}</h3>
                    <p className="text-ink-2">{t(n.body, lang)}</p>
                    <ul className="flex flex-wrap content-start gap-2 lg:justify-end">
                      {used.map((p) => (
                        <li key={p.slug}>
                          <Link href={href(lang, `projetos/${p.slug}`)} className="inline-block rounded-full border border-ink/25 px-3 py-1 text-[14px] font-medium hover:border-cobalt hover:text-cobalt">
                            {p.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
