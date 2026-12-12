"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStrictRewardedCheckpoint } from "@/components/experience/useStrictRewardedCheckpoint";
import { mountQuizInterstitial } from "@/components/quiz/interstitialAds";
import { hasScooterCampaign, readScooterReward, saveScooterReward, scooterEntryAttribute, scooterGuideHref, scooterGuidePath, type ScooterAnswers } from "@/lib/mobilityScooterEntry";
import { siteConfig } from "@/lib/siteConfig";
import styles from "./MobilityScooterEntry.module.css";

type Stage = "timing" | "ownership" | "loading" | "ready" | "ad" | "landing";

function nextSteps(answers: ScooterAnswers) {
  const timing = {
    Now: "Start with the funding provider in your area. Ask about assessment appointments, approval times and whether a short-term loan or rental is available while you wait.",
    Later: "Check the application process first so you know which documents, quotes or appointments to arrange before you buy.",
    Unsure: "Compare the funding, rental and loan routes first. Ask about an assessment or trial before deciding whether a scooter is right for you.",
  };
  return [
    timing[answers.timeframe],
    answers.hasScooter
      ? "If you already have a scooter, ask whether the scheme helps with repairs or replacement. Have the make, model and any repair history ready."
      : "For a first scooter, ask whether you need an assessment or approval before choosing a supplier or paying a deposit.",
  ];
}

