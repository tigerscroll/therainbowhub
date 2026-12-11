import type { Experience, Session } from './types.ts';

export interface SessionStorage { getItem(key: string): string | null; setItem(key: string, value: string): void }
export function storageKey(c: Experience) { return `branching-video:v1:${c.id}:${c.version}:${c.rewards.mode}`; }
export function freshSession(c: Experience): Session {
  return { schema: 1, experienceId: c.id, version: c.version, sessionId: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`, sceneId: c.startScene, position: 0, locale: c.defaultLocale, unlocked: [], adsShown: 0, history: [c.startScene], completed: false, updatedAt: Date.now(), rewardProgress: {}, entryAdGranted: false };
}
export function readSession(c: Experience, storage?: SessionStorage): Session {
  const fresh = freshSession(c);
  try {
    const s = JSON.parse(storage?.getItem(storageKey(c)) || 'null') as Session | null;
    if (!s || s.schema !== 1 || s.experienceId !== c.id || s.version !== c.version || typeof s.sessionId !== 'string') return fresh;
    const requirements = new Map(c.scenes.flatMap(scene => scene.reward ? [[scene.reward.id, scene.reward.requiredAds ?? 1] as const] : []));
    const rewardProgress = Object.fromEntries([...requirements].map(([id, required]) => {
      const count = s.rewardProgress?.[id];
      return [id, Number.isInteger(count) && count >= 0 ? Math.min(required, count) : 0];
    }));
    const unlocked = Array.isArray(s.unlocked) ? [...new Set(s.unlocked.filter(id => typeof id === 'string' && requirements.has(id) && (requirements.get(id) === 1 || rewardProgress[id] >= requirements.get(id)!)))] : [];
    const scene = c.scenes.find(scene => scene.id === s.sceneId);
    const accessible = scene && (!scene.reward || unlocked.includes(scene.reward.id));
    return { ...fresh, sessionId: s.sessionId, unlocked, rewardProgress, entryAdGranted: s.entryAdGranted === true,
      adsShown: Number.isSafeInteger(s.adsShown) && s.adsShown >= 0 ? s.adsShown : (c.rewards.maxAds ?? 0),
      sceneId: accessible ? scene.id : c.startScene,
      position: accessible && Number.isFinite(s.position) && s.position >= 0 ? Math.min(s.position, 86400) : 0,
      locale: c.locales.some(l => l.code === s.locale) ? s.locale : c.defaultLocale,
      history: Array.isArray(s.history) ? s.history.filter(id => c.scenes.some(sc => sc.id === id && (!sc.reward || unlocked.includes(sc.reward.id)))).slice(-100) : [c.startScene],
      completed: !!accessible && scene.ending === true && s.completed === true,
    };
  } catch { return fresh; }
}
export function saveSession(c: Experience, s: Session, storage?: SessionStorage): boolean {
  try { if (!storage) return false; storage.setItem(storageKey(c), JSON.stringify({ ...s, updatedAt: Date.now() })); return true; } catch { return false; }
}
export function isUnlocked(c: Experience, s: Session, sceneId: string): boolean {
  const scene = c.scenes.find(scene => scene.id === sceneId);
  return !!scene && (!scene.reward || (s.unlocked.includes(scene.reward.id) && ((scene.reward.requiredAds ?? 1) === 1 || (s.rewardProgress[scene.reward.id] || 0) >= scene.reward.requiredAds!)));
}
/** Apply one confirmed SDK grant. Call once per distinct ad request, never on close. */
export function grantSceneReward(c: Experience, s: Session, sceneId: string): Session {
  const reward = c.scenes.find(scene => scene.id === sceneId)?.reward;
  if (!reward) throw Error('Scene has no reward requirement');
  const required = reward.requiredAds ?? 1;
  const count = Math.min(required, (s.rewardProgress[reward.id] || 0) + 1);
  return { ...s, rewardProgress: { ...s.rewardProgress, [reward.id]: count }, unlocked: count >= required ? [...new Set([...s.unlocked, reward.id])] : s.unlocked };
}
export function enterScene(c: Experience, s: Session, sceneId: string): Session {
  if (!isUnlocked(c, s, sceneId)) throw Error('Scene is locked');
  return { ...s, sceneId, position: 0, completed: false, history: [...s.history, sceneId].slice(-100) };
}
/** Restarting the story never resets the ad cap or earned rewards. */
export function restartSession(c: Experience, s: Session): Session { return { ...s, sceneId: c.startScene, position: 0, completed: false, history: [c.startScene] }; }
export function reserveAd(c: Experience, s: Session): Session {
  if (c.rewards.maxAds !== null && s.adsShown >= c.rewards.maxAds) throw Error('Rewarded ad limit reached');
  return { ...s, adsShown: s.adsShown + 1 };
}
