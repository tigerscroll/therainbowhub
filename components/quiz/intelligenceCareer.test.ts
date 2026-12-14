import assert from "node:assert/strict";
import test from "node:test";
import { careerAreas, careerIntelligenceQuestions, matchIntelligenceCareers, originalCareerQuestionCount } from "../../lib/intelligenceCareer.ts";
import { quickIntelligenceCopy, quickIntelligenceQuestions } from "../../lib/quickIntelligence.ts";
import { intelligenceSessionKey } from "../../lib/intelligenceSession.ts";
import { CORRECT_PUZZLE_CHOICE_ID } from "../../lib/intelligenceRounds.ts";
import { getLocalizedIntelligenceCareer, getLocalizedIntelligenceGuide } from "../../lib/intelligenceLocales/career.ts";
import { intelligenceEditions } from "../../lib/intelligenceLocales/index.ts";
import { intelligenceText } from "../../lib/intelligenceCopy.ts";
import { localizedIntelligenceLocales } from "../../lib/intelligenceRoutes.ts";
import { intelligenceStages, intelligenceStageCopy } from "../../lib/intelligenceStages.ts";
import { questionsPerRound } from "../../lib/intelligenceSession.ts";

test("each language has ten themed rounds covering the question bank exactly once", () => {
  assert.equal(intelligenceStages.length, 10);
  const order = intelligenceStages.flatMap(stage => stage.questions);
  assert.deepEqual(order.sort((a,b) => a-b), Array.from({length: 100}, (_, i) => i));
  for (const stage of intelligenceStages) assert.equal(stage.questions.length, questionsPerRound);
  for (const labels of Object.values(intelligenceStageCopy)) {
    assert.equal(new Set(labels.map(([title]) => title)).size, 10);
    assert.equal(labels.length, 10);
    assert.ok(labels.every(([title, teaser]) => title && teaser));
  }
});

test("the English career quiz has evenly represented skills and three distinct options per puzzle", () => {
  assert.equal(careerIntelligenceQuestions.length, 100);
  assert.equal(new Set(careerIntelligenceQuestions.map(item => item.prompt)).size, 100);
  const correctPositions = [0, 0, 0];
  for (const [index, item] of careerIntelligenceQuestions.entries()) {
    assert.equal(new Set(item.choices.map(choice => choice.label)).size, 3);
    assert.equal(item.choices.filter(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID).length, 1);
    correctPositions[item.choices.findIndex(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID)]++;
  }
  assert.equal(careerIntelligenceQuestions.filter(item => item.explanation).length, originalCareerQuestionCount);
  assert.deepEqual(correctPositions, [34, 33, 33]);
  for (const area of Object.keys(careerAreas)) assert.equal(careerIntelligenceQuestions.filter(item => item.area === area).length, 25);
});

test("Quick Intelligence Test has 100 different puzzles with one explained answer each", () => {
  assert.equal(quickIntelligenceCopy.title, "Quick Intelligence Test");
  assert.doesNotMatch(JSON.stringify(quickIntelligenceCopy), /jobs?|career|hiring/i);
  assert.equal(quickIntelligenceQuestions.length, 100);
  assert.equal(new Set(quickIntelligenceQuestions.map(q => q.prompt)).size, 100);
  assert.equal(new Set(quickIntelligenceQuestions.map(q => q.category)).size, 20);
  for (let i = 0; i < 100; i += 5) {
    const stage = quickIntelligenceQuestions.slice(i, i + 5);
    assert.equal(new Set(stage.map(q => q.category)).size, 1);
    assert.equal(new Set(stage.map(q => q.choices.findIndex(c => c.id === CORRECT_PUZZLE_CHOICE_ID))).size, 3);
  }
  for (const q of quickIntelligenceQuestions) {
    assert.equal(new Set(q.choices.map(c => c.label)).size, 3);
    assert.equal(q.choices.filter(c => c.id === CORRECT_PUZZLE_CHOICE_ID).length, 1);
    assert.ok(q.explanation);
  }
});

test("the same overall score can produce a different match based on which puzzles were solved", () => {
  for (const [area, profile] of Object.entries(careerAreas)) {
    const result = matchIntelligenceCareers(careerIntelligenceQuestions.map(item => item.area === area));
    assert.equal(result.title, `Job to explore: ${profile.job}`);
    assert.equal(result.breakdown.find(item => item.job === profile.job)?.score, 25);
    assert.equal(result.breakdown.reduce((sum, item) => sum + item.score, 0), 25);
  }
});

test("ties give multiple roles, low scores don't force a match, and the English quiz gets its own save key", () => {
  const twoWay = matchIntelligenceCareers(careerIntelligenceQuestions.map(item => item.area === "verbal" || item.area === "logical"));
  assert.match(twoWay.detail, /software QA tester/i);
  assert.match(twoWay.detail, /technical writer/i);
  assert.match(matchIntelligenceCareers(Array(100).fill(true)).title, /well-rounded/);
  assert.match(matchIntelligenceCareers(Array(100).fill(false)).detail, /didn’t show a clear strength/);
  assert.equal(intelligenceSessionKey("en"), "intelligence:stages:v1:en");
  assert.equal(intelligenceSessionKey("fr"), "intelligence:career:v2:fr");
});

for (const locale of localizedIntelligenceLocales) {
  test(`${locale} changes its public title, keeps its popup, and uses the same 100 puzzles and four job matches`, () => {
    const {copy, questions, result} = getLocalizedIntelligenceCareer(locale);
    const original = intelligenceEditions[locale].copy;
    for (const key of Object.keys(original) as (keyof typeof original)[]) {
      if (!["title", "description", "resultsReady", "quickDisclaimer"].includes(key)) assert.equal(copy[key], original[key]);
    }
    assert.notEqual(copy.title, original.title);
    assert.notEqual(copy.title, quickIntelligenceCopy.title);
    assert.notEqual(copy.title, getLocalizedIntelligenceGuide(locale).title);
    assert.match(copy.description, /100/);
    assert.equal(questions.length, 100);
    assert.equal(new Set(questions.map(item => item.prompt)).size, 100);
    assert.equal(getLocalizedIntelligenceGuide(locale).sections.length, 5);
    for (const [index, item] of questions.entries()) {
      const source = careerIntelligenceQuestions[index];
      assert.equal(item.area, source.area);
      assert.equal(item.presentation.display, source.presentation.display);
      assert.deepEqual(item.choices.map(choice => choice.id), source.choices.map(choice => choice.id));
      assert.equal(new Set(item.choices.map(choice => choice.label)).size, 3);
      if (source.explanation) assert.ok(item.explanation && item.explanation !== source.explanation);
    }
    for (const [area, profile] of Object.entries(result.areas)) {
      const match = matchIntelligenceCareers(questions.map(item => item.area === area), result, locale);
      assert.equal(match.title, intelligenceText(result.jobMatch, {job: profile.job}));
      assert.ok(match.detail.includes(profile.detail));
      assert.equal(match.breakdown.find(item => item.job === profile.job)?.score, 25);
    }
    const tie = matchIntelligenceCareers(questions.map(item => item.area === "verbal" || item.area === "logical"), result, locale);
    assert.equal(tie.title, result.tiedTitle);
    assert.ok(tie.detail.includes(result.areas.logical.job) && tie.detail.includes(result.areas.verbal.job));
    assert.equal(matchIntelligenceCareers(questions.map(() => true), result, locale).title, result.balancedTitle);
    assert.equal(matchIntelligenceCareers(questions.map(() => false), result, locale).title, result.lowTitle);
  });
}
