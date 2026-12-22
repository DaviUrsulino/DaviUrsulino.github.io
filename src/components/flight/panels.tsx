import Link from "next/link";
import type { Locale } from "@/content/types";
import type { Chapter } from "@/content/chapters";
import { PROJECTS, projectBySlug } from "@/content/projects";
import { AREAS, CONTACT, NOTES, START, UI } from "@/content/site";
import { PROFILE } from "@/content/profile";
import { href, t } from "@/lib/i18n";
import MediaFrame from "@/components/project/media-frame";

const display = "font-[family-name:var(--font-display)]";

function Monument({ c, lang, n }: { c: Chapter; lang: Locale; n: number }) {
  return (
    <p className="text-[14px] font-medium text-sun">
      <span className="tabular-nums">{String(n).padStart(2, "0")}</span> · {t(c.monument, lang)}
    </p>
  );
}

export function HeroPanel({ lang }: { lang: Locale }) {
  return (
    <div className="max-w-[min(1100px,92vw)]">
      <h1 className={`text-[clamp(56px,min(10vw,15svh),160px)] leading-[0.86] sm:whitespace-nowrap`}>Davi Ursulino</h1>
      <p className={`${display} mt-6 max-w-[22ch] text-[clamp(24px,2.8vw,40px)] font-normal leading-[1.08] tracking-[-0.025em]`}>
        {t(UI.heroLine, lang)}
      </p>
      <p className="mt-6 max-w-[48ch] text-[18px] text-ink-2">{t(UI.heroSub, lang)}</p>
      <p className="mt-3 max-w-[48ch] text-[16px] text-ink">{t(UI.proof, lang)}</p>
      <p className="mt-6">
        <a href={CONTACT.cv} download className="inline-flex min-h-[44px] items-center rounded-full bg-sun px-5 text-[15px] font-semibold text-paper hover:brightness-110">
          {t(UI.downloadCv, lang)} ↓
        </a>
      </p>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-medium">
        <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className="underline decoration-ink/30 underline-offset-4 hover:text-cobalt">GitHub ↗</a>
        <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className="underline decoration-ink/30 underline-offset-4 hover:text-cobalt">LinkedIn ↗</a>
        <a href="#contato" className="underline decoration-ink/30 underline-offset-4 hover:text-cobalt">{t(UI.contact, lang)}</a>
      </p>
      <p className="mt-10 flex items-center gap-3 text-[15px] font-medium text-sun">
        <span aria-hidden="true" className="inline-block h-px w-12 origin-left animate-[cue_2.4s_ease-in-out_infinite] bg-current" />
        {t(UI.fly, lang)}
      </p>
    </div>
  );
}

export function AboutPanel({ c, lang, n }: { c: Chapter; lang: Locale; n: number }) {
  return (
    <div className="glass max-w-[640px] rounded-[4px] p-[clamp(22px,3vw,40px)]">
      <Monument c={c} lang={lang} n={n} />
      <h2 className="mt-3 text-[clamp(40px,5vw,72px)] leading-[0.9]">{t(UI.aboutTitle, lang)}</h2>
      <div className="mt-6 space-y-4 text-[17px] text-ink-2">
        {PROFILE.bio.map((p, i) => (
          <p key={i} className={i === 0 ? "text-[19px] text-ink" : ""}>{t(p, lang)}</p>
        ))}
      </div>

      <h3 className="kicker mt-9 text-ink-3">{t(UI.timeline, lang)}</h3>
      <ol className="mt-3">
        {PROFILE.timeline.map((e) => (
          <li key={e.where + e.what.pt} className="grid grid-cols-[96px_1fr] gap-x-4 border-t border-rule py-3 text-[15px]">
            <span className="tabular-nums text-ink-3">{t(e.when, lang)}</span>
            <span>
              <span className="font-semibold">{t(e.what, lang)}</span> · {e.where}
              <span className="block text-ink-2">{t(e.detail, lang)}</span>
            </span>
          </li>
        ))}
      </ol>

      <h3 className="kicker mt-8 text-ink-3">{t(UI.skills, lang)}</h3>
      <dl className="mt-3 space-y-2 text-[15px]">
        {PROFILE.skills.map((g) => (
          <div key={g.group.pt} className="grid gap-x-4 sm:grid-cols-[150px_1fr]">
            <dt className="text-ink-3">{t(g.group, lang)}</dt>
            <dd>{g.items.join(" · ")}</dd>
          </div>
        ))}
        <div className="grid gap-x-4 sm:grid-cols-[150px_1fr]">
          <dt className="text-ink-3">{t(UI.languages, lang)}</dt>
          <dd>{t(PROFILE.languages, lang)}</dd>
        </div>
      </dl>
    </div>
  );
}

