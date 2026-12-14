"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useStrictRewardedCheckpoint } from "@/components/experience/useStrictRewardedCheckpoint";
import {
  gameTitle,
  getBrainRound,
  lastRound,
  roundSize,
  topicIndex,
  topics,
  type Challenge,
} from "@/lib/brainChallenges";
import { answerGame, continueGame, readGame, replayRound, saveKey, startGame, type Game } from "@/lib/brainGame";
import { intelligenceTest } from "@/lib/intelligenceTest";
import { hasNursePopup } from "@/lib/nursePopup";
import { siteConfig } from "@/lib/siteConfig";
import { trackRewardedQuizStart } from "@/lib/tracking";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { mountQuizInterstitial } from "./interstitialAds";
import { QuizResultPreparation, useQuizResultPreparation } from "./QuizResultPreparation";
import { BrainCheckpoint, BrainResults } from "./BrainCheckpoint";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./IntelligenceExperience.module.css";
import css from "./BrainGame.module.css";

function load() {
  for (const store of ["localStorage", "sessionStorage"] as const) {
    try {
      const saved = readGame(window[store].getItem(saveKey));
      if (saved) return saved;
    } catch {
      /* Try the other storage area. */
    }
  }
  return null;
}

function save(game: Game) {
  for (const store of ["localStorage", "sessionStorage"] as const) {
    try {
      window[store].setItem(saveKey, JSON.stringify(game));
      return true;
    } catch {
      /* Storage is not required to play. */
    }
  }
  return false;
}

function nextLink(round: number) {
  const url = new URL(location.href);
  url.hash = "";
  url.searchParams.delete("iqStep");
  url.searchParams.delete("iqQuestion");
  url.searchParams.set("iqRound", String(round));
  return url.href;
}

function Question({
  round,
  item,
  index,
  busy,
  onAnswer,
}: {
  round: number;
  item: Challenge;
  index: number;
  busy: boolean;
  onAnswer: (hit: boolean, ms: number) => () => void;
}) {
  const { selected, select } = useDelayedAnswer();
  const [studying, setStudying] = useState(Boolean(item.study));
  const locked = useRef(false);
  const time = useRef({ elapsed: 0, since: 0 });
  const active = !busy && !studying && !selected;
  useLayoutEffect(() => {
    if (!active) return;
    const clock = time.current;
    function update() {
      const now = performance.now();
      if (clock.since) clock.elapsed += now - clock.since;
      clock.since = document.hidden ? 0 : now;
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      document.removeEventListener("visibilitychange", update);
      clock.since = 0;
    };
  }, [active]);

  function choose(i: number) {
    if (!active || locked.current) return;
    locked.current = true;
    const { elapsed, since } = time.current;
    // Persist now, before the half-second highlight, even if the tab closes.
    const advance = onAnswer(i === item.correct, elapsed + (since ? performance.now() - since : 0));
    select(String(i), advance);
  }
  const [icon, topic] = topics[topicIndex(round)];
  const display = studying ? item.study : item.display;
  return (
    <div
      className={styles.quiz}
      data-intelligence-question={item.id}
      onKeyDown={(event) => {
        if (!event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey && /^[123]$/.test(event.key)) {
          event.preventDefault();
          choose(Number(event.key) - 1);
        }
      }}
    >
      <IntelligenceProgress
        label="Question progress"
        question={index + 1}
        total={roundSize}
        topic={topic}
        icon={icon}
        text={`Question ${index + 1} of ${roundSize}`}
      />
      <div className={styles.stem}>
        <h2 id="brain-heading" tabIndex={-1}>
          {studying ? "Remember this" : item.prompt}
        </h2>
        {display && (
          <p className={styles.stimulus + " " + css.puzzle} dir="ltr">
            {display}
          </p>
        )}
      </div>
      {studying ? (
        <button
          className={styles.primary}
          type="button"
          data-reveal
          disabled={busy}
          onClick={() => {
            setStudying(false);
            document.getElementById("brain-heading")?.focus({ preventScroll: true });
          }}
        >
          Reveal Question →
        </button>
      ) : (
        <div className={styles.answers + " " + styles.neutralAnswers} aria-busy={selected !== null}>
          {item.options.map((label, i) => (
            <PressFeedbackButton
              type="button"
              key={i}
              className={styles.answer}
              selected={selected === String(i)}
              aria-pressed={selected === String(i)}
              disabled={!active}
              onClick={() => choose(i)}
            >
              {label}
            </PressFeedbackButton>
          ))}
        </div>
      )}
    </div>
  );
}

