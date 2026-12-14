import { roundPuzzles } from "./intelligencePuzzles.ts";
import { CORRECT_PUZZLE_CHOICE_ID, type PuzzleChoiceId } from "./intelligenceRounds.ts";
import type { IntelligenceQuestion } from "./intelligenceShortQuiz.ts";

export const roundLength = 7;
export const bestAgeKey = "intelligence:best-age:v1";
export const difficultyNames = ["Warm-up", "Steady", "Tricky", "Expert", "Master"];

export function newRun(seed: number, best: number | null = null) {
  return {
    seed, round: 1, level: 2, age: null as number | null, previous: null as number | null,
    best, improved: false, recent: [] as number[],
  };
}
export type BrainRun = ReturnType<typeof newRun>;

export function isAge(n: number | null): n is number {
  return n !== null && Number.isInteger(n) && n >= 18 && n <= 80;
}

export function validRun(run: BrainRun, checkpoint: boolean) {
  const rounds = run.round - (checkpoint ? 0 : 1);
  return Number.isSafeInteger(run.round) && run.round > 0 && Number.isSafeInteger(run.seed) && run.seed >= 0
    && Number.isInteger(run.level) && run.level >= 1 && run.level <= difficultyNames.length
    && (rounds ? isAge(run.age) && isAge(run.best) && run.best <= run.age : run.age === null && (run.best === null || isAge(run.best)))
    && (run.previous === null || isAge(run.previous)) && typeof run.improved === "boolean"
    && Array.isArray(run.recent) && run.recent.length <= 119 * roundLength && run.recent.every(Number.isInteger);
}

// Store compact fingerprints, not a growing archive of questions and answers.
function fingerprint(item: IntelligenceQuestion) {
  let hash = 0;
  for (const char of item.prompt) hash = Math.imul(hash,31) + char.charCodeAt(0) | 0;
  return hash;
}

export function buildRound(run: BrainRun, bank: readonly IntelligenceQuestion[]) {
  const make = roundPuzzles(run.round, run.level, run.seed);
  const theme = (run.round-1)%10;
  const cycle = Math.floor((run.round-1)/10);
  const seen = new Set(run.recent);
  return Array.from({length: roundLength}, (_, i) => {
    // The featured topic opens each round. The other six test different skills.
    let item = i === 0 && cycle < 10 ? bank[theme*10+cycle] : make(i);
    for (let attempt = 1; attempt <= 35 && seen.has(fingerprint(item)); attempt++) item = make(i, attempt);
    seen.add(fingerprint(item));
    return item;
  });
}

export function nextLevel(level: number, score: number) {
  return Math.min(difficultyNames.length, Math.max(1, level + (score >= 6 ? 1 : score <= 3 ? -1 : 0)));
}

export function finishRound(run: BrainRun, answers: PuzzleChoiceId[]) {
  const score = answers.filter(id => id === CORRECT_PUZZLE_CHOICE_ID).length;
  // Fictional game scale: accuracy plus a difficulty bonus, smoothed between rounds.
  const rating = 80 - 7*score - Math.round((run.level-1)*13*score/28);
  const age = run.age === null ? rating : Math.round((run.age+rating*2)/3);
  return {...run, previous: run.age, age, best: Math.min(run.best ?? age, age),
    improved: run.best !== null && age < run.best};
}

export function advanceRound(run: BrainRun, questions: readonly IntelligenceQuestion[], score: number): BrainRun {
  return {...run, round: run.round+1, level: nextLevel(run.level,score),
    recent: [...run.recent, ...questions.map(fingerprint)].slice(-119 * roundLength)};
}

