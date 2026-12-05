import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {publishedQuizSlugs} from '../../lib/quiz/publication.mjs';
import {getQuizSlugs, getQuizLocaleFiles} from '../../scripts/quiz-catalogue.mjs';
import {expandQuizLocale} from '../../scripts/quiz-schema-v2.mjs';

const read = (slug: string, name: string) => JSON.parse(fs.readFileSync(`data/quizzes/${slug}/${name}.json`, 'utf8'));

test('only five quizzes are public; unpublished authoring sources are retained', () => {
  assert.deepEqual(publishedQuizSlugs, ['cambridge', 'harvard', 'memory', 'oxford', 'years-left']);
  const authored = getQuizSlugs();
  assert.ok(publishedQuizSlugs.every(slug => authored.includes(slug)));
  for (const archived of ['airforce', 'challenge', 'personality', 'vision']) {
    assert.ok(authored.includes(archived));
    assert.ok(!publishedQuizSlugs.includes(archived));
  }
});

for (const slug of publishedQuizSlugs) test(`${slug}: 49 complete editions with the intended rounds and distinct teasers`, () => {
  const manifest = read(slug, 'quiz');
  const allLocales = getQuizLocaleFiles('years-left');
  assert.equal(allLocales.length, 49);
  assert.deepEqual(getQuizLocaleFiles(slug), allLocales);
  assert.deepEqual(manifest.activeLocales, allLocales);
  const stageCount = slug === 'years-left' ? 20 : 10;
  for (const locale of allLocales) {
    const expanded = expandQuizLocale(manifest, read(slug, locale), locale);
    assert.deepEqual(expanded.stages.map((stage: any) => stage.questions.length), Array(stageCount).fill(7), locale);
    assert.equal(new Set(expanded.stages.map((stage: any) => stage.title)).size, stageCount, locale);
    const teasers = expanded.career.stages.slice(0, -1).map((stage: any) => stage.next.tagline);
    assert.equal(teasers.length, stageCount - 1, locale);
    assert.equal(new Set(teasers).size, teasers.length, locale);
    assert.equal(expanded.career.stages.at(-1).next, undefined, locale);
  }
});

test('the five public quizzes do not repeat English stage titles or questions', () => {
  const stages = publishedQuizSlugs.flatMap(slug => Object.values(read(slug, 'en').stages)) as {title: string; questions: Record<string, {question: string}>}[];
  const prompts = stages.flatMap(stage => Object.values(stage.questions).map(q => q.question.toLowerCase()));
  assert.equal(stages.length, 60);
  assert.equal(new Set(stages.map(stage => stage.title.toLowerCase())).size, 60);
  assert.equal(prompts.length, 420);
  assert.equal(new Set(prompts).size, 420);
});
