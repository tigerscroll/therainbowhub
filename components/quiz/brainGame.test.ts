import assert from "node:assert/strict";
import test from "node:test";
import { getBrainRound, isBoss, roundSize, topicIndex } from "../../lib/brainChallenges.ts";
import {
  answerGame,
  checkpoint,
  continueGame,
  points,
  readGame,
  replayRound,
  report,
  startGame,
  stats,
  type Game,
} from "../../lib/brainGame.ts";

function play(game: Game, correct: number) {
  for (let i = 0; i < 7; i++) game = answerGame(game, i < correct, 1200);
  return game;
}

test("all 700 challenges are distinct, stable and tied to the topic", () => {
  const seen = new Set<string>();
  const cards = new Set<string>();
  for (let i = 1; i <= 100; i++) {
    const deck = getBrainRound(i);
    assert.deepEqual(deck, getBrainRound(i));
    assert.equal(deck.length, roundSize);
    if (isBoss(i)) assert.equal(new Set(deck.map((q) => q.skill)).size, 7);
    for (const q of deck) {
      if (!isBoss(i)) assert.equal(q.skill, topicIndex(i));
      assert.equal(Boolean(q.study), q.skill === 2);
      assert.equal(new Set(q.options).size, 3, q.id);
      assert.ok(q.options[q.correct]);
      const text = [q.study, q.display, q.prompt].join("|");
      assert.doesNotMatch(text + q.options.join(), /undefined|NaN/);
      assert.ok(!seen.has(text), q.id + ": " + text);
      seen.add(text);
      const card = q.display ?? q.study;
      if (card) {
        assert.ok(!cards.has(card), "Duplicate puzzle display: " + q.id);
        cards.add(card);
      }
    }
  }
  assert.equal(seen.size, 700);
  assert.throws(() => getBrainRound(101));
});

test("100 rounds end once with exact score tables, including the 10 Showdowns", () => {
  for (const [hits, total] of [0, 120, 320, 440, 560, 680, 880, 1000].entries()) {
    const expected = 90 * points(1, hits) + 10 * points(10, hits);
    assert.equal(expected, total);
    let game = startGame(true);
    for (let i = 1; i <= 100; i++) {
      assert.equal(game.round, i);
      game = play(game, hits);
      assert.equal(game.phase, "checkpoint");
      assert.ok(readGame(JSON.stringify(game)));
      assert.equal(checkpoint(game).gained, points(i, hits));
      assert.strictEqual(answerGame(game, true, 50), game);
      game = continueGame(game);
    }
    assert.equal(game.phase, "prepare");
    assert.equal(stats(game.records).score, expected);
    assert.equal(stats(game.records).tier, Math.floor(expected / 100));
  }
});

test("replay improves only the best; it never farms points, changes first tries or repeats the final gate", () => {
  let game = play(startGame(false), 2);
  const original = report(game.records);
  game = play(replayRound(game, 1), 7);
  assert.equal(checkpoint(game).gained, 6);
  assert.equal(checkpoint(game).score, 9);
  game = play(replayRound(game, 1), 0);
  assert.equal(checkpoint(game).gained, 0);
  assert.equal(checkpoint(game).score, 9);
  const after = report(game.records);
  for (const field of ["accuracy", "seconds", "longest", "strongest", "improved"] as const)
    assert.equal(after[field], original[field]);
  for (let i = 2; i <= 100; i++) game = play(continueGame(game), 4);
  game = { ...continueGame(game), phase: "results", finalUnlocked: true };
  const recovered = play(replayRound(game, 10), 7);
  assert.equal(checkpoint(recovered).gained, 8);
  assert.equal(continueGame(recovered).phase, "results");
});

test("badges, progress, reports and interrupted questions use the recorded answers", () => {
  let game = play(startGame(true), 7);
  assert.equal(checkpoint(game).unlocked.length, 2);
  for (let i = 2; i <= 10; i++) {
    game = play(continueGame(game), 7);
    if (i === 3) assert.equal(checkpoint(game).streak, 3);
    if (i === 4) assert.match(checkpoint(game).hint, /report/);
    if (i === 9) assert.match(checkpoint(game).hint, /Thinker/);
  }
  assert.ok(stats(game.records).earned.every(Boolean));
  assert.equal(report(game.records).seconds, "1.2");
  const partial = answerGame(continueGame(game), false, 350);
  assert.deepEqual(readGame(JSON.stringify(partial)), partial);
  assert.equal(readGame("garbage"), null);
  assert.equal(readGame(JSON.stringify({ ...partial, round: 99 })), null);
  assert.equal(readGame(JSON.stringify({ ...partial, phase: "results" })), null);
  assert.equal(report(play(continueGame(play(startGame(false), 2)), 5).records).strongest, "Logical Reasoning");
});
