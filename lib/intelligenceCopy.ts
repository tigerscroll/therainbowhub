import { intelligenceRounds, type IntelligenceRound } from "./intelligenceRounds.ts";
import { intelligenceTest } from "./intelligenceTest.ts";

export const englishIntelligenceCopy = {
  title: intelligenceTest.title,
  popupTitle: intelligenceTest.popup.title,
  description: intelligenceTest.description,
  intro: intelligenceTest.popup.intro,
  start: intelligenceTest.popup.cta,
  adNote: intelligenceTest.popup.adNote,
  adUnavailable: "No ad is available right now. Please try again.",
  adClosed: "No reward was earned. Watch the ad to continue.",
  question: "Question {number} of {total}",
  questionProgress: "Question progress",
  categoryProgress: "{category} progress",
  round: "Round {number} of {total} · {category}",
  score: "You scored {score} out of {total}",
  upNext: "Up next: {category}.",
  resultsReady: "Your full score and category breakdown are ready.",
  nextRound: "Next Round",
  finalResults: "See Results",
  complete: "Challenge complete",
  scoresByCategory: "Scores by category",
  incorrectAnswers: "Incorrect answers ({count})",
  missedCategory: "{category} missed answers",
  allCorrect: "You got every question right.",
  yourAnswer: "Your answer:",
  correctAnswer: "Correct answer:",
  quickChallenge: "Reasoning challenge",
  quickNote: "Untimed. {score} correct answers to pass the challenge. Not an IQ assessment.",
  quickResults: "Quiz results",
  quickPassed: "You passed the challenge!",
  quickReviewPrompt: "Review the answers and see where you got stuck.",
  quickRetry: "Try Again",
  quickReview: "Review Answers",
  quickDisclaimer: "Your score is for this challenge only. It is not an IQ score.",
};

export type IntelligenceCopy = Record<keyof typeof englishIntelligenceCopy, string>;
export type QuickQuestionCopy = readonly [string, readonly [string, string, string, string], string];
export type IntelligenceEdition = {
  copy: IntelligenceCopy;
  rounds: readonly IntelligenceRound[];
  quick?: readonly QuickQuestionCopy[];
};

export const englishIntelligenceEdition: IntelligenceEdition = {copy: englishIntelligenceCopy, rounds: intelligenceRounds};

export function intelligenceText(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}
