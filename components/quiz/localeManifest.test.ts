import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {resolveQuizLocaleManifest, resolveQuizLocaleText} from '../../lib/quiz/localeManifest.mjs';

function fixture() {
  const source = JSON.parse(fs.readFileSync('data/quizzes/years-left/quiz.json', 'utf8'));
  const stage = source.structure.stages[0];
  const stageQuestionIds = Object.fromEntries(source.structure.stages.map((item: any) => [item.id, [...item.questionIds]]));
  stageQuestionIds[stage.id].push('extra-1', 'extra-2');
  return {
    ...source,
    localeExtensions: {en: {
      template: 'fixture-extended',
      stageQuestionIds,
      questions: {'extra-1': structuredClone(source.structure.questions[stage.questionIds[0]]), 'extra-2': structuredClone(source.structure.questions[stage.questionIds[1]])},
    }},
  };
}

test('locale extensions add questions without mutating the base or other locales', () => {
  const manifest = fixture();
  const before = structuredClone(manifest);
  const baseCount = Object.keys(manifest.structure.questions).length;
  const english = resolveQuizLocaleManifest(manifest, 'en');
  assert.equal(Object.keys(english.structure.questions).length, baseCount + 2);
  assert.equal(english.localeExtensions, undefined);
  const french = resolveQuizLocaleManifest(manifest, 'fr');
  assert.equal(Object.keys(french.structure.questions).length, baseCount);
  assert.deepEqual(french.structure, manifest.structure);
  for (const [id, question] of Object.entries(manifest.structure.questions)) assert.deepEqual(english.structure.questions[id], question);
  assert.deepEqual(manifest, before);
});

test('locale extensions reject missing, reordered, duplicate and unreferenced question definitions', () => {
  for (const corrupt of [
    (manifest: any) => manifest.localeExtensions.en.stageQuestionIds['stage-1'].shift(),
    (manifest: any) => manifest.localeExtensions.en.stageQuestionIds['stage-1'].reverse(),
    (manifest: any) => manifest.localeExtensions.en.stageQuestionIds['stage-1'].push('yl-s1q1'),
    (manifest: any) => delete manifest.localeExtensions.en.questions['extra-1'],
    (manifest: any) => manifest.localeExtensions.en.questions['yl-s1q1'] = {},
    (manifest: any) => manifest.localeExtensions.en.stageQuestionIds['unknown'] = [],
  ]) {
    const manifest = fixture();
    corrupt(manifest);
    assert.throws(() => resolveQuizLocaleManifest(manifest, 'en'));
  }
});

