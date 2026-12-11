import type { PuzzleChoiceId } from "./intelligenceRounds.ts";
import { intelligenceLocales, getIntelligencePath, type IntelligenceLocale } from "./intelligenceRoutes.ts";

export type IntelligenceProgressState = {
  step: "landing" | "entry-two" | "entry-one" | "question" | "prepare" | "result";
  answers: PuzzleChoiceId[];
};

export const intelligenceStepParam = "iqStep";
export const intelligenceSessionKey = (locale: IntelligenceLocale) => locale === "en" ? "intelligence:career:v1:en" : `intelligence:short:v4:${locale}`;

export function isIntelligenceEntryStep(step: IntelligenceProgressState["step"]): step is "entry-two" | "entry-one" {
  return step === "entry-two" || step === "entry-one";
}

export function intelligencePageMarker(progress: IntelligenceProgressState): string | null {
  if (progress.step === "landing") return null;
  if (isIntelligenceEntryStep(progress.step)) return progress.step;
  if (progress.step === "result") return "results";
  return progress.step === "prepare" ? "prepare" : "questions";
}

export function readIntelligenceProgress(saved: string | null, marker: string | null, total: number): IntelligenceProgressState | null {
  if (!saved || !marker) return null;
  try {
    const state = JSON.parse(saved) as IntelligenceProgressState | null;
    if (!state || !Array.isArray(state.answers) || !state.answers.every(id => id === "a1" || id === "a2" || id === "a3")) return null;
    if (isIntelligenceEntryStep(state.step)) {
      if (state.answers.length) return null;
    } else if (state.step === "question") {
      if (state.answers.length >= total) return null;
    } else if (state.step === "prepare" || state.step === "result") {
      if (state.answers.length !== total) return null;
    } else {
      return null;
    }
    return intelligencePageMarker(state) === marker ? state : null;
  } catch {
    return null;
  }
}

const sessionKeys = Object.fromEntries(intelligenceLocales.map(locale => [getIntelligencePath(locale), intelligenceSessionKey(locale)]));
// Avoid painting the prerendered landing screen for visitors resuming a saved question.
export const intelligenceResumeBootScript = `(function(){try{var key=${JSON.stringify(sessionKeys)}[location.pathname.replace(/\\/$/,"")];if(key&&new URLSearchParams(location.search).has("${intelligenceStepParam}")&&sessionStorage.getItem(key))document.documentElement.setAttribute("data-intelligence-resuming","");}catch(_){}})()`;
