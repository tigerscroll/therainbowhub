"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useStrictRewardedCheckpoint } from "@/components/experience/useStrictRewardedCheckpoint";
import type { DeathClockEdition } from "@/lib/deathClockCopy";
import type { DeathClockLocale } from "@/lib/deathClockRoutes";
import { deathClockTest, describeClockRhythm, type ClockRhythm } from "@/lib/deathClockTest";
import { intelligenceText, type IntelligenceCopy } from "@/lib/intelligenceCopy";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { QuizResultPreparation, useQuizResultPreparation } from "./QuizResultPreparation";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./IntelligenceExperience.module.css";

type Progress = { step: "landing" | "question" | "prepare" | "result"; answers: ClockRhythm[] };
const headingId = "death-clock-heading";
const rewardNoteId = "death-clock-reward-note";

export type DeathClockControls = Pick<IntelligenceCopy, "start" | "adNote" | "adUnavailable" | "adClosed" | "question" | "questionProgress" | "finalResults"> & {
  replay: string;
  loadingLabel: string;
};

export function DeathClockExperience({ edition, locale, controls }: {
  edition: DeathClockEdition;
  locale: DeathClockLocale;
  controls: DeathClockControls;
}) {
  const {copy, questions, profiles} = edition;
  const [campaign, setCampaign] = useState<boolean | null>(null);
  const [{ step, answers }, setProgress] = useState<Progress>({step: "landing", answers: []});
  const [notice, setNotice] = useState("");
  const tracked = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const { selected, select } = useDelayedAnswer();
  const { stage, ready, reset: resetPreparation } = useQuizResultPreparation(step === "prepare");
  const onAdStarted = useCallback(() => {
    if (step !== "landing" || tracked.current) return;
    tracked.current = true;
    trackRewardedQuizStart();
  }, [step]);
  const { busy, passRewardGate } = useStrictRewardedCheckpoint({
    onAdStarted,
    onIncomplete: result => setNotice(result === "unavailable" ? controls.adUnavailable : controls.adClosed),
  });
  const total = questions.length;
  const questionIndex = Math.min(answers.length, total - 1);
  const { prompt, choices } = questions[questionIndex];
  const profile = profiles[describeClockRhythm(answers)];
  const arrow = locale === "ar" ? "←" : "→";
  const showAdNote = campaign !== false && (step === "landing" || (step === "prepare" && ready));
  const adNote = showAdNote ? <p className={styles.adNote} id={rewardNoteId} data-ad-disclosure>{controls.adNote}</p> : null;

  useLayoutEffect(() => setCampaign(hasNursePopup(window.location.search, window.location.pathname)), []);
  useLayoutEffect(() => {
    if (step === "landing") return;
    heading.current?.focus({preventScroll: true});
    const scrollToTop = () => window.scrollTo({top: 0, behavior: "instant"});
    scrollToTop();
    const frame = window.requestAnimationFrame(scrollToTop);
    return () => window.cancelAnimationFrame(frame);
  }, [step, questionIndex, ready]);

  function answer(choice: ClockRhythm) {
    if (step !== "question") return;
    select(choice, () => {
      const next = [...answers, choice];
      setProgress({answers: next, step: next.length === total ? "prepare" : "question"});
    });
  }

  function continueCampaign(complete: () => void) {
    if (busy || campaign === null) return;
    setNotice("");
    if (!campaign) return complete();
    void passRewardGate(complete);
  }

  function start() {
    if (step === "landing") continueCampaign(() => setProgress({answers: [], step: "question"}));
  }

  function seeResults() {
    if (step === "prepare" && ready) continueCampaign(() => setProgress({answers, step: "result"}));
  }

  function replay() {
    resetPreparation();
    setNotice("");
    tracked.current = false;
    setProgress({answers: [], step: "landing"});
    window.requestAnimationFrame(() => {
      window.scrollTo({top: 0, behavior: "instant"});
      startButton.current?.focus({preventScroll: true});
    });
  }

  return (
    <section className={styles.frame} data-death-clock data-theme="death-clock"
      data-campaign={campaign || undefined} data-popup-resolved={campaign !== null || undefined}
      aria-labelledby={headingId} data-google-interstitial="false"
      onKeyDown={event => {
        if (step !== "question" || selected !== null || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        if (!/^[123]$/.test(event.key)) return;
        const choice = choices[Number(event.key) - 1];
        if (choice) {
          event.preventDefault();
          answer(choice.rhythm);
        }
      }}>
      {step === "landing" ? (
        <div className={styles.landing} data-years-landing onClick={event => {
          if (!(event.target instanceof Element) || event.target.closest("button, [data-ad-disclosure]")) return;
          if (window.getSelection()?.isCollapsed !== false) start();
        }}>
          <span className={styles.brain} aria-hidden="true">{deathClockTest.emoji}</span>
          <h1 id={headingId}>{copy.title}</h1>
          <p className={styles.intro}>{copy.subtitle}</p>
          <button ref={startButton} type="button" className={styles.primary} disabled={busy}
            aria-describedby={showAdNote ? rewardNoteId : undefined} onClick={start}>
            {busy ? controls.loadingLabel : controls.start}{!busy && <span aria-hidden="true" className={styles.arrow}>{arrow}</span>}
          </button>
        </div>
      ) : step === "question" ? (
        <div className={styles.quiz} data-years-question>
          <IntelligenceProgress label={controls.questionProgress} question={questionIndex + 1} total={total}
            text={intelligenceText(controls.question, {number: questionIndex + 1, total})} />
          <div className={styles.stem}><h2 id={headingId} ref={heading} tabIndex={-1}>{prompt}</h2></div>
          <div className={`${styles.answers} ${styles.neutralAnswers}`} key={questionIndex} aria-busy={selected !== null}>
            {choices.map(choice => (
              <PressFeedbackButton className={styles.answer} type="button" key={choice.rhythm} selected={selected === choice.rhythm}
                aria-pressed={selected === choice.rhythm} disabled={selected !== null}
                onClick={() => answer(choice.rhythm)}>{choice.label}</PressFeedbackButton>
            ))}
          </div>
        </div>
      ) : step === "prepare" ? (
        <div className={styles.checkpoint} data-years-prepare={ready ? "ready" : "calculating"}>
          <QuizResultPreparation stage={stage} phases={copy.phases} headingId={headingId} headingRef={heading}
            calculating={copy.calculating} complete={copy.ready} nudge={copy.nudge}
            icon="⏳" readyNote={copy.readyNote} buttonLabel={controls.finalResults} arrow={arrow}
            loadingLabel={controls.loadingLabel} busy={busy} adNoteId={showAdNote ? rewardNoteId : undefined}
            onContinue={seeResults} />
        </div>
      ) : (
        <div className={styles.results} data-years-results>
          <div className={styles.scoreHero}>
            <span className={styles.celebration} aria-hidden="true">{deathClockTest.emoji}</span>
            <p className={styles.kicker}>{copy.ageLabel}</p>
            <h2 className={styles.clockHeading} id={headingId} ref={heading} tabIndex={-1}>{profile.age}</h2>
            <h3 className={styles.reaction}>{profile.name}</h3>
            <p className={styles.clockProfileDetail}>{profile.detail}</p>
          </div>
          <div className={styles.review}>
            <h3 id="years-answer-review">{copy.answers}</h3>
            <ol aria-labelledby="years-answer-review">
              {questions.map((question, index) => (
                <li key={question.topic}>
                  <strong>{question.prompt}</strong>
                  <p>{question.choices.find(choice => choice.rhythm === answers[index])?.label}</p>
                </li>
              ))}
            </ol>
          </div>
          <button type="button" className={styles.primary} onClick={replay}>{controls.replay}</button>
          <p className={styles.disclaimer}>{copy.disclaimer}</p>
        </div>
      )}
      {(notice || adNote) && <div className={styles.screenMessages}>
        {notice && <p className={styles.notice} role="status">{notice}</p>}
        {adNote}
      </div>}
    </section>
  );
}
