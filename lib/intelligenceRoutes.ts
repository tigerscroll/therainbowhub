export const localizedIntelligenceLocales = ["fr", "de", "es", "nl", "it", "ar", "pt"] as const;
export const intelligenceLocales = ["en", ...localizedIntelligenceLocales] as const;
export type IntelligenceLocale = (typeof intelligenceLocales)[number];

export function isLocalizedIntelligenceLocale(locale: string): locale is (typeof localizedIntelligenceLocales)[number] {
  return localizedIntelligenceLocales.some(item => item === locale);
}

export function getIntelligencePath(locale: IntelligenceLocale) {
  return locale === "en" ? "/intelligence" : `/${locale}/intelligence`;
}

export const intelligenceLocalePaths = Object.fromEntries(intelligenceLocales.map(locale => [locale, getIntelligencePath(locale)]));
