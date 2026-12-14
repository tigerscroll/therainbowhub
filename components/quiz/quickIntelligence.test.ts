import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { intelligenceTest, reasoningQuestions, scoreReasoningAnswers } from "../../lib/intelligenceTest.ts";
import { englishIntelligenceCopy } from "../../lib/intelligenceCopy.ts";
import { intelligenceEditions } from "../../lib/intelligenceLocales/index.ts";
import { intelligenceGameCopy, intelligenceQuestionPresentation } from "../../lib/intelligenceGameCopy.ts";
import { getIntelligencePath, localizedIntelligenceLocales } from "../../lib/intelligenceRoutes.ts";
import { CORRECT_PUZZLE_CHOICE_ID, intelligenceRounds, puzzleChoiceLabel, puzzleChoices } from "../../lib/intelligenceRounds.ts";
import { hasNursePopup, nursePopupBootstrapScript } from "../../lib/nursePopup.ts";
import { intelligenceThirdChoices } from "../../lib/intelligenceThirdChoices.ts";
import { getIntelligenceQuestions } from "../../lib/intelligenceShortQuiz.ts";
import { intelligencePageMarker, intelligenceResumeBootScript, intelligenceSessionKey, readIntelligenceProgress } from "../../lib/intelligenceSession.ts";

test("the ten-question quiz uses one standalone question from each topic in every edition", () => {
  for (const locale of ["en", ...localizedIntelligenceLocales] as const) {
    const questions = getIntelligenceQuestions(intelligenceEditions[locale], locale);
    assert.equal(questions.length, 10);
    assert.equal(new Set(questions.map(question => question.category)).size, 10);
    assert.equal(questions.filter(question => question.presentation.display).length, 1);
    assert.equal(new Set(questions.map(question => question.prompt)).size, 10);
    assert.match(questions[0].presentation.display ?? "", /8, 12, 11, 15, 14/);
    assert.match(questions[9].presentation.question, /4–7–2–9/);
    for (const question of questions) {
      assert.match(question.presentation.question, locale === "ar" ? /؟$/u : /\?$/u);
      assert.equal(question.choices.length, 3);
      assert.equal(question.choices.filter(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID).length, 1);
    }
  }
});

test("the quiz restores matching progress and honors rewards earned in the old campaign flow", () => {
  const total = 10;
  const state = {step: "question", answers: ["a2"]} as const;
  const raw = JSON.stringify(state);
  const complete = {step: "prepare", answers: Array(10).fill("a1")};
  const review = {...complete, step:"result"};
  assert.equal(intelligencePageMarker({step: "question", answers: ["a2"]}), "questions");
  assert.deepEqual(readIntelligenceProgress(raw, "questions", total), state);
  assert.deepEqual(readIntelligenceProgress(JSON.stringify(complete), "prepare", total), complete);
  assert.deepEqual(readIntelligenceProgress(JSON.stringify(review), "results", total), review);
  assert.equal(readIntelligenceProgress(JSON.stringify(complete), "results", total), null);
  assert.equal(readIntelligenceProgress(raw, "results", total), null);
  assert.equal(readIntelligenceProgress('{"step":"question","answers":["invalid"]}', "questions", total), null);
  assert.equal(readIntelligenceProgress(JSON.stringify({...complete, step:"checkpoint", round:0}), "r1-complete", total), null);
  assert.equal(readIntelligenceProgress(null, "results", total), null);
  const checkpoint = {step:"checkpoint", answers:Array(20).fill("a1")} as const;
  const saved = JSON.stringify(checkpoint);
  assert.deepEqual(readIntelligenceProgress(saved, "r2-complete", 100), checkpoint);
  assert.equal(readIntelligenceProgress(saved, "r1-complete", 100), null);
  for (const n of [0, 9, 11, 100]) {
    const broken = JSON.stringify({step:"checkpoint", answers:Array(n).fill("a2")});
    assert.equal(readIntelligenceProgress(broken, `r${n/10}-complete`, 100), null);
  }
  const previousEditionAnswers = Array(16).fill("a1");
  assert.deepEqual(readIntelligenceProgress(JSON.stringify({step:"result", answers:previousEditionAnswers}), "results", 100), {step:"question", answers:previousEditionAnswers});
  for (const step of ["entry-two", "entry-one"] as const) {
    const entry = {step, answers: []};
    assert.equal(readIntelligenceProgress(JSON.stringify(entry), step, total), null);
    assert.deepEqual(readIntelligenceProgress(JSON.stringify(entry), step, total, true), {step: "question", answers: []});
    assert.equal(readIntelligenceProgress(JSON.stringify(entry), "questions", total, true), null);
    assert.equal(readIntelligenceProgress(JSON.stringify({step, answers: ["a1"]}), step, total, true), null);
  }
  const flags: string[] = [];
  runInNewContext(intelligenceResumeBootScript, {
    URLSearchParams,
    location: {pathname: "/it/intelligence/", search: "?iqStep=questions"},
    sessionStorage: {getItem: (key: string) => key === intelligenceSessionKey("it") ? raw : null},
    document: {documentElement: {setAttribute: (flag: string) => flags.push(flag)}},
  });
  assert.deepEqual(flags, ["data-intelligence-resuming"]);
});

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

