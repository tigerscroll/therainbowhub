"use client";

import { useEffect, useState, type ReactNode, type Ref } from "react";
import styles from "./IntelligenceExperience.module.css";

const phaseInterval = 1400;

export function useQuizResultPreparation(active: boolean) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (!active) return;
    const timers = [1, 2, 3].map(phase => window.setTimeout(() => setStage(phase), phase * phaseInterval));
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [active]);

  return { stage, ready: stage === 3, reset: () => setStage(0) };
}

type PreparationProps = {
  stage: number;
  phases: readonly [string, string, string];
  headingId: string;
  headingRef: Ref<HTMLHeadingElement>;
  calculating: string;
  complete: string;
  nudge: string;
  icon: string;
  readyNote: string;
  buttonLabel: string;
  loadingLabel: string;
  busy: boolean;
  adNoteId?: string;
  roundSummary?: ReactNode;
  arrow?: string;
  onContinue: () => void;
};

export function QuizResultPreparation({
  stage, phases, headingId, headingRef, calculating, complete, nudge, icon, readyNote,
  buttonLabel, loadingLabel, busy, adNoteId, roundSummary, arrow = "→", onContinue,
}: PreparationProps) {
  const ready = stage >= phases.length;
  const [sparks, setSparks] = useState(0);

  return <>
    <div className={styles.scoreHero}>
      {roundSummary}
      {ready ? <span className={styles.celebration} aria-hidden="true">✓</span> : <span className={styles.resultSpinner} aria-hidden="true" />}
      <h2 className={styles.pendingHeading} id={headingId} ref={headingRef} tabIndex={-1}>{ready ? complete : calculating}</h2>
      {!ready && <>
        <div className={styles.calculationTrack} aria-hidden="true">
          {phases.map((label, index) => <span key={label} data-active={stage >= index || undefined} />)}
        </div>
        <p className={styles.calculationStatus} role="status">{phases[stage]}</p>
        <button type="button" className={styles.calculationNudge} onClick={() => setSparks(value => value + 1)}>
          <span className={styles.nudgeIcon} aria-hidden="true">
            {icon}{sparks > 0 && <span className={styles.nudgeSpark} key={sparks}>{sparks % 2 ? "✦" : "✧"}</span>}
          </span>
          {nudge}
        </button>
      </>}
    </div>
    {ready && <>
      <p className={styles.resultNote}>{readyNote}</p>
      <button type="button" className={styles.primary} disabled={busy} aria-describedby={adNoteId} onClick={onContinue}>
        {busy ? loadingLabel : buttonLabel}
        {!busy && <span aria-hidden="true" className={styles.arrow}>{arrow}</span>}
      </button>
    </>}
  </>;
}