export function HubPanel({ c, lang, n }: { c: Chapter; lang: Locale; n: number }) {
  return (
    <div className="glass max-w-[720px] rounded-[4px] p-[clamp(22px,3vw,40px)]">
      <Monument c={c} lang={lang} n={n} />
      <h2 className="mt-3 text-[clamp(40px,5vw,72px)] leading-[0.9]">{t(UI.hubTitle, lang)}</h2>
      <p className="mt-4 max-w-[46ch] text-ink-2">{t(UI.hubLede, lang)}</p>

      <ul className="mt-6 grid gap-3">
        {START.map(({ slug, why }) => {
          const p = projectBySlug(slug)!;
          const thumb = p.cover;
          return (
            <li key={slug}>
              <Link href={href(lang, `projetos/${slug}`)} className="group grid grid-cols-[88px_1fr] items-center gap-4 rounded-[4px] border border-rule p-3 hover:border-cobalt">
                <span className="block h-[66px] overflow-hidden rounded-[3px] bg-paper-2">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb.type === "video" ? thumb.poster : thumb.src} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : p.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.logo.src} alt="" className="h-full w-full object-contain p-3" loading="lazy" />
                  ) : null}
                </span>
                <span>
                  <span className={`${display} block text-[22px] font-bold leading-tight tracking-[-0.02em] group-hover:text-cobalt`}>{p.name} <span aria-hidden="true" className="text-cobalt">→</span></span>
                  <span className="mt-1 block text-[15px] text-ink-2">{t(why, lang)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <details className="group mt-6 border-t border-rule pt-4">
        <summary className="cursor-pointer list-none text-[16px] font-semibold hover:text-cobalt">
          <span aria-hidden="true" className="mr-2 inline-block transition-transform group-open:rotate-90">›</span>
          {t(UI.allProjectsToggle, lang)}
        </summary>
        <div id="projetos" className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {AREAS.map((a) => (
            <div key={a.id}>
              <p className="text-[14px] font-medium text-sun">{t(a.name, lang)}</p>
              <ul className="mt-1">
                {PROJECTS.filter((p) => p.area === a.id).map((p) => (
                  <li key={p.slug}>
                    <Link href={href(lang, `projetos/${p.slug}`)} className={`${display} text-[19px] font-semibold tracking-[-0.02em] hover:text-cobalt`}>
                      {p.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

/** Painel de projeto em destaque: texto num lado, mídia ou fluxo no outro. */
export function ProjectPanel({ c, lang, n }: { c: Chapter; lang: Locale; n: number }) {
  const p = projectBySlug(c.slug!)!;
  const media = p.cover ?? p.stages.find((s) => s.media)?.media;
  const tall = media?.aspect === "9/16";
  // Painel ocupa um lado; o outro fica livre para o monumento na cena 3D.
  return (
    <div className={`flex ${c.side === "right" ? "lg:justify-end" : ""}`}>
      <div className="glass w-full max-w-[640px] rounded-[4px] p-[clamp(22px,2.6vw,36px)]">
        <div className={media ? `grid gap-6 ${tall ? "sm:grid-cols-[1fr_140px]" : "sm:grid-cols-[1fr_230px]"}` : ""}>
          <div>
            <Monument c={c} lang={lang} n={n} />
            <p className="mt-3 text-[14px] font-medium text-ink-3">{t(p.context, lang)} · {p.year}</p>
            {p.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.logo.src} alt="" width={p.logo.width} height={p.logo.height} className="mt-4 h-9 w-auto" />
            )}
            <h2 className="mt-1 text-[clamp(40px,4.6vw,72px)] leading-[0.9]">{p.name}</h2>
            <p className={`${display} mt-3 text-[clamp(19px,1.7vw,24px)] font-normal leading-[1.18] tracking-[-0.015em]`}>{t(p.tagline, lang)}</p>
          </div>
          {media && (
            <div className="hidden self-start sm:block">
              <MediaFrame media={media} lang={lang} />
            </div>
          )}
        </div>
        <p className="mt-4 text-[16px] text-ink-2">{t(p.solution, lang)}</p>
        <ol className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[14px] font-medium">
          {p.stages.map((s, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="rounded-full border border-rule px-2.5 py-1">{t(s.label, lang)}</span>
              {i < p.stages.length - 1 && <span aria-hidden="true" className="text-ink-3">→</span>}
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link href={href(lang, `projetos/${p.slug}`)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-cobalt-solid px-5 text-[15px] font-semibold text-white hover:brightness-110">
            {t(UI.seeProject, lang)} →
          </Link>
          <span className="text-[14px] text-ink-3">{p.stack.slice(0, 5).join(" · ")}</span>
        </div>
      </div>
    </div>
  );
}

function ProjectRows({ slugs, lang }: { slugs: string[]; lang: Locale }) {
  return (
    <ul className="mt-6 border-t border-rule">
      {slugs.map((s) => {
        const p = projectBySlug(s)!;
        return (
          <li key={s} className="border-b border-rule">
            <Link href={href(lang, `projetos/${s}`)} className="group grid gap-x-5 gap-y-1 py-4 sm:grid-cols-[200px_1fr]">
              <span className={`${display} text-[24px] font-bold leading-tight tracking-[-0.025em] group-hover:text-cobalt`}>{p.name}</span>
              <span className="text-[15px] text-ink-2">{t(p.tagline, lang)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function MorePanel({ c, lang, n }: { c: Chapter; lang: Locale; n: number }) {
  return (
    <div className="glass max-w-[680px] rounded-[4px] p-[clamp(22px,3vw,40px)]">
      <Monument c={c} lang={lang} n={n} />
      <h2 className="mt-3 text-[clamp(40px,5vw,72px)] leading-[0.9]">{t(UI.moreTitle, lang)}</h2>
      <p className="mt-4 max-w-[46ch] text-ink-2">{t(UI.moreLede, lang)}</p>
      <ProjectRows slugs={["estudio-dark", "concurseiro-df", "prospector-leads", "vitral", "pixel-guerra"]} lang={lang} />
    </div>
  );
}

export function AcademicPanel({ c, lang, n }: { c: Chapter; lang: Locale; n: number }) {
  return (
    <div className="glass max-w-[680px] rounded-[4px] p-[clamp(22px,3vw,40px)]">
      <Monument c={c} lang={lang} n={n} />
      <h2 className="mt-3 text-[clamp(40px,5vw,72px)] leading-[0.9]">{t(UI.academicTitle, lang)}</h2>
      <p className="mt-4 max-w-[46ch] text-ink-2">{t(UI.academicLede, lang)}</p>
      <ProjectRows slugs={["doanet", "infoschool", "operia"]} lang={lang} />
      <div className="mt-8">
        <p className="text-[14px] font-medium text-sun">{t(UI.notebook, lang)}</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {NOTES.map((note) => (
            <li key={note.id}>
              <Link href={href(lang, `caderno#${note.id}`)} className="inline-block rounded-full border border-rule px-3 py-1 text-[14px] hover:border-cobalt hover:text-cobalt">
                {t(note.title, lang)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
