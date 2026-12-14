import { CORRECT_PUZZLE_CHOICE_ID, type PuzzleChoiceId } from "./intelligenceRounds.ts";

import { iqStages } from "./quickIntelligence.ts";

export const iqStageSize = 7;
export const iqRanks = [
  "Developing Thinker", "Curious Mind", "Bright Mind", "Sharp Thinker", "Highly Intelligent",
  "Genius", "Super Genius", "Mastermind", "Legendary Genius",
];

export function iqRank(score: number) {
  return Math.min(iqRanks.length - 1, Math.max(0, Math.floor(score / 10) - 8));
}

// Game scale, not a normed IQ test. Start near 100 with a two-round buffer
// so the first few answers don't wildly swing the score. Later stages weigh more.
export function iqSummary(answers: readonly PuzzleChoiceId[]) {
  let weight = 2 * iqStageSize;
  let correctWeight = weight * .3;
  let value = 100;
  let previous = value;
  let best = 0;
  let streak = 0;
  let strongest = 0;
  const scores: number[] = [];
  for (let stage = 0; stage < Math.floor(answers.length / iqStageSize); stage++) {
    const hits = answers.slice(stage * iqStageSize, (stage + 1) * iqStageSize)
      .filter(id => id === CORRECT_PUZZLE_CHOICE_ID).length;
    scores.push(hits);
    // Mixed challenges combine skills; only single-topic stages can be a strength.
    if ((stage + 1) % 5 !== 0 && hits >= scores[strongest]) strongest = stage;
    streak = hits >= 5 ? streak + 1 : 0;
    const difficulty = 1 + stage / (iqStages.length - 1);
    correctWeight += hits * difficulty;
    weight += iqStageSize * difficulty;
    previous = value;
    value = Math.round(70 + 100 * correctWeight / weight);
    best = Math.max(best, value);
  }
  const rank = iqRank(value);
  return {value, previous, best, scores, strongest, streak, rank, promoted: rank > iqRank(previous)};
}
