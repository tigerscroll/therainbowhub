"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import { clockChoices, clockProfiles, clockRhythms, deathClockRounds, deathClockTest, describeClockRhythm, type ClockRhythm } from "@/lib/deathClockTest";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./IntelligenceExperience.module.css";

type Step = "landing" | "question" | "checkpoint" | "result";
const headingId = "death-clock-heading";
const rewardNoteId = "death-clock-reward-note";

export function DeathClockExperience({ loadingLabel }: { loadingLabel: string }) {
  const [campaign, setCampaign] = useState<boolean | null>(null);
  const [step, setStep] = useState<Step>("landing");
  const [responses, setResponses] = useState<ClockRhythm[][]>([[]]);
  const [notice, setNotice] = useState("");
  const pending = useRef(false);
  const tracked = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const { selected, select } = useDelayedAnswer();
  const onAdStarted = useCallback(() => {
    if (tracked.current) return;
    tracked.current = true;
    trackRewardedQuizStart();
  }, []);
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted });

  const round = responses.length - 1;
  const active = deathClockRounds[round];
  const next = deathClockRounds[round + 1];
  const questionIndex = responses[round].length;
  const question = active.questions[questionIndex];
  const options = question ? clockChoices(question, round, questionIndex) : [];
  const roundRhythm = describeClockRhythm(responses[round]);
  const profile = clockProfiles[describeClockRhythm(responses.flat())];
  const showAdNote = campaign !== false && (step === "landing" || step === "checkpoint");
  const adNote = showAdNote ? <p className={styles.adNote} id={rewardNoteId} data-ad-disclosure>Short ad first, then continue.</p> : null;

  useLayoutEffect(() => setCampaign(hasNursePopup(window.location.search, window.location.pathname)), []);
  useLayoutEffect(() => {
    if (step !== "landing") window.scrollTo({top: 0, behavior: "instant"});
  }, [step, round]);
  useLayoutEffect(() => {
    if (step !== "landing") heading.current?.focus({preventScroll: true});
  }, [step, round, questionIndex]);

  function answer(choice: (typeof options)[number]) {
    if (step !== "question" || selected !== null) return;
    select(choice.rhythm, () => {
      setResponses(previous => previous.map((answers, index) => index === round ? [...answers, choice.rhythm] : answers));
      if (questionIndex + 1 === active.questions.length) setStep("checkpoint");
    });
  }

  async function advance() {
    if (campaign === null || pending.current || (step !== "landing" && step !== "checkpoint")) return;
    setNotice("");
    const complete = () => {
      if (step === "checkpoint" && !next) return setStep("result");
      if (step === "checkpoint") setResponses(previous => [...previous, []]);
      setStep("question");
    };
    if (!campaign) return complete();

    pending.current = true;
    let granted = false;
    let unavailable = false;
    try {
      await runGate(() => {
        granted = true;
        complete();
      }, {retryOnClose: false, scrollAfter: false, onUnavailable: () => { unavailable = true; }});
    } finally {
      pending.current = false;
    }
    if (!granted) setNotice(unavailable ? "No ad is available right now. Please try again." : "No reward was earned. Watch the ad to continue.");
  }

  function replay() {
    setResponses([[]]);
    setNotice("");
    tracked.current = false;
    setStep("landing");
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
        if (step !== "question" || event.repeat || event.altKey || event.ctrlKey || event.metaKey || !/^[123]$/.test(event.key)) return;
        const choice = options[Number(event.key) - 1];
        if (choice) {
          event.preventDefault();
          answer(choice);
        }
      }}>
      {step === "landing" ? (
        <div className={styles.landing} data-years-landing onClick={event => {
          if (!(event.target instanceof Element) || event.target.closest("button, [data-ad-disclosure]")) return;
          if (window.getSelection()?.isCollapsed !== false) void advance();
        }}>
          <span className={styles.brain} aria-hidden="true">{deathClockTest.emoji}</span>
          <h1 id={headingId}>{deathClockTest.title}</h1>
          <p className={styles.intro}>{deathClockTest.subtitle}</p>
          <button ref={startButton} type="button" className={styles.primary} disabled={busy}
            aria-describedby={showAdNote ? rewardNoteId : undefined} onClick={advance}>
            {busy ? loadingLabel : "Start Test"}{!busy && <span aria-hidden="true" className={styles.arrow}>→</span>}
          </button>
          {adNote}
        </div>
      ) : step === "question" && question ? (
        <div className={styles.quiz} data-years-question>
          <IntelligenceProgress label={`${active.name} progress`} question={questionIndex + 1} total={active.questions.length}
            text={`Question ${questionIndex + 1} of ${active.questions.length}`} />
          <div className={styles.stem}><h2 id={headingId} ref={heading} tabIndex={-1}>{question[0]}</h2></div>
          <div className={styles.answers} key={`${round}:${questionIndex}`} aria-busy={selected !== null}>
            {options.map(choice => (
              <PressFeedbackButton className={styles.answer} type="button" key={choice.rhythm} selected={selected === choice.rhythm}
                disabled={selected !== null} onClick={() => answer(choice)}>{choice.label}</PressFeedbackButton>
            ))}
          </div>
          <p className={styles.feedback} role="status">{selected !== null ? "Noted." : ""}</p>
        </div>
      ) : step === "checkpoint" ? (
        <div className={styles.checkpoint} data-years-checkpoint>
          <div className={styles.scoreHero}>
            <span className={styles.celebration} aria-hidden="true">{active.emoji}</span>
            <p className={styles.kicker}>Round {round + 1} of {deathClockRounds.length} · {active.name}</p>
            <h2 className={styles.clockHeading} id={headingId} ref={heading} tabIndex={-1}>{clockProfiles[roundRhythm].label} rhythm</h2>
            <p className={styles.reaction}>{active.feedback[clockRhythms.indexOf(roundRhythm)]}</p>
            <p className={styles.clockSoFar}>Your clock so far: <strong>{profile.name}</strong></p>
          </div>
          {next ? <div className={styles.nextTopic}><span>Up next</span><strong>{next.name}</strong></div>
            : <p className={styles.resultNote}>Your clock profile and round breakdown are ready.</p>}
          <button type="button" className={styles.primary} disabled={busy} aria-describedby={showAdNote ? rewardNoteId : undefined} onClick={advance}>
            {busy ? loadingLabel : next ? "Next Round" : "See My Result"}
          </button>
          {adNote}
        </div>
      ) : step === "result" ? (
        <div className={styles.results} data-years-results>
          <div className={styles.scoreHero}>
            <span className={styles.celebration} aria-hidden="true">{deathClockTest.emoji}</span>
            <p className={styles.kicker}>Your clock profile</p>
            <h2 className={styles.clockHeading} id={headingId} ref={heading} tabIndex={-1}>{profile.name}</h2>
            <p className={styles.clockSoFar}>{profile.detail}</p>
          </div>
          <button type="button" className={`${styles.primary} ${styles.clockReplay}`} onClick={replay}>Play Again</button>
          <details className={styles.breakdown} open>
            <summary>Round Breakdown</summary>
            <ol aria-label="Lifestyle patterns by round">
              {deathClockRounds.map((item, index) => <li key={item.name}><span>{item.name}</span><strong>{clockProfiles[describeClockRhythm(responses[index])].label}</strong></li>)}
            </ol>
          </details>
          <p className={styles.disclaimer}>{deathClockTest.disclaimer}</p>
        </div>
      ) : null}
      {notice && <p className={styles.notice} role="status">{notice}</p>}
    </section>
  );
}
