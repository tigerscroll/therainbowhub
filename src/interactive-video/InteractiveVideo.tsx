import { useEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { localize } from './engine/config.ts';
import { analytics } from './engine/analytics.ts';
import { enterScene, grantSceneReward, isUnlocked, readSession, reserveAd, restartSession, saveSession } from './engine/session.ts';
import { DemoRewardedAdapter, GoogleRewardedAdapter, type DemoState } from './engine/rewarded.ts';
import type { AnalyticsEvent, Experience, RewardedAdapter, Scene, Session } from './engine/types.ts';

type Phase = 'welcome' | 'loading' | 'playing' | 'paused' | 'choices' | 'ended' | 'error';
type Props = { config: Experience; initialLocale?: string; adapter?: RewardedAdapter; onAnalytics?: (event: AnalyticsEvent) => void };
function getStorage() { try { return window.localStorage; } catch { return undefined; } }

export function InteractiveVideo({ config: c, initialLocale, adapter: externalAdapter, onAnalytics }: Props) {
  const storage = useMemo(getStorage, []);
  const [session, setSession] = useState(() => { const saved = readSession(c, storage); return { ...saved, locale: c.locales.some(l => l.code === initialLocale) ? initialLocale! : saved.locale }; });
  const current = useRef(session);
  const [phase, setPhase] = useState<Phase>('welcome');
  const [mediaRequested, setMediaRequested] = useState(false);
  const phaseRef = useRef<Phase>('welcome');
  const muted = c.playback.muted;
  const [offer, setOffer] = useState<Scene | null>(null);
  const [entryOffer, setEntryOffer] = useState(false);
  const [busy, setBusy] = useState(false);
  const adBusy = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const [demoState, setDemoState] = useState<DemoState>('idle');
  const [message, setMessage] = useState('');
  const [persistent, setPersistent] = useState(!!storage);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [buffering, setBuffering] = useState(false);
  const [displayId, setDisplayId] = useState(session.sceneId);
  const [previousId, setPreviousId] = useState<string | null>(null);
  const media = useRef(new Map<string, HTMLVideoElement>());
  const modal = useRef<HTMLDivElement>(null);
  const choiceDialog = useRef<HTMLElement>(null);
  const wantPlay = useRef(false);
  const lastSave = useRef(0);
  const finished = useRef(false);
  const quartiles = useRef(new Set<number>());
  const alive = useRef(true);
  const transitionSerial = useRef(0);
  const adapter = useMemo(() => externalAdapter || (c.rewards.mode === 'demo' ? new DemoRewardedAdapter(setDemoState) : new GoogleRewardedAdapter(c.rewards)), [externalAdapter, c]);
  const scene = c.scenes.find(s => s.id === session.sceneId)!;
  const locale = session.locale;
  const t = (text: Parameters<typeof localize>[0]) => localize(text, locale, c.defaultLocale);
  const ui = (key: string) => t(c.ui[key]);
  const format = (key: string, values: Record<string, number>) => Object.entries(values).reduce((text, [name, value]) => text.split(`{${name}}`).join(String(value)), ui(key));
  const report = (name: string, detail: Record<string, unknown> = {}) => analytics(c, current.current, name, detail, onAnalytics);
  const phaseTo = (next: Phase) => { phaseRef.current = next; setPhase(next); };
  const commit = (next: Session) => {
    current.current = next; setSession(next);
    setPersistent(saveSession(c, next, storage));
  };
  const savePosition = () => {
    const video = media.current.get(current.current.sceneId);
    if (video && phaseRef.current !== 'welcome') {
      const sc = c.scenes.find(s => s.id === current.current.sceneId)!;
      const position = Math.max(0, video.currentTime - (sc.video.start || 0));
      commit({ ...current.current, position });
    }
  };

  // Keep a small pool of real video elements; the chosen branch reuses its buffer.
  const pool = useMemo(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const constrained = connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '');
    const max = constrained || c.playback.preload === 'none' ? 0 : c.playback.maxPreloads;
    const targets = [...(scene.choices?.map(ch => ch.target) || []), ...(scene.next ? [scene.next] : [])].slice(0, max);
    return [...new Set([scene.id, ...(previousId ? [previousId] : []), ...targets])].map(id => c.scenes.find(s => s.id === id)!);
  }, [c, scene, previousId]);

  const attemptPlay = (video: HTMLVideoElement) => {
    if (adBusy.current || document.hidden || !wantPlay.current || finished.current) return;
    const id = current.current.sceneId;
    const serial = transitionSerial.current;
    setBuffering(video.readyState < 3);
    void video.play().then(() => {
      if (!alive.current || serial !== transitionSerial.current || id !== current.current.sceneId) return;
      if (adBusy.current || document.hidden || !wantPlay.current) { video.pause(); return; }
      phaseTo('playing'); setBuffering(false);
    }).catch(error => {
      if (!alive.current || serial !== transitionSerial.current) return;
      if (error?.name === 'AbortError') return;
      // iOS and embedded browsers may require a fresh tap after async playback.
      wantPlay.current = false; phaseTo('paused'); setBuffering(false);
      report('playback_blocked', { reason: error?.name || 'unknown' });
    });
  };

  const prepare = (video: HTMLVideoElement, sc: Scene) => {
    if (sc.id !== current.current.sceneId) {
      // Buffer the branch's first frame, including a configured clip offset.
      if (sc.video.start && video.currentTime === 0 && video.duration > sc.video.start) video.currentTime = sc.video.start;
      return;
    }
    const start = sc.video.start || 0;
    const end = Math.min(sc.video.end || Infinity, video.duration || Infinity);
    if (end <= start) { wantPlay.current = false; phaseTo('error'); return; }
    const target = Math.min(start + current.current.position, Number.isFinite(end) ? end - .04 : start + current.current.position);
    if (Math.abs(video.currentTime - target) > .15) video.currentTime = target;
    if (video.readyState >= 2 && !video.seeking) reveal(sc.id);
    if (wantPlay.current) attemptPlay(video);
  };
  const reveal = (id: string) => {
    if (id !== current.current.sceneId) return;
    setDisplayId(id);
    // Release the outgoing decoder only after the incoming frame is ready.
    setPreviousId(null);
  };
  const navigate = (id: string) => {
    if (adBusy.current) return;
    const old = current.current.sceneId;
    media.current.get(old)?.pause();
    transitionSerial.current++; finished.current = false; quartiles.current.clear();
    setPreviousId(old); setMessage('');
    wantPlay.current = true; phaseTo('loading');
    const next = enterScene(c, current.current, id); commit(next);
    report('scene_enter', { from: old, target: id });
    // Call play in the same user gesture when a preloaded element exists.
    const video = media.current.get(id);
    if (video?.readyState) prepare(video, c.scenes.find(s => s.id === id)!);
  };
  const finishScene = () => {
    if (finished.current || adBusy.current) return;
    finished.current = true; wantPlay.current = false;
    transitionSerial.current++; // Invalidate any play promises still pending at the end.
    setBuffering(false);
    media.current.get(scene.id)?.pause(); savePosition();
    report('scene_complete');
    if (scene.ending) {
      commit({ ...current.current, completed: true }); phaseTo('ended'); report('experience_complete', { path: current.current.history });
    } else if (scene.next) navigate(scene.next);
    else { phaseTo('choices'); report('choices_presented'); }
  };
  const tick = (video: HTMLVideoElement, sc: Scene) => {
    if (sc.id !== current.current.sceneId || adBusy.current || phaseRef.current === 'welcome') return;
    const elapsed = Math.max(0, video.currentTime - (sc.video.start || 0));
    const length = Math.min(sc.video.end || video.duration, video.duration) - (sc.video.start || 0);
    const q = Math.floor(elapsed / length * 4) * 25;
    if (q > 0 && q < 100 && !quartiles.current.has(q)) { quartiles.current.add(q); report('video_progress', { percent: q }); }
    if (Date.now() - lastSave.current > 1000) { lastSave.current = Date.now(); savePosition(); }
    if (video.currentTime >= Math.min(sc.video.end || Infinity, video.duration) - .04 || (sc.choiceAt !== undefined && elapsed >= sc.choiceAt)) finishScene();
  };
  const start = () => {
    if (adBusy.current) return;
    // Keep the first paint free of MP4 downloads. Buffer during the opted-in ads.
    setMediaRequested(true);
    const opening = media.current.get(current.current.sceneId);
    if (opening && !opening.getAttribute('src')) {
      opening.src = c.scenes.find(s => s.id === current.current.sceneId)!.video.src;
      opening.preload = c.playback.preload;
      opening.load();
    }
    const sc = c.scenes.find(s => s.id === current.current.sceneId)!;
    if (c.rewards.entryAd && !current.current.entryAdGranted) {
      const target = c.scenes.find(s => s.id === current.current.sceneId)!;
      setOffer(target); setEntryOffer(true); setMessage(''); void optIn(target, true); return;
    }
    if (!isUnlocked(c, current.current, sc.id)) {
      setOffer(sc); setEntryOffer(false); setMessage(''); void optIn(sc, false); return;
    }
    setMessage(''); finished.current = false;
    if (current.current.completed) { restart(); return; }
    const video = media.current.get(sc.id);
    const max = sc.video.end ? sc.video.end - (sc.video.start || 0) : video?.duration;
    if (max && current.current.position >= max - .35 && sc.choices?.length) { phaseTo('choices'); return; }
    wantPlay.current = true; phaseTo('loading');
    report('experience_start', { resumed: current.current.history.length > 1 || current.current.position > 0 });
    if (video) { if (video.readyState) prepare(video, sc); else { video.load(); attemptPlay(video); } }
  };
  const choose = (id: string) => {
    if (adBusy.current) return;
    const target = c.scenes.find(sc => sc.id === id)!;
    report('choice_selected', { target: id, rewarded: !!target.reward });
    if (isUnlocked(c, current.current, id)) navigate(id);
    else { wantPlay.current = false; media.current.get(scene.id)?.pause(); setOffer(target); setEntryOffer(false); setMessage(''); }
  };
  const optIn = async (target = offer, isEntry = entryOffer) => {
    if (!target || adBusy.current || c.rewards.mode === 'disabled') return;
    setMessage('');
    adBusy.current = true; setBusy(true); wantPlay.current = false;
    media.current.forEach(v => v.pause());
    const controller = new AbortController(); abort.current = controller;
    let reserved = false; let displayed = false; let gotClose = false; let gotGrant = false;
    report('ad_opt_in', { target: target.id, mode: c.rewards.mode, entry: isEntry });
    const run = async () => {
      try {
        const result = await adapter.request({
          signal: controller.signal,
          beforeDisplay: () => {
            const latest = readSession(c, storage);
            const rewardProgress = { ...current.current.rewardProgress };
            for (const [id, count] of Object.entries(latest.rewardProgress)) rewardProgress[id] = Math.max(rewardProgress[id] || 0, count);
            const merged = { ...current.current, adsShown: Math.max(current.current.adsShown, latest.adsShown), unlocked: [...new Set([...current.current.unlocked, ...latest.unlocked])], rewardProgress, entryAdGranted: current.current.entryAdGranted || latest.entryAdGranted };
            try { commit(reserveAd(c, merged)); reserved = true; return true; }
            catch { setMessage('adLimit'); return false; }
          },
          onEvent: event => {
            if (!alive.current || controller.signal.aborted) return;
            report(`ad_${event}`, { target: target.id, mode: c.rewards.mode });
            if (event === 'displayed') displayed = true;
            if (event === 'rewardedSlotGranted' && !gotGrant) {
              gotGrant = true;
              commit(isEntry ? { ...current.current, entryAdGranted: true } : grantSceneReward(c, current.current, target.id));
            }
            if (event === 'rewardedSlotClosed') gotClose = true;
            if (event === 'stalled') setMessage('adStalled');
          },
        });
        if (!alive.current || controller.signal.aborted) return;
        if (reserved && !displayed) commit({ ...current.current, adsShown: Math.max(0, current.current.adsShown - 1) });
        adBusy.current = false; setBusy(false);
        // The result alone is insufficient: both SDK events must be observed.
        if (result === 'granted' && gotGrant && gotClose) {
          if (isEntry) { setOffer(null); setEntryOffer(false); start(); }
          else if (isUnlocked(c, current.current, target.id)) { setOffer(null); navigate(target.id); }
          else setMessage(''); // Another OK press is required for the next ad.
        } else setMessage(result === 'closed' ? 'adClosed' : 'adUnavailable');
      } catch {
        if (alive.current) { adBusy.current = false; setBusy(false); setMessage('adUnavailable'); report('ad_error'); }
      }
    };
    // Coordinate opted-in ads across tabs where Web Locks is available.
    if (navigator.locks?.request) {
      await navigator.locks.request(`video-reward:${c.id}`, { ifAvailable: true }, async lock => {
        if (lock) await run();
        else { adBusy.current = false; setBusy(false); setMessage('adUnavailable'); }
      });
    } else await run();
  };

  const restart = () => {
    if (adBusy.current) return;
    const next = restartSession(c, current.current); commit(next); report('experience_restart'); navigate(c.startScene);
  };

  useEffect(() => {
    const video = media.current.get(scene.id);
    if (video?.readyState) prepare(video, scene);
    media.current.forEach((v, id) => { if (id !== scene.id) v.pause(); });
    // Only scene changes should seek a buffered element.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.id]);
  useEffect(() => { media.current.forEach((v, id) => { v.muted = id === scene.id ? muted : true; }); }, [muted, scene.id]);
  useEffect(() => {
    const video = media.current.get(scene.id);
    if (video) Array.from(video.textTracks).forEach(track => { track.mode = track.language === locale ? 'showing' : 'disabled'; });
  }, [locale, scene.id]);
  useEffect(() => {
    alive.current = true;
    const hidden = () => {
      if (!document.hidden) return;
      savePosition(); media.current.forEach(v => v.pause()); wantPlay.current = false;
      if (['playing', 'loading'].includes(phaseRef.current)) phaseTo('paused');
    };
    const online = () => setOffline(!navigator.onLine);
    const pagehide = () => savePosition();
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('online', online); window.addEventListener('offline', online); window.addEventListener('pagehide', pagehide);
    return () => {
      savePosition(); alive.current = false; abort.current?.abort(); adapter.dispose(); media.current.forEach(v => v.pause());
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('online', online); window.removeEventListener('offline', online); window.removeEventListener('pagehide', pagehide);
    };
    // Lifetime-scoped listeners read mutable refs, not captured playback state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adapter]);
  const modalOpen = !!offer;
  useEffect(() => {
    if (phase === 'choices' && !modalOpen) choiceDialog.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, [phase, modalOpen]);
  useEffect(() => {
    if (!modalOpen) return;
    const before = document.activeElement as HTMLElement | null;
    modal.current?.querySelector<HTMLElement>('button, select')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = Array.from(modal.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], select') || []);
      if (!items.length) return;
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); before?.focus(); };
  }, [modalOpen, busy, demoState]);

  const limitReached = c.rewards.maxAds !== null && session.adsShown >= c.rewards.maxAds;
  const showChoices = phase === 'choices';
  const requiredAds = entryOffer ? 1 : (offer?.reward?.requiredAds ?? 1);
  const completedAds = entryOffer ? Number(session.entryAdGranted) : (offer?.reward ? session.rewardProgress[offer.reward.id] || 0 : 0);
  const remainingAds = Math.max(0, requiredAds - completedAds);
  const openingGate = !entryOffer && offer?.id === c.startScene && !!offer.reward;
  const offerTitle = openingGate && completedAds > 0
    ? format(remainingAds === 1 ? 'adRemaining' : 'adsRemaining', { remaining: remainingAds })
    : t(offer?.reward?.prompt) || ui('adTitle');
  const openingLocked = !isUnlocked(c, session, c.startScene);
  const openingAds = c.scenes.find(s => s.id === c.startScene)?.reward?.requiredAds ?? 1;
  const displayedScene = c.scenes.find(s => s.id === displayId) || scene;
  const badge = <span className="mode-badge"><span className="badge-orbit" />{ui('demo')}</span>;
  return <div className="experience" lang={locale} dir={c.locales.find(l => l.code === locale)?.direction || 'ltr'} data-phase={phase} data-scene={scene.id}>
    <div className="video-stage" aria-hidden="true">
      {displayedScene.video.poster && <img className="scene-poster" src={displayedScene.video.poster} alt="" fetchPriority="high" style={{ objectFit: displayedScene.video.fit || 'cover', objectPosition: `${displayedScene.video.focalPoint ?? 50}% center`, '--desktop-fit': displayedScene.video.desktopFit || displayedScene.video.fit || 'cover' } as CSSProperties} />}
      {pool.map(sc => <video key={sc.id} ref={el => { if (el) media.current.set(sc.id, el); else media.current.delete(sc.id); }}
        className={`scene-video ${displayId === sc.id ? 'visible' : ''}`} data-video-scene={sc.id}
        playsInline loop={false} disablePictureInPicture preload={mediaRequested ? c.playback.preload : 'none'} muted={sc.id !== scene.id || muted}
        poster={sc.video.poster} src={mediaRequested ? sc.video.src : undefined} style={{ objectFit: sc.video.fit || 'cover', objectPosition: `${sc.video.focalPoint ?? 50}% center`, '--desktop-fit': sc.video.desktopFit || sc.video.fit || 'cover' } as CSSProperties} tabIndex={-1}
        onLoadedMetadata={e => prepare(e.currentTarget, sc)}
        onLoadedData={e => { if (sc.id === current.current.sceneId && !e.currentTarget.seeking) reveal(sc.id); }}
        onSeeked={() => reveal(sc.id)} onTimeUpdate={e => tick(e.currentTarget, sc)}
        onEnded={() => { if (sc.id === current.current.sceneId && phaseRef.current !== 'welcome') finishScene(); }}
        onPlay={e => { if (sc.id !== current.current.sceneId || !wantPlay.current || finished.current || adBusy.current) e.currentTarget.pause(); }}
        onWaiting={() => { if (sc.id === current.current.sceneId && wantPlay.current) setBuffering(true); }}
        onPlaying={() => { if (sc.id === current.current.sceneId) setBuffering(false); }}
        onError={() => { if (sc.id === current.current.sceneId) { phaseTo('error'); wantPlay.current = false; report('video_error'); } }}>
        {sc.video.captions?.map(track => <track key={track.language} kind="captions" src={track.src} srcLang={track.language} label={track.label} />)}
      </video>)}
      <div className={`cinematic-shade ${phase === 'welcome' ? 'welcome-shade' : ''}`} />
    </div>
    <div className="interface" inert={modalOpen}>
      {phase === 'welcome' && <main className="landing-screen">
        <button className="landing-play" aria-label={ui('play')} onClick={start}><Icon name="play" /></button>
        {((c.rewards.entryAd && !session.entryAdGranted) || openingLocked) && <p className="entry-ad-notice">{ui('entryNotice')}{openingLocked && <span className="entry-ad-count">{format('adsRequired', { required: openingAds })}</span>}</p>}
      </main>}
      {['playing', 'paused', 'loading'].includes(phase) && <>
        {phase === 'paused' && <button className="landing-play resume-play" aria-label={ui('play')} onClick={start}><Icon name="play" /></button>}
        {(phase === 'loading' || buffering) && <div className="buffering" role="status"><span className="spinner" /><span className="sr-only">{ui('loading')}</span></div>}
      </>}
      {showChoices && <div className="choice-popup-scrim"><main className="choice-content choice-popup" role="dialog" aria-modal={!modalOpen} aria-labelledby="choice-title" ref={choiceDialog}>
        <h2 id="choice-title">{ui('choose')}</h2>
        <div className="choice-grid">{scene.choices?.map(choice => {
          const target = c.scenes.find(s => s.id === choice.target)!; const locked = !isUnlocked(c, session, target.id);
          return <button key={choice.id} aria-label={t(choice.label)} className={`choice-card ${locked ? 'bonus-card' : ''} ${(target.reward?.requiredAds ?? 1) > 1 ? 'sequence-choice' : ''}`} onClick={() => choose(target.id)}>
            <span>{t(choice.label)}</span>{locked && <span className="choice-reward-label"><Icon name="lock" />{ui('bonus')}</span>}
          </button>;
        })}</div>
      </main></div>}
      {phase === 'ended' && <main className="ending-content"><button className="primary-button" onClick={restart}><Icon name="replay" />{ui('restart')}</button></main>}
      {phase === 'error' && <main className="error-content" role="alert"><Icon name="sun" /><h2>{ui('videoError')}</h2><button className="primary-button" onClick={() => { const video = media.current.get(scene.id); if (video) { video.load(); start(); } }}>{ui('retry')}</button></main>}
      {(offline || !persistent) && <div className="connection-note" role="status">{ui(offline ? 'offline' : 'storageUnavailable')}</div>}
    </div>
    {modalOpen && <div className="modal-scrim"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={modal}>
      {offer && <>
        {demoState !== 'idle' ? <><span className="modal-symbol"><Icon name="sparkle" /></span><span className="eyebrow">{ui('demo')}</span><h2 id="modal-title">{entryOffer || openingGate ? ui('adLoading') : ui('demoTitle')}</h2><p role="status">{ui(demoState === 'granted' ? 'demoGranted' : 'demoBody')}</p><div className="modal-actions"><button className="primary-button" onClick={() => { const demo = adapter as DemoRewardedAdapter; demo.grant(); demo.close(); }}>{ui('demoSkip')}</button>{demoState === 'showing' && <button className="primary-button" onClick={() => (adapter as DemoRewardedAdapter).grant()}>{ui('demoGrant')}</button>}<button className="secondary-button" onClick={() => (adapter as DemoRewardedAdapter).close()}>{ui('demoClose')}</button>{demoState === 'showing' && <button className="text-button" onClick={() => (adapter as DemoRewardedAdapter).fail()}>{ui('demoFail')}</button>}</div></>
        : <><h2 id="modal-title">{busy || entryOffer ? ui('adLoading') : offerTitle}</h2>
          {busy && <div className="quick-ad-loading" role="status" aria-label={ui('adLoading')}><span className="spinner" /></div>}
          {!busy && !entryOffer && <p>{t(offer.reward?.description)}</p>}
          {requiredAds > 1 && <p className="reward-progress" role="status">{format('adProgress', { completed: completedAds, required: requiredAds })}</p>}
          {c.rewards.mode === 'demo' && badge}
          {!busy && <div className="modal-actions"><button className="primary-button" disabled={limitReached || c.rewards.mode === 'disabled'} onClick={() => void optIn()}>{ui(entryOffer ? 'retry' : 'ok')}</button>
          {!busy && requiredAds > 1 && <span className="ad-sequence-number">{format('adNumber', { current: Math.min(requiredAds, completedAds + 1), required: requiredAds })}</span>}
          </div>}
        </>}
        {(message || limitReached) && <p className="ad-status" role="status">{ui(limitReached && !busy ? 'adLimit' : message)}</p>}
      </>}
    </div></div>}
  </div>;
}

export function Icon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    play: <path d="m9 5 11 7-11 7z" />,
    pause: <><path d="M8 5v14M16 5v14" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" /></>,
    sparkle: <path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z" />,
    globe: <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></>,
    path: <><circle cx="6" cy="5" r="2" /><circle cx="18" cy="19" r="2" /><path d="M6 7v5a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4V3M14 7l4-4 4 4" /></>,
    sound: <><path d="M4 9h4l5-4v14l-5-4H4zM17 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" /></>,
    muted: <><path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6-5 6" /></>,
    expand: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />,
    lock: <><rect x="6" y="10" width="12" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    replay: <><path d="M4 10a8 8 0 1 1 0 5M4 3v7h7" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-10v.01" /></>,
  };
  return <svg width="24" height="24" viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.sun}</svg>;
}
