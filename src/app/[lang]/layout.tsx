import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import "../globals.css";
import { LOCALES } from "@/content/types";
import { UI } from "@/content/site";
import { isLocale, t } from "@/lib/i18n";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], weight: ["300", "400", "600", "700", "800"] });
const body = Hanken_Grotesk({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600"] });

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const title = `Davi Ursulino · ${t(UI.role, lang)}`;
  const description = t(UI.heroSub, lang);
  return {
    metadataBase: new URL("https://daviursulino.github.io"),
    title: { default: title, template: "%s · Davi Ursulino" },
    description,
    alternates: { canonical: `/${lang}/`, languages: { "pt-BR": "/pt/", en: "/en/" } },
    openGraph: { type: "website", siteName: "Davi Ursulino", title, description, url: `/${lang}/`, locale: lang === "pt" ? "pt_BR" : "en_US" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang === "pt" ? "pt-BR" : "en"} className={`${display.variable} ${body.variable} antialiased`}>
      <body>
        <a className="skip" href="#conteudo">{t(UI.skip, lang)}</a>
        <SiteHeader lang={lang} />
        <div id="conteudo">{children}</div>
        <SiteFooter lang={lang} />
      </body>
    </html>
  );
}
