export const tvLocales = ["en", "fr", "de", "it", "nl", "es", "pt", "ar", "hi"] as const;
export type TvLocale = (typeof tvLocales)[number];

export function getTvPath(locale: TvLocale) {
  return locale === "en" ? "/tv" : `/${locale}/tv`;
}

export function isLocalizedTvLocale(locale: string): locale is Exclude<TvLocale, "en"> {
  return locale !== "en" && tvLocales.some(item => item === locale);
}
