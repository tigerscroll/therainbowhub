"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { advanceRound, bestAgeKey, buildRound, difficultyNames, finishRound, isAge, newRun, nextLevel, roundLength, type BrainRun } from "@/lib/intelligenceEndless";
import { useStrictRewardedCheckpoint } from "@/components/experience/useStrictRewardedCheckpoint";
import { matchIntelligenceCareers, type CareerResultCopy } from "@/lib/intelligenceCareer";
import { intelligenceText, type IntelligenceCopy } from "@/lib/intelligenceCopy";
import { intelligenceGameCopy } from "@/lib/intelligenceGameCopy";
import { intelligenceStages, intelligenceStageCopy } from "@/lib/intelligenceStages";
import { CORRECT_PUZZLE_CHOICE_ID, type PuzzleChoiceId } from "@/lib/intelligenceRounds";
import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import { intelligenceHistoryKey, intelligencePageMarker, intelligenceQuestionParam, intelligenceSessionKey, intelligenceStepParam, questionsPerRound, readIntelligenceProgress, type IntelligenceProgressState } from "@/lib/intelligenceSession";
import type { IntelligenceQuestion } from "@/lib/intelligenceShortQuiz";
import { hasNursePopup } from "@/lib/nursePopup";
import { siteConfig } from "@/lib/siteConfig";
import { trackRewardedQuizStart } from "@/lib/tracking";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { mountQuizInterstitial } from "./interstitialAds";
import { QuizResultPreparation, useQuizResultPreparation } from "./QuizResultPreparation";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./IntelligenceExperience.module.css";

function AgeReveal({run}: {run: BrainRun}) {
  const target = run.age!;
  const from = run.previous ?? 80;
  const [value, setValue] = useState(from);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let frame: number;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 850));
      setValue(Math.round(target + (from - target) * (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, target]);
  return <span className={styles.ageReveal} aria-hidden="true">
    Brain Age<b data-brain-age={target}>{value}</b>
  </span>;
}

function initialProgress(): IntelligenceProgressState {
  return { step: "landing", answers: [] };
}

function progressUrlScope(url: URL) {
  const query = new URLSearchParams(url.search);
  query.delete(intelligenceStepParam);
  query.delete(intelligenceQuestionParam);
  return `${url.pathname}?${query}`;
}

type SavedProgress = {key: string; progress: IntelligenceProgressState};

function isAdHistoryEntry(url: URL) {
  return url.hash === "#goog_rewarded" || url.hash === "#google_vignette";
}

function writeProgressMarker(url: URL, marker: string | null, saved: SavedProgress) {
  if (marker === null) url.searchParams.delete(intelligenceStepParam);
  else url.searchParams.set(intelligenceStepParam, marker);
  const position = (saved.progress.run ? (saved.progress.run.round - 1) * roundLength : 0) + saved.progress.answers.length;
  if (marker === "questions" && position > 0) url.searchParams.set(intelligenceQuestionParam, String(position + 1));
  else url.searchParams.delete(intelligenceQuestionParam);
  window.history.replaceState({...window.history.state, [intelligenceHistoryKey]: marker ? saved : null}, "", url.href);
}

function puzzleText(text: string, locale: IntelligenceLocale) {
  if (locale !== "ar") return text;
  // Keep maths and Latin puzzle codes in their written order inside RTL prose.
  return text.split(/(\b[A-Z]+\d*(?:, [A-Z]+\d*)*\b|\d+(?:[.:]\d+|[²³])*(?:[%°])?(?:\s*[,\/×÷+−–]\s*\d+(?:[.:]\d+|[²³])*(?:[%°])?)*)/gu)
    .map((part, index) => index % 2 ? <bdi dir="ltr" key={index}>{part}</bdi> : part);
}

