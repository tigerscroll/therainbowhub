export const safariLocales = ["en", "es", "pt", "fr", "ar", "id", "de", "hi", "vi", "fil", "nl"] as const;
export type SafariLocale = (typeof safariLocales)[number];

export function getSafariPath(locale: SafariLocale) {
  return locale === "en" ? "/safari" : `/${locale}/safari`;
}

export function isLocalizedSafariLocale(locale: string): locale is Exclude<SafariLocale, "en"> {
  return locale !== "en" && safariLocales.some(item => item === locale);
}
