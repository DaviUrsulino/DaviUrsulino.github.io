import { LOCALES, type L, type Locale } from "@/content/types";

export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);

export const t = (text: L, lang: Locale) => text[lang];

export const other = (lang: Locale): Locale => (lang === "pt" ? "en" : "pt");

export const href = (lang: Locale, path = "") => `/${lang}${path ? `/${path.replace(/^\//, "")}` : ""}/`;