test("intelligence uses UTM alone on first paint and after hydration", () => {
  assert.deepEqual(intelligenceTest.popup, {
    title: "Are You Ready To Begin?",
    intro: "Most adults cannot pass this.",
    cta: "Start Test",
    adNote: "Short ad first, then continue.",
  });
  for (const locale of ["en", ...localizedIntelligenceLocales] as const) {
    const {title, popupTitle} = intelligenceEditions[locale].copy;
    assert.notEqual(popupTitle, title);
    assert.match(popupTitle, /[?؟]$/u);
  }
  for (const [pathname, search, expected] of [
    ["/intelligence", "?utm", true],
    ["/intelligence/", "?utm_medium=social", true],
    ["/intelligence", "?fbclid", false],
    ["/intelligence", "", false],
    ["/intelligence", "?utm_source=google", true],
    ["/intelligence", "?fbclid=example&utm_source=meta", true],
    ["/intelligence", "?redirect=%3Futm_source%3Dgoogle", false],
    ["/intelligence", "?other=fbclid", false],
    ["/en/intelligence", "?fbclid=example&utm", false],
    ["/fr/intelligence", "?utm_source=meta", true],
    ["/de/intelligence/", "?utm", true],
    ["/es/intelligence", "?fbclid", false],
    ["/es/intelligence", "?utm_medium=social", true],
    ["/it/intelligence", "?utm", true],
    ["/nl/intelligence", "?fbclid=example&utm_source=meta", true],
    ["/nl/intelligence", "?utm_source=meta", true],
    ["/pt/intelligence", "?utm", true],
    ["/ar/intelligence", "?utm", true],
    ["/ru/intelligence", "?utm", false],
    ["/years", "?utm", false],
    ["/fr/years", "?fbclid&utm", true],
    ["/lifehacks", "?utm_source=google", false],
  ] as const) {
    let active = false;
    runInNewContext(nursePopupBootstrapScript, {
      URLSearchParams,
      location: { pathname, search },
      document: { documentElement: { setAttribute() { active = true; } } },
    });
    assert.equal(active, expected);
    assert.equal(hasNursePopup(search, pathname), expected);
  }
});

test("the extended test has 100 unique three-choice questions with balanced answer positions", () => {
  assert.equal(intelligenceRounds.length, 10);
  assert.equal(new Set(intelligenceRounds.map(round => round.category)).size, 10);
  const prompts = new Set<string>();
  for (const [roundIndex, round] of intelligenceRounds.entries()) {
    assert.equal(round.questions.length, 10);
    const correctPositions = [0, 0, 0];
    assert.equal(intelligenceThirdChoices.en[roundIndex].length, 10);
    for (const [questionIndex, puzzle] of round.questions.entries()) {
      const [prompt, correct, distractor] = puzzle;
      assert.ok(prompt.trim() && correct.trim() && distractor.trim());
      assert.notEqual(correct, distractor);
      prompts.add(prompt);
      const third = intelligenceThirdChoices.en[roundIndex][questionIndex];
      const choices = puzzleChoices(puzzle, roundIndex, questionIndex, third);
      assert.equal(new Set(choices.map(choice => choice.label)).size, 3);
      assert.deepEqual(new Set(choices.map(choice => choice.label)), new Set([correct, distractor, third]));
      assert.deepEqual(new Set(choices.map(choice => choice.id)), new Set(["a1", "a2", "a3"]));
      assert.equal(puzzleChoiceLabel(puzzle, CORRECT_PUZZLE_CHOICE_ID, third), correct);
      assert.equal(puzzleChoiceLabel(puzzle, "a3", third), third);
      assert.deepEqual(puzzleChoices(["Localized prompt", "Localized correct", "Localized distractor"], roundIndex, questionIndex, "Localized third").map(choice => choice.id),
        choices.map(choice => choice.id));
      correctPositions[choices.findIndex(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID)]++;
    }
    assert.deepEqual(correctPositions.sort(), [3, 3, 4]);
  }
  assert.equal(prompts.size, 100);
});

