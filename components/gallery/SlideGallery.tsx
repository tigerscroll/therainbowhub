"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import type { GalleryManifest } from "@/lib/galleries";
import { trackRewardedQuizStart } from "@/lib/tracking";
import styles from "./SlideGallery.module.css";

const rewardedSlideInterval = 5;

export function SlideGallery({ gallery, loadingLabel, path }: { gallery: GalleryManifest; loadingLabel: string; path: string }) {
  const [search, setSearch] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const passedAdSlides = useRef(new Set<number>());
  const preloadedImage = useRef<HTMLImageElement | null>(null);
  const { busy, cancelGate, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted: trackRewardedQuizStart });
  const lastSlide = gallery.items.length;
  const params = new URLSearchParams(search);
  const requested = params.get("story") ?? "";
  const parsed = /^\d+$/.test(requested) ? Number(requested) : 1;
  const slide = parsed >= 1 && parsed <= lastSlide ? parsed : 1;
  const item = gallery.items[slide - 1];
  const firstSlide = slide === 1;
  const atEnd = slide === lastSlide;
  const adDue = gallery.gallery.rewardedSlides === true && !atEnd && (slide === 1 || slide % rewardedSlideInterval === 0) && !passedAdSlides.current.has(slide);
  const nextImageSrc = gallery.items[slide]?.image?.src;
  const adNoteId = `${gallery.slug}-slide-ad-note`;
  params.set("story", String(atEnd ? 1 : slide + 1));
  const href = `${path}?${params}`;

  useLayoutEffect(() => {
    setSearch(window.location.search);
    function restore() {
      cancelGate();
      setUnavailable(false);
      setSearch(window.location.search);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [cancelGate]);

  useEffect(() => {
    if (!nextImageSrc) {
      preloadedImage.current = null;
      return;
    }
    const image = new Image();
    image.fetchPriority = "low";
    image.src = nextImageSrc;
    preloadedImage.current = image;
    void image.decode().catch(() => { /* The visible slide can still load the image normally. */ });
  }, [nextImageSrc]);

  function goToNextSlide() {
    window.history.pushState(null, "", href);
    setSearch(new URL(href, window.location.href).search);
    window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    goToNextSlide();
  }

  function passAdSlide() {
    passedAdSlides.current.add(slide);
    goToNextSlide();
  }

  function watchAd() {
    if (busy || !adDue) return;
    setUnavailable(false);
    void runGate(passAdSlide, {
      retryOnClose: false,
      scrollAfter: false,
      onUnavailable: () => setUnavailable(true),
    });
  }

  const arrow = (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={firstSlide ? 2.75 : 2} strokeLinecap="round" strokeLinejoin="round">
      <path d={firstSlide ? "M3.75 12h16.5m-6.75-6.75L20.25 12l-6.75 6.75" : "M5 12h14m-7-7 7 7-7 7"} />
    </svg>
  );
  const actionLabel = atEnd ? gallery.gallery.restartLabel : firstSlide ? "See Signs" : gallery.gallery.nextLabel;
  const actionContent = firstSlide && !atEnd ? (
    <span className={styles.landingLabel}><span>{actionLabel}</span>{arrow}</span>
  ) : <>{actionLabel}{!atEnd && arrow}</>;
  const actionClass = firstSlide ? `${styles.next} ${styles.landingAction}` : styles.next;
  const action = adDue ? (
    <button aria-describedby={adNoteId} className={actionClass} data-google-interstitial="false" disabled={busy} onClick={watchAd} type="button">
      {busy ? loadingLabel : actionContent}
    </button>
  ) : (
    <a className={actionClass} data-google-interstitial="false" href={href} onClick={navigate}>
      {actionContent}
    </a>
  );
  const image = item.image && (
    <img alt={item.image.alt} className={styles.image} decoding="sync" fetchPriority="high"
      height={item.image.height} src={item.image.src} width={item.image.width} />
  );

  return (
    <article aria-label={`Slide ${slide} of ${lastSlide}`} className={firstSlide ? `${styles.gallery} ${styles.landing}` : styles.gallery} data-slide-gallery={slide}>
      {!firstSlide && <h1 className={styles.title}>{item.title}</h1>}
      {image}
      {firstSlide ? <h1 className={styles.title}>{gallery.landing.title}</h1> : <p className={styles.copy}>{item.paragraphs[0]}</p>}
      {adDue ? (
        <div className={styles.gate}>
          {action}
          <p className={styles.adNote} id={adNoteId}>{gallery.landing.adNote}</p>
          {unavailable && <p className={styles.adStatus} role="status">No ad is available right now. Please try again.</p>}
        </div>
      ) : action}
    </article>
  );
}
