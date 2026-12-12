"use client";

import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import type { GalleryManifest } from "@/lib/galleries";
import { intelligenceEntryCopy } from "@/lib/intelligenceGameCopy";
import { getNurseSlideHref, isNurseRewardCheckpoint, nurseEntryProgressKey, nurseEntryRewardTotal, readNurseEntryProgress, readNurseSlide, type NurseEntryProgress } from "@/lib/nurseSlides";
import { ArticleLandingGuide } from "./ArticleLandingGuide";
import { ArticleRewardLanding } from "./ArticleRewardLanding";
import { requestNurseReward } from "./nurseRewardedAd";
import styles from "./SlideGallery.module.css";

export function SlideGallery({ gallery, path, initialSlide }: { gallery: GalleryManifest; path: string; initialSlide: number }) {
  const [slide, setSlide] = useState(initialSlide);
  const [query, setQuery] = useState("");
  const [interactive, setInteractive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [adNotice, setAdNotice] = useState("");
  const [entryCompleted, setEntryCompleted] = useState<NurseEntryProgress>(0);
  const heading = useRef<HTMLHeadingElement>(null);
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
      setQuery(url.search);
      setSlide(current);
      let completed: NurseEntryProgress = 0;
      if (current === 1 && gallery.slug === "nurse") {
        try {
          completed = readNurseEntryProgress(window.sessionStorage.getItem(nurseEntryProgressKey), getNurseSlideHref(path, 1, url.search));
        } catch {
          // The entry can still be completed without session storage.
        }
      }
      setEntryCompleted(completed);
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
  }, [cancelReward, gallery.slug, path, slideCount]);

  useLayoutEffect(() => {
    if (!focusOnChange.current) return;
    focusOnChange.current = false;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slide, entryCompleted]);

  const item = gallery.items[slide - 1];
  const atEnd = slide === slideCount;
  const nextSlide = atEnd ? 1 : slide + 1;
  const nextImage = gallery.items[slide]?.image?.src;
  const isCheckpoint = gallery.slug === "nurse" && isNurseRewardCheckpoint(slide, slideCount);
  const isFirstSlide = isCheckpoint && slide === 1;

  function advance() {
    const search = window.location.search;
    const target = getNurseSlideHref(path, nextSlide, search);
    window.history.pushState(null, "", target);
    setQuery(search);
    setAdNotice("");
    setEntryCompleted(0);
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
      if (isFirstSlide) {
        const entry = getNurseSlideHref(path, 1, query);
        const completed = entryCompleted === 0 ? 1 : entryCompleted === 1 ? 2 : 0;
        try {
          if (completed) window.sessionStorage.setItem(nurseEntryProgressKey, `${completed}:${entry}`);
          else window.sessionStorage.removeItem(nurseEntryProgressKey);
        } catch {
          // Keep counting earned rewards in memory if storage is unavailable.
        }
        if (completed) {
          focusOnChange.current = true;
          setEntryCompleted(completed);
          return;
        }
      }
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
  const actionLabel = atEnd ? gallery.gallery.restartLabel : gallery.gallery.nextLabel;
  const nextHref = getNurseSlideHref(path, nextSlide, query);
  const entryCopy = intelligenceEntryCopy.en;
  const followUp = entryCompleted > 0;
  const remaining = nurseEntryRewardTotal - entryCompleted;

  if (isFirstSlide) return (
    <article aria-label={`Slide ${slide} of ${slideCount}`} data-slide-gallery={slide} data-nurse-reward={slide}>
      {nextImage && <link as="image" fetchPriority="low" href={nextImage} rel="preload" />}
      <section aria-labelledby="nurse-entry-title">
        <ArticleRewardLanding
          headingId="nurse-entry-title" headingRef={heading}
          title={followUp ? (entryCompleted === 1 ? entryCopy.two : entryCopy.one) : "What Nurses See Before Death"}
          intro="Nurses reveal exactly what happens before death." wrapTitle
          cta={followUp ? (entryCompleted === 1 ? entryCopy.watch : entryCopy.final) : "See Signs"}
          entryProgress={followUp ? {completed: entryCompleted, total: nurseEntryRewardTotal, label: `Ads completed: ${entryCompleted} of ${nurseEntryRewardTotal}`} : undefined}
          disclosure={`${remaining} short ${remaining === 1 ? "ad" : "ads"} to open the gallery.`} disclosureId="nurse-entry-note" loadingLabel="Loading…"
          busy={busy} notice={adNotice} campaign resolved={interactive} onStart={watchAndContinue}
        />
      </section>
      <ArticleLandingGuide topic="nurse" />
    </article>
  );

  return (
    <article aria-label={`Slide ${slide} of ${slideCount}`} className={styles.gallery}
      data-slide-gallery={slide} data-nurse-reward={isCheckpoint ? slide : undefined}>
      {nextImage && <link as="image" fetchPriority="low" href={nextImage} rel="preload" />}
      <h1 className={styles.title} ref={heading} tabIndex={-1}>{item.title}</h1>
      {item.image && (
        <div className={styles.media} data-nurse-media>
          <img alt={item.image.alt} className={styles.image} decoding="sync" fetchPriority="high"
            height={item.image.height} src={item.image.src} width={item.image.width} />
        </div>
      )}
      <p className={styles.copy}>{item.paragraphs[0]}</p>
      {isCheckpoint ? (
        <div className={styles.reward}>
          <button type="button" className={styles.next} data-google-interstitial="false"
            aria-describedby="nurse-ad-note" aria-busy={busy} disabled={!interactive || busy} onClick={watchAndContinue}>
            {actionLabel}{!atEnd && arrow}
          </button>
          <p id="nurse-ad-note" className={styles.adNote}>Short ad first, then continue.</p>
          {adNotice && <p className={styles.adNote} role="status">{adNotice}</p>}
        </div>
      ) : (
        <a className={styles.next} data-google-interstitial="false" href={nextHref} onClick={navigate}>
          {actionLabel}{!atEnd && arrow}
        </a>
      )}
    </article>
  );
}