test("the worldwide question bank has no alphabet puzzles, real currency or local calendar trivia", () => {
  assert.equal(intelligenceRounds[1].category, "Symbol Logic");
  for (const { questions } of intelligenceRounds) {
    for (const puzzle of questions) {
      assert.doesNotMatch(puzzle.join(" "), /[£$€¥]|\b(?:alphabet\w*|letters?|anagrams?|palindromes?|torch\w*|dollars?|pounds?|euros?|June|July)\b/i);
    }
  }
});

test("number sequences have a separate display and memory sequences are hidden after study", () => {
  assert.deepEqual(intelligenceQuestionPresentation(intelligenceRounds[0].questions[0][0], 0), {
    question: "Keep adding consecutive odd numbers", display: "2, 5, 10, 17, …",
  });
  assert.deepEqual(intelligenceQuestionPresentation(intelligenceRounds[9].questions[0][0], 9), {
    question: "Move the last digit to the front. What do you get?", study: "4–7–2–9",
  });
});

const digits = (value: string) => value.match(/\d/g)?.join("") ?? "";
const placeholders = (value: string) => (value.match(/\{\w+\}/g) ?? []).sort();

for (const locale of localizedIntelligenceLocales) {
  test(`${locale}: all 100 localized questions preserve scoring, number sequences and UI placeholders`, () => {
    const edition = intelligenceEditions[locale];
    assert.equal(getIntelligencePath(locale), `/${locale}/intelligence`);
    assert.equal(edition.rounds.length, intelligenceRounds.length);
    assert.equal(new Set(edition.rounds.map(round => round.category)).size, 10);
    assert.equal(new Set(edition.rounds.flatMap(round => round.questions.map(([prompt]) => prompt))).size, 100);
    for (const [index, round] of edition.rounds.entries()) {
      const source = intelligenceRounds[index];
      assert.ok(round.category.trim());
      assert.equal(round.questions.length, source.questions.length);
      assert.equal(intelligenceThirdChoices[locale][index].length, source.questions.length);
      for (const [questionIndex, puzzle] of round.questions.entries()) {
        assert.equal(puzzle.length, 3);
        assert.ok(puzzle.every(value => typeof value === "string" && value.trim()));
        assert.notEqual(puzzle[0], source.questions[questionIndex][0]);
        assert.notEqual(puzzle[1], puzzle[2]);
        // Comparing ordered digits also allows localized decimal separators and time spacing.
        assert.deepEqual(puzzle.slice(1).map(digits), source.questions[questionIndex].slice(1).map(digits), `${round.category} Q${questionIndex + 1}`);
        const localLayout = intelligenceQuestionPresentation(puzzle[0], index);
        const sourceLayout = intelligenceQuestionPresentation(source.questions[questionIndex][0], index);
        assert.equal(localLayout.study, sourceLayout.study, `${round.category} Q${questionIndex + 1}: same memory cue`);
        assert.equal(localLayout.display && digits(localLayout.display), sourceLayout.display && digits(sourceLayout.display),
          `${round.category} Q${questionIndex + 1}: same number sequence`);
        const third = intelligenceThirdChoices[locale][index][questionIndex];
        const sourceThird = intelligenceThirdChoices.en[index][questionIndex];
        assert.ok(third.trim());
        assert.equal(digits(third), digits(sourceThird));
        const translatedChoices = puzzleChoices(puzzle, index, questionIndex, third);
        assert.equal(new Set(translatedChoices.map(choice => choice.label)).size, 3);
        assert.deepEqual(translatedChoices.map(choice => choice.id),
          puzzleChoices(source.questions[questionIndex], index, questionIndex, sourceThird).map(choice => choice.id));
      }
    }
    const keys = Object.keys(englishIntelligenceCopy) as (keyof typeof englishIntelligenceCopy)[];
    assert.deepEqual(Object.keys(edition.copy).sort(), [...keys].sort());
    for (const key of keys) {
      assert.ok(edition.copy[key].trim());
      assert.deepEqual(placeholders(edition.copy[key]), placeholders(englishIntelligenceCopy[key]), key);
    }
    for (const key of Object.keys(intelligenceGameCopy.en) as (keyof typeof intelligenceGameCopy.en)[]) {
      assert.ok(intelligenceGameCopy[locale][key].trim());
      assert.deepEqual(placeholders(intelligenceGameCopy[locale][key]), placeholders(intelligenceGameCopy.en[key]), key);
    }
    assert.equal(edition.quick?.length, reasoningQuestions.length);
    for (const [prompt, choices, explanation] of edition.quick ?? []) {
      assert.ok(prompt.trim() && explanation.trim());
      assert.ok(choices.every(choice => choice.trim()));
      assert.equal(new Set(choices).size, 4);
    }
  });
}
