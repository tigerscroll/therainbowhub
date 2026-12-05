import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {publishedQuizSlugs, routableQuizSlugs} from '../../lib/quiz/publication.mjs';
import {quizTemplateContract} from '../../scripts/quiz-template-contracts.mjs';
import {expandQuizLocale} from '../../scripts/quiz-schema-v2.mjs';

const read = (slug: string, file: string) => JSON.parse(fs.readFileSync(`data/quizzes/${slug}/${file}.json`, 'utf8'));

test('Years Left 2 is a direct-link manual edition with one round and 20 translated questions', () => {
  const source = read('years-left', 'quiz');
  const variant = read('years-left2', 'quiz');
  assert.equal(publishedQuizSlugs.includes(variant.slug), false);
  assert.equal(routableQuizSlugs.includes(variant.slug), true);
  assert.equal(source.structure.stages.length, 10);
  assert.equal(quizTemplateContract(source.template).advance, undefined);
  assert.deepEqual(quizTemplateContract(variant.template), {
    stageCount: 1, questionsPerStage: 20, flow: 'linear', advance: 'manual', hardRefreshQuestions: true, nextButtonDisplayAd: true, rewardedStart: false,
  });
  const ids = variant.structure.stages[0].questionIds;
  assert.equal(new Set(ids).size, 20);
  assert.equal(ids.at(-1), 'yl-s10q7');
  const { interstitials, interstitialAdUnit, metaQuizStartOnViewable, hardRefreshCheckpoints, ...sourceEngine } = source.engine;
  assert.equal(interstitials, true);
  assert.equal(interstitialAdUnit, 'rewarded');
  assert.equal(metaQuizStartOnViewable, true);
  assert.equal(hardRefreshCheckpoints, false);
  assert.deepEqual(variant.engine, { ...sourceEngine, hardRefreshCheckpoints: true });
  assert.equal(variant.structure.results.estimate.reviewUnlockRewarded, false);
  for (const id of ids) assert.deepEqual(variant.structure.questions[id], source.structure.questions[id]);
  assert.deepEqual(variant.activeLocales, source.activeLocales);
  for (const locale of variant.activeLocales) {
    const native = read(variant.slug, locale);
    const original = read(source.slug, locale);
    const expanded = expandQuizLocale(variant, native, locale);
    assert.deepEqual(expanded.stages.map((s: any) => s.questions.length), [20], locale);
    assert.equal(expanded.career.stages.length, 1);
    assert.equal(expanded.career.stages[0].next, undefined);
    assert.deepEqual(native.landing, original.landing);
    assert.deepEqual(native.results, original.results);
    assert.equal(native.about.disclaimer, original.about.disclaimer);
    const originalQuestions = Object.assign({}, ...Object.values(original.stages).map((stage: any) => stage.questions));
    for (const id of ids) assert.deepEqual(native.stages['stage-1'].questions[id], originalQuestions[id]);
  }
});