export function MobilityScooterEntry() {
  const [stage, setStage] = useState<Stage | null>(null);
  const [href, setHref] = useState(scooterGuidePath);
  const [reward, setReward] = useState<ScooterAnswers | null>(null);
  const [notice, setNotice] = useState("");
  const [adShowing, setAdShowing] = useState(false);
  const [progress, setProgress] = useState(0);
  const timing = useRef<ScooterAnswers["timeframe"] | null>(null);
  const answers = useRef<ScooterAnswers | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const mainLink = useRef<HTMLAnchorElement>(null);
  const inPopup = stage !== null && stage !== "landing" && stage !== "ad";

  const { busy, passRewardGate } = useStrictRewardedCheckpoint({
    onAdStarted: () => setAdShowing(true),
    onIncomplete: result => {
      setAdShowing(false);
      setNotice(result === "closed" ? "The ad was closed before a reward was earned." : "No ad is available right now. Try again or open the guide without an ad.");
      setStage("ready");
    },
  });

  useLayoutEffect(() => {
    const search = window.location.search;
    const campaign = hasScooterCampaign(search);
    const saved = campaign ? readScooterReward() : null;
    setHref(scooterGuideHref(search));
    setReward(saved);
    setStage(campaign && !saved ? "timing" : "landing");
    return () => document.documentElement.removeAttribute(scooterEntryAttribute);
  }, []);

  useLayoutEffect(() => {
    if (stage === null) return;
    if (inPopup) {
      if (!dialog.current?.open) dialog.current?.showModal();
      heading.current?.focus({preventScroll: true});
    } else if (dialog.current?.open) {
      dialog.current.close();
    }
    document.documentElement.removeAttribute(scooterEntryAttribute);
  }, [stage, inPopup]);

  useEffect(() => {
    if (stage !== "loading") return;
    let frame = 0;
    const start = performance.now();
    const duration = 2200;
    function tick(now: number) {
      const elapsed = now - start;
      setProgress(Math.min(100, Math.round(elapsed / duration * 100)));
      if (elapsed < duration) frame = requestAnimationFrame(tick);
      else setStage("ready");
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stage]);

  useEffect(() => {
    // Slot creation happens only after grant and close, never over the rewarded slot.
    if (stage !== "landing" || !reward) return;
    const chrome = Array.from(document.querySelectorAll(".hub-header:not([data-google-interstitial]), .site-footer:not([data-google-interstitial])"));
    for (const element of chrome) element.setAttribute("data-google-interstitial", "false");
    const dispose = mountQuizInterstitial(siteConfig.displayAdUnitPath, {rearm: "none", refreshWhenManual: true});
    return () => {
      dispose();
      for (const element of chrome) element.removeAttribute("data-google-interstitial");
    };
  }, [stage, reward]);

  function showLanding() {
    setStage("landing");
    requestAnimationFrame(() => mainLink.current?.focus({preventScroll: true}));
  }

  function watchReward() {
    if (busy || stage !== "ready" || !answers.current) return;
    const selected = answers.current;
    setNotice("");
    setStage("ad");
    // Native dialogs sit above GPT's overlay. Release the top layer before requesting the ad.
    dialog.current?.close();
    void passRewardGate(() => {
      saveScooterReward(selected);
      setReward(selected);
      setAdShowing(false);
      showLanding();
    });
  }

  const stepTwo = stage === "ownership";
  const initial = stage === null || stage === "timing";
  const ready = stage === "ready";
  const eligible = reward ? "true" : "false";

  return (
    <div className={styles.page} data-mobility-scooter-entry data-scooter-stage={stage ?? "initial"}>
      <article className={styles.article} inert={stage === "ad" || undefined}>
        <h1>Mobility Scooter Funding</h1>
        <section className={styles.hero} aria-labelledby="scooter-intro">
          <p className={styles.badge}>Funding guide · UK, Australia, Canada and US</p>
          <div className={styles.heroCard}>
            <img src="/article-icons/mobility-scooter-realistic.png" width="72" height="72" alt="" />
            <h2 id="scooter-intro">See what help may be available</h2>
            <p>Find where to check funding, what documents you may need and which costs to ask about before you buy.</p>
            <a className={styles.heroButton} href={href} ref={mainLink} data-google-interstitial={eligible}>See Funding Options</a>
            <small>Eligibility varies. This is a guide, not an application.</small>
          </div>
        </section>
        {reward && (
          <section className={styles.checklist} data-scooter-checklist aria-labelledby="scooter-checklist-title">
            <h2 id="scooter-checklist-title">Your next steps</h2>
            <ul>{nextSteps(reward).map(item => <li key={item}>{item}</li>)}</ul>
          </section>
        )}
        <section className={styles.editorial}>
          <h2>What the guide covers</h2>
          <p>Funding depends on where you live and on the programme’s rules. The guide explains where to check, how to get an assessment and what to look for in a quote before you commit.</p>
          <a className={styles.textLink} href={href} data-google-interstitial={eligible}>Read the Guide</a>
        </section>
      </article>
      {stage === "ad" && !adShowing && <p className={styles.waiting} role="status">Loading ad…</p>}
      <dialog className={styles.dialog} ref={dialog} aria-label="Mobility scooter options" data-scooter-popup
        onCancel={event => { event.preventDefault(); showLanding(); }}>
        <div className={styles.dialogCard}>
          {(initial || stepTwo) && <>
            <div className={styles.dots} aria-label={stepTwo ? "Step 2 of 2" : "Step 1 of 2"}>
              <span data-filled="" /><span data-filled={stepTwo ? "" : undefined} />
            </div>
            <h2 ref={heading} tabIndex={-1}>{stepTwo ? "One more thing" : "When do you want your mobility scooter?"}</h2>
            {stepTwo && <p>Do you currently have a mobility scooter?</p>}
            <div className={styles.choices}>
              {stepTwo ? [true, false].map(hasScooter => (
                <button key={String(hasScooter)} type="button" onClick={() => {
                  if (!timing.current) return;
                  answers.current = {timeframe: timing.current, hasScooter};
                  setProgress(0);
                  setStage("loading");
                }}>{hasScooter ? "Yes" : "No"}</button>
              )) : (["Now", "Later", "Unsure"] as const).map(value => (
                <button key={value} type="button" onClick={() => {timing.current = value; setStage("ownership");}}>{value}</button>
              ))}
            </div>
          </>}
          {stage === "loading" && <>
            <span className={styles.percent} aria-hidden="true">{progress}%</span>
            <progress max={100} value={progress} aria-label="Loading your options" />
            <h2 className={styles.loading} ref={heading} tabIndex={-1}>Loading your options...</h2>
          </>}
          {ready && <>
            <h2 ref={heading} tabIndex={-1}>Your options are ready</h2>
            <p id="scooter-reward-description">Watch a short ad to <strong>see available options</strong>.</p>
            <button className={styles.rewardButton} type="button" onClick={watchReward}
              disabled={busy} aria-describedby="scooter-reward-description scooter-reward-note">
              See My Options <span aria-hidden="true">▶</span>
            </button>
            <small id="scooter-reward-note">Your personalised checklist appears after the ad.</small>
            {notice && <p className={styles.notice} role="status">{notice}</p>}
          </>}
          {ready && <button type="button" className={styles.skip} onClick={showLanding}>Continue without ad</button>}
        </div>
      </dialog>
    </div>
  );
}
