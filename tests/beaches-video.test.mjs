import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { hasUtmParameter } from '../src/interactive-video/engine/access.mjs';
import { buildBeachesVideo } from '../scripts/build-beaches-video.mjs';
import { freshSession, reserveAd, grantSceneReward, isUnlocked, readSession, saveSession } from '../src/interactive-video/engine/session.ts';

test('beaches publishes one video on the main domain and preserves unrelated pages', async () => {
  const output = await mkdtemp(path.join(tmpdir(), 'beaches-production-'));
  try {
    await mkdir(path.join(output, 'fr'), { recursive: true });
    await writeFile(path.join(output, 'beaches.html'), 'previous English beach article');
    await writeFile(path.join(output, 'fr/beaches.html'), 'existing French beach article');
    await writeFile(path.join(output, 'index.html'), 'existing home page');
    const result = await buildBeachesVideo(output);
    assert.equal((result.html.match(/id="assertive-yield"/g) || []).length, 1);
    assert.equal((result.html.match(/id="publisher-gpt"/g) || []).length, 1);
    assert.ok(result.html.includes('https://securepubads.g.doubleclick.net/tag/js/gpt.js'));
    assert.ok(result.html.includes('https://j24iGSTy4hDgBLfJR.ay.delivery/manager/j24iGSTy4hDgBLfJR'));
    assert.ok(result.html.includes('https://therainbowhub.com/beaches'));
    assert.equal(result.config.rewards.mode, 'google');
    assert.equal(result.config.rewards.integration, 'managed');
    assert.equal(result.config.rewards.maxAds, null, 'failed or dismissed ads cannot exhaust an attempt limit');
    assert.equal(result.config.scenes.length, 1);
    assert.equal(result.config.scenes[0].reward.requiredAds, 5);
    assert.equal(result.config.ui.adsRemaining.en, '{remaining} more ads to watch the video');
    assert.equal(result.config.ui.entryNotice.en, 'Short ad first, then continue.');
    assert.equal(result.config.ui.adLoading.en, 'Short ad first..');
    assert.ok(result.media.startsWith('/assets/beaches-video/media/'));
    assert.ok(result.poster.startsWith('/assets/beaches-video/media/'));
    assert.equal(result.config.scenes[0].video.poster, result.poster);
    assert.ok(result.html.includes(`"as":"image","href":"${result.poster}","fetchpriority":"high"`));
    assert.ok(result.html.includes('id="beaches-entry-play"'), 'play control exists before JavaScript');
    assert.ok(result.html.includes(`<img class="scene-poster" src="${result.poster}"`), 'poster exists in initial HTML');
    assert.ok(result.html.includes('"rel":"modulepreload"'));
    assert.ok(result.html.includes('<template id="beaches-player-shell">'), 'no player images download on ordinary visits');
    assert.ok(result.html.includes("html[data-beaches-player] body{position:fixed;inset:0;width:100%}"));
    assert.ok(!result.html.includes('<link rel="stylesheet"'), 'player CSS is inline to avoid a blocking request');
    assert.ok(!result.html.includes('fonts.googleapis.com'), 'no render-blocking font import');
    const embedded = JSON.parse(result.html.match(/id="beaches-experience" type="application\/json">(.*?)<\/script>/s)[1]);
    assert.equal(embedded.scenes[0].video.poster, result.poster);
    assert.equal(embedded.rewards.mode, 'google');
    assert.equal(embedded.rewards.maxAds, null);
    assert.ok(result.html.includes('id="publisher-gpt" async fetchpriority="low"'));
    assert.ok(result.html.includes('<title>Everything You Need To Know About Perfect Beaches</title>'));
    assert.ok(result.html.includes('<h1 id="beach-guide-title">Everything You Need To Know About Perfect Beaches</h1>'));
    assert.ok(result.html.includes('Adults-only beach holidays and resort access'));
    assert.ok(result.html.includes('<article id="beach-guide"'));
    assert.ok(result.html.includes('type="application/ld+json"'));
    const schema = JSON.parse(result.html.match(/id="beach-article-schema" type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.equal(schema.headline, result.config.title.en);
    assert.deepEqual(await readFile(path.join(output, result.poster)), await readFile('public/beaches-video/media/beach-opening.webp'));
    assert.equal(await readFile(path.join(output, 'fr/beaches.html'), 'utf8'), 'existing French beach article');
    assert.equal(await readFile(path.join(output, 'index.html'), 'utf8'), 'existing home page');
    assert.deepEqual(await readFile(path.join(output, result.media)), await readFile('public/beaches-video/media/beach-opening.mp4'));
    assert.equal(await readFile(path.join(output, 'beaches.html'), 'utf8'), result.html);
  } finally { await rm(output, { recursive: true, force: true }); }
});

test('ad attempts remain unlimited while five earned rewards still gate playback', async () => {
  const config = JSON.parse(await readFile('public/beaches-video/experience.json', 'utf8'));
  let session = freshSession(config);
  for (let attempt = 0; attempt < 12; attempt++) session = reserveAd(config, session);
  assert.equal(session.adsShown, 12);
  assert.equal(isUnlocked(config, session, config.startScene), false);
  for (let reward = 1; reward <= 5; reward++) {
    session = grantSceneReward(config, session, config.startScene);
    assert.equal(isUnlocked(config, session, config.startScene), reward === 5);
  }
});

test('only UTM parameter names enable the video player', () => {
  for (const search of ['?utm', '?utm=', '?utm_source=facebook', '?utm_campaign=beach&utm_medium=social', '?UTM_Source=test', '?%75tm=test']) {
    assert.equal(hasUtmParameter(search), true, search);
  }
  for (const search of ['', '?fbclid=test', '?ref=utm', '?not_utm=yes', '?utmish=yes', '?return=https%3A%2F%2Fexample.com%3Futm_source%3Dfb']) {
    assert.equal(hasUtmParameter(search), false, search);
  }
});

test('moving from three to five rewards preserves earned credits and requires two more', async () => {
  const config = JSON.parse(await readFile('public/beaches-video/experience.json', 'utf8'));
  const oldConfig = structuredClone(config);
  oldConfig.scenes[0].reward.requiredAds = 3;
  const data = new Map();
  const storage = { getItem: key => data.get(key) || null, setItem: (key, value) => data.set(key, value) };
  let previous = freshSession(oldConfig);
  for (let i = 0; i < 3; i++) previous = grantSceneReward(oldConfig, previous, oldConfig.startScene);
  assert.equal(isUnlocked(oldConfig, previous, oldConfig.startScene), true);
  saveSession(oldConfig, previous, storage);
  let resumed = readSession(config, storage);
  const rewardId = config.scenes[0].reward.id;
  assert.equal(resumed.rewardProgress[rewardId], 3);
  assert.equal(isUnlocked(config, resumed, config.startScene), false);
  resumed = grantSceneReward(config, resumed, config.startScene);
  assert.equal(isUnlocked(config, resumed, config.startScene), false);
  resumed = grantSceneReward(config, resumed, config.startScene);
  assert.equal(isUnlocked(config, resumed, config.startScene), true);
});
