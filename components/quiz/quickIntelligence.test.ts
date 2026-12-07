import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { intelligenceTest, reasoningQuestions, scoreReasoningAnswers } from "../../lib/intelligenceTest.ts";
import { intelligenceRounds, puzzleChoices } from "../../lib/intelligenceRounds.ts";
import { nursePopupBootstrapScript } from "../../lib/nursePopup.ts";

test("the short reasoning quiz has eight distinct questions with one scoreable answer and an explanation each", () => {
  assert.equal(reasoningQuestions.length, 8);
  assert.equal(new Set(reasoningQuestions.map(question => question.id)).size, 8);
  for (const question of reasoningQuestions) {
    assert.equal(new Set(question.choices.map(choice => choice.id)).size, 4);
    assert.equal(new Set(question.choices.map(choice => choice.label)).size, 4);
    assert.equal(question.choices.filter(choice => choice.id === question.correctId).length, 1);
    assert.ok(question.explanation.trim());
  }
});

test("scoring counts only the correct answer IDs and ignores unknown data", () => {
  const correct = reasoningQuestions.map(question => [question.id, question.correctId]);
  assert.equal(scoreReasoningAnswers(Object.fromEntries(correct)), reasoningQuestions.length);
  assert.equal(scoreReasoningAnswers(Object.fromEntries(correct.slice(0, intelligenceTest.passScore))), intelligenceTest.passScore);
  assert.equal(scoreReasoningAnswers({ unknown: "correct", [correct[0][0]]: "not-a-choice" }), 0);
});

test("only visits with fbclid and utm see the exact intelligence popup on first paint", () => {
  assert.deepEqual(intelligenceTest.popup, {
    title: "Quick Intelligence Test",
    intro: "Most adults cannot correctly pass this.",
    cta: "Start Test",
    adNote: "Short ad first, then continue.",
  });
  for (const [pathname, search, expected] of [
    ["/intelligence", "?fbclid&utm", true],
    ["/intelligence/", "?fbclid=example&utm_medium=social", true],
    ["/intelligence", "?fbclid", false],
    ["/intelligence", "?utm_source=google", false],
    ["/intelligence", "?other=fbclid", false],
    ["/en/intelligence", "?fbclid=example&utm", false],
  ] as const) {
    let active = false;
    runInNewContext(nursePopupBootstrapScript, {
      URLSearchParams,
      location: { pathname, search },
      document: { documentElement: { setAttribute() { active = true; } } },
    });
    assert.equal(active, expected);
  }
});

test("the extended test has 100 unique two-choice questions with balanced answer positions", () => {
  assert.equal(intelligenceRounds.length, 10);
  assert.equal(new Set(intelligenceRounds.map(round => round.category)).size, 10);
  const prompts = new Set<string>();
  for (const [roundIndex, round] of intelligenceRounds.entries()) {
    assert.equal(round.questions.length, 10);
    let correctFirst = 0;
    for (const [questionIndex, puzzle] of round.questions.entries()) {
      const [prompt, correct, distractor] = puzzle;
      assert.ok(prompt.trim() && correct.trim() && distractor.trim());
      assert.notEqual(correct, distractor);
      prompts.add(prompt);
      const choices = puzzleChoices(puzzle, roundIndex, questionIndex);
      assert.equal(choices.length, 2);
      assert.deepEqual(new Set(choices), new Set([correct, distractor]));
      correctFirst += Number(choices[0] === correct);
    }
    assert.equal(correctFirst, 5);
  }
  assert.equal(prompts.size, 100);
});
