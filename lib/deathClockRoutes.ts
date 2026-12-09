import { intelligenceLocales, localizedIntelligenceLocales, isLocalizedIntelligenceLocale, type IntelligenceLocale } from "./intelligenceRoutes.ts";

export const deathClockLocales = intelligenceLocales;
export const localizedDeathClockLocales = localizedIntelligenceLocales;
export const isLocalizedDeathClockLocale = isLocalizedIntelligenceLocale;
export type DeathClockLocale = IntelligenceLocale;

export function getDeathClockPath(locale: DeathClockLocale) {
  return locale === "en" ? "/years" : `/${locale}/years`;
}

export const deathClockLocalePaths = Object.fromEntries(deathClockLocales.map(locale => [locale, getDeathClockPath(locale)]));
