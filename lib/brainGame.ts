import { getBrainRound, isBoss, lastRound, roundSize, topics } from "./brainChallenges.ts";

const regular = [0, 1, 3, 4, 5, 6, 8, 9];
const showdown = [0, 3, 5, 8, 11, 14, 16, 19];
export const ranks = [
  "Beginner",
  "Thinker",
  "Quick Learner",
  "Sharp Mind",
  "Advanced Thinker",
  "Expert",
  "Mastermind",
  "Genius",
  "Super Genius",
  "Legendary Mind",
  "Ultimate Genius",
];
export const badges = [
  "🎯 First perfect round",
  "🔥 Three-round winning streak",
  "🧠 First 50 Brain Points",
  "🏆 First Showdown completed",
  "⚡ Five correct in a row",
];
export const points = (round: number, correct: number) => (isBoss(round) ? showdown : regular)[correct];
export const saveKey = "intelligence:ultimate:v1";
type Attempt = { hits: boolean[]; ms: number };
type RecordCard = Attempt & { best: number };
export type Game = {
  phase: "question" | "checkpoint" | "prepare" | "results";
  round: number;
  records: RecordCard[];
  attempt: Attempt;
  replay: boolean;
  previousBest: number;
  finalUnlocked: boolean;
  campaign: boolean;
};

export function startGame(campaign: boolean): Game {
  return {
    phase: "question",
    round: 1,
    records: [],
    attempt: { hits: [], ms: 0 },
    replay: false,
    previousBest: 0,
    finalUnlocked: false,
    campaign,
  };
}
export const correctCount = (attempt: Attempt) => attempt.hits.filter(Boolean).length;
export const scoreOf = (records: RecordCard[]) =>
  records.reduce((sum, card, i) => sum + points(i + 1, card.best), 0);

// Commit a complete round and its new best together. No incremental score ledger.
export function answerGame(game: Game, correct: boolean, ms: number): Game {
  if (game.phase !== "question") return game;
  const attempt = { hits: [...game.attempt.hits, correct], ms: game.attempt.ms + Math.max(0, Math.round(ms)) };
  if (attempt.hits.length < roundSize) return { ...game, attempt };
  const records = game.records.slice();
  const index = game.round - 1;
  const prior = records[index];
  const previousBest = prior?.best ?? 0;
  records[index] = { ...(prior ?? attempt), best: Math.max(previousBest, correctCount(attempt)) };
  return { ...game, records, attempt, previousBest, phase: "checkpoint" };
}

export function continueGame(game: Game): Game {
  if (game.phase !== "checkpoint") return game;
  if (game.records.length === lastRound) return { ...game, phase: game.finalUnlocked ? "results" : "prepare" };
  return {
    ...game,
    phase: "question",
    round: game.records.length + 1,
    replay: false,
    previousBest: 0,
    attempt: { hits: [], ms: 0 },
  };
}

export function replayRound(game: Game, round: number): Game {
  if (!game.records[round - 1] || (game.phase !== "results" && game.phase !== "checkpoint")) return game;
  return {
    ...game,
    phase: "question",
    round,
    replay: true,
    previousBest: game.records[round - 1].best,
    attempt: { hits: [], ms: 0 },
  };
}

export function readGame(raw: string | null): Game | null {
  if (!raw) return null;
  try {
    const g = JSON.parse(raw) as Game;
    const valid = (v: number, max: number) => Number.isSafeInteger(v) && v >= 0 && v <= max;
    const attempt = (t: Attempt) =>
      Array.isArray(t.hits) && t.hits.every((v) => typeof v === "boolean") && valid(t.ms, Number.MAX_SAFE_INTEGER);
    if (
      !["question", "checkpoint", "prepare", "results"].includes(g.phase) ||
      !valid(g.round, lastRound) ||
      !g.round ||
      !valid(g.previousBest, roundSize) ||
      ![g.replay, g.finalUnlocked, g.campaign].every((v) => typeof v === "boolean") ||
      !Array.isArray(g.records) ||
      g.records.length > lastRound ||
      !g.records.every(
        (t) => attempt(t) && t.hits.length === roundSize && valid(t.best, roundSize) && t.best >= correctCount(t),
      ) ||
      !attempt(g.attempt) ||
      (g.phase === "question" ? g.attempt.hits.length >= roundSize : g.attempt.hits.length !== roundSize)
    )
      return null;
    if (g.replay ? g.round > g.records.length : g.round !== g.records.length + Number(g.phase === "question"))
      return null;
    if ((g.phase === "results" || g.phase === "prepare" || g.finalUnlocked) && g.records.length !== lastRound)
      return null;
    if (g.phase === "results" && !g.finalUnlocked) return null;
    return g;
  } catch {
    return null;
  }
}