test('an extended journey reuses the original questions and cannot leak into other editions', () => {
  const config = JSON.parse(fs.readFileSync('data/quizzes/years-left/quiz.json', 'utf8'));
  const originalCopy = JSON.parse(fs.readFileSync('data/quizzes/years-left/en.json', 'utf8'));
  const [firstStage] = config.structure.stages;
  const [one, two, three] = firstStage.questionIds;
  const secondStage = {...firstStage, id: 'stage-2'};
  const manifest = {
    ...config, engine: {...config.engine, localeParity: 'independent'},
    structure: {...config.structure, stages: [{...firstStage, questionIds: [one, two]}],
      questions: {[one]: config.structure.questions[one], [two]: config.structure.questions[two]}},
    localeExtensions: {en: {template: 'fixture-extended', stages: [
      {...firstStage, questionIds: [one]}, {...secondStage, questionIds: [three, two]},
    ], questions: {[three]: config.structure.questions[three]}}},
  };
  const source = {
    ...originalCopy, stages: {'stage-1': {title: 'Short', questions: {
      [one]: {...originalCopy.stages['stage-1'].questions[one], headerLabel: 'Short'},
      [two]: originalCopy.stages['stage-1'].questions[two],
    }}}, extended: {summary: originalCopy.summary, about: originalCopy.about, career: originalCopy.career, stages: {
      'stage-1': {title: 'Long', questions: {}},
      'stage-2': {title: 'Second', questions: {[three]: originalCopy.stages['stage-1'].questions[three]}},
    }},
  };
  const english = resolveQuizLocaleManifest(manifest, 'en');
  const copy = resolveQuizLocaleText(manifest, source, 'en');
  const original = manifest.structure.stages[0].questionIds[0];
  const first = english.structure.stages[0];
  const {headerLabel: shortLabel, ...originalQuestion} = source.stages['stage-1'].questions[original];
  assert.ok(shortLabel);
  assert.deepEqual(copy.stages[first.id].questions[original], {...originalQuestion, headerLabel: copy.stages[first.id].title});
  assert.equal(Object.hasOwn(source.extended.stages[first.id].questions, original), false);
  assert.deepEqual(resolveQuizLocaleText(manifest, source, 'fr').stages, source.stages);
  assert.deepEqual(resolveQuizLocaleManifest(manifest, 'fr').structure, manifest.structure);
  for (const corrupt of [
    (extension: any) => extension.stages[1].id = extension.stages[0].id,
    (extension: any) => extension.stages[0].questionIds.pop(),
    (extension: any) => extension.stages[0].questionIds[0] = extension.stages[1].questionIds[0],
    (extension: any) => extension.stages.reverse(),
    (extension: any) => extension.questions[original] = {},
  ]) {
    const candidate = structuredClone(manifest);
    corrupt(candidate.localeExtensions.en);
    assert.throws(() => resolveQuizLocaleManifest(candidate, 'en'), /extended quiz journey|must retain original/);
  }
  const duplicatedCopy = structuredClone(source);
  Object.assign(duplicatedCopy.extended.stages['stage-1'].questions, {[original]: source.stages['stage-1'].questions[original]});
  assert.throws(() => resolveQuizLocaleText(manifest, duplicatedCopy, 'en'), /Invalid added question copy/);
});

test('a short edition reuses only its selected questions and keeps the authored final checkpoint', () => {
  const read = (name: string) => JSON.parse(fs.readFileSync(`data/quizzes/memory/${name}.json`, 'utf8'));
  const manifest = read('quiz'), source = read('en');
  const [stage] = manifest.structure.stages;
  const first = stage.questionIds[0];
  const final = manifest.structure.stages.at(-1).id;
  const selected = manifest.structure.stages.flatMap((stage: any) => stage.questionIds).slice(1, 10);
  manifest.structure.stages.at(-1).questionIds.push('extra');
  manifest.structure.questions.extra = structuredClone(manifest.structure.questions[first]);
  source.stages[final].questions.extra = source.stages['stage-1'].questions[first];
  source.career.stages[final].preAdTitle = 'Final checkpoint';
  manifest.localeExtensions = {en: {template: 'single-stage-rewarded-v1', select: [...selected, 'extra']}};
  const base = structuredClone(source);
  const short = resolveQuizLocaleManifest(manifest, 'en');
  const text = resolveQuizLocaleText(manifest, source, 'en');
  const ids = short.structure.stages[0].questionIds;
  assert.deepEqual(Object.keys(text.stages['stage-1'].questions), ids);
  assert.deepEqual(Object.keys(short.structure.questions), ids);
  assert.deepEqual(text.career.stages, {'stage-1': source.career.stages[final]});
  for (const id of ids) assert.deepEqual(short.structure.questions[id], manifest.structure.questions[id]);
  assert.deepEqual(source, base);
  assert.deepEqual(resolveQuizLocaleManifest(manifest, 'fr').structure, manifest.structure);
  assert.equal(resolveQuizLocaleText(manifest, source, 'fr'), source);
  for (const invalid of [ids.slice(1), [...ids.slice(1), ids[1]], [...ids.slice(1), 'unknown']]) {
    const candidate = structuredClone(manifest);
    candidate.localeExtensions.en.select = invalid;
    assert.throws(() => resolveQuizLocaleManifest(candidate, 'en'), /Invalid single-round quiz selection/);
  }
});
