import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROJECTS, projectBySlug } from "@/content/projects";
import { AREAS, NOTES, UI } from "@/content/site";
import { LOCALES } from "@/content/types";
import { href, isLocale, t } from "@/lib/i18n";
import MediaFrame from "@/components/project/media-frame";
import Pipeline from "@/components/project/pipeline";
import ProjectBackdrop from "@/components/flight/project-backdrop";
import { CHAPTERS, chapterFor } from "@/content/chapters";

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.flatMap((lang) => PROJECTS.map((p) => ({ lang, slug: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/projetos/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = projectBySlug(slug);
  if (!p || !isLocale(lang)) return {};
  return { title: p.name, description: t(p.tagline, lang) };
}

export default async function ProjectPage({ params }: PageProps<"/[lang]/projetos/[slug]">) {
  const { lang, slug } = await params;
  const p = projectBySlug(slug);
  if (!p || !isLocale(lang)) notFound();
  const area = AREAS.find((a) => a.id === p.area)!;
  const related = p.related.map((s) => projectBySlug(s)!);
  const notes = NOTES.filter((n) => p.concepts.includes(n.id));
  const pad = "px-[clamp(16px,4vw,56px)]";

  return (
    <main className="relative">
      <ProjectBackdrop chapter={chapterFor(p)} />
      <article className="relative z-10">
        <div className={`${pad} grid gap-10 pb-14 pt-[clamp(96px,14vh,150px)] lg:min-h-[90svh] lg:grid-cols-[1.1fr_1fr] lg:items-center`}>
          <div>
            <Link href={href(lang, `#${CHAPTERS[chapterFor(p)].id}`)} className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-ink-2 hover:text-cobalt">← {t(UI.back, lang)}</Link>
            <p className="mt-6 text-[14px] font-medium text-sun">{t(area.name, lang)} · {t(p.context, lang)} · {p.year}</p>
            {p.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.logo.src} alt="" width={p.logo.width} height={p.logo.height} className="mt-6 h-12 w-auto" />
            )}
            <h1 className="mt-3 text-[clamp(52px,8.4vw,136px)] leading-[0.88]">{p.name}</h1>
            <p className="mt-6 max-w-[30ch] font-[family-name:var(--font-display)] text-[clamp(22px,2.3vw,30px)] font-normal leading-[1.15] tracking-[-0.02em] text-ink-2">
              {t(p.tagline, lang)}
            </p>
            <dl className="mt-8 grid max-w-[560px] grid-cols-2 gap-x-6 gap-y-5 border-t border-rule pt-5 text-[15px]">
            <div><dt className="kicker text-ink-3">{t(UI.role2, lang)}</dt><dd className="mt-1 font-medium">{t(p.role, lang)}</dd></div>
            <div><dt className="kicker text-ink-3">{t(UI.status, lang)}</dt><dd className="mt-1 font-medium">{t(p.status, lang)}</dd></div>
            <div className="col-span-2"><dt className="kicker text-ink-3">{t(UI.stack, lang)}</dt><dd className="mt-1 font-medium">{p.stack.join(" · ")}</dd></div>
            {p.privateRepo && <p className="col-span-2 text-[14px] text-ink-3">{t(UI.privateCode, lang)}</p>}
            {p.links.length > 0 && (
              <div className="col-span-2 flex flex-wrap gap-3">
                {p.links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-full border border-ink/40 px-4 font-semibold hover:border-cobalt-solid hover:bg-cobalt-solid hover:text-white">
                    {t(l.label, lang)} ↗
                  </a>
                ))}
              </div>
            )}
          </dl>
          </div>
          {p.cover ? (
            <div className={`justify-self-center ${p.cover.aspect === "9/16" ? "w-[min(340px,78vw)]" : "w-full max-w-[720px]"}`}>
              <MediaFrame media={p.cover} lang={lang} className="shadow-[0_40px_90px_-30px_rgba(0,0,0,.75)]" />
            </div>
          ) : (
            <ol className="glass w-full max-w-[520px] justify-self-center rounded-[6px] p-6" aria-label={t(UI.how, lang)}>
              {p.stages.map((st, i) => (
                <li key={i} className="grid grid-cols-[36px_1fr] gap-x-3 border-t border-rule py-3 first:border-t-0">
                  <span className="font-[family-name:var(--font-display)] font-bold text-cobalt">{String(i + 1).padStart(2, "0")}</span>
                  <span><span className="block font-semibold">{st.tool}</span><span className="block text-[15px] text-ink-2">{t(st.artifact, lang)}</span></span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <section className={`${pad} grid gap-10 border-t border-rule py-[clamp(56px,8vw,110px)] md:grid-cols-2`}>
          <div>
            <h2 className="kicker text-ink-3">{t(UI.problem, lang)}</h2>
            <p className="mt-4 max-w-[38ch] text-[clamp(20px,1.8vw,24px)] leading-[1.4]">{t(p.problem, lang)}</p>
          </div>
          <div>
            <h2 className="kicker text-cobalt">{t(UI.solution, lang)}</h2>
            <p className="mt-4 max-w-[42ch] text-[clamp(20px,1.8vw,24px)] leading-[1.4]">{t(p.solution, lang)}</p>
          </div>
        </section>

        <section aria-labelledby="como" className="bg-paper-2">
          <h2 id="como" className={`${pad} kicker pt-16 text-ink-3`}>{t(UI.how, lang)}</h2>
          <Pipeline stages={p.stages} lang={lang} fallback={p.cover?.type === "video" ? p.cover : undefined} />
        </section>

        <section className={`${pad} grid gap-12 py-[clamp(56px,8vw,110px)] md:grid-cols-2`}>
          {p.decisions.length > 0 && (
            <div>
              <h2 className="kicker text-ink-3">{t(UI.decisions, lang)}</h2>
              <ol className="mt-4">
                {p.decisions.map((d, i) => (
                  <li key={i} className="grid grid-cols-[36px_1fr] border-t border-rule py-4">
                    <span className="font-[family-name:var(--font-display)] font-bold text-cobalt">{i + 1}</span>
                    <span>{t(d, lang)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <div className="space-y-12">
            {p.quality.length > 0 && (
              <div>
                <h2 className="kicker text-ink-3">{t(UI.quality, lang)}</h2>
                <ul className="mt-4">{p.quality.map((q, i) => <li key={i} className="border-t border-rule py-4">{t(q, lang)}</li>)}</ul>
              </div>
            )}
            {notes.length > 0 && (
              <div>
                <h2 className="kicker text-ink-3">{t(UI.concepts, lang)}</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {notes.map((n) => (
                    <li key={n.id}>
                      <Link href={href(lang, `caderno#${n.id}`)} className="inline-block rounded-full border border-ink/25 px-3.5 py-1.5 text-[15px] font-medium hover:border-cobalt hover:text-cobalt">
                        {t(n.title, lang)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </article>

      <nav aria-labelledby="proximo" className={`${pad} relative z-10 border-t border-ink pb-[clamp(72px,10vw,140px)] pt-10`}>
        <h2 id="proximo" className="kicker text-ink-3">{t(UI.next, lang)}</h2>
        <ul className="mt-6 grid gap-px bg-rule md:grid-cols-3">
          {related.map((r) => (
            <li key={r.slug} className="bg-paper">
              <Link href={href(lang, `projetos/${r.slug}`)} className="group block py-6 md:px-6 md:first:pl-0">
                <span className="kicker text-ink-3">{t(AREAS.find((a) => a.id === r.area)!.name, lang)}</span>
                <span className="mt-2 block font-[family-name:var(--font-display)] text-[clamp(28px,3vw,40px)] font-bold leading-none tracking-[-0.03em] group-hover:text-cobalt">{r.name} →</span>
                <span className="mt-3 block max-w-[34ch] text-[15px] text-ink-2">{t(r.tagline, lang)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

    </main>
  );
}
