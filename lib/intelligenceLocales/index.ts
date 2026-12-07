import { englishIntelligenceEdition, type IntelligenceEdition } from "../intelligenceCopy.ts";
import type { IntelligenceLocale } from "../intelligenceRoutes.ts";
import { deIntelligence } from "./de.ts";
import { esIntelligence } from "./es.ts";
import { frIntelligence } from "./fr.ts";

export const intelligenceEditions: Record<IntelligenceLocale, IntelligenceEdition> = {
  en: englishIntelligenceEdition,
  fr: frIntelligence,
  de: deIntelligence,
  es: esIntelligence,
};
