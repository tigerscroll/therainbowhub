import { useEffect, useState } from "react";
import { iqRanks, iqSummary } from "@/lib/iqScore";
import { iqStages } from "@/lib/quickIntelligence";
import type { PuzzleChoiceId } from "@/lib/intelligenceRounds";
import css from "./IqScoreCard.module.css";

function ScoreNumber({from, to}: {from: number; to: number}) {
  const [shown, setShown] = useState(from);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || from === to) {
      setShown(to);
      return;
    }
    const start = performance.now();
    let frame: number;
    function tick(time: number) {
      const fraction = Math.min(1, Math.max(0, time - start) / 750);
      setShown(Math.round(to + (from - to) * (1 - fraction) ** 3));
      if (fraction < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to]);
  return <span aria-hidden="true">{shown}</span>;
}

export function IqScoreCard({answers, final = false, best}: {
  answers: readonly PuzzleChoiceId[];
  final?: boolean;
  best?: number;
}) {
  const {value, previous, scores, strongest, streak, rank, promoted, best: peak} = iqSummary(answers);
  const delta = value - previous;
  const stage = scores.length;
  const next = iqRanks[rank + 1];
  const gap = 90 + rank * 10 - value;
  const showSkill = stage % 5 === 0 && scores[strongest] > 0;
  return (
    <div className={css.card} data-iq-score={value}>
      <p className={css.label}>{final ? "Your final IQ score" : "Current IQ score"}</p>
      <div className={css.value} aria-label={String(value)} role="img">
        <ScoreNumber from={previous} to={value} />
        {delta !== 0 && <small className={delta < 0 ? css.loss : css.gain}>{delta > 0 ? "+" : "−"}{Math.abs(delta)}</small>}
      </div>
      <strong className={css.rank}>{promoted && <span aria-label="Rank up">🏅 </span>}{iqRanks[rank]}</strong>
      {!final && next && <>
        <div className={css.track} aria-hidden="true">
          <div style={{width: (rank === 0 ? (value - 70) * 5 : (10 - gap) * 10) + "%"}} />
        </div>
        <p className={css.caption}>{gap} {gap === 1 ? "point" : "points"} to {next}</p>
      </>}
      <div className={css.details}>
        <span>Best {Math.max(peak, best ?? 0)}</span>
        {showSkill ? <span>Top skill: {iqStages[strongest][1]}</span> :
          streak >= 2 ? <span>🔥 {streak}-round streak</span> : null}
      </div>
    </div>
  );
}