export function IntelligenceExperience({ copy, questions, loadingLabel, locale, career }: {
  copy: IntelligenceCopy;
  questions: readonly IntelligenceQuestion[];
  loadingLabel: string;
  locale: IntelligenceLocale;
  career: CareerResultCopy;
}) {
  const ui = intelligenceGameCopy[locale];
  const [campaign, setCampaign] = useState<boolean | null>(null);
  const [progress, setProgress] = useState<IntelligenceProgressState>(initialProgress);
  const { step, answers, run } = progress;
  const endless = locale === "en";
  const roundSize = endless ? roundLength : questionsPerRound;
  const puzzles = useMemo(() => run ? buildRound(run, questions) : questions, [run, questions]);
  const [notice, setNotice] = useState("");
  const { stage: calculationStage, ready: reviewReady, reset: resetPreparation } = useQuizResultPreparation(step === "prepare");
  const [record, setRecord] = useState<{score: number; improved: boolean} | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const trackedStart = useRef(false);
  const pendingMarker = useRef<{scope: string; marker: string | null; saved: SavedProgress} | null>(null);
  const onAdStarted = useCallback(() => {
    if (step !== "landing" || trackedStart.current) return;
    trackedStart.current = true;
    trackRewardedQuizStart();
  }, [step]);
  const { busy, passRewardGate } = useStrictRewardedCheckpoint({
    preload: campaign === true && step === "landing",
    onAdStarted,
    onIncomplete: result => setNotice(result === "unavailable" ? copy.adUnavailable : copy.adClosed),
  });
  const { selected: selectedAnswer, select } = useDelayedAnswer();
  const totalQuestions = questions.length;
  const question = Math.min(answers.length, puzzles.length - 1);
  const { presentation, choices: choiceOptions } = puzzles[question];
  const roundQuestion = question % roundSize + 1;
  const roundCount = totalQuestions / questionsPerRound;
  const completedRounds = run ? run.round - (step === "checkpoint" ? 0 : 1) : Math.floor(answers.length / roundSize);
  const stageCopy = intelligenceStageCopy[locale];
  const stageIndex = run ? (run.round - 1) % stageCopy.length : Math.floor(question / roundSize);
  const finishedStage = run ? stageIndex : completedRounds - 1;
  const nextStage = completedRounds % stageCopy.length;
  const roundLabel = (number: number) => intelligenceText(copy.round, {number});
  const roundScore = (number: number) => answers.slice((number - 1) * questionsPerRound, number * questionsPerRound)
    .filter(id => id === CORRECT_PUZZLE_CHOICE_ID).length;
  const score = run ? answers.filter(id => id === CORRECT_PUZZLE_CHOICE_ID).length : completedRounds ? roundScore(completedRounds) : 0;
  const reaction = score === questionsPerRound ? ui.perfectRound
    : completedRounds === roundCount / 2 ? ui.halfway
    : score >= 8 ? ui.sharpRound : ui.roundComplete;
  const nextRoundHref = step === "checkpoint" ? new URL(window.location.href) : null;
  if (nextRoundHref) {
    nextRoundHref.hash = "";
    nextRoundHref.searchParams.set(intelligenceStepParam, "questions");
    nextRoundHref.searchParams.set(intelligenceQuestionParam, String(completedRounds * roundSize + 1));
  }
  // Don't destroy an open GPT overlay as the next round renders beneath it.
  // Retire the slot after the first answer, before the next checkpoint.
  const checkpointSlot = step === "checkpoint" || (step === "question" && roundQuestion === 1)
    ? completedRounds : 0;
  useEffect(() => {
    if (!checkpointSlot) return;
    return mountQuizInterstitial(siteConfig.displayAdUnitPath, {rearm: "none", requestWithInitialLoadDisabled: true});
  }, [checkpointSlot]);
  const hits = step === "result" ? answers.map(choice => choice === CORRECT_PUZZLE_CHOICE_ID) : [];
  const total = hits.filter(Boolean).length;
  const careerResult = step === "result" ? matchIntelligenceCareers(hits, career, locale) : null;
  const mistakeCount = hits.length - total;
  let streak = 0;
  let bestStreak = 0;
  for (const hit of hits) {
    streak = hit ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  const showsAdNote = campaign !== false && (step === "landing" || (step === "prepare" && reviewReady));
  const headingId = "intelligence-heading";
  const noteId = "intelligence-reward-note";
  const adNote = showsAdNote ? <p className={styles.adNote} id={noteId} data-ad-disclosure>{copy.adNote}</p> : null;

  useLayoutEffect(() => {
    const isCampaign = hasNursePopup(window.location.search, window.location.pathname);
    const params = new URLSearchParams(window.location.search);
    setCampaign(isCampaign);
    try {
      const marker = params.get(intelligenceStepParam);
      const key = intelligenceSessionKey(locale);
      const history = window.history.state?.[intelligenceHistoryKey] as SavedProgress | undefined;
      let saved = history?.key === key ? JSON.stringify(history.progress) : null;
      if (!saved) saved = window.sessionStorage.getItem(key);
      const restored = readIntelligenceProgress(saved, marker, totalQuestions, isCampaign && params.has("fbclid"), endless);
      if (restored) {
        setProgress(restored);
        const restoredMarker = intelligencePageMarker(restored);
        if (restoredMarker !== marker) {
          writeProgressMarker(new URL(window.location.href), restoredMarker, {key, progress: restored});
          window.sessionStorage.setItem(key, JSON.stringify(restored));
        }
      }
    } catch {
      // Storage can be unavailable; the quiz still runs in memory.
    }
  }, [endless, locale, totalQuestions]);

  const syncPendingMarker = useCallback(() => {
    const pending = pendingMarker.current;
    if (!pending) return;
    const url = new URL(window.location.href);
    if (isAdHistoryEntry(url)) return;
    pendingMarker.current = null;
    // A real navigation must not inherit progress from the previous quiz URL.
    if (progressUrlScope(url) !== pending.scope) return;
    try {
      writeProgressMarker(url, pending.marker, pending.saved);
    } catch {
      // The active quiz can still continue without history access.
    }
  }, []);

  useLayoutEffect(() => {
    window.addEventListener("popstate", syncPendingMarker);
    window.addEventListener("hashchange", syncPendingMarker);
    return () => {
      window.removeEventListener("popstate", syncPendingMarker);
      window.removeEventListener("hashchange", syncPendingMarker);
    };
  }, [syncPendingMarker]);

  useLayoutEffect(() => {
    if (!busy) syncPendingMarker();
  }, [busy, syncPendingMarker]);

  useLayoutEffect(() => {
    if (step === "landing" || busy) return;
    heading.current?.focus({preventScroll: true});
    const scrollToTop = () => window.scrollTo({top: 0, behavior: "instant"});
    scrollToTop();
    // The browser can restore the old scroll position after a same-document transition.
    const frame = window.requestAnimationFrame(scrollToTop);
    return () => window.cancelAnimationFrame(frame);
  }, [step, question, reviewReady, busy]);

  useEffect(() => {
    if (step !== "result") return;
    try {
      const key = `intelligence:personal-best:career:${totalQuestions}:${locale}`;
      const value = window.localStorage.getItem(key);
      const previous = value !== null && /^\d{1,3}$/.test(value) && Number(value) <= totalQuestions ? Number(value) : null;
      if (previous === null || total > previous) window.localStorage.setItem(key, String(total));
      setRecord({score: Math.max(previous ?? 0, total), improved: previous !== null && total > previous});
    } catch {
      // The quiz is fully usable with browser storage disabled.
    }
  }, [locale, step, total, totalQuestions]);

  function showStep(next: IntelligenceProgressState) {
    const marker = intelligencePageMarker(next);
    const key = intelligenceSessionKey(locale);
    const saved = {key, progress: next};
    try {
      if (marker === null) window.sessionStorage.removeItem(key);
      else window.sessionStorage.setItem(key, JSON.stringify(next));
    } catch { /* History state can retain progress even if storage is unavailable. */ }
    try {
      const destination = new URL(window.location.href);
      // Let GPT remove its temporary entry on close before saving the quiz URL.
      if (isAdHistoryEntry(destination)) {
        pendingMarker.current = {scope: progressUrlScope(destination), marker, saved};
      } else {
        pendingMarker.current = null;
        writeProgressMarker(destination, marker, saved);
      }
    } catch {
      // Keep advancing in memory if session storage or history is unavailable.
    }
    setProgress(next);
  }

  function answer(choice: PuzzleChoiceId) {
    if (step !== "question" || busy) return;
    select(choice, () => {
      const nextAnswers = [...answers, choice];
      if (run) {
        if (nextAnswers.length < roundLength) return showStep({answers: nextAnswers, step: "question", run});
        const result = finishRound(run, nextAnswers);
        try {
          const saved = Number(window.localStorage.getItem(bestAgeKey));
          if (isAge(saved) && saved <= result.best) {
            result.best = saved;
            result.improved = false;
          } else window.localStorage.setItem(bestAgeKey, String(result.best));
        } catch { /* Keep the in-memory record when storage is blocked. */ }
        return showStep({answers: nextAnswers, step: "checkpoint", run: result});
      }
      const nextStep = nextAnswers.length === totalQuestions ? "prepare"
        : nextAnswers.length % questionsPerRound === 0 ? "checkpoint" : "question";
      showStep({answers: nextAnswers, step: nextStep});
    });
  }

  function start() {
    if (step !== "landing" || busy || campaign === null) return;
    setNotice("");
    const complete = () => {
      if (!endless) return showStep({answers: [], step: "question"});
      let best = null;
      try {
        const saved = Number(window.localStorage.getItem(bestAgeKey));
        if (isAge(saved)) best = saved;
      } catch { /* Private browsing may disable storage. */ }
      showStep({answers: [], step: "question", run: newRun(Date.now(), best)});
    };
    if (!campaign) return complete();
    void passRewardGate(complete, {unlockOnGrant: true});
  }

  function startFromLanding(event: MouseEvent<HTMLElement>) {
    if (step !== "landing" || event.defaultPrevented || !(event.target instanceof Element)) return;
    if (event.target.closest("button, a, input, select, textarea, summary, [data-ad-disclosure]")) return;
    const touchScreen = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    if (!touchScreen && !event.target.closest("[data-intelligence-landing]")) return;
    if (window.getSelection()?.isCollapsed !== false) start();
  }

  function seeResults() {
    if (step !== "prepare" || !reviewReady || busy || campaign === null) return;
    setNotice("");
    const complete = () => showStep({answers, step: "result"});
    if (!campaign) return complete();
    void passRewardGate(complete);
  }

  function replay() {
    showStep(initialProgress());
    resetPreparation();
    setRecord(null);
    setNotice("");
    trackedStart.current = false;
    window.requestAnimationFrame(() => {
      window.scrollTo({top: 0, behavior: "instant"});
      startButton.current?.focus({preventScroll: true});
    });
  }

  const rank = total === totalQuestions ? ["🏆", ui.flawless] : total >= totalQuestions * .85 ? ["⚡", ui.sharp]
    : total >= totalQuestions * .65 ? ["🎯", ui.rhythm] : ["🙌", ui.finished];

  return (
    <section className={styles.frame} data-intelligence-experience
      data-campaign={campaign || undefined} data-popup-resolved={campaign !== null || undefined}
      aria-labelledby={headingId} data-google-interstitial={step === "checkpoint" ? undefined : "false"} onClick={startFromLanding}
      onKeyDown={event => {
        if (step !== "question" || busy || selectedAnswer !== null || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        if (!/^[123]$/.test(event.key)) return;
        const choice = choiceOptions[Number(event.key) - 1];
        if (choice) {
          event.preventDefault();
          answer(choice.id);
        }
      }}>
      {step === "landing" ? (
        <div className={styles.landing} data-intelligence-landing>
          <span className={styles.brain} aria-hidden="true">🧠</span>
          <h1 id={headingId}>
            <span className={styles.publicTitle}>{copy.title}</span>
            <span className={styles.popupTitle}>{copy.popupTitle}</span>
          </h1>
          <p className={styles.intro}>{copy.intro}</p>
          <button ref={startButton} type="button" className={styles.primary} disabled={busy}
            aria-describedby={showsAdNote ? noteId : undefined} onClick={start}>
            {busy ? loadingLabel : copy.start}
            {!busy && <span aria-hidden="true" className={styles.arrow}>{locale === "ar" ? "←" : "→"}</span>}
          </button>
        </div>
      ) : step === "question" ? (
        <div className={styles.quiz} data-intelligence-question>
          <IntelligenceProgress label={copy.questionProgress} question={roundQuestion} total={roundSize}
            topic={stageCopy[stageIndex][0]} icon={intelligenceStages[stageIndex].icon}
            text={intelligenceText(copy.question, {number: roundQuestion, total: roundSize})} />
          <div className={styles.stem}>
            <h2 id={headingId} ref={heading} tabIndex={-1}>{puzzleText(presentation.question, locale)}</h2>
            {presentation.display && <p className={styles.stimulus} dir="ltr">{presentation.display}</p>}
          </div>
          <div className={`${styles.answers} ${styles.neutralAnswers}`} key={question} aria-busy={selectedAnswer !== null}>
            {choiceOptions.map(choice => (
              <PressFeedbackButton className={styles.answer} type="button" key={choice.id}
                selected={selectedAnswer === choice.id} aria-pressed={selectedAnswer === choice.id}
                data-google-interstitial="false" disabled={busy || selectedAnswer !== null}
                onClick={() => answer(choice.id)}>{puzzleText(choice.label, locale)}</PressFeedbackButton>
            ))}
          </div>
        </div>
      ) : nextRoundHref ? (
        <div className={styles.checkpoint} data-intelligence-checkpoint={completedRounds}>
          <div className={styles.checkpointHero}>
            <p className={styles.checkpointRound}>
              {roundLabel(completedRounds)} <span aria-hidden="true">·</span> <strong data-stage-title>{stageCopy[finishedStage][0]}</strong>
            </p>
            <div className={styles.scoreDial}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                {Array.from({length: roundSize}, (_, i) => (
                  <circle key={i} cx="60" cy="60" r="54" pathLength="100"
                    strokeDasharray={`${100 / roundSize - 2.8} 100`}
                    transform={`rotate(${i * 360 / roundSize - 90 + 5} 60 60)`}
                    data-completed={i < score || undefined} style={{animationDelay: `${i * 60}ms`}} />
                ))}
              </svg>
              <h2 id={headingId} ref={heading} tabIndex={-1} className={styles.checkpointScore}
                aria-label={run ? `Brain Age ${run.age}` : intelligenceText(copy.score, {score, total: roundSize})}>
                {run ? <AgeReveal run={run} /> : <bdi dir="ltr">{score}<span> / {roundSize}</span></bdi>}
              </h2>
            </div>
            {run ? <div className={styles.ageStats}>
              <strong>{score} / {roundSize} correct</strong>
              <span data-brain-best={run.best}>{run.improved ? "🏆 New best" : "Personal best"}: {run.best}</span>
            </div> : <p className={styles.checkpointReaction}>
              {score === questionsPerRound ? <span aria-hidden="true">🏆</span> : (
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="11" fill="#158453" />
                  <path d="m7 12 3.5 3.5L17 9" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              {reaction}
            </p>}
          </div>
          <div className={styles.checkpointNext} data-stage-preview>
            <span className={styles.nextIcon} aria-hidden="true">{intelligenceStages[nextStage].icon}</span>
            <div>
              <p>{ui.nextTopic} · {roundLabel(completedRounds + 1)}{run && ` · ${difficultyNames[nextLevel(run.level, score) - 1]}`}</p>
              <strong>{stageCopy[nextStage][0]}</strong>
              <p className={styles.teaser}>{stageCopy[nextStage][1]}</p>
            </div>
          </div>
          <a className={styles.primary} href={nextRoundHref.href} data-next-round data-google-interstitial="true"
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              showStep(run ? {answers: [], step: "question", run: advanceRound(run, puzzles, score)} : {answers, step: "question"});
            }}>
            {copy.nextRound}<span aria-hidden="true" className={styles.arrow}>{locale === "ar" ? "←" : "→"}</span>
          </a>
        </div>
      ) : step === "prepare" ? (
        <div className={styles.checkpoint} data-intelligence-prepare={reviewReady ? "ready" : "calculating"}>
          <QuizResultPreparation stage={calculationStage} phases={[ui.calculationGather, ui.calculationCheck, ui.calculationPrepare]}
            headingId={headingId} headingRef={heading} calculating={ui.calculating} complete={copy.complete}
            nudge={ui.calculationNudge} icon="🧠" readyNote={copy.resultsReady} buttonLabel={copy.finalResults}
            loadingLabel={loadingLabel} busy={busy} adNoteId={showsAdNote ? noteId : undefined}
            roundSummary={<p className={styles.kicker} data-stage-title>
              {intelligenceStages[finishedStage].icon} {stageCopy[finishedStage][0]} · <bdi dir="ltr">{score} / {questionsPerRound}</bdi>
            </p>}
            arrow={locale === "ar" ? "←" : "→"} onContinue={seeResults} />
        </div>
      ) : (
        <div className={styles.results} data-intelligence-results>
          <div className={styles.scoreHero}>
            <span className={styles.celebration} aria-hidden="true">{rank[0]}</span>
            <p className={styles.kicker}>{intelligenceText(ui.everything, {total: totalQuestions})}</p>
            <h2 id={headingId} ref={heading} tabIndex={-1} aria-label={intelligenceText(copy.score, {score: total, total: totalQuestions})}>
              <bdi dir="ltr">{total} / {totalQuestions}</bdi>
            </h2>
            <p className={styles.reaction} data-intelligence-job-match={careerResult ? true : undefined}>{careerResult?.title ?? rank[1]}</p>
            {careerResult && <>
              <p className={styles.careerDetail}>{careerResult.detail}</p>
              <p className={styles.careerDetail} data-intelligence-skill-breakdown>
                {puzzleText(careerResult.breakdown.map(area => `${area.label}: ${area.score}/${area.total}`).join(" · "), locale)}
              </p>
            </>}
            {record && <p className={styles.record}>{record.improved ? ui.newRecord : intelligenceText(ui.record, {score: record.score, total: totalQuestions})}</p>}
          </div>
          <dl className={styles.stats}>
            <div><dt>{ui.bestStreak}</dt><dd>{bestStreak}</dd></div>
            <div><dt>{ui.correctCount}</dt><dd>{total}</dd></div>
            <div><dt>{ui.incorrectCount}</dt><dd>{mistakeCount}</dd></div>
          </dl>
          <details className={styles.breakdown}>
            <summary>{ui.breakdown}</summary>
            <ol>{Array.from({length: roundCount}, (_, index) => (
              <li key={index}><span>{intelligenceStages[index].icon} {stageCopy[index][0]}</span><strong><bdi dir="ltr">{roundScore(index + 1)} / {questionsPerRound}</bdi></strong></li>
            ))}</ol>
          </details>
          <div className={styles.review}>
            <h3 id="intelligence-answer-review">{copy.quickReview}</h3>
            <ol aria-labelledby="intelligence-answer-review">
              {questions.map((item, index) => {
                const chosen = item.choices.find(choice => choice.id === answers[index]);
                const correct = item.choices.find(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID);
                return (
                  <li key={item.prompt} data-correct={hits[index]}>
                    <strong>{puzzleText(item.prompt, locale)}</strong>
                    <p>{copy.yourAnswer} {chosen && puzzleText(chosen.label, locale)}</p>
                    <p><strong>{copy.correctAnswer}</strong> {correct && puzzleText(correct.label, locale)}</p>
                    {item.explanation && <p><strong>{career.why}</strong> {puzzleText(item.explanation, locale)}</p>}
                  </li>
                );
              })}
            </ol>
          </div>
          <button type="button" className={styles.primary} onClick={replay}>{ui.replay}</button>
          <p className={styles.disclaimer}>{copy.quickDisclaimer}</p>
        </div>
      )}
      {(notice || adNote) && <div className={styles.screenMessages}>
        {notice && <p className={styles.notice} role="status">{notice}</p>}
        {adNote}
      </div>}
    </section>
  );
}
