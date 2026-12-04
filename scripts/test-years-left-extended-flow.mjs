import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';
import { resolveQuizLocaleManifest, resolveQuizLocaleText } from '../lib/quiz/localeManifest.mjs';
import { localeLanguageTag } from '../lib/localePath.ts';

const base = process.env.QUIZ_TEST_URL ?? 'http://localhost:3198';
const slug = process.env.QUIZ_TEST_SLUG ?? 'years-left';
const locale = process.env.QUIZ_TEST_LOCALE ?? 'en';
const fast = process.env.QUIZ_TEST_FAST === '1';
const artifactPrefix = locale === 'en' ? slug : `${slug}-${locale}`;
const root = `data/quizzes/${slug}`;
const sourceManifest = JSON.parse(fs.readFileSync(`${root}/quiz.json`, 'utf8'));
const manifest = resolveQuizLocaleManifest(sourceManifest, locale);
const firstAnswerEntry = manifest.engine.entry === 'first-answer';
const hardRefreshCheckpoints = manifest.engine.hardRefreshCheckpoints === true;
const displayAds = manifest.engine.displayAds === true;
const preloadsStart = manifest.engine.startPrelude?.preload === true;
const totalQuestions = manifest.structure.stages.reduce((count, stage) => count + stage.questionIds.length, 0);
const copy = resolveQuizLocaleText(sourceManifest, JSON.parse(fs.readFileSync(`${root}/${locale}.json`, 'utf8')), locale);
const scored = manifest.engine.scoring === 'correct-answer';
const rewardedBreakdown = !(copy.results.estimate?.reviewUnlock && manifest.structure.results.estimate?.reviewUnlockRewarded === false);
const textChapters = Object.values(manifest.structure.questions).every(question => question.presentation === 'text' && !question.image && !question.study);
const testPages = new Map();
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });

