import startLabels from "@/data/article-popup-cta.json";
import type { SupportedLocale } from "@/lib/localeConfig";

export function getArticlePopupStartLabel(locale: SupportedLocale = "en") {
  return Object.hasOwn(startLabels, locale) ? startLabels[locale as keyof typeof startLabels] : startLabels.en;
}
