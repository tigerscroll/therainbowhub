"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import { RewardedArticleContinue } from "@/components/gallery/RewardedArticleContinue";
import { intelligenceRounds, puzzleChoices } from "@/lib/intelligenceRounds";
import { intelligenceTest } from "@/lib/intelligenceTest";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { QuickIntelligenceQuiz } from "./QuickIntelligenceQuiz";
import { useDelayedAnswer } from "./useDelayedAnswer";
import popup from "../gallery/RewardedGalleryArticle.module.css";
import styles from "./IntelligenceExperience.module.css";

type Progress = { step: "question" | "checkpoint" | "result"; round: number; question: number; scores: number[] };

function IntelligenceChallenge({ headingId, loadingLabel }: { headingId: string; loadingLabel: string }) {
  const [progress, setProgress] = useState<Progress>({ step: "question", round: 0, question: 0, scores: [0] });
  const [notice, setNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const { selected, select } = useDelayedAnswer();
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true });
  const { step, round, question, scores } = progress;
  const { category, questions } = intelligenceRounds[round];
  const next = intelligenceRounds[round + 1];
  const current = questions[question];
  const rewardNoteId = `${headingId}-reward-note`;

  useLayoutEffect(() => {
    heading.current?.focus();
  }, [step, round, question]);

  function answer(choice: string) {
    setProgress(previous => {
      if (previous !== progress || step !== "question") return previous;
      const scores = [...previous.scores];
      if (choice === current[1]) scores[round] += 1;
      return question === questions.length - 1
        ? { ...previous, scores, step: "checkpoint" }
        : { ...previous, scores, question: question + 1 };
    });
  }

  async function watchAd() {
    if (busy || step !== "checkpoint") return;
    setNotice("");
    let earned = false;
    let unavailable = false;
    await runGate(() => {
      earned = true;
      setProgress(previous => {
        if (previous !== progress) return previous;
        return next
          ? { step: "question", round: round + 1, question: 0, scores: [...scores, 0] }
          : { ...previous, step: "result" };
      });
    }, {
      retryOnClose: false,
      scrollAfter: false,
      onUnavailable: () => { unavailable = true; },
    });
    if (!earned) setNotice(unavailable ? "No ad is available right now. Please try again." : "No reward was earned. Watch the ad to continue.");
  }

  return (<>
    <div className={`${popup.popup} ${styles.challenge}`} data-article-follow-up={step} data-google-interstitial="false" aria-busy={busy}>
      {step === "result" ? (
        <>
          <p className={styles.eyebrow}>Challenge complete</p>
          <h2 id={headingId} ref={heading} tabIndex={-1}>You scored {scores.reduce((total, score) => total + score, 0)} out of 100</h2>
          <ul className={styles.breakdown} aria-label="Scores by category">
            {intelligenceRounds.map((item, index) => (
              <li key={item.category}><span>{item.category}</span><strong>{scores[index]}/{item.questions.length}</strong></li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p className={styles.eyebrow}>Round {round + 1} of {intelligenceRounds.length} · {category}</p>
          {step === "question" ? (
            <>
              <div className={styles.progress}>
                <span>Question {question + 1} of {questions.length}</span>
                <progress aria-label={`${category} progress`} max={questions.length} value={question} />
              </div>
              <h2 id={headingId} ref={heading} tabIndex={-1}>{current[0]}</h2>
              <div className={`${popup.followUpChoices} ${styles.answers}`} key={`${round}:${question}`} aria-busy={selected !== null}>
                {puzzleChoices(current, round, question).map(choice => (
                  <PressFeedbackButton type="button" key={choice} selected={selected === choice} disabled={selected !== null}
                    onClick={() => select(choice, () => answer(choice))}>{choice}</PressFeedbackButton>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2 id={headingId} ref={heading} tabIndex={-1}>You scored {scores[round]} out of {questions.length}</h2>
              <p className={styles.next}>{next ? `Up next: ${next.category}.` : "Your full score and category breakdown are ready."}</p>
              <button aria-describedby={rewardNoteId} className={`${popup.continue} ${styles.reward}`} type="button" disabled={busy} onClick={watchAd}>
                {busy ? loadingLabel : next ? "Next Round" : "Final Results"}
              </button>
              {notice && <p role="status">{notice}</p>}
            </>
          )}
        </>
      )}
    </div>
    {step === "checkpoint" && <p id={rewardNoteId} className={popup.popupNote}>{intelligenceTest.popup.adNote}</p>}
  </>);
}

export function IntelligenceExperience({ loadingLabel }: { loadingLabel: string }) {
  return (
    <RewardedArticleContinue
      articleId="intelligence-test"
      challenge={IntelligenceChallenge}
      image={null}
      loadingLabel={loadingLabel}
      popup={intelligenceTest.popup}
      title={intelligenceTest.title}
    >
      <QuickIntelligenceQuiz />
    </RewardedArticleContinue>
  );
}
