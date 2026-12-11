import type { AnalyticsEvent, Experience, Session } from './types.ts';

/** Host apps can subscribe to video:analytics or pass an analytics callback. */
export function analytics(c: Experience, s: Session, name: string, detail: Record<string, unknown> = {}, sink?: (event: AnalyticsEvent) => void) {
  if (!c.analytics?.enabled) return;
  const event: AnalyticsEvent = { name, experienceId: c.id, version: c.version, sessionId: s.sessionId, sceneId: s.sceneId, locale: s.locale, timestamp: new Date().toISOString(), detail };
  try { window.dispatchEvent(new CustomEvent('video:analytics', { detail: event })); } catch { /* Optional host. */ }
  try { sink?.(event); } catch { /* Analytics cannot interrupt playback. */ }
  if (c.analytics.endpoint) {
    const body = JSON.stringify(event);
    try {
      if (navigator.sendBeacon?.(c.analytics.endpoint, new Blob([body], { type: 'application/json' }))) return;
      void fetch(c.analytics.endpoint, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'omit' }).catch(() => {});
    } catch { /* Offline analytics is best effort; no retry storm. */ }
  }
}
