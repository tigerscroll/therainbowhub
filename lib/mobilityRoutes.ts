export const mobilityLocales = ["en", "fr", "de", "it", "nl", "es", "pt", "ar", "hi"] as const;
export type MobilityLocale = (typeof mobilityLocales)[number];

export function getMobilityPath(locale: MobilityLocale) {
  return locale === "en" ? "/mobility" : `/${locale}/mobility`;
}

export const mobilityLocalePaths = Object.fromEntries(
  mobilityLocales.map(locale => [locale, getMobilityPath(locale)]),
) as Record<MobilityLocale, string>;

export function isLocalizedMobilityLocale(locale: string): locale is Exclude<MobilityLocale, "en"> {
  return locale !== "en" && mobilityLocales.some(item => item === locale);
}
