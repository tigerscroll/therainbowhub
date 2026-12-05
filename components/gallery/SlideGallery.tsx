"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { signalSpaNavigation } from "@/components/experience/spaNavigation";
import { mountQuizInterstitial } from "@/components/quiz/interstitialAds";
import type { GalleryManifest } from "@/lib/galleries";
import { siteConfig } from "@/lib/siteConfig";
import styles from "./SlideGallery.module.css";

export function SlideGallery({ gallery, path }: { gallery: GalleryManifest; path: string }) {
  const [search, setSearch] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const preloadedImage = useRef<HTMLImageElement | null>(null);
  const lastSlide = gallery.items.length;
  const params = new URLSearchParams(search);
  const requested = params.get("story") ?? "";
  const parsed = /^\d+$/.test(requested) ? Number(requested) : 1;
  const slide = parsed >= 1 && parsed <= lastSlide ? parsed : 1;
  const item = gallery.items[slide - 1];
  const atEnd = slide === lastSlide;
  const title = slide === 1 ? gallery.landing.title : item.title;
  const nextImageSrc = gallery.items[slide]?.image?.src;
  params.set("story", String(atEnd ? 1 : slide + 1));
  const href = `${path}?${params}`;

  useLayoutEffect(() => {
    const restore = () => setSearch(window.location.search);
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useEffect(() => mountQuizInterstitial(siteConfig.displayAdUnitPath, {
    rearm: "quiz-input",
    inputSelector: '[data-slide-gallery] a[data-google-interstitial="true"]',
  }), []);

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

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const destination = new URL(event.currentTarget.href);
    window.history.pushState(null, "", destination);
    setSearch(destination.search);
    if (!atEnd) signalSpaNavigation();
    window.requestAnimationFrame(() => {
      titleRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }

  return (
    <article aria-label={`Slide ${slide} of ${lastSlide}`} className={styles.gallery} data-slide-gallery={slide}>
      <h1 className={styles.title} ref={titleRef} tabIndex={-1}>{title}</h1>
      {item.image && (
        <img
          alt={item.image.alt}
          className={styles.image}
          decoding="sync"
          fetchPriority="high"
          height={item.image.height}
          src={item.image.src}
          width={item.image.width}
        />
      )}
      <p className={styles.copy}>{item.paragraphs[0]}</p>
      <a className={styles.next} data-google-interstitial={atEnd ? "false" : "true"} href={href} onClick={navigate}>
        {atEnd ? gallery.gallery.restartLabel : gallery.gallery.nextLabel}
        {!atEnd && (
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14m-7-7 7 7-7 7" />
          </svg>
        )}
      </a>
    </article>
  );
}
