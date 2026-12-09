"use client";

import type { Ref } from "react";
import styles from "@/components/quiz/IntelligenceExperience.module.css";

export function ArticleRewardLanding({
  headingId, headingRef, icon, title, wrapTitle, intro, cta, disclosure, disclosureId, loadingLabel, busy,
  notice, campaign, resolved, onStart,
}: {
  headingId: string;
  headingRef?: Ref<HTMLHeadingElement>;
  icon?: string;
  title: string;
  wrapTitle?: boolean;
  intro: string;
  cta: string;
  disclosure?: string;
  disclosureId: string;
  loadingLabel: string;
  busy: boolean;
  notice?: string;
  campaign: boolean;
  resolved: boolean;
  onStart: () => void;
}) {
  return (
    <div className={`${styles.frame} ${styles.fullViewport}`} data-rewarded-article-landing
      data-campaign={campaign || undefined} data-popup-resolved={resolved || undefined} data-google-interstitial="false">
      <div className={styles.landing} data-article-popup-card onClick={event => {
        if (busy || !(event.target instanceof Element) || event.target.closest("button")) return;
        if (window.getSelection()?.isCollapsed !== false) onStart();
      }}>
        {icon && <img className={styles.landingIcon} src={icon} alt="" width={72} height={72} loading="lazy" decoding="async" />}
        <h1 className={wrapTitle ? styles.wrappedLandingTitle : undefined} id={headingId}
          ref={headingRef} tabIndex={headingRef ? -1 : undefined}>{title}</h1>
        <p className={styles.intro}>{intro}</p>
        <button className={styles.primary} disabled={busy} aria-busy={busy}
          aria-describedby={disclosure ? disclosureId : undefined} onClick={onStart} type="button">
          {busy ? loadingLabel : <>{cta}<span aria-hidden="true" className={styles.arrow}>→</span></>}
        </button>
      </div>
      {(disclosure || notice) && <div className={styles.screenMessages}>
        {notice && <p className={styles.notice} role="status">{notice}</p>}
        {disclosure && <p className={styles.adNote} id={disclosureId}>{disclosure}</p>}
      </div>}
    </div>
  );
}
