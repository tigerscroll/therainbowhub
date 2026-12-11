import type { AdRequest, AdResult, Experience, RewardedAdapter } from './types.ts';

type Slot = { addService(service: Service): unknown };
type Event = { slot: Slot; isEmpty?: boolean; makeRewardedVisible?: () => boolean };
type Service = {
  addEventListener(name: string, listener: (event: Event) => void): void;
  removeEventListener(name: string, listener: (event: Event) => void): void;
  isInitialLoadDisabled?: () => boolean;
  refresh?: (slots: Slot[]) => void;
};
type Tag = {
  cmd: { push(command: () => void): unknown }; pubadsReady?: boolean;
  enums?: { OutOfPageFormat?: { REWARDED?: unknown } };
  pubads?: () => Service; defineOutOfPageSlot?: (path: string, format: unknown) => Slot | null;
  display?: (slot: Slot) => void; destroySlots?: (slots: Slot[]) => unknown;
  enableServices?: () => void; getConfig?: (key: string) => { disableInitialLoad?: boolean };
};
function tagWindow() { return window as unknown as { googletag?: Tag }; }

function script(src: string, id: string) {
  if (document.getElementById(id) || Array.from(document.scripts).some(s => s.src === src)) return;
  const node = document.createElement('script'); node.id = id; node.src = src; node.async = true;
  document.head.appendChild(node);
}

/**
 * Port of quiz-next-app/components/quiz/rewardedAds.ts slot setup and its
 * gptStartup.mjs PubAds-readiness barrier. Keeps AY page configuration intact,
 * supports disableInitialLoad, and never requests a second ad automatically.
 */
export class GoogleRewardedAdapter implements RewardedAdapter {
  private cancel?: () => void;
  private config: Experience['rewards'];
  constructor(config: Experience['rewards']) { this.config = config; }

