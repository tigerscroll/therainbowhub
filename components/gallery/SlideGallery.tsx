"use client";

import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import intelligenceStyles from "@/components/quiz/IntelligenceExperience.module.css";
import type { GalleryManifest } from "@/lib/galleries";
import { getNurseSlideHref, isNurseRewardCheckpoint, readNurseSlide } from "@/lib/nurseSlides";
import { requestNurseReward } from "./nurseRewardedAd";
import styles from "./SlideGallery.module.css";

export function SlideGallery({ gallery, path, initialSlide }: { gallery: GalleryManifest; path: string; initialSlide: number }) {
  const [slide, setSlide] = useState(initialSlide);
  const [query, setQuery] = useState("");
  const [interactive, setInteractive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [adNotice, setAdNotice] = useState("");
  const [entryDismissed, setEntryDismissed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstSlideButton = useRef<HTMLButtonElement>(null);
  const focusOnChange = useRef(false);
  const adAttempt = useRef<AbortController | null>(null);
  const slideCount = gallery.items.length;
  const cancelReward = useCallback(() => {
    adAttempt.current?.abort();
    adAttempt.current = null;
    setBusy(false);
  }, []);

  useLayoutEffect(() => {
    const syncLocation = () => {
      const url = new URL(window.location.href);
      const current = readNurseSlide(url, path, slideCount);
      if (current === null) return;
      cancelReward();
      setAdNotice("");
      setEntryDismissed(false);
      setQuery(url.search);
      setSlide(current);
      if (url.searchParams.has("story")) {
        window.history.replaceState(null, "", getNurseSlideHref(path, current, url.search));
      }
    };
    syncLocation();
    setInteractive(true);
    window.addEventListener("popstate", syncLocation);
    return () => {
      window.removeEventListener("popstate", syncLocation);
      adAttempt.current?.abort();
      adAttempt.current = null;
    };
  }, [cancelReward, path, slideCount]);

  useLayoutEffect(() => {
    if (!focusOnChange.current) return;
    focusOnChange.current = false;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slide]);

  const item = gallery.items[slide - 1];
  const atEnd = slide === slideCount;
  const nextSlide = atEnd ? 1 : slide + 1;
  const nextImage = gallery.items[slide]?.image?.src;
  const isCheckpoint = gallery.slug === "nurse" && isNurseRewardCheckpoint(slide, slideCount);
  const isFirstImage = isCheckpoint && slide === 1 && Boolean(item.image);
  const showEntry = isFirstImage && !entryDismissed;

  function advance() {
    const search = window.location.search;
    const target = getNurseSlideHref(path, nextSlide, search);
    window.history.pushState(null, "", target);
    setQuery(search);
    setAdNotice("");
    setEntryDismissed(false);
    focusOnChange.current = true;
    setSlide(nextSlide);
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    cancelReward();
    advance();
  }

  async function watchAndContinue() {
    if (!interactive || !isCheckpoint || adAttempt.current) return;
    const controller = new AbortController();
    adAttempt.current = controller;
    setAdNotice("");
    setBusy(true);
    const result = await requestNurseReward(controller.signal).catch(() => "unavailable" as const);
    if (adAttempt.current !== controller || controller.signal.aborted) return;
    adAttempt.current = null;
    setBusy(false);
    if (result === "earned") {
      advance();
      return;
    }
    setAdNotice(result === "occupied" ? "An ad is still open or closing. Please try again in a moment."
      : result === "closed" ? "The ad wasn’t completed. Tap the button to try again."
      : "No ad available right now. Please try again.");
  }

  const arrow = (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14m-7-7 7 7-7 7" />
    </svg>
  );
  const actionLabel = isFirstImage ? "See The Signs" : atEnd ? gallery.gallery.restartLabel : gallery.gallery.nextLabel;
  const nextHref = getNurseSlideHref(path, nextSlide, query);
  const rewardedButton = (
    <button type="button" className={isFirstImage ? `${intelligenceStyles.primary} ${styles.heroNext}` : styles.next}
      ref={isFirstImage ? firstSlideButton : undefined}
      data-nurse-cta={isFirstImage ? "" : undefined}
      data-google-interstitial="false" aria-describedby="nurse-ad-note" aria-busy={busy}
      disabled={!interactive || busy} onClick={watchAndContinue}>
      {isFirstImage ? (
        <>
          {busy ? "Loading…" : actionLabel}
          {!busy && (
            <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 6 6 6-6 6" />
            </svg>
          )}
        </>
      ) : <>{actionLabel}{!atEnd && arrow}</>}
    </button>
  );
  const title = <h1 className={styles.title} ref={heading} tabIndex={-1}>{item.title}</h1>;

  return (
    <>
    <article aria-label={`Slide ${slide} of ${slideCount}`}
      className={isFirstImage ? `${intelligenceStyles.frame} ${styles.gallery} ${styles.firstSlide}` : styles.gallery}
      inert={showEntry && interactive || undefined}
      data-slide-gallery={slide} data-nurse-reward={isCheckpoint ? slide : undefined}>
      {nextImage && <link as="image" fetchPriority="low" href={nextImage} rel="preload" />}
      {!isFirstImage && title}
      {item.image && (
        <div className={isFirstImage ? `${styles.media} ${styles.heroMedia}` : styles.media} data-nurse-media
          data-google-interstitial={isFirstImage ? "false" : undefined}
          onClick={isFirstImage ? watchAndContinue : undefined}>
          <img alt={item.image.alt} className={styles.image} decoding="sync" fetchPriority="high"
            height={item.image.height} src={item.image.src} width={item.image.width} />
        </div>
      )}
      {!isFirstImage && <p className={styles.copy}>{item.paragraphs[0]}</p>}
      {isFirstImage && title}
      {isFirstImage && rewardedButton}
      {isCheckpoint ? (
        <div className={styles.reward}>
          {!isFirstImage && rewardedButton}
          <p id="nurse-ad-note" className={styles.adNote}>Short ad first, then continue.</p>
          {adNotice && <p className={styles.adNote} role="status">{adNotice}</p>}
        </div>
      ) : (
        <a className={styles.next} data-google-interstitial="false" href={nextHref} onClick={navigate}>
          {actionLabel}{!atEnd && arrow}
        </a>
      )}
    </article>
    {showEntry && <NurseEntryOverlay
      interactive={interactive}
      busy={busy}
      notice={adNotice}
      onSeeIt={watchAndContinue}
      onDismiss={() => {
        setAdNotice("");
        setEntryDismissed(true);
        window.requestAnimationFrame(() => firstSlideButton.current?.focus({preventScroll: true}));
      }}
    />}
    </>
  );
}

const nurseIntroMs = 650;

function NurseEntryOverlay({ interactive, busy, notice, onSeeIt, onDismiss }: {
  interactive: boolean;
  busy: boolean;
  notice: string;
  onSeeIt: () => void;
  onDismiss: () => void;
}) {
  const [ready, setReady] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const cardClickable = ready && !busy;

  useLayoutEffect(() => {
    if (!interactive) return;
    title.current?.focus({preventScroll: true});
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReady(true);
      return;
    }
    const timer = window.setTimeout(() => setReady(true), nurseIntroMs);
    return () => window.clearTimeout(timer);
  }, [interactive]);

  useLayoutEffect(() => {
    if (notice && !busy) button.current?.focus({preventScroll: true});
  }, [busy, notice]);

  return (
    <div className={styles.entryOverlay} data-nurse-entry data-interactive={interactive || undefined}
      data-entry-phase={ready ? "ready" : "opening"} data-google-interstitial="false"
      role="dialog" aria-modal="true" aria-labelledby="nurse-entry-title"
      onKeyDown={event => {
        if (event.key === "Escape" && !busy) {
          event.preventDefault();
          onDismiss();
        } else if (event.key === "Tab") {
          event.preventDefault();
          (ready && !busy ? button.current : title.current)?.focus();
        }
      }}>
      <div className={styles.entryCard} data-entry-clickable={cardClickable || undefined}
        onClick={cardClickable ? event => {
          if (!(event.target instanceof Element) || event.target.closest("button")) return;
          if (window.getSelection()?.isCollapsed !== false) onSeeIt();
        } : undefined}>
        <span className={styles.entryIcon} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {ready ? <path d="m5 12 4 4L19 6" /> : <path d="M7 3h7l4 4v14H6V3h1Zm7 0v5h4M9 12h6m-6 4h6" />}
          </svg>
        </span>
        <h2 id="nurse-entry-title" ref={title} tabIndex={-1} aria-live="polite">
          {ready ? "Article Is Ready" : "Loading Article"}
        </h2>
        <div className={styles.entryAction}>
          {ready ? (
            <button ref={button} type="button" className={`${intelligenceStyles.primary} ${styles.entryButton}`}
              disabled={busy} aria-busy={busy} aria-describedby="nurse-entry-note" onClick={onSeeIt}>
              {busy ? "Loading…" : <>See It Now <span aria-hidden="true">→</span></>}
            </button>
          ) : <div className={styles.entryProgress} aria-hidden="true"><span /></div>}
        </div>
        {notice && <p className={styles.entryNotice} role="status">{notice}</p>}
      </div>
      {ready && <p id="nurse-entry-note" className={styles.entryDisclosure}>Short ad first, then continue.</p>}
    </div>
  );
}
