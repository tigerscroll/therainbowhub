import { useEffect, useState } from "react";
import { isBoss, lastRound, topics, topicIndex } from "@/lib/brainChallenges";
import { badges, checkpoint, points, ranks, report, stats, type Game } from "@/lib/brainGame";
import styles from "./IntelligenceExperience.module.css";
import css from "./BrainGame.module.css";

function Score({ score, gained }: { score: number; gained: number }) {
  const [value, setValue] = useState(score - gained);
  useEffect(() => {
    if (!gained || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(score);
      return;
    }
    const start = performance.now();
    let frame: number;
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / 820));
      setValue(score - Math.round(gained * (1 - t) ** 2));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score, gained]);
  return (
    <div
      className={css.score}
      aria-label={`Brain Score: ${score}, plus ${gained}${gained === 1 ? " point" : " points"}`}
    >
      <span>Brain Score</span>
      <strong data-brain-score={score}>
        {value.toLocaleString("en-US")}
        {gained > 0 && <small>+{gained}</small>}
      </strong>
    </div>
  );
}

function Rank({ score }: { score: number }) {
  const tier = Math.floor(score / 100);
  const remaining = (tier + 1) * 100 - score;
  return (
    <div className={css.rank}>
      <div className={css.rankTitle}>🏅 {ranks[tier]}</div>
      <div className={css.track}>
        <div style={{ width: (tier === 10 ? 100 : score % 100) + "%" }} />
      </div>
      <p>
        {tier === 10
          ? "Highest rank achieved"
          : `${remaining} ${remaining === 1 ? "point" : "points"} until ${ranks[tier + 1]}`}
      </p>
    </div>
  );
}

function Report({ game }: { game: Game }) {
  const info = report(game.records);
  const rows = [
    ["🧠 Brain Score", info.score.toLocaleString("en-US")],
    ["🎯 Accuracy", info.accuracy + "%"],
    ["⚡ Average response", info.seconds + "s"],
    ["💪 Strongest skill", info.strongest],
    ["📈 Most improved", info.improved],
    ["🔥 Longest streak", info.longest + (info.longest === 1 ? " round" : " rounds")],
  ];
  return (
    <dl className={css.report} data-brain-report>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function BrainCheckpoint({
  game,
  href,
  onNext,
  onReplay,
}: {
  game: Game;
  href?: string;
  onNext: () => void;
  onReplay: () => void;
}) {
  const result = checkpoint(game);
  const { round, records, replay } = game;
  const final = records.length === lastRound;
  const promoted = Math.floor((result.score - result.gained) / 100) < result.tier;
  const boss = isBoss(round);
  const showReport = !replay && round % 5 === 0 && !final;
  const [icon, topic] = topics[topicIndex(result.next)];
  const available = points(round, 7) - points(round, records[round - 1].best);
  const label = final ? (game.finalUnlocked ? "Back to Results" : "Final Report") : "Continue";
  const button = (
    <>
      {label}
      <span className={styles.arrow} aria-hidden="true">
        →
      </span>
    </>
  );
  return (
    <div className={styles.checkpoint + " " + css.checkpoint} data-intelligence-checkpoint={round}>
      <div className={css.card} data-boss={boss || undefined}>
        <h2 id="brain-heading" tabIndex={-1}>
          {boss ? "🏆" : "🎉"} {replay ? "Replay" : "Round " + round} Complete!
        </h2>
        <p className={css.correct}>
          {result.correct}/7 correct{boss ? " · Showdown" : ""}
        </p>
        <Score score={result.score} gained={result.gained} />
        <Rank score={result.score} />
        {result.streak > 0 && <p className={css.streak}>🔥 {result.streak}-round winning streak</p>}
        {(promoted || result.unlocked.length > 0) && (
          <div className={css.badges} data-unlocked>
            {promoted && <span>🏅 New rank: {ranks[result.tier]}</span>}
            {result.unlocked.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
        )}
      </div>
      {showReport && (
        <details className={css.summary} data-report-available>
          <summary>📊 Personal report unlocked</summary>
          <Report game={game} />
        </details>
      )}
      {!final && (
        <div className={styles.checkpointNext + " " + css.preview} data-stage-preview>
          <span className={styles.nextIcon} aria-hidden="true">
            {icon}
          </span>
          <div>
            <p>Up next{boss ? " · Level " + Math.ceil(result.next / 10) + " unlocked" : ""}</p>
            <strong>{topic}</strong>
          </div>
        </div>
      )}
      <p className={css.hint}>{result.hint}</p>
      {href ? (
        <a className={styles.primary} href={href} data-next-round data-google-interstitial="true">
          {button}
        </a>
      ) : (
        <button className={styles.primary} type="button" onClick={onNext}>
          {button}
        </button>
      )}
      {available > 0 && (
        <button type="button" className={css.replay} onClick={onReplay}>
          Replay Round {round} · {available} {available === 1 ? "point" : "points"} available
        </button>
      )}
    </div>
  );
}

export function BrainResults({ game, onReplay }: { game: Game; onReplay: (round: number) => void }) {
  const { score, earned } = stats(game.records);
  const missed = game.records
    .map(({ best }, i) => ({ round: i + 1, available: points(i + 1, 7) - points(i + 1, best) }))
    .filter((item) => item.available > 0)
    .sort((a, b) => b.available - a.available);
  return (
    <div className={styles.results + " " + css.final} data-intelligence-results>
      <div className={css.card} data-boss>
        <h2 id="brain-heading" tabIndex={-1}>
          🏆 Final Intelligence Report
        </h2>
        <Score score={score} gained={0} />
        <Rank score={score} />
      </div>
      <Report game={game} />
      <h3>
        Achievements · {earned.filter(Boolean).length}/{badges.length}
      </h3>
      <div className={css.badges}>
        {badges.map((name, i) => (
          <span key={name} data-locked={!earned[i] || undefined}>
            {name}
            {!earned[i] ? " · Locked" : ""}
          </span>
        ))}
      </div>
      <p className={styles.disclaimer}>
        Brain Score is a game rating, not an IQ measurement. Accuracy, timing and streaks reflect your first
        attempts.
      </p>
      {!!missed.length && (
        <details className={css.summary} open>
          <summary>Recover missed points</summary>
          {missed.map(({ round, available }) => (
            <button type="button" className={css.replayRow} key={round} onClick={() => onReplay(round)}>
              Round {round} · {topics[topicIndex(round)][1]} <b>+{available} →</b>
            </button>
          ))}
        </details>
      )}
    </div>
  );
}