  request(request: AdRequest): Promise<AdResult> {
    if (this.cancel || request.signal.aborted) return Promise.resolve('unavailable');
    return new Promise(resolve => {
      let slot: Slot | null = null;
      let service: Service | undefined;
      let done = false; let showing = false; let granted = false; let closed = false; let ready = false;
      let timer: ReturnType<typeof setTimeout>;
      let poll: ReturnType<typeof setTimeout> | undefined;
      let grace: ReturnType<typeof setTimeout> | undefined;
      const listeners: [string, (event: Event) => void][] = [];
      const report = (event: Parameters<AdRequest['onEvent']>[0]) => { try { request.onEvent(event); } catch { /* Host hooks are isolated. */ } };
      const finish = (result: AdResult) => {
        if (done) return; done = true;
        clearTimeout(timer); clearTimeout(poll); clearTimeout(grace);
        request.signal.removeEventListener('abort', abort);
        for (const [name, handler] of listeners) service?.removeEventListener(name, handler);
        if (slot) { try { tagWindow().googletag?.destroySlots?.([slot]); } catch { /* Best effort. */ } }
        this.cancel = undefined; resolve(result);
      };
      const unavailable = () => { report('unavailable'); finish('unavailable'); };
      const abort = () => finish('closed');
      this.cancel = abort;
      request.signal.addEventListener('abort', abort, { once: true });
      report('requested');
      timer = setTimeout(unavailable, this.config.loadTimeoutMs);
      const tag: Tag = tagWindow().googletag = tagWindow().googletag || { cmd: [] };
      if (this.config.integration === 'standalone') {
        if (this.config.managerUrl) script(this.config.managerUrl, 'video-ad-manager');
        script('https://securepubads.g.doubleclick.net/tag/js/gpt.js', 'video-gpt');
      }
      tag.cmd.push(() => {
        const setup = () => {
          if (done) return;
          // AY owns service activation; an API-ready tag is insufficient.
          if ((this.config.integration === 'managed' || this.config.managerUrl) && !tag.pubadsReady) {
            poll = setTimeout(setup, 40); return;
          }
          try {
            const format = tag.enums?.OutOfPageFormat?.REWARDED;
            if (format === undefined || !tag.defineOutOfPageSlot || !tag.pubads || !tag.display) return unavailable();
            slot = tag.defineOutOfPageSlot(this.config.adUnitPath, format);
            if (!slot) return unavailable(); // Unsupported devices remain on the free path.
            service = tag.pubads(); slot.addService(service);
            const listen = (name: string, handler: (event: Event) => void) => {
              const filtered = (event: Event) => {
                if (!done && event.slot === slot) { try { handler(event); } catch { unavailable(); } }
              };
              listeners.push([name, filtered]); service!.addEventListener(name, filtered);
            };
            listen('rewardedSlotReady', event => {
              if (ready || !event.makeRewardedVisible) return;
              ready = true; report('rewardedSlotReady');
              if (!request.beforeDisplay()) return unavailable();
              // Arm before display: GPT may dispatch lifecycle events synchronously.
              showing = true;
              if (event.makeRewardedVisible() !== true) { showing = false; return unavailable(); }
              report('displayed');
              clearTimeout(timer);
              // Never treat a timer as an SDK close or resume behind a visible ad.
              if (!done) timer = setTimeout(() => report('stalled'), 120000);
            });
            listen('rewardedSlotGranted', () => {
              if (!showing || granted) return;
              granted = true; report('rewardedSlotGranted');
              if (closed) finish('granted');
            });
            listen('rewardedSlotClosed', () => {
              if (!showing || closed) return;
              closed = true; report('rewardedSlotClosed');
              if (granted) finish('granted');
              // Accommodate a final SDK grant delivered just after close.
              else grace = setTimeout(() => finish(granted ? 'granted' : 'closed'), 300);
            });
            listen('slotRenderEnded', event => { if (!showing && event.isEmpty) unavailable(); });
            if (this.config.integration === 'standalone' && !this.config.managerUrl && !tag.pubadsReady) tag.enableServices?.();
            const manual = tag.getConfig?.('disableInitialLoad')?.disableInitialLoad ?? service.isInitialLoadDisabled?.();
            tag.display(slot);
            if (!done && manual && !ready) {
              if (!service.refresh) return unavailable();
              service.refresh([slot]);
            }
          } catch { unavailable(); }
        };
        setup();
      });
    });
  }
  dispose() { this.cancel?.(); }
}

export type DemoState = 'idle' | 'showing' | 'granted';
/** Test-only SDK surrogate. No timer grants a reward, and no real inventory loads. */
export class DemoRewardedAdapter implements RewardedAdapter {
  private pending?: { request: AdRequest; resolve: (result: AdResult) => void; granted: boolean; cleanup: () => void };
  private onState: (state: DemoState) => void;
  constructor(onState: (state: DemoState) => void) { this.onState = onState; }
  request(request: AdRequest): Promise<AdResult> {
    if (this.pending || request.signal.aborted) return Promise.resolve('unavailable');
    request.onEvent('requested'); request.onEvent('rewardedSlotReady');
    if (!request.beforeDisplay()) return Promise.resolve('unavailable');
    return new Promise(resolve => {
      const abort = () => this.finish('closed');
      this.pending = { request, resolve, granted: false, cleanup: () => request.signal.removeEventListener('abort', abort) };
      request.signal.addEventListener('abort', abort, { once: true });
      request.onEvent('displayed'); this.onState('showing');
    });
  }
  grant() {
    if (!this.pending || this.pending.granted) return;
    this.pending.granted = true; this.pending.request.onEvent('rewardedSlotGranted'); this.onState('granted');
  }
  close() {
    if (!this.pending) return;
    this.pending.request.onEvent('rewardedSlotClosed'); this.finish(this.pending.granted ? 'granted' : 'closed');
  }
  fail() { if (this.pending) { this.pending.request.onEvent('unavailable'); this.finish('unavailable'); } }
  private finish(result: AdResult) {
    const pending = this.pending; this.pending = undefined; pending?.cleanup(); this.onState('idle'); pending?.resolve(result);
  }
  dispose() { this.finish('closed'); }
}
