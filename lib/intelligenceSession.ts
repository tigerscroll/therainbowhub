import type { PuzzleChoiceId } from "./intelligenceRounds.ts";
import { intelligenceLocales, getIntelligencePath, type IntelligenceLocale } from "./intelligenceRoutes.ts";

export type IntelligenceProgressState = {
  step: "landing" | "question" | "calculating" | "ready" | "result";
  answers: PuzzleChoiceId[];
};

export const intelligenceStepParam = "iqStep";
export const intelligenceSessionKey = (locale: IntelligenceLocale) => `intelligence:ten-question:v2:${locale}`;

export function intelligencePageMarker(progress: IntelligenceProgressState): string | null {
  if (progress.step === "landing") return null;
  if (progress.step === "question") return String(progress.answers.length + 1);
  return progress.step === "result" ? "results" : "prepare";
}

export function readIntelligenceProgress(saved: string | null, marker: string | null, total: number): IntelligenceProgressState | null {
  if (!saved || !marker) return null;
  try {
    const state = JSON.parse(saved) as IntelligenceProgressState | null;
    if (!state || !Array.isArray(state.answers) || !state.answers.every(id => id === "a1" || id === "a2" || id === "a3")) return null;
    if (state.step === "question" ? state.answers.length >= total
      : !["calculating", "ready", "result"].includes(state.step) || state.answers.length !== total) return null;
    return intelligencePageMarker(state) === marker ? state : null;
  } catch {
    return null;
  }
}

const sessionKeys = Object.fromEntries(intelligenceLocales.map(locale => [getIntelligencePath(locale), intelligenceSessionKey(locale)]));
// Avoid painting the prerendered landing screen for visitors resuming a saved question.
export const intelligenceResumeBootScript = `(function(){try{var key=${JSON.stringify(sessionKeys)}[location.pathname.replace(/\\/$/,"")];if(key&&new URLSearchParams(location.search).has("${intelligenceStepParam}")&&sessionStorage.getItem(key))document.documentElement.setAttribute("data-intelligence-resuming","");}catch(_){}})()`;
