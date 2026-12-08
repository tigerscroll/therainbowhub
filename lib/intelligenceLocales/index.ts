import { englishIntelligenceEdition, type IntelligenceEdition } from "../intelligenceCopy.ts";
import type { IntelligenceLocale } from "../intelligenceRoutes.ts";
import { arIntelligence } from "./ar.ts";
import { deIntelligence } from "./de.ts";
import { esIntelligence } from "./es.ts";
import { frIntelligence } from "./fr.ts";
import { itIntelligence } from "./it.ts";
import { nlIntelligence } from "./nl.ts";
import { ptIntelligence } from "./pt.ts";

export const intelligenceEditions: Record<IntelligenceLocale, IntelligenceEdition> = {
  en: englishIntelligenceEdition,
  fr: frIntelligence,
  de: deIntelligence,
  es: esIntelligence,
  nl: nlIntelligence,
  it: itIntelligence,
  ar: arIntelligence,
  pt: ptIntelligence,
};
