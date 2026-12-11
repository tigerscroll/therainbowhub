import type { Experience, Text } from './types.ts';

function object(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error(`${path} must be an object`);
  return value as Record<string, unknown>;
}
function string(value: unknown, path: string): asserts value is string {
  if (typeof value !== 'string' || !value.trim()) throw Error(`${path} must be a non-empty string`);
}
function number(value: unknown, path: string, min: number, max = Infinity) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw Error(`${path} must be between ${min} and ${max}`);
}
function url(value: unknown, path: string) {
  string(value, path);
  if (!/^(https?:\/\/|\.?\.?\/)/.test(value) || value.startsWith('//')) throw Error(`${path} must be an HTTP(S) or relative URL`);
}

/** Validate every publisher-controlled value before constructing media or ad slots. */
export function parseExperience(raw: unknown): Experience {
  const c = object(raw, 'experience');
  for (const key of ['id', 'version', 'defaultLocale', 'startScene']) string(c[key], key);
  if (!/^[a-z0-9_-]+$/i.test(c.id as string)) throw Error('id must be a safe slug');
  if (!Array.isArray(c.locales) || !c.locales.length) throw Error('locales cannot be empty');
  const locales = c.locales.map((item, i) => {
    const locale = object(item, `locales[${i}]`); string(locale.code, 'locale.code'); string(locale.label, 'locale.label');
    if (locale.direction !== undefined && !['ltr', 'rtl'].includes(String(locale.direction))) throw Error('Invalid locale direction');
    return locale.code;
  });
  if (new Set(locales).size !== locales.length || !locales.includes(c.defaultLocale as string)) throw Error('Invalid default or duplicate locale');
  const text = (value: unknown, path: string) => {
    const t = object(value, path);
    for (const locale of locales) string(t[locale], `${path}.${locale}`);
  };
  for (const key of ['title', 'subtitle', 'category']) text(c[key], key);
  if (c.credit) text(c.credit, 'credit');
  if (c.seo) {
    const seo = object(c.seo, 'seo'); text(seo.description, 'seo.description');
    if (!Array.isArray(seo.sections) || !seo.sections.length) throw Error('seo.sections cannot be empty');
    seo.sections.forEach(item => {
      const section = object(item, 'seo.section'); text(section.heading, 'seo.heading');
      if (!Array.isArray(section.paragraphs) || !section.paragraphs.length) throw Error('seo.paragraphs cannot be empty');
      section.paragraphs.forEach(p => text(p, 'seo.paragraph'));
    });
  }
  const ui = object(c.ui, 'ui');
  for (const key of UI_KEYS) text(ui[key], `ui.${key}`);
  const rewards = object(c.rewards, 'rewards');
  if (rewards.maxAds !== null) {
    number(rewards.maxAds, 'rewards.maxAds', 0, Number.MAX_SAFE_INTEGER);
    if (!Number.isInteger(rewards.maxAds)) throw Error('maxAds must be an integer or null for unlimited');
  }
  if (!['demo', 'google', 'disabled'].includes(String(rewards.mode))) throw Error('Invalid reward mode');
  if (rewards.entryAd !== undefined && typeof rewards.entryAd !== 'boolean') throw Error('Invalid rewards.entryAd');
  if (!['standalone', 'managed'].includes(String(rewards.integration))) throw Error('Invalid GAM integration');
  string(rewards.adUnitPath, 'adUnitPath');
  if (!/^\/\d+\/.+/.test(rewards.adUnitPath)) throw Error('Invalid GAM ad unit path');
  if (rewards.managerUrl) url(rewards.managerUrl, 'managerUrl');
  number(rewards.loadTimeoutMs, 'loadTimeoutMs', 1000, 60000);
  const playback = object(c.playback, 'playback');
  if (!['auto', 'metadata', 'none'].includes(String(playback.preload))) throw Error('Invalid preload');
  number(playback.maxPreloads, 'maxPreloads', 0, 3);
  if (!Number.isInteger(playback.maxPreloads) || typeof playback.muted !== 'boolean') throw Error('Invalid playback settings');
  if (c.analytics) {
    const a = object(c.analytics, 'analytics');
    if (typeof a.enabled !== 'boolean') throw Error('Invalid analytics.enabled');
    if (a.endpoint) url(a.endpoint, 'analytics.endpoint');
  }
  if (!Array.isArray(c.scenes) || !c.scenes.length) throw Error('scenes cannot be empty');
  const ids = new Set<string>();
  c.scenes.forEach((rawScene, i) => {
    const s = object(rawScene, `scenes[${i}]`); string(s.id, 'scene.id');
    if (ids.has(s.id)) throw Error(`Duplicate scene ${s.id}`); ids.add(s.id);
    text(s.title, 'scene.title');
    for (const key of ['description', 'eyebrow']) if (s[key]) text(s[key], key);
    const v = object(s.video, 'scene.video'); url(v.src, 'video.src');
    if (v.poster) url(v.poster, 'video.poster');
    if (v.start !== undefined) number(v.start, 'video.start', 0);
    if (v.end !== undefined) number(v.end, 'video.end', (v.start as number || 0) + .01);
    if (v.focalPoint !== undefined) number(v.focalPoint, 'video.focalPoint', 0, 100);
    if (v.fit && !['cover', 'contain'].includes(String(v.fit))) throw Error('Invalid video.fit');
    if (v.desktopFit && !['cover', 'contain'].includes(String(v.desktopFit))) throw Error('Invalid video.desktopFit');
    if (v.captions !== undefined) {
      if (!Array.isArray(v.captions)) throw Error('captions must be an array');
      v.captions.forEach(item => { const track = object(item, 'caption'); url(track.src, 'caption.src'); string(track.language, 'caption.language'); string(track.label, 'caption.label'); });
    }
    if (s.choiceAt !== undefined) number(s.choiceAt, 'choiceAt', 0);
    if (s.ending !== undefined && typeof s.ending !== 'boolean') throw Error('Invalid ending');
    if (s.choices !== undefined && !Array.isArray(s.choices)) throw Error('choices must be an array');
    if (Array.isArray(s.choices)) {
      const choices = new Set<string>();
      s.choices.forEach(item => { const ch = object(item, 'choice'); string(ch.id, 'choice.id'); string(ch.target, 'choice.target'); text(ch.label, 'choice.label'); if (ch.description) text(ch.description, 'choice.description'); if (choices.has(ch.id)) throw Error('Duplicate choice'); choices.add(ch.id); });
    }
    if (s.next !== undefined) string(s.next, 'scene.next');
    if (s.next && (s.choices as unknown[] | undefined)?.length) throw Error('A scene cannot have both choices and next');
    if (s.ending && (s.next || (s.choices as unknown[] | undefined)?.length)) throw Error('An ending cannot have transitions');
    if (!s.ending && !s.next && !(s.choices as unknown[] | undefined)?.length) throw Error('Non-ending scenes need a transition');
    if (s.reward) {
      const r = object(s.reward, 'reward'); string(r.id, 'reward.id'); text(r.description, 'reward.description');
      if (r.prompt) text(r.prompt, 'reward.prompt');
      if (r.requiredAds !== undefined) {
        number(r.requiredAds, 'reward.requiredAds', 1, 100);
        if (!Number.isInteger(r.requiredAds)) throw Error('reward.requiredAds must be an integer');
      }
    }
  });
  const config = c as unknown as Experience;
  if (!ids.has(config.startScene)) throw Error('Unknown startScene');
  const incoming = new Map<string, string[]>();
  const requirements = new Map<string, number>();
  for (const s of config.scenes) {
    if (s.reward) {
      const required = s.reward.requiredAds ?? 1;
      if (requirements.has(s.reward.id) && requirements.get(s.reward.id) !== required) throw Error('Shared reward IDs must have the same requiredAds');
      requirements.set(s.reward.id, required);
    }
    const targets = [...(s.choices?.map(ch => ch.target) || []), ...(s.next ? [s.next] : [])];
    for (const target of targets) if (!ids.has(target)) throw Error(`Unknown target ${target}`);
    if (s.next && config.scenes.find(x => x.id === s.next)?.reward) throw Error('Rewarded transitions require an explicit choice');
    incoming.set(s.id, targets);
  }
  const reached = new Set<string>();
  const visit = (id: string) => { if (reached.has(id)) return; reached.add(id); incoming.get(id)?.forEach(visit); };
  visit(config.startScene);
  if (reached.size !== ids.size) throw Error('Every scene must be reachable');
  return config;
}

export const UI_KEYS = ['begin','resume','play','pause','soundOn','soundOff','fullscreen','exitFullscreen','choose','free','bonus','watch','cancel','adTitle','adNote','adLoading','adUnavailable','adClosed','adLimit','adStalled','endTitle','restart','chapters','close','language','saved','demo','demoTitle','demoBody','demoGrant','demoClose','demoFail','demoGranted','demoSkip','loading','videoError','retry','progress','captions','storageUnavailable','offline','credits','ok','adProgress','adNumber','entryNotice','adsRequired','adsRemaining','adRemaining'] as const;
export function localize(text: Text | undefined, locale: string, fallback: string): string { return text?.[locale] || text?.[fallback] || ''; }
