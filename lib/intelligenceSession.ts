import type { PuzzleChoiceId } from "./intelligenceRounds.ts";
import { intelligenceLocales, getIntelligencePath, type IntelligenceLocale } from "./intelligenceRoutes.ts";

export const questionsPerRound = 10;

export type IntelligenceProgressState = {
  step: "landing" | "question" | "checkpoint" | "prepare" | "result";
  answers: PuzzleChoiceId[];
};

export const intelligenceStepParam = "iqStep";
export const intelligenceQuestionParam = "iqQuestion";
export const intelligenceHistoryKey = "intelligenceProgress";
// Answers are positional. A save from the old mixed order cannot score a themed run.
export const intelligenceSessionKey = (locale: IntelligenceLocale) => locale === "en" ? "intelligence:stages:v2:en" : `intelligence:career:v2:${locale}`;

export function intelligencePageMarker(progress: IntelligenceProgressState, size = questionsPerRound): string | null {
  if (progress.step === "landing") return null;
  if (progress.step === "checkpoint") return `r${progress.answers.length / size}-complete`;
  if (progress.step === "result") return "results";
  return progress.step === "prepare" ? "prepare" : "questions";
}

export function readIntelligenceProgress(saved: string | null, marker: string | null, total: number, resumeLegacyEntry = false, size = questionsPerRound): IntelligenceProgressState | null {
  if (!saved || !marker) return null;
  try {
    const state = JSON.parse(saved) as (Omit<IntelligenceProgressState, "step"> & {step: IntelligenceProgressState["step"] | "entry-two" | "entry-one"}) | null;
    if (!state || !Array.isArray(state.answers) || !state.answers.every(id => id === "a1" || id === "a2" || id === "a3")) return null;
    if (state.step === "entry-two" || state.step === "entry-one") {
      // These checkpoints were saved only after at least one ad reward was earned.
      return resumeLegacyEntry && marker === state.step && !state.answers.length ? {step: "question", answers: []} : null;
    }
    if (state.step === "checkpoint") {
      const count = state.answers.length;
      if (!count || count >= total || count % size !== 0) return null;
    } else if (state.step === "question") {
      if (state.answers.length >= total) return null;
    } else if (state.step === "prepare" || state.step === "result") {
      if (size === questionsPerRound && total === 100 && state.answers.length === 16 && marker === (state.step === "prepare" ? "prepare" : "results")) {
        return {step: "question", answers: state.answers};
      }
      if (state.answers.length !== total) return null;
    } else {
      return null;
    }
    const progress: IntelligenceProgressState = {step: state.step, answers: state.answers};
    return intelligencePageMarker(progress, size) === marker ? progress : null;
  } catch {
    return null;
  }
}

const sessionKeys = Object.fromEntries(intelligenceLocales.map(locale => [getIntelligencePath(locale), intelligenceSessionKey(locale)]));
// Avoid painting the prerendered landing screen for visitors resuming a saved question.
export const intelligenceResumeBootScript = `(function(){try{var key=${JSON.stringify(sessionKeys)}[location.pathname.replace(/\\/$/,"")];var marker=new URLSearchParams(location.search).get("${intelligenceStepParam}");if(!key||!marker)return;var saved=typeof history!=="undefined"&&history.state&&history.state.${intelligenceHistoryKey};if(marker==="begin"||(saved&&saved.key===key)||sessionStorage.getItem(key))document.documentElement.setAttribute("data-intelligence-resuming","");}catch(_){}})()`;
