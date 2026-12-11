import assert from "node:assert/strict";
import test from "node:test";
import { careerAreas, careerIntelligenceCopy, careerIntelligenceQuestions, matchIntelligenceCareers } from "../../lib/intelligenceCareer.ts";
import { intelligenceSessionKey } from "../../lib/intelligenceSession.ts";
import { CORRECT_PUZZLE_CHOICE_ID } from "../../lib/intelligenceRounds.ts";

test("the English career quiz has evenly represented skills and three distinct options per puzzle", () => {
  assert.equal(careerIntelligenceCopy.title, "Quick Intelligence Test");
  assert.equal(careerIntelligenceCopy.popupTitle, "Are You Ready To Begin?");
  assert.equal(careerIntelligenceCopy.intro, "Most adults cannot pass this.");
  assert.match(careerIntelligenceCopy.description, /16 IQ-style puzzles/);
  assert.equal(careerIntelligenceQuestions.length, 16);
  assert.equal(new Set(careerIntelligenceQuestions.map(item => item.prompt)).size, 16);
  const correctPositions = [0, 0, 0];
  for (const item of careerIntelligenceQuestions) {
    assert.equal(new Set(item.choices.map(choice => choice.label)).size, 3);
    assert.equal(item.choices.filter(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID).length, 1);
    correctPositions[item.choices.findIndex(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID)]++;
    assert.ok(item.explanation);
  }
  assert.deepEqual(correctPositions, [6, 5, 5]);
  for (const area of Object.keys(careerAreas)) assert.equal(careerIntelligenceQuestions.filter(item => item.area === area).length, 4);
});

test("the same overall score can produce a different match based on which puzzles were solved", () => {
  for (const [area, profile] of Object.entries(careerAreas)) {
    const result = matchIntelligenceCareers(careerIntelligenceQuestions.map(item => item.area === area));
    assert.equal(result.title, `Job to explore: ${profile.job}`);
    assert.equal(result.breakdown.find(item => item.job === profile.job)?.score, 4);
    assert.equal(result.breakdown.reduce((sum, item) => sum + item.score, 0), 4);
  }
});

test("ties give multiple roles, low scores don't force a match, and the English quiz gets its own save key", () => {
  const twoWay = matchIntelligenceCareers(careerIntelligenceQuestions.map(item => item.area === "verbal" || item.area === "logical"));
  assert.match(twoWay.detail, /software QA tester/i);
  assert.match(twoWay.detail, /technical writer/i);
  assert.match(matchIntelligenceCareers(Array(16).fill(true)).title, /well-rounded/);
  assert.match(matchIntelligenceCareers(Array(16).fill(false)).detail, /didn’t show a clear strength/);
  assert.equal(intelligenceSessionKey("en"), "intelligence:career:v1:en");
  assert.equal(intelligenceSessionKey("fr"), "intelligence:short:v4:fr");
});
