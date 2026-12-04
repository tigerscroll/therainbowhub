import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {expandQuizLocale} from '../../scripts/quiz-schema-v2.mjs';
import {resolveQuizLocaleManifest, resolveQuizLocaleText} from '../../lib/quiz/localeManifest.mjs';
import type {Quiz} from '../../lib/quizzes.ts';
import {scoreQuiz} from './scoring.ts';

const read = (file: string) => JSON.parse(fs.readFileSync(`data/quizzes/years-left/${file}.json`, 'utf8'));
const expectedEditions = [
  'ar', 'bg', 'bn', 'cs', 'da', 'de', 'el', 'en', 'es', 'fa', 'fi', 'fil', 'fr', 'gu',
  'he', 'hi', 'hr', 'hu', 'id', 'it', 'ja', 'jv', 'km', 'kn', 'ko', 'ml', 'mr', 'ms',
  'nb', 'ne', 'nl', 'pa', 'pl', 'pt', 'ro', 'ru', 'si', 'sk', 'sr', 'sv', 'sw', 'ta',
  'te', 'th', 'tr', 'uk', 'ur', 'vi', 'zh',
];

test('Years Left has ten seven-question stages in English, with one ten-question round in every translation', () => {
  const source = read('quiz');
  assert.equal(source.template, 'single-stage-rewarded-v1');
  assert.equal(source.engine.entry, 'landing');
  assert.equal(source.engine.localeParity, 'independent');
  assert.equal(source.engine.displayAds, undefined);
  assert.equal(source.engine.hardRefreshCheckpoints, true, 'rewarded stage transitions preserve progress across checkpoints');
  assert.deepEqual(Object.keys(source.localeExtensions), ['en']);
  const files = fs.readdirSync('data/quizzes/years-left').filter(file => /^[a-z]{2,3}(?:-[a-z]{4})?\.json$/.test(file));
  assert.deepEqual(source.activeLocales, files.map(file => file.slice(0, -5)).sort());
  assert.deepEqual(source.activeLocales, expectedEditions);
  for (const locale of source.activeLocales) {
    const manifest = resolveQuizLocaleManifest(source, locale);
    const copy = resolveQuizLocaleText(source, read(locale), locale);
    const shared = JSON.parse(fs.readFileSync(`data/i18n/${locale}.json`, 'utf8'));
    assert.equal(shared.locale.code, locale);
    assert.equal(shared.locale.direction, ['ar', 'fa', 'he', 'ur'].includes(locale) ? 'rtl' : 'ltr');
    const quiz = expandQuizLocale(source, read(locale), locale);
    const english = locale === 'en';
    assert.equal(manifest.template, english ? 'ten-stage-seven-question-v1' : 'single-stage-rewarded-v1');
    assert.deepEqual(quiz.stages.map((stage: any) => stage.questions.length), english ? Array(10).fill(7) : [10]);
    const ids = quiz.stages.flatMap((stage: any) => stage.questions.map((question: {id: string}) => question.id));
    assert.equal(new Set(ids).size, english ? 70 : 10);
    assert.deepEqual(ids.filter((id: string) => Object.hasOwn(source.structure.questions, id)), source.structure.stages[0].questionIds);
    if (!english) assert.deepEqual(manifest.structure, source.structure, locale);
    else {
      assert.deepEqual(quiz.stages.map((stage: any) => stage.title), [
        'Morning Mayhem', 'Snack Instincts', 'Move or Mellow', 'The Night Shift', 'Pressure Cooker',
        'Social Radar', 'Creature of Habit', 'The Fun Switch', 'Future You', 'The Clock Finale',
      ]);
      assert.ok(quiz.stages.every((stage: any) => stage.questions.every((question: any) => question.headerLabel === stage.title)), 'every question displays its current theme');
      assert.deepEqual(quiz.career.stages.map((stage: any) => stage.difficulty), quiz.stages.map((stage: any) => stage.title.toUpperCase()));
      for (const checkpoint of quiz.career.stages.slice(0, -1)) {
        assert.equal(checkpoint.preAdButton, 'Continue');
        assert.match(checkpoint.preAdCopy, /\{profile\}/);
        assert.ok(checkpoint.next?.tagline);
      }
      for (const id of source.structure.stages[0].questionIds) {
        const stage = manifest.structure.stages.find((value: any) => value.questionIds.includes(id));
        const { headerLabel: _shortLabel, ...original } = read('en').stages['stage-1'].questions[id];
        assert.deepEqual(copy.stages[stage.id].questions[id], {...original, headerLabel: copy.stages[stage.id].title});
      }
    }
    assert.equal(quiz.career.stages.length, english ? 10 : 1);
    assert.equal(quiz.career.stages.at(-1).next, undefined);
    assert.equal(quiz.career.stages.at(-1).preAdChecks.length, 3);
    assert.ok(copy.landing.cta.trim());
    assert.deepEqual(Object.keys(copy.landing), ['cta']);
    for (const [stageIndex, stage] of quiz.stages.entries()) {
      for (const question of stage.questions) {
        const logic = manifest.structure.questions[question.id];
        const native = copy.stages[`stage-${stageIndex + 1}`].questions[question.id];
        assert.ok(question.question.trim(), `${locale}/${question.id}`);
        assert.equal(logic.answerIds.length, 4);
        assert.deepEqual(Object.keys(native.answers), logic.answerIds);
        assert.deepEqual(Object.keys(logic.choiceMeanings), logic.answerIds);
        assert.equal(new Set(Object.values(native.answers)).size, 4);
      }
    }
  }
  assert.deepEqual(read('en').landing, {cta: 'Start'});
});

test('all eight clock personalities remain reachable and calibrated after 70 questions', () => {
  const manifest = read('quiz');
  const expanded = expandQuizLocale(manifest, read('en'), 'en');
  const quiz = {
    engine: {scoring: {type: 'weighted-profile'}, estimate: manifest.engine.estimate},
    questions: expanded.stages.flatMap((stage: any, stageIndex: number) => stage.questions.map((question: any) => ({
      id: question.id, stage: stageIndex, choiceWeights: Object.values(question.answers), calibrationValues: question.calibration,
    }))),
    result: {
      profiles: expanded.results.profiles,
      scoreDimensions: expanded.results.dimensions.map((dimension: any) => ({label: dimension.label, categories: dimension.profiles})),
    },
  } as Quiz;
  for (const profile of quiz.result.profiles) {
    const totals: Record<string, number> = {};
    const answers = Object.fromEntries(quiz.questions.map((question, index) => {
      const match = question.choiceWeights!.findIndex(weights => weights[profile.id!] > 0);
      const choice = match < 0 ? question.choiceWeights!.map((weights, position) => ({
        position, total: totals[Object.keys(weights)[0]] ?? 0,
      })).sort((a, b) => a.total - b.total)[0].position : match;
      for (const [key, value] of Object.entries(question.choiceWeights![choice])) totals[key] = (totals[key] ?? 0) + value;
      return [question.id, choice];
    }));
    const result = scoreQuiz(quiz, answers);
    assert.equal(result.profile.id, profile.id, profile.id);
    assert.ok(result.estimatedAge! >= 73 && result.estimatedAge! <= 95);
  }
  assert.equal(quiz.questions.filter(question => question.calibrationValues).length, 1);
  assert.equal(quiz.questions.at(-1)!.id, 'yl-s10q7');
});