export function stats(records: RecordCard[]) {
  let streak = 0,
    longest = 0,
    chain = 0,
    longestChain = 0,
    hits = 0,
    ms = 0;
  for (const card of records) {
    streak = correctCount(card) >= 5 ? streak + 1 : 0;
    longest = Math.max(streak, longest);
    ms += card.ms;
    for (const hit of card.hits) {
      hits += Number(hit);
      chain = hit ? chain + 1 : 0;
      longestChain = Math.max(longestChain, chain);
    }
  }
  const score = scoreOf(records);
  const tier = Math.floor(score / 100);
  const earned = [
    records.some((t) => t.best === roundSize),
    longest >= 3,
    score >= 50,
    records.length >= 10,
    longestChain >= 5,
  ];
  const count = records.length * roundSize;
  return {
    score,
    tier,
    earned,
    streak,
    longest,
    chain,
    accuracy: count ? Math.round((hits / count) * 100) : 0,
    seconds: count ? (ms / count / 1000).toFixed(1) : "0.0",
  };
}

export function report(records: RecordCard[]) {
  const skills = topics.slice(0, -1).map(([, name]) => ({ name, hits: 0, total: 0, rounds: [] as number[] }));
  records.forEach((card, i) => {
    if (!isBoss(i + 1)) skills[i % 10].rounds.push(correctCount(card));
    getBrainRound(i + 1).forEach(({ skill }, index) => {
      skills[skill].total++;
      skills[skill].hits += Number(card.hits[index]);
    });
  });
  const top = skills
    .filter((s) => s.total >= 7 && s.hits > 0)
    .sort((a, b) => b.hits / b.total - a.hits / a.total)[0];
  const improved = skills
    .map(({ name, rounds }) => ({
      name,
      gain: rounds.length < 2 ? 0 : rounds[rounds.length - 1] - rounds[rounds.length - 2],
    }))
    .filter((s) => s.gain > 0)
    .sort((a, b) => b.gain - a.gain)[0];
  return {
    ...stats(records),
    strongest: top?.name ?? "Keep playing",
    improved: improved?.name ?? (records.length < 11 ? "Awaiting a second try" : "No increase yet"),
  };
}

export function checkpoint(game: Game) {
  const { round, records, attempt, previousBest, replay } = game;
  const current = stats(records);
  const before = stats(
    replay ? records.map((r, i) => (i === round - 1 ? { ...r, best: previousBest } : r)) : records.slice(0, -1),
  );
  const gained = current.score - before.score;
  const unlocked = badges.filter((_, i) => current.earned[i] && !before.earned[i]);
  const correct = correctCount(attempt);
  const next = records.length + 1;
  const remaining = (current.tier + 1) * 100 - current.score;
  const max = points(next, roundSize);
  const toReport = 5 - (records.length % 5);
  const nextStreak = [3, 5, 10, 15, 20, 25, 50, 75, 100].find((v) => v > current.streak);
  let hint = "";
  if (next > lastRound)
    hint =
      current.score === 1000
        ? "You reached Ultimate Genius!"
        : game.finalUnlocked
          ? "Replay to recover missed points."
          : "Your final report is ready.";
  else if (remaining <= max)
    hint =
      "Get " +
      [1, 2, 3, 4, 5, 6, 7].find((count) => points(next, count) >= remaining) +
      " right to reach " +
      ranks[current.tier + 1] +
      "!";
  else if (isBoss(next))
    hint = (next === 10 ? "Your first Showdown is next!" : "Showdown ahead!") + " Up to 19 points.";
  else if (toReport === 1) hint = "One more round to unlock your personal report!";
  else if (nextStreak === current.streak + 1) hint = "Get 5 right to reach a " + nextStreak + "-round streak!";
  else if (current.score < 50 && 50 - current.score <= max)
    hint = "Just " + (50 - current.score) + (current.score === 49 ? " point" : " points") + " to your first 50!";
  else if (!current.earned[4]) hint = "Get " + (5 - current.chain) + " more in a row for the lightning badge!";
  else if (!current.earned[0]) hint = "Go for 7/7 to earn your perfect round badge!";
  else hint = toReport + " rounds until your next personal report!";
  return { ...current, correct, gained, unlocked, next, remaining, hint };
}
