"use client";

import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { NurseSlidePresage } from "@/components/ConsentGatedAdTags";
import { useStrictRewardedCheckpoint } from "@/components/experience/useStrictRewardedCheckpoint";
import intelligenceStyles from "@/components/quiz/IntelligenceExperience.module.css";
import type { GalleryManifest } from "@/lib/galleries";
import { getNurseSlideHref, isNurseRewardCheckpoint, readNurseSlide } from "@/lib/nurseSlides";
import { trackRewardedQuizStart } from "@/lib/tracking";
import styles from "./SlideGallery.module.css";

export function SlideGallery({ gallery, path, initialSlide }: { gallery: GalleryManifest; path: string; initialSlide: number }) {
  const [slide, setSlide] = useState(initialSlide);
  const [query, setQuery] = useState("");
  const [interactive, setInteractive] = useState(false);
  const [adNotice, setAdNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const focusOnChange = useRef(false);
  const slideCount = gallery.items.length;
  const { busy, cancelGate, passRewardGate } = useStrictRewardedCheckpoint({
    onAdStarted: trackRewardedQuizStart,
    onIncomplete: result => setAdNotice(result === "unavailable"
      ? "No ad available right now. Please try again."
      : "The ad wasn’t completed. Tap the button to try again."),
  });

  useLayoutEffect(() => {
    const syncLocation = () => {
      const url = new URL(window.location.href);
      const current = readNurseSlide(url, path, slideCount);
      if (current === null) return;
      cancelGate();
      setAdNotice("");
      setQuery(url.search);
      setSlide(current);
      if (url.searchParams.has("story")) {
        window.history.replaceState(null, "", getNurseSlideHref(path, current, url.search));
      }
    };
    syncLocation();
    setInteractive(true);
    window.addEventListener("popstate", syncLocation);
    return () => window.removeEventListener("popstate", syncLocation);
  }, [cancelGate, path, slideCount]);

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

  function advance() {
    const search = window.location.search;
    const target = getNurseSlideHref(path, nextSlide, search);
    window.history.pushState(null, "", target);
    setQuery(search);
    setAdNotice("");
    focusOnChange.current = true;
    setSlide(nextSlide);
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    cancelGate();
    advance();
  }

  function watchAndContinue() {
    if (!interactive || !isCheckpoint || busy) return;
    setAdNotice("");
    void passRewardGate(advance);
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
    <article aria-label={`Slide ${slide} of ${slideCount}`}
      className={isFirstImage ? `${intelligenceStyles.frame} ${styles.gallery} ${styles.firstSlide}` : styles.gallery}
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
      {item.image && gallery.slug === "nurse"
        ? <NurseSlidePresage className={isFirstImage ? styles.entryAdAnchor : styles.copy}>
            {isFirstImage ? null : item.paragraphs[0]}
          </NurseSlidePresage>
        : <p className={styles.copy}>{item.paragraphs[0]}</p>}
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
  );
}
