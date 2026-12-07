import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { intelligenceTest, reasoningQuestions, scoreReasoningAnswers } from "../../lib/intelligenceTest.ts";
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
    adNote: "Two short ads to start the quiz.",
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