export function UltimateIntelligence() {
  const [campaign, setCampaign] = useState<boolean | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [persistent, setPersistent] = useState(true);
  const [notice, setNotice] = useState("");
  const tracked = useRef(false);
  const landing = !game;
  const phase = game?.phase;
  const gate = game?.campaign ?? campaign;
  const { stage, ready } = useQuizResultPreparation(phase === "prepare");
  const onAdStarted = useCallback(() => {
    if (landing && !tracked.current) {
      tracked.current = true;
      trackRewardedQuizStart();
    }
  }, [landing]);
  const { busy, passRewardGate } = useStrictRewardedCheckpoint({
    preload: campaign === true && landing,
    onAdStarted,
    onIncomplete: (result) =>
      setNotice(
        result === "closed"
          ? "No reward was earned. Watch the ad to continue."
          : "No ad is available right now. Please try again.",
      ),
  });
  function commit(next: Game) {
    setPersistent(save(next));
    setGame(next);
    setNotice("");
  }
  useLayoutEffect(() => {
    setCampaign(hasNursePopup(location.search, location.pathname));
    const saved = load();
    if (saved) {
      // Only the real, immediately following round link can advance a checkpoint.
      const target = Number(new URLSearchParams(location.search).get("iqRound"));
      if (saved.phase === "checkpoint" && !saved.replay && saved.round < lastRound && target === saved.round + 1)
        commit(continueGame(saved));
      else setGame(saved);
    }
    const sync = (e: PageTransitionEvent) => {
      if (e.persisted) setGame(load());
    };
    window.addEventListener("pageshow", sync);
    return () => window.removeEventListener("pageshow", sync);
  }, []);

  const regularContinue = game?.phase === "checkpoint" && !game.replay && game.round < lastRound && persistent;
  useEffect(() => {
    if (!regularContinue) return;
    return mountQuizInterstitial(siteConfig.displayAdUnitPath, {
      rearm: "none",
      requestWithInitialLoadDisabled: true,
    });
  }, [regularContinue]);

  useLayoutEffect(() => {
    if (!game || busy) return;
    document.getElementById("brain-heading")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [game, busy, ready]);

  function start() {
    if (!landing || busy || campaign === null) return;
    setNotice("");
    const begin = () => commit(startGame(campaign));
    if (campaign) void passRewardGate(begin, { unlockOnGrant: true });
    else begin();
  }
  function tap(event: MouseEvent<HTMLElement>) {
    if (!landing || event.defaultPrevented || !(event.target instanceof Element)) return;
    if (event.target.closest("button,a,input,select,textarea,summary,[data-ad-disclosure]")) return;
    if (
      !window.matchMedia("(hover: none) and (pointer: coarse)").matches &&
      !event.target.closest("[data-intelligence-landing]")
    )
      return;
    if (window.getSelection()?.isCollapsed !== false) start();
  }
  function unlock() {
    if (game?.phase !== "prepare" || !ready || busy) return;
    setNotice("");
    const finish = () => commit({ ...game, phase: "results", finalUnlocked: true });
    if (game.campaign) void passRewardGate(finish);
    else finish();
  }
  const note =
    landing && campaign !== false
      ? intelligenceTest.popup.adNote
      : phase === "prepare" && ready && gate
        ? "Watch a short ad to unlock your results."
        : null;
  return (
    <section
      className={styles.frame}
      data-intelligence-experience
      data-popup-resolved={campaign !== null || undefined}
      data-campaign={campaign || undefined}
      data-google-interstitial={regularContinue ? undefined : "false"}
      aria-labelledby="brain-heading"
      onClick={tap}
    >
      {!game ? (
        <div className={styles.landing} data-intelligence-landing>
          <span className={styles.brain} aria-hidden="true">
            🧠
          </span>
          <h1 id="brain-heading" className={styles.wrappedLandingTitle}>
            <span className={styles.publicTitle}>{gameTitle}</span>
            <span className={styles.popupTitle + " " + css.title}>{intelligenceTest.popup.title}</span>
          </h1>
          <p className={styles.intro}>{intelligenceTest.popup.intro}</p>
          <button
            type="button"
            className={styles.primary}
            disabled={busy}
            aria-describedby={note ? "brain-ad-note" : undefined}
            onClick={start}
          >
            {busy ? "Loading…" : intelligenceTest.popup.cta}
            {!busy && (
              <span className={styles.arrow} aria-hidden="true">
                →
              </span>
            )}
          </button>
        </div>
      ) : game.phase === "question" ? (
        <Question
          key={game.round + ":" + game.attempt.hits.length}
          round={game.round}
          index={game.attempt.hits.length}
          item={getBrainRound(game.round)[game.attempt.hits.length]}
          busy={busy}
          onAnswer={(hit, ms) => {
            const next = answerGame(game, hit, ms);
            const stored = save(next);
            return () => {
              setPersistent(stored);
              setGame(next);
            };
          }}
        />
      ) : game.phase === "checkpoint" ? (
        <BrainCheckpoint
          game={game}
          href={regularContinue ? nextLink(game.round + 1) : undefined}
          onNext={() => commit(continueGame(game))}
          onReplay={() => commit(replayRound(game, game.round))}
        />
      ) : game.phase === "prepare" ? (
        <div className={styles.checkpoint} data-intelligence-prepare={ready ? "ready" : "calculating"}>
          <QuizResultPreparation
            stage={stage}
            phases={["Checking your answers", "Comparing your skills", "Preparing your final report"]}
            headingId="brain-heading"
            headingRef={null}
            calculating="Calculating results…"
            complete="Challenge complete"
            nudge="Tap the brain for a little spark"
            icon="🧠"
            readyNote="Your final Brain Score and personal report are ready."
            buttonLabel="See Results"
            loadingLabel="Loading…"
            busy={busy}
            adNoteId={note ? "brain-ad-note" : undefined}
            onContinue={unlock}
          />
        </div>
      ) : (
        <BrainResults game={game} onReplay={(round) => commit(replayRound(game, round))} />
      )}
      {(notice || note || !persistent) && (
        <div className={styles.screenMessages}>
          {notice && (
            <p className={styles.notice} role="status">
              {notice}
            </p>
          )}
          {!persistent && <p className={styles.notice}>Progress is only available while this page stays open.</p>}
          {note && (
            <p className={styles.adNote} id="brain-ad-note" data-ad-disclosure>
              {note}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
