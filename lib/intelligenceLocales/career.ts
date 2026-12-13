import { getCareerIntelligenceQuestions, type CareerTranslation } from "../intelligenceCareer.ts";
import type { localizedIntelligenceLocales } from "../intelligenceRoutes.ts";
import { intelligenceEditions } from "./index.ts";
import { ar } from "./careerArabic.ts";
import { de, it, nl } from "./careerEuropean.ts";
import { es, fr, pt } from "./careerRomance.ts";

type Locale = (typeof localizedIntelligenceLocales)[number];

const translations: Record<Locale, CareerTranslation> = {fr, de, es, nl, it, ar, pt};

export function getLocalizedIntelligenceCareer(locale: Locale) {
  const translation = translations[locale];
  return {
    copy: {...intelligenceEditions[locale].copy, ...translation.copy},
    questions: getCareerIntelligenceQuestions(translation, intelligenceEditions[locale], locale),
    result: translation.result,
  };
}

export function getLocalizedIntelligenceGuide(locale: Locale) {
  return translations[locale].guide;
}
