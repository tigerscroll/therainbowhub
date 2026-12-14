import assert from "node:assert/strict";
import test from "node:test";
import { iqRank, iqStageSize, iqSummary } from "../../lib/iqScore.ts";
import { intelligencePageMarker, readIntelligenceProgress } from "../../lib/intelligenceSession.ts";

test("a stage scores only after five answers, and accuracy, difficulty and streaks matter", () => {
  const win = ["a1", "a1", "a1", "a1", "a2"] as const;
  const miss = ["a2", "a2", "a2", "a2", "a2"] as const;
  assert.equal(iqSummary(win.slice(0, 4)).value, 100);
  assert.equal(iqSummary(win).value, 110);
  const run = iqSummary([...win, ...win, ...miss]);
  assert.equal(run.streak, 0);
  assert.equal(run.best, run.previous);
  assert.ok(run.value < run.previous);
  assert.ok(iqSummary([...miss, ...win, ...win]).value > run.value);
  assert.equal(iqSummary([...win, ...win]).streak, 2);
  assert.equal(iqSummary(Array(100).fill("a1")).rank, 8);
  assert.equal(iqSummary(Array(100).fill("a2")).rank, 0);
  assert.equal(iqRank(119), 3);
  assert.equal(iqRank(120), 4);
  assert.notEqual(iqSummary([...win, ...win, ...win, ...win, ...Array(5).fill("a1")]).strongest, 4);
});

test("five-question checkpoints restore only at valid boundaries and never as results", () => {
  for (let stage = 1; stage < 20; stage++) {
    const progress = {step: "checkpoint", answers: Array(stage * 5).fill("a1")} as const;
    const saved = JSON.stringify(progress);
    const marker = intelligencePageMarker(progress, iqStageSize);
    assert.equal(marker, "r" + stage + "-complete");
    assert.deepEqual(readIntelligenceProgress(saved, marker, 100, false, iqStageSize), progress);
    assert.equal(readIntelligenceProgress(saved, "results", 100, false, iqStageSize), null);
  }
  const old = JSON.stringify({step: "result", answers: Array(16).fill("a1")});
  assert.equal(readIntelligenceProgress(old, "results", 100, false, iqStageSize), null);
});