async function run(width) {
  const reduced = width === 320 || fast;
  const height = (slug === 'vision' || textChapters) && width === 320 ? 568 : width < 500 ? 844 : 960;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  // The full locale matrix can advance through intentional answer delays. The
  // normal mode still tests real timing and animations on representative flows.
  if (fast) await page.clock.install();
  const capture = async options => { if (!fast) await page.screenshot(options); };
  testPages.set(width, page);
  page.setDefaultTimeout(15_000);
  page.setDefaultNavigationTimeout(30_000);
  const errors = [];
  let documents = 0;
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++; });
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
  await page.addInitScript(() => {
    window.adCalls = [];
    window.displayCalls = [];
    window.displayRefreshes = [];
    const listeners = new Map();
    const pubads = {
      addEventListener(name, cb) { const callbacks = listeners.get(name) ?? []; callbacks.push(cb); listeners.set(name, callbacks); },
      removeEventListener(name, cb) { listeners.set(name, (listeners.get(name) ?? []).filter(value => value !== cb)); },
      updateCorrelator() {},
      refresh(slots) { window.displayRefreshes.push(...slots.map(slot => slot.id)); slots.forEach(renderDisplay); },
    };
    const emit = (name, slot, extra = {}) => (listeners.get(name) ?? []).forEach(cb => cb({ slot, ...extra }));
    const renderDisplay = slot => {
      const node = document.getElementById(slot.id);
      if (!node) return;
      node.replaceChildren();
      if (!window.noDisplayFill) {
        const frame = document.createElement('iframe');
        frame.title = 'Test creative';
        frame.width = slot.sizes[0][0]; frame.height = slot.sizes[0][1];
        frame.style.border = '0'; frame.style.display = 'block'; frame.style.margin = '0 auto';
        frame.srcdoc = '<body style="margin:0;display:grid;place-items:center;height:100vh;background:white;color:black;font:18px Arial">Test creative</body>';
        node.append(frame);
      }
      queueMicrotask(() => emit('slotRenderEnded', slot, {isEmpty: Boolean(window.noDisplayFill)}));
    };
    window.googletag = {
      cmd: { push(cb) { cb(); } },
      defineSlot(path, sizes, id) {
        const slot = {path, sizes, id, config: null, addService(){return this;}, setConfig(config){this.config=config;}};
        window.displayCalls.push(slot);
        return slot;
      },
      defineOutOfPageSlot(path, format) {
        const slot = { path, format, addService() { return this; } };
        window.adCalls.push(slot);
        return window.noAdFill ? null : slot;
      },
      pubads: () => pubads, enableServices() {}, setConfig() {}, destroySlots() {},
      enums: { OutOfPageFormat: { REWARDED: 'REWARDED' } },
      display(slot) {
        if (typeof slot === 'string') { renderDisplay(window.displayCalls.find(value => value.id === slot)); return; }
        queueMicrotask(() => emit('rewardedSlotReady', slot, {
          makeRewardedVisible() { window.adShows = (window.adShows ?? 0) + 1; queueMicrotask(() => { emit('rewardedSlotGranted', slot); emit('rewardedSlotClosed', slot); });  return true; },
        }));
      },
    };
  });
  await page.goto(`${base}/${locale === 'en' ? '' : `${locale}/`}${slug}?test_keep=1`);
  assert.equal(await page.locator('html').getAttribute('lang'), localeLanguageTag(locale));
  if (['ar', 'fa', 'he', 'ur'].includes(locale)) assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  const landing = page.locator('.quiz-engine__landing');
  if (firstAnswerEntry) {
    assert.equal(await landing.count(), 0, 'first-answer entry has no Start screen');
    await page.locator('#quiz-first-answer-note').waitFor();
    assert.equal(await page.evaluate(() => window.adCalls.length), 0, 'arrival never requests a reward');
  } else {
  await landing.waitFor();
  assert.equal(await landing.locator('h1').innerText(), copy.title);
  const intro = landing.locator('.quiz-engine__quick-start');
  const focusedLanding = (await landing.getAttribute('class'))?.includes('quiz-engine__landing--focused');
  if (!focusedLanding && copy.landing.intro) assert.equal(await intro.textContent(), copy.landing.intro);
  else assert.equal(await intro.count(), 0);
  assert.equal((await landing.locator('.quiz-engine__primary').innerText()).replace(/[→←]/g, '').trim(), copy.landing.cta);
  if (preloadsStart) {
    await page.waitForFunction(() => window.adCalls.length === 1);
    assert.equal(await page.evaluate(() => window.adShows ?? 0), 0, 'preloading never displays an ad');
  } else assert.equal(await page.evaluate(() => window.adCalls.length), 0);
  if ((slug === 'vision' || textChapters) && width === 320) {
    assert.equal(await landing.locator('.quiz-engine__primary').evaluate(node => node.getBoundingClientRect().bottom <= innerHeight), true, 'Start remains visible on a small phone');
    await capture({ path: `/tmp/${artifactPrefix}-engagement-landing-small-phone.png`, animations: 'disabled' });
  }
  await capture({ path: `/tmp/${artifactPrefix}-engagement-landing-${width}.png`, animations: 'disabled' });
  const startButton = landing.locator('.quiz-engine__primary');
  if (['years-left', 'memory'].includes(slug) && !reduced) await startButton.hover({ force: true });
  await startButton.click();
  if (manifest.engine.startPrelude?.delayMs > 0) {
    const overlay = page.locator('.quiz-engine__start-overlay');
    await overlay.waitFor();
    assert.equal(await landing.count(), 0, 'the landing is removed while the ad loads');
    await page.waitForTimeout(1000);
    assert.equal(await overlay.isVisible(), true, 'the two-second message is still visible');
    assert.equal(await page.evaluate(() => window.adShows ?? 0), 0, 'the prepared ad waits for the message');
    await capture({path: `/tmp/${artifactPrefix}-start-spinner-${width}.png`, animations: 'disabled'});
  }
  }
  await page.locator('[data-question-id]').waitFor();
  let expectedRewards = firstAnswerEntry ? 0 : 1;
  let rewardsBeforeReload = 0;
  let reloads = 0;
  let totalCorrect = 0;
  const initialDocuments = documents;
  const checkpoints = [];
  const expectedAnswers = {};
  const storageKey = `rainbowhub:quiz-progress:v4:${slug}:${locale}`;

  for (const [stageIndex, stage] of manifest.structure.stages.entries()) {
    const documentsBeforeStage = documents;
    const reloadsBeforeStage = reloads;
    const profileWeights = Object.fromEntries(manifest.structure.results.profiles.map(profile => [profile.id ?? profile.key, 0]));
    let chapterCorrect = 0;
    for (const [index, id] of stage.questionIds.entries()) {
      const question = page.locator(`[data-question-id="${id}"]`);
      await question.waitFor();
      // Drain the app's post-transition scroll frame before clicking an answer
      // below the fold. Forced clicks can otherwise hit a moving coordinate.
      if (fast) await page.clock.runFor(50);
      const logic = manifest.structure.questions[id];
      const answerIds = logic.answerIds;
      if (logic.study) {
        const study = question.locator('.quiz-engine__study');
        await study.waitFor();
        assert.equal(await question.locator('.quiz-engine__answer').count(), 0, 'study and answer phases remain separate');
        assert.deepEqual(await study.locator('.quiz-engine__study-items > strong').allTextContents(), copy.stages[stage.id].questions[id].study.items);
        assert.equal(await study.locator('.quiz-engine__study-items').evaluate(node => getComputedStyle(node).direction), 'ltr', 'study boards retain the left-to-right order used by the answer key');
        if (index === 0 && ([0, 6, 7].includes(stageIndex) || slug === 'vision')) await capture({ path: `/tmp/${artifactPrefix}-engagement-study-${stageIndex + 1}-${width}.png`, animations: 'disabled' });
        await study.getByRole('button', { name: copy.stages[stage.id].questions[id].study.continueLabel, exact: true }).click();
        await question.locator('.quiz-engine__answer').first().waitFor();
        assert.equal(await question.locator('.quiz-engine__study').count(), 0, 'the study cue is removed before answering');
        if ((stageIndex === 2 || (slug === 'vision' && stageIndex === 5)) && index === 0 && width === 390) {
          rewardsBeforeReload += expectedRewards;
          await page.reload();
          reloads++;
          await question.locator('.quiz-engine__answer').first().waitFor();
          assert.equal(await question.locator('.quiz-engine__study').count(), 0, 'reload retains the hidden cue and study completion');
          assert.equal(await page.evaluate(() => window.adCalls.length), 0);
          expectedRewards = 0;
        }
      }
      assert.deepEqual(await question.locator('.quiz-engine__answer strong').allTextContents(), answerIds.map(answerId => copy.stages[stage.id].questions[id].answers[answerId]));
      const header = page.locator('.quiz-engine__progress-head');
      if (['cambridge', 'harvard', 'memory', 'oxford', 'years-left'].includes(slug) && manifest.structure.stages.length > 1) {
        const label = copy.stages[stage.id].questions[id].headerLabel;
        assert.equal(await header.getByText(label, {exact: true}).count(), 1, `${id}: current topic label is visible`);
      }
      assert.equal(await header.evaluate(node => node.getAnimations({subtree: true}).length), 0, 'the progress heading never fades between questions');
      if (index === 0) await header.evaluate(node => { window.quizTestProgressHeader = node.firstElementChild; });
      else assert.equal(await header.evaluate(node => window.quizTestProgressHeader === node.firstElementChild), true, 'the heading stays mounted as the question changes');
      assert.equal(await question.locator('.quiz-engine__answer').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).animationName === 'none')), true, 'answers appear immediately');
      assert.equal(await page.locator('.quiz-engine__question-shell [role="progressbar"], .quiz-engine__chapter-progress, .quiz-engine__progress').count(), manifest.structure.stages.length === 1 ? 1 : 0, 'short quizzes show progress; chapter journeys keep it hidden');
      assert.equal(await page.evaluate(() => window.adCalls.length), expectedRewards, 'questions add no ad requests');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${width}px ${id} overflow`);
      if (displayAds) {
        const count = index === 0 ? 1 : 2;
        await page.waitForFunction(count => document.querySelectorAll('.quiz-engine__display iframe').length === count, index === 2 ? 0 : count);
        assert.equal(await question.locator('[data-display-placement="below-answers"]').count(), index === 0 ? 0 : 1);
        assert.equal(await question.locator('.quiz-engine__next-question button').isDisabled(), true);
        assert.equal(await question.locator('h1').evaluate(node => getComputedStyle(node).borderBottomWidth), '0px');
        assert.equal(await page.evaluate(() => window.displayCalls.every(slot => slot.path === '/22677279144/display' && slot.sizes.every(size => (size[0] === 300 && size[1] === 250) || (size[0] === 336 && size[1] === 280)) && slot.config.adExpansion.enabled)), true);
        const nextBox = await question.locator('.quiz-engine__next-question button').boundingBox();
        assert.ok(nextBox.height >= 55 && nextBox.height < 60, 'Next is compact');
        const questionBox = await question.boundingBox();
        assert.ok(Math.abs(nextBox.x + nextBox.width/2 - questionBox.x - questionBox.width/2) < 1, 'Next is centred');
        const shellBox = await page.locator('.quiz-engine__question-shell').boundingBox();
        assert.ok(Math.abs(shellBox.x) < 1 && Math.abs(shellBox.width - width) < 1, 'the quiz shell fills the screen width');
        assert.equal(await page.evaluate(() => window.displayRefreshes.length), index === 0 ? 0 : 2 * index - 1, 'one refresh for each existing slot per question');
        if (index === 1) {
          const expansion = await question.locator('[data-display-placement="below-question"]').evaluate(node => {
            const frame = node.querySelector('iframe');
            const size = {width:frame.width,height:frame.height};
            frame.width = String(node.clientWidth); frame.height = '420';
            const ad = node.getBoundingClientRect();
            const answers = node.nextElementSibling.getBoundingClientRect();
            const result = {height:ad.height,gap:answers.top-ad.bottom,overflow:getComputedStyle(node.closest('[data-display-ads]')).overflow};
            frame.width = size.width; frame.height = size.height;
            return result;
          });
          assert.ok(expansion.height >= 420, 'expanded ads are not capped at 280px');
          assert.ok(expansion.gap >= 20, 'expanded creative remains separate from answers');
          assert.equal(expansion.overflow, 'visible', 'the shell does not clip expansion');
          await page.evaluate(() => { window.noDisplayFill = true; });
        } else if (index === 2) {
          assert.equal(await question.locator('.quiz-engine__display').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).display === 'none')), true, 'unfilled slots collapse');
          await page.evaluate(() => { window.noDisplayFill = false; });
        }
        await capture({path:`/tmp/${artifactPrefix}-display-q${index + 1}-${width}.png`, fullPage:true, animations:'disabled'});
      }
      if (slug === 'marry') {
        assert.equal(await page.locator('.quiz-engine__profile-portrait').count(), 0, 'no portrait reveal during questions');
        if (logic.icons) {
          assert.equal(await question.locator('.quiz-engine__answer-icon img').count(), 4, 'all four original image choices are restored');
          await page.waitForFunction(() => [...document.querySelectorAll('[data-question-id] .quiz-engine__answer-icon img')].every(image => image.complete && image.naturalWidth > 0));
          assert.equal(await question.locator('.quiz-engine__answers').evaluate(node => getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/).length), 2);
        }
        assert.equal(await question.locator('.quiz-engine__answer strong').evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1)), true, `${width}px ${id} answer labels fit`);
      }
      if (textChapters) {
        assert.equal(await question.locator('img,.quiz-engine__visual,.quiz-engine__question-image').count(), 0, `${slug} stays text-only`);
        assert.equal(await question.locator('.quiz-engine__answer strong').evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1)), true, `${width}px ${id} answer clipping`);
        assert.equal(await question.locator('.quiz-engine__answers').evaluate(node => getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/).length), 1);
      }
      if (slug === 'vision') {
        const expectedColumns = id === 'vision-s1q1' ? 1 : 2;
        const answerGrid = question.locator('.quiz-engine__answers');
        assert.equal(await answerGrid.evaluate(node => getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/).length), expectedColumns, `${width}px ${locale}/${id}: only the opener stays stacked`);
        const answerBoxes = await question.locator('.quiz-engine__answer').evaluateAll(nodes => nodes.map(node => {
          const {x, y, width, height} = node.getBoundingClientRect();
          return {x, y, width, height};
        }));
        if (expectedColumns === 2) {
          assert.equal(answerBoxes.length, 4);
          assert.ok(Math.abs(answerBoxes[0].y - answerBoxes[1].y) < 1 && Math.abs(answerBoxes[2].y - answerBoxes[3].y) < 1, `${id}: two rows of two answers`);
          assert.ok(answerBoxes[0].x < answerBoxes[1].x && answerBoxes[2].x < answerBoxes[3].x, `${id}: answer positions match the unmirrored board in every locale`);
          assert.ok(answerBoxes[2].y >= answerBoxes[0].y + answerBoxes[0].height, `${id}: rows do not overlap`);
        }
        assert.equal(await question.locator('.quiz-engine__answer').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).direction === document.documentElement.dir)), true, `${locale}: labels keep their native text direction`);
        assert.equal(await question.locator('.quiz-engine__answer > span').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).display === 'none')), true, 'diagram labels do not compete with extra answer letters');
        if (logic.image) {
          const picture = question.locator('.quiz-engine__question-image img');
          await picture.waitFor();
          const src = logic.image.localizedSrc?.[locale] ?? logic.image.src;
          const hash = createHash('sha256').update(fs.readFileSync(`data${src}`)).digest('hex').slice(0, 12);
          await page.waitForFunction(src => {
            const img = document.querySelector('[data-question-id] .quiz-engine__question-image img');
            return img?.complete && img.naturalWidth > 0 && img.getAttribute('src').endsWith(src);
          }, `${src}?v=${hash}`);
          assert.equal(await picture.evaluate(node => {
            const bounds = node.getBoundingClientRect();
            return bounds.left >= 0 && bounds.right <= innerWidth && Math.abs(bounds.width / bounds.height - node.naturalWidth / node.naturalHeight) < .02;
          }), true, `${width}px ${id}: the entire puzzle board is visible without distortion`);
          const boardWidth = await question.locator('.quiz-engine__question-image').evaluate(node => node.getBoundingClientRect().width);
          const boardLimit = width <= 700 ? height <= 700 ? 240 : 280 : 320;
          assert.ok(boardWidth <= boardLimit + 1, `${width}px ${id}: compact board leaves room for answers`);
        }
        assert.equal(await question.locator('.quiz-engine__answer strong').evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1)), true, `${width}px ${id} answer clipping`);
        if (index === 0 || ['vision-s1q2', 'vision-s9q3'].includes(id)) await capture({ path: `/tmp/${artifactPrefix}-engagement-puzzle-${id}-${width}.png`, animations: 'disabled' });
      }
      if (stageIndex === 0 && index === 0) await capture({ path: `/tmp/${artifactPrefix}-engagement-question-${width}.png`, animations: 'disabled' });
      if (locale === 'ar' && ['oxford-s10q1','cambridge-s9q4'].includes(id)) {
        await capture({path:`/tmp/${artifactPrefix}-${id}-symbols-${width}.png`,animations:'disabled'});
      }
      const correctIndex = answerIds.indexOf(logic.correctAnswerId);
      const choice = scored && (width === 320 || (width === 390 && stageIndex === 0))
        ? correctIndex
        : scored && width === 1440 ? (correctIndex + 1) % answerIds.length : (stageIndex + index) % answerIds.length;
      if (scored) {
        if (choice === correctIndex) { chapterCorrect++; totalCorrect++; }
      } else {
        for (const [profile, weight] of Object.entries(logic.choiceMeanings?.[answerIds[choice]] ?? {})) profileWeights[profile] += weight;
      }
      await question.locator('.quiz-engine__answer').nth(choice).click();
      expectedAnswers[id] = answerIds[choice];
      if (firstAnswerEntry && stageIndex === 0 && index === 0) expectedRewards++;
      if (fast) await page.clock.fastForward(700);
      if (displayAds) {
        assert.equal(await question.isVisible(), true, 'an answer does not advance the question');
        assert.equal(await page.evaluate(() => window.displayRefreshes.length), index === 0 ? 0 : 2 * index - 1, 'answer selection never refreshes ads');
        await question.locator('.quiz-engine__next-question button').click();
      }
      await question.waitFor({ state: 'detached' });
    }
    const checkpoint = page.locator('.quiz-engine__checkpoint');
    await checkpoint.waitFor();
    if (hardRefreshCheckpoints) {
      rewardsBeforeReload += expectedRewards;
      expectedRewards = 0;
      reloads++;
      assert.equal(documents, documentsBeforeStage + reloads - reloadsBeforeStage, 'only the checkpoint reload and deliberate resume-test reloads occur');
      // Playwright's virtual clock replaces Performance entries. Document counts
      // and saved state above/below still verify every reload in accelerated runs.
      if (!fast) assert.equal(await page.evaluate(() => performance.getEntriesByType('navigation')[0].type), 'reload');
      assert.equal(new URL(page.url()).searchParams.get('test_keep'), '1', 'checkpoint reload preserves the URL parameters');
    }
    const savedCheckpoint = await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)), storageKey);
    assert.deepEqual(savedCheckpoint.answers, expectedAnswers, 'every chosen answer, including the last one, survives the checkpoint');
    assert.equal(savedCheckpoint.completedStage, stageIndex);
    assert.equal(savedCheckpoint.questionIndex, Math.min(Object.keys(expectedAnswers).length, totalQuestions - 1));
    assert.equal(savedCheckpoint.rewardClosedSent, undefined, 'retired tracking state is not persisted at checkpoints');
    assert.equal(await checkpoint.getAttribute('data-round'), String(stageIndex + 1));
    assert.equal(await checkpoint.getByRole('progressbar').count(), 0, 'checkpoints focus on the next topic without progress indicators');
    assert.doesNotMatch(await checkpoint.innerText(), /halfway|\b(?:one|two|\d+) chapters? (?:left|to go)\b/i);
    assert.equal(await page.evaluate(() => window.adCalls.length), expectedRewards, 'gate waits for a click');
    assert.doesNotMatch(await checkpoint.innerText(), /\{profile\}/);
    if (stageIndex < manifest.structure.stages.length - 1 && copy.career.stages[stage.id].preAdCopy.includes('{profile}')) {
      const leadingId = scored
        ? [...manifest.structure.results.profiles].sort((a, b) => b.min - a.min).find(profile => chapterCorrect / stage.questionIds.length >= profile.min).key
        : Object.entries(profileWeights).sort((a, b) => b[1] - a[1])[0][0];
      const leadingKey = scored ? leadingId : manifest.structure.results.profiles.find(profile => profile.id === leadingId).key;
      assert.equal(await checkpoint.locator('.quiz-engine__checkpoint-profile').innerText(), copy.results.profiles[leadingKey].title, 'preview is based only on this chapter');
      assert.equal(await checkpoint.locator('.quiz-engine__primary').isEnabled(), true, 'no animation lock on intermediate gates');
    }
    if (slug === 'marry') {
      assert.equal(await checkpoint.locator('.quiz-engine__checkpoint-profile,.quiz-engine__profile-portrait,img').count(), 0, 'the final portrait and archetype are not revealed early');
      if (stageIndex < 9) assert.equal(await checkpoint.locator('.quiz-engine__primary').isEnabled(), true, 'no artificial wait at an intermediate checkpoint');
    }
    const animationNames = await checkpoint.locator('.quiz-engine__checkpoint-icon').evaluate(node => getComputedStyle(node).animationName);
    assert.equal(animationNames, reduced ? 'none' : manifest.structure.stages.length === 1 ? 'years-milestone-in' : 'quiz-chapter-mark');
    assert.equal(await checkpoint.evaluate(node => node.getAnimations({ subtree: true }).every(animation => animation.effect.getTiming().iterations === 1)), true, 'checkpoint animations never loop');
    const button = checkpoint.locator('.quiz-engine__primary');
    await button.waitFor({ state: 'visible' });
    assert.match(await button.innerText(), new RegExp(copy.career.stages[stage.id].preAdButton));
    assert.equal(await button.locator('.quiz-engine__primary-arrow svg').count(), manifest.structure.stages.length === 1 ? 0 : 1, 'chapter CTAs have an arrow; the short result gate keeps its original button');
    const geometry = await button.evaluate(node => ({ top: node.getBoundingClientRect().top, bottom: node.getBoundingClientRect().bottom, viewport: innerHeight }));
    if (!displayAds) assert.ok(geometry.top >= 0 && geometry.bottom <= geometry.viewport, `checkpoint ${stageIndex + 1} CTA visible without scrolling: ${JSON.stringify(geometry)}`);
    else {
      assert.equal(await checkpoint.locator('[data-display-placement="before-result"]').count(), 1);
      await page.waitForFunction(() => document.querySelector('[data-display-placement="before-result"] iframe'));
      const adBox = await checkpoint.locator('.quiz-engine__display').boundingBox();
      assert.ok(geometry.top - adBox.y - adBox.height >= 20, 'result button is separated from the display creative');
    }
    if (!displayAds && (slug === 'vision' || textChapters)) {
      assert.equal(await checkpoint.locator('.quiz-engine__ad-note').evaluate(node => node.getBoundingClientRect().bottom <= innerHeight), true, `chapter ${stageIndex + 1} ad note remains visible with its button`);
    }
    if ((slug === 'vision' || textChapters) && stageIndex === manifest.structure.stages.length - 1) {
      assert.deepEqual(await checkpoint.locator('.quiz-engine__checklist li').allTextContents(), copy.career.stages[stage.id].preAdChecks.map(item => `✓${item}`));
    }
    checkpoints.push({ chapter: stageIndex + 1, button: copy.career.stages[stage.id].preAdButton, animation: animationNames });
    if ([0, 4, 8, 9].includes(stageIndex)) await capture({ path: `/tmp/${artifactPrefix}-engagement-checkpoint-${stageIndex + 1}-${width}.png`, animations: 'disabled' });
    if (stageIndex === 0 && width === 390) {
      rewardsBeforeReload += expectedRewards;
      await page.reload();
      reloads++;
      await checkpoint.waitFor();
      assert.equal(await checkpoint.getAttribute('data-round'), '1');
      assert.equal(await page.evaluate(() => window.adCalls.length), 0, 'restore does not request another ad');
      expectedRewards = 0;
    }
    await button.click();
    expectedRewards++;
    console.log(`${width}px: chapter ${stageIndex + 1} passed`);
  }
  const result = page.locator('.quiz-engine__results');
  await result.waitFor();
  if (displayAds) assert.equal(await result.locator('.quiz-engine__display').count(), 2, 'results have summary and lower placements');
  assert.equal(expectedRewards + rewardsBeforeReload, manifest.structure.stages.length + 1, 'one reward per checkpoint plus the existing Start reward');
  assert.equal(await page.evaluate(() => window.adCalls.length), expectedRewards);
  assert.equal(await page.evaluate(() => window.adCalls.every(ad => ad.format === 'REWARDED' && ad.path === '/22677279144/rewarded')), true);
  assert.equal(documents, initialDocuments + reloads, 'only requested checkpoint and explicit test reloads occur');
  assert.equal(await result.locator('.quiz-engine__result-share').count(), 0);
  if (slug === 'marry') {
    const portrait = result.locator('.quiz-engine__profile-portrait img');
    await portrait.waitFor();
    await page.waitForFunction(() => {
      const image = document.querySelector('.quiz-engine__profile-portrait img');
      return image?.complete && image.naturalWidth > 0;
    });
    const profile = await result.getAttribute('data-profile-id');
    assert.equal(await portrait.getAttribute('src'), `/quizzes/marry/${manifest.theme.artwork.profileVariants[profile].masculine}`);
    assert.equal(await result.locator('.quiz-engine__disclaimer').innerText(), copy.about.disclaimer);
  }
  let age;
  if (scored) {
    assert.equal(await result.locator('.quiz-engine__result-fraction strong').innerText(), `${totalCorrect} / ${totalQuestions}`);
    assert.equal(await result.locator('.quiz-engine__result-percentage strong').innerText(), `${Math.round(totalCorrect / totalQuestions * 100)}%`);
    assert.equal(await result.locator('h2').first().innerText(), totalCorrect >= Math.ceil(totalQuestions * (manifest.engine.targetRatio ?? .8)) ? copy.results.score.passed : copy.results.score.finished);
  } else if (slug === 'years-left') {
    age = Number(await result.locator('.quiz-engine__result-age strong').innerText());
    assert.ok(age >= 73 && age <= 95);
  }
  await capture({ path: `/tmp/${artifactPrefix}-engagement-result-${width}.png`, animations: 'disabled' });
  await result.locator('.quiz-engine__answer-review-unlock .quiz-engine__primary').click();
  if (copy.results.profileReveal) {
    await result.locator('.quiz-engine__profile-chemistry').waitFor();
    assert.equal(await result.locator('.quiz-engine__dimension').count(), 4);
    assert.equal(await result.locator('.quiz-engine__profile-traits > span').count(), 3);
  } else {
    await result.locator('.quiz-engine__answer-review').waitFor();
    assert.equal(await result.locator('.quiz-engine__answer-review article').count(), scored ? totalQuestions - totalCorrect : totalQuestions);
  }
  if (rewardedBreakdown) expectedRewards++;
  assert.equal(await page.evaluate(() => window.adCalls.length), expectedRewards, 'optional breakdown follows the existing rewarded/free configuration');
  if (width === 390) {
    await page.evaluate(() => { window.noAdFill = true; });
    await page.locator('.quiz-engine__about-restart').click();
    if (!firstAnswerEntry) {
      await landing.waitFor();
      await landing.locator('.quiz-engine__primary').click();
    }
    await page.locator('[data-question-id]').waitFor();
    const noFillRequests = preloadsStart ? 4 : 3;
    assert.equal(await page.evaluate(() => window.adCalls.length), expectedRewards + (firstAnswerEntry ? 0 : noFillRequests), 'landing uses its preload plus bounded click retries');
    for (const id of manifest.structure.stages[0].questionIds) {
      const question = page.locator(`[data-question-id="${id}"]`);
      await question.waitFor();
      if (fast) await page.clock.runFor(50);
      if (manifest.structure.questions[id].study) await question.getByRole('button', { name: copy.stages[manifest.structure.stages[0].id].questions[id].study.continueLabel, exact: true }).click();
      await question.locator('.quiz-engine__answer').first().click();
      if (fast) await page.clock.runFor(firstAnswerEntry && id === manifest.structure.stages[0].questionIds[0] ? 1800 : 700);
      if (displayAds) await question.locator('.quiz-engine__next-question button').click();
      await question.waitFor({ state: 'detached' });
      if (id === manifest.structure.stages[0].questionIds[0]) {
        assert.equal(await page.evaluate(() => window.adCalls.length), expectedRewards + noFillRequests, 'bounded unavailable-ad retry still continues the quiz');
      }
    }
    await page.locator('.quiz-engine__checkpoint').waitFor();
    if (hardRefreshCheckpoints) {
      expectedRewards = 0;
      assert.equal(await page.evaluate(() => window.adCalls.length), 0, 'no-fill progress also resumes without an ad on checkpoint arrival');
      await page.evaluate(() => { window.noAdFill = true; });
    } else expectedRewards += noFillRequests;
    await page.locator('.quiz-engine__checkpoint .quiz-engine__primary').click();
    if (manifest.structure.stages.length === 1) await page.locator('.quiz-engine__results').waitFor();
    else await page.locator(`[data-question-id="${manifest.structure.stages[1].questionIds[0]}"]`).waitFor();
    assert.equal(await page.evaluate(() => window.adCalls.length), expectedRewards + 3, 'unavailable checkpoint ads do not strand the user');
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(`/tmp/${artifactPrefix}-engagement-browser-${width}.json`, JSON.stringify({ width, reducedMotion: reduced, chapters: checkpoints, age, totalCorrect: scored ? totalCorrect : undefined, result: 'PASS' }, null, 2));
  await context.close();
  console.log(`${width}px PASS: ${totalQuestions} questions, ${manifest.structure.stages.length} checkpoint(s), mobile CTA visibility, rewarded flow and no sharing`);
}

try {
  if (manifest.engine.startPrelude) {
    const context = await browser.newContext({javaScriptEnabled: false});
    const page = await context.newPage();
    await page.goto(`${base}/${locale === 'en' ? '' : `${locale}/`}${slug}`);
    assert.equal((await page.locator('.quiz-engine__landing .quiz-engine__primary').innerText()).replace(/[→←]/g, '').trim(), copy.landing.cta, 'the server-rendered CTA is stable before hydration');
    assert.equal(await page.locator('.quiz-engine__landing .quiz-engine__primary').isDisabled(), true, 'hydration temporarily disables the button without changing its label');
    await context.close();
  }
  const results = await Promise.allSettled((process.env.QUIZ_TEST_WIDTHS ?? '320,390,1440').split(',').map(Number).map(width => run(width).catch(async error => {
    console.error(`${slug} ${width}px: ${error.stack ?? error}`);
    const page = testPages.get(width);
    if (page && !page.isClosed()) await page.screenshot({ path: `/tmp/${artifactPrefix}-engagement-failure-${width}.png`, animations: 'disabled', timeout: 5_000 }).catch(() => {});
    throw error;
  })));
  const failures = results.filter(result => result.status === 'rejected');
  if (failures.length) throw new AggregateError(failures.map(result => result.reason), 'Chapter browser checks failed');
} finally {
  console.log(`${slug}: closing test browser`);
  await browser.close();
  console.log(`${slug}: test browser closed`);
}
