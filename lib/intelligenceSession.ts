import type { PuzzleChoiceId } from "./intelligenceRounds.ts";
import { intelligenceLocales, getIntelligencePath, type IntelligenceLocale } from "./intelligenceRoutes.ts";

export type IntelligenceProgressState = {
  step: "landing" | "question" | "checkpoint" | "result";
  round: number;
  answers: PuzzleChoiceId[];
};

export const intelligenceStepParam = "iqStep";
export const intelligenceSessionKey = (locale: IntelligenceLocale) => `intelligence:rounds:v3:${locale}`;

export function intelligenceRoundOffset(roundLengths: readonly number[], round: number) {
  return roundLengths.slice(0, round).reduce((offset, length) => offset + length, 0);
}

export function intelligencePageMarker(progress: IntelligenceProgressState): string | null {
  if (progress.step === "landing") return null;
  if (progress.step === "result") return "results";
  const round = progress.round + 1;
  if (progress.step === "checkpoint") return `r${round}-complete`;
  return `r${round}`;
}

export function readIntelligenceProgress(saved: string | null, marker: string | null, roundLengths: readonly number[]): IntelligenceProgressState | null {
  if (!saved || !marker) return null;
  try {
    const state = JSON.parse(saved) as IntelligenceProgressState | null;
    if (!state || !Number.isInteger(state.round) || state.round < 0 || state.round >= roundLengths.length ||
        !Array.isArray(state.answers) || !state.answers.every(id => id === "a1" || id === "a2" || id === "a3")) return null;
    const offset = intelligenceRoundOffset(roundLengths, state.round);
    const end = offset + roundLengths[state.round];
    if (state.step === "question") {
      if (state.answers.length < offset || state.answers.length >= end) return null;
    } else if (state.step === "checkpoint" || state.step === "result") {
      if (state.answers.length !== end || (state.step === "result" && state.round !== roundLengths.length - 1)) return null;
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
