export const intelligenceLocales = ["en", "fr", "de", "es"] as const;
export type IntelligenceLocale = (typeof intelligenceLocales)[number];

export const localizedIntelligenceLocales = ["fr", "de", "es"] as const satisfies readonly IntelligenceLocale[];

export function isLocalizedIntelligenceLocale(locale: string): locale is (typeof localizedIntelligenceLocales)[number] {
  return localizedIntelligenceLocales.some(item => item === locale);
}

export function getIntelligencePath(locale: IntelligenceLocale) {
  return locale === "en" ? "/intelligence" : `/${locale}/intelligence`;
}

export const intelligenceLocalePaths = Object.fromEntries(intelligenceLocales.map(locale => [locale, getIntelligencePath(locale)]));
