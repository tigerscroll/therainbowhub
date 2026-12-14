import assert from "node:assert/strict";
import test from "node:test";
import { careerIntelligenceQuestions as bank } from "../../lib/intelligenceCareer.ts";
import { advanceRound, buildRound, finishRound, newRun, nextLevel, roundLength } from "../../lib/intelligenceEndless.ts";
import { intelligencePageMarker, readIntelligenceProgress } from "../../lib/intelligenceSession.ts";
import type { PuzzleChoiceId } from "../../lib/intelligenceRounds.ts";

const picks = (score: number): PuzzleChoiceId[] => Array.from({length: 7}, (_, i) => i < score ? "a1" : "a3");

test("120 English rounds have 840 distinct, stable prompts and three distinct answers each", () => {
  for (const level of [1,2,3,4,5]) {
    const seen = new Set<string>();
    let run = {...newRun(1765780000000 + level),level};
    for (let round = 1; round <= 120; round++) {
      const questions = buildRound(run,bank);
      assert.equal(questions.length,7);
      assert.deepEqual(questions,buildRound(JSON.parse(JSON.stringify(run)),bank));
      for (const question of questions) {
        assert.ok(!seen.has(question.prompt),question.prompt);
        seen.add(question.prompt);
        assert.equal(new Set(question.choices.map(c => c.label)).size,3,question.prompt);
        assert.equal(question.choices.filter(c => c.id === "a1").length,1);
        for (const c of question.choices) assert.doesNotMatch(c.label,/NaN|undefined|Infinity/);
      }
      run = advanceRound(finishRound(run,picks(5)),questions,5);
    }
    assert.equal(seen.size,840);
    assert.equal(run.round,121);
    assert.equal(buildRound(run,bank).length,7);
  }
});

test("Brain Age improves on a strong round, retains best and respects level limits", () => {
  assert.deepEqual([0,1,2,3,4,5,6,7].map(n => nextLevel(3,n)),[2,2,2,2,3,3,4,4]);
  assert.equal(nextLevel(1,0),1);
  assert.equal(nextLevel(5,7),5);
  let run = newRun(1);
  for (let i = 0; i < 7; i++) {
    const finished = finishRound(run,picks(7));
    if (i === 1) assert.equal(finished.improved,true);
    run = advanceRound(finished,buildRound(run,bank),7);
  }
  assert.equal(run.age,18);
  const miss = finishRound(run,picks(0));
  assert.ok(miss.age > 18);
  assert.equal(miss.best,18);
  assert.equal(finishRound(newRun(2,18),picks(4)).best,18);
});

test("English resumes past 100 rounds with bounded state; no final reward or cross-language resume", () => {
  let run = newRun(1234);
  for (let i=1; i<=150; i++) {
    const questions = buildRound(run,bank);
    const score = i%8;
    const answers = picks(score);
    const finished = finishRound(run,answers);
    const state = {step:"checkpoint" as const, answers, run:finished};
    const marker = intelligencePageMarker(state);
    assert.equal(marker,"r"+i+"-complete");
    assert.deepEqual(readIntelligenceProgress(JSON.stringify(state),marker,100,false,true),state);
    assert.equal(readIntelligenceProgress(JSON.stringify(state),marker,100),null);
    assert.equal(readIntelligenceProgress(JSON.stringify({...state,answers:[]}),marker,100,false,true),null);
    run = advanceRound(finished,questions,score);
    assert.ok(run.recent.length<=120*roundLength);
    const progress = {step:"question",answers:answers.slice(0,3),run};
    assert.deepEqual(readIntelligenceProgress(JSON.stringify(progress),"questions",100,false,true),progress);
  }
  assert.equal(readIntelligenceProgress(JSON.stringify({step:"prepare",answers:picks(7),run}),"prepare",100,false,true),null);
});
