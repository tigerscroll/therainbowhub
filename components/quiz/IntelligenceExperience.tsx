"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useStrictRewardedCheckpoint } from "@/components/experience/useStrictRewardedCheckpoint";
import { matchIntelligenceCareers, type CareerQuestion, type CareerResultCopy } from "@/lib/intelligenceCareer";
import type { IntelligenceQuestion } from "@/lib/intelligenceShortQuiz";
import { intelligenceText, type IntelligenceCopy } from "@/lib/intelligenceCopy";
import { intelligenceGameCopy } from "@/lib/intelligenceGameCopy";
import { intelligenceStages, intelligenceStageCopy } from "@/lib/intelligenceStages";
import { CORRECT_PUZZLE_CHOICE_ID, type PuzzleChoiceId } from "@/lib/intelligenceRounds";
import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import { intelligenceHistoryKey, intelligencePageMarker, intelligenceQuestionParam, intelligenceSessionKey, intelligenceStepParam, questionsPerRound as translatedStageSize, readIntelligenceProgress, type IntelligenceProgressState } from "@/lib/intelligenceSession";
import { hasNursePopup } from "@/lib/nursePopup";
import { siteConfig } from "@/lib/siteConfig";
import { iqStageSize, iqSummary } from "@/lib/iqScore";
import { iqStages } from "@/lib/quickIntelligence";
import { IqScoreCard } from "./IqScoreCard";
import { trackInterstitialQuizStart, trackRewardedQuizStart } from "@/lib/tracking";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { mountQuizInterstitial } from "./interstitialAds";
import { QuizResultPreparation, useQuizResultPreparation } from "./QuizResultPreparation";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./IntelligenceExperience.module.css";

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
  if (marker === "questions" && saved.progress.answers.length > 0) url.searchParams.set(intelligenceQuestionParam, String(saved.progress.answers.length + 1));
  else url.searchParams.delete(intelligenceQuestionParam);
  window.history.replaceState({...window.history.state, [intelligenceHistoryKey]: marker ? saved : null}, "", url.href);
}

function puzzleText(text: string, locale: IntelligenceLocale) {
  if (locale !== "ar") return text;
  // Keep maths and Latin puzzle codes in their written order inside RTL prose.
  return text.split(/(\b[A-Z]+\d*(?:, [A-Z]+\d*)*\b|\d+(?:[.:]\d+|[²³])*(?:[%°])?(?:\s*[,\/×÷+−–]\s*\d+(?:[.:]\d+|[²³])*(?:[%°])?)*)/gu)
    .map((part, index) => index % 2 ? <bdi dir="ltr" key={index}>{part}</bdi> : part);
}

type IntelligenceProps = {
  copy: IntelligenceCopy;
  loadingLabel: string;
} & (
  | { locale: "en"; questions: readonly IntelligenceQuestion[]; career?: never }
  | { locale: Exclude<IntelligenceLocale, "en">; questions: readonly CareerQuestion[]; career: CareerResultCopy }
);

export function IntelligenceExperience({ copy, questions, loadingLabel, locale, career }: IntelligenceProps) {
  const ui = intelligenceGameCopy[locale];
  const iqTest = locale === "en";
  const questionsPerRound = iqTest ? iqStageSize : translatedStageSize;
  const [studyDone, setStudyDone] = useState(false);
  const [campaign, setCampaign] = useState<boolean | null>(null);
  const [progress, setProgress] = useState<IntelligenceProgressState>(initialProgress);
  const { step, answers } = progress;
  const [notice, setNotice] = useState("");
  const { stage: calculationStage, ready: reviewReady, reset: resetPreparation } = useQuizResultPreparation(step === "prepare");
  const [record, setRecord] = useState<{score: number; improved: boolean} | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startButton = useRef<HTMLButtonElement | HTMLAnchorElement>(null);
  const trackedStart = useRef(false);
  const pendingMarker = useRef<{scope: string; marker: string | null; saved: SavedProgress} | null>(null);
  const onAdStarted = useCallback(() => {
    if (step !== "landing" || trackedStart.current) return;
    trackedStart.current = true;
    trackRewardedQuizStart();
  }, [step]);
  const { busy, passRewardGate } = useStrictRewardedCheckpoint({
    preload: !iqTest && campaign === true && step === "landing",
    onAdStarted,
    onIncomplete: result => setNotice(result === "unavailable" ? copy.adUnavailable : copy.adClosed),
  });
  const { selected: selectedAnswer, select } = useDelayedAnswer();
  const totalQuestions = questions.length;
  const question = Math.min(answers.length, totalQuestions - 1);
  const { presentation, choices: choiceOptions } = questions[question];
  const roundQuestion = question % questionsPerRound + 1;
  const roundCount = totalQuestions / questionsPerRound;
  const completedRounds = Math.floor(answers.length / questionsPerRound);
  const stageCopy = intelligenceStageCopy[locale];
  const stageIndex = Math.floor(question / questionsPerRound);
  const studying = iqTest && (stageIndex === 3 || stageIndex === 17);
  const topic = (index: number) => iqTest ? iqStages[index][1] : stageCopy[index][0];
  const icon = (index: number) => iqTest ? iqStages[index][0] : intelligenceStages[index].icon;
  const finishedStage = completedRounds - 1;
  const roundLabel = (number: number) => intelligenceText(copy.round, {number});
  const roundScore = (number: number) => answers.slice((number - 1) * questionsPerRound, number * questionsPerRound)
    .filter(id => id === CORRECT_PUZZLE_CHOICE_ID).length;
  const score = completedRounds ? roundScore(completedRounds) : 0;
  const reaction = score === questionsPerRound ? ui.perfectRound
    : completedRounds === roundCount / 2 ? ui.halfway
    : score >= 8 ? ui.sharpRound : ui.roundComplete;
  // Native links give GPT a real navigation opportunity. No slot is mounted
  // on an English question, on preparation or alongside the final reward.
  const entry = iqTest && step === "landing";
  const navigation = entry || step === "checkpoint";
  const nextRoundHref = navigation && campaign !== null ? new URL(window.location.href) : null;
  if (nextRoundHref) {
    nextRoundHref.hash = "";
    nextRoundHref.searchParams.set(intelligenceStepParam, iqTest ? "begin" : "questions");
    nextRoundHref.searchParams.set(intelligenceQuestionParam, String(answers.length + 1));
  }
  const checkpointSlot = iqTest ? (navigation && campaign !== null ? completedRounds + 1 : 0)
    : step === "checkpoint" || (step === "question" && roundQuestion === 1) ? completedRounds : 0;
  useEffect(() => {
    if (!checkpointSlot) return;
    return mountQuizInterstitial(siteConfig.displayAdUnitPath, {
      rearm: "none", requestWithInitialLoadDisabled: true,
      onViewable: entry ? trackInterstitialQuizStart : undefined,
    });
  }, [checkpointSlot, entry]);
  const hits = step === "result" ? answers.map(choice => choice === CORRECT_PUZZLE_CHOICE_ID) : [];
  const total = hits.filter(Boolean).length;
  const careerResult = step === "result" && career ? matchIntelligenceCareers(hits, career, locale, questions) : null;
  const mistakeCount = hits.length - total;
  let streak = 0;
  let bestStreak = 0;
  for (const hit of hits) {
    streak = hit ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  const showsAdNote = campaign !== false && ((!iqTest && step === "landing") || (step === "prepare" && reviewReady));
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
      let restored = readIntelligenceProgress(saved, marker, totalQuestions, !iqTest && isCampaign && params.has("fbclid"), questionsPerRound);
      if (iqTest && marker === "begin") {
        const count = Number(params.get(intelligenceQuestionParam)) - 1;
        const previous = readIntelligenceProgress(saved, `r${count / questionsPerRound}-complete`, totalQuestions, false, questionsPerRound);
        if (count === 0 || previous) restored = {step: "question", answers: previous?.answers ?? []};
      }
      if (restored) {
        setProgress(restored);
        const restoredMarker = intelligencePageMarker(restored, questionsPerRound);
        if (restoredMarker !== marker) {
          writeProgressMarker(new URL(window.location.href), restoredMarker, {key, progress: restored});
          window.sessionStorage.setItem(key, JSON.stringify(restored));
        }
      }
    } catch {
      // Storage can be unavailable; the quiz still runs in memory.
    }
  }, [iqTest, locale, questionsPerRound, totalQuestions]);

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
  }, [step, question, studyDone, reviewReady, busy]);

  useEffect(() => {
    if (step !== "result" && !(iqTest && step === "checkpoint")) return;
    const current = iqTest ? iqSummary(answers).best : total;
    try {
      const key = iqTest ? `${intelligenceSessionKey(locale)}:best` : `intelligence:personal-best:career:${totalQuestions}:${locale}`;
      const value = window.localStorage.getItem(key);
      const previous = value !== null && /^\d{1,3}$/.test(value) && Number(value) <= (iqTest ? 170 : totalQuestions) ? Number(value) : null;
      if (previous === null || current > previous) window.localStorage.setItem(key, String(current));
      setRecord({score: Math.max(previous ?? 0, current), improved: previous !== null && current > previous});
    } catch {
      // The quiz is fully usable with browser storage disabled.
    }
  }, [answers, locale, iqTest, step, total, totalQuestions]);

  function showStep(next: IntelligenceProgressState) {
    const marker = intelligencePageMarker(next, questionsPerRound);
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
    if (step !== "question" || busy || (studying && !studyDone)) return;
    select(choice, () => {
      setStudyDone(false);
      const nextAnswers = [...answers, choice];
      const nextStep = nextAnswers.length === totalQuestions ? "prepare"
        : nextAnswers.length % questionsPerRound === 0 ? "checkpoint" : "question";
      showStep({answers: nextAnswers, step: nextStep});
    });
  }

  function navigateStage(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (iqTest && nextRoundHref) {
      try {
        window.sessionStorage.setItem(intelligenceSessionKey(locale), JSON.stringify(progress));
        return;
      } catch { /* Without session storage, keep playing in this document. */ }
    }
    event.preventDefault();
    showStep({answers, step: "question"});
  }

  function start() {
    if (step !== "landing" || busy || campaign === null) return;
    setNotice("");
    const complete = () => showStep({answers: [], step: "question"});
    if (!campaign) return complete();
    void passRewardGate(complete, {unlockOnGrant: true});
  }

  function startFromLanding(event: MouseEvent<HTMLElement>) {
    if (step !== "landing" || event.defaultPrevented || !(event.target instanceof Element)) return;
    if (event.target.closest("button, a, input, select, textarea, summary, [data-ad-disclosure]")) return;
    const touchScreen = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    if (!touchScreen && !event.target.closest("[data-intelligence-landing]")) return;
    if (window.getSelection()?.isCollapsed === false) return;
    if (iqTest) startButton.current?.click();
    else start();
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

  const Review = iqTest ? "details" : "div";
  const ReviewTitle = iqTest ? "summary" : "h3";
  const rank = total === totalQuestions ? ["🏆", ui.flawless] : total >= totalQuestions * .85 ? ["⚡", ui.sharp]
    : total >= totalQuestions * .65 ? ["🎯", ui.rhythm] : ["🙌", ui.finished];

  return (
    <section className={styles.frame} data-intelligence-experience
      data-campaign={campaign || undefined} data-popup-resolved={campaign !== null || undefined}
      aria-labelledby={headingId} data-google-interstitial={navigation ? undefined : "false"} onClick={startFromLanding}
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
          {iqTest ? (
            <a ref={node => { startButton.current = node; }} className={styles.primary}
              href={nextRoundHref?.href ?? "?iqStep=begin&iqQuestion=1"} data-google-interstitial="true"
              onClick={navigateStage}>
              {copy.start}<span aria-hidden="true" className={styles.arrow}>→</span>
            </a>
          ) : <button ref={node => { startButton.current = node; }} type="button" className={styles.primary} disabled={busy}
            aria-describedby={showsAdNote ? noteId : undefined} onClick={start}>
            {busy ? loadingLabel : copy.start}
            {!busy && <span aria-hidden="true" className={styles.arrow}>{locale === "ar" ? "←" : "→"}</span>}
          </button>}
        </div>
      ) : step === "question" ? (
        <div className={styles.quiz} data-intelligence-question>
          <IntelligenceProgress label={copy.questionProgress} question={roundQuestion} total={questionsPerRound}
            topic={topic(stageIndex)} icon={icon(stageIndex)}
            text={intelligenceText(copy.question, {number: roundQuestion, total: questionsPerRound})} />
          {studying && !studyDone ? <>
            <div className={styles.stem}>
              <h2 id={headingId} ref={heading} tabIndex={-1}>Remember this sequence</h2>
              <p className={styles.stimulus}>{presentation.display}</p>
            </div>
            <button className={styles.primary} type="button" onClick={() => setStudyDone(true)}>Reveal Question</button>
          </> : <>
          <div className={styles.stem}>
            <h2 id={headingId} ref={heading} tabIndex={-1}>{puzzleText(presentation.question, locale)}</h2>
            {!studying && presentation.display && <p className={styles.stimulus} dir="ltr">{presentation.display}</p>}
          </div>
          <div className={`${styles.answers} ${styles.neutralAnswers}`} key={question} aria-busy={selectedAnswer !== null}>
            {choiceOptions.map(choice => (
              <PressFeedbackButton className={styles.answer} type="button" key={choice.id}
                selected={selectedAnswer === choice.id} aria-pressed={selectedAnswer === choice.id}
                data-google-interstitial="false" disabled={busy || selectedAnswer !== null}
                onClick={() => answer(choice.id)}>{puzzleText(choice.label, locale)}</PressFeedbackButton>
            ))}
          </div>
          </>}
        </div>
      ) : step === "checkpoint" && nextRoundHref ? (
        <div className={styles.checkpoint} data-intelligence-checkpoint={completedRounds}>
          {iqTest ? <>
            <h2 id={headingId} ref={heading} tabIndex={-1} className={styles.stageHeading}>Stage {completedRounds} complete!</h2>
            <p className={styles.stageResult}>{topic(finishedStage)} · {score} / {questionsPerRound} correct</p>
            <IqScoreCard answers={answers} best={record?.score} />
          </> : <div className={styles.checkpointHero}>
            <p className={styles.checkpointRound}>
              {roundLabel(completedRounds)} <span aria-hidden="true">·</span> <strong data-stage-title>{stageCopy[finishedStage][0]}</strong>
            </p>
            <div className={styles.scoreDial}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                {Array.from({length: questionsPerRound}, (_, i) => (
                  <circle key={i} cx="60" cy="60" r="54" pathLength="100"
                    strokeDasharray={`${100 / questionsPerRound - 2.8} 100`}
                    transform={`rotate(${i * 360 / questionsPerRound - 90 + 5} 60 60)`}
                    data-completed={i < score || undefined} style={{animationDelay: `${i * 60}ms`}} />
                ))}
              </svg>
              <h2 id={headingId} ref={heading} tabIndex={-1} className={styles.checkpointScore}
                aria-label={intelligenceText(copy.score, {score, total: questionsPerRound})}>
                <bdi dir="ltr">{score}<span> / {questionsPerRound}</span></bdi>
              </h2>
            </div>
            <p className={styles.checkpointReaction}>
              {score === questionsPerRound ? <span aria-hidden="true">🏆</span> : (
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="11" fill="#158453" />
                  <path d="m7 12 3.5 3.5L17 9" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              {reaction}
            </p>
          </div>}
          <div className={styles.checkpointNext} data-stage-preview>
            <span className={styles.nextIcon} aria-hidden="true">{icon(completedRounds)}</span>
            <div>
              <p>{ui.nextTopic}{!iqTest && ` · ${roundLabel(completedRounds + 1)}`}</p>
              <strong>{topic(completedRounds)}</strong>
              <p className={styles.teaser}>{iqTest ? iqStages[completedRounds][2] : stageCopy[completedRounds][1]}</p>
            </div>
          </div>
          <a className={styles.primary} href={nextRoundHref.href} data-next-round data-google-interstitial="true"
            onClick={navigateStage}>
            {iqTest ? "Continue" : copy.nextRound}<span aria-hidden="true" className={styles.arrow}>{locale === "ar" ? "←" : "→"}</span>
          </a>
        </div>
      ) : step === "prepare" ? (
        <div className={styles.checkpoint} data-intelligence-prepare={reviewReady ? "ready" : "calculating"}>
          <QuizResultPreparation stage={calculationStage} phases={[ui.calculationGather, ui.calculationCheck, ui.calculationPrepare]}
            headingId={headingId} headingRef={heading} calculating={ui.calculating} complete={iqTest ? "Your score is ready" : copy.complete}
            nudge={ui.calculationNudge} icon="🧠" readyNote={copy.resultsReady} buttonLabel={iqTest ? "See My IQ" : copy.finalResults}
            loadingLabel={loadingLabel} busy={busy} adNoteId={showsAdNote ? noteId : undefined}
            roundSummary={iqTest ? <p className={styles.kicker}>Stage {completedRounds} · {score} / {questionsPerRound} correct</p> : <p className={styles.kicker} data-stage-title>
              {intelligenceStages[finishedStage].icon} {stageCopy[finishedStage][0]} · <bdi dir="ltr">{score} / {questionsPerRound}</bdi>
            </p>}
            arrow={locale === "ar" ? "←" : "→"} onContinue={seeResults} />
        </div>
      ) : (
        <div className={styles.results} data-intelligence-results>
          {iqTest ? <>
            <h2 id={headingId} ref={heading} tabIndex={-1} className={styles.stageHeading}>Test complete!</h2>
            <p className={styles.stageResult}>{total} / {totalQuestions} correct</p>
            <IqScoreCard final answers={answers} best={record?.score} />
            <p className={styles.disclaimer}>For entertainment only. This game score is not a clinical IQ assessment.</p>
          </> : <div className={styles.scoreHero}>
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
          </div>}
          <dl className={styles.stats}>
            <div><dt>{ui.bestStreak}</dt><dd>{bestStreak}</dd></div>
            <div><dt>{ui.correctCount}</dt><dd>{total}</dd></div>
            <div><dt>{ui.incorrectCount}</dt><dd>{mistakeCount}</dd></div>
          </dl>
          <details className={styles.breakdown}>
            <summary>{iqTest ? "Stage Breakdown" : ui.breakdown}</summary>
            <ol>{Array.from({length: roundCount}, (_, index) => (
              <li key={index}><span>{icon(index)} {topic(index)}</span><strong><bdi dir="ltr">{roundScore(index + 1)} / {questionsPerRound}</bdi></strong></li>
            ))}</ol>
          </details>
          <Review className={styles.review}>
            <ReviewTitle id="intelligence-answer-review">{copy.quickReview}</ReviewTitle>
            <ol aria-labelledby="intelligence-answer-review">
              {questions.map((item, index) => {
                const chosen = item.choices.find(choice => choice.id === answers[index]);
                const correct = item.choices.find(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID);
                return (
                  <li key={item.prompt} data-correct={hits[index]}>
                    <strong>{puzzleText(item.prompt, locale)}</strong>
                    <p>{copy.yourAnswer} {chosen && puzzleText(chosen.label, locale)}</p>
                    <p><strong>{copy.correctAnswer}</strong> {correct && puzzleText(correct.label, locale)}</p>
                    {item.explanation && <p><strong>{career?.why ?? "Why:"}</strong> {puzzleText(item.explanation, locale)}</p>}
                  </li>
                );
              })}
            </ol>
          </Review>
          <button type="button" className={styles.primary} onClick={replay}>{ui.replay}</button>
          {!iqTest && <p className={styles.disclaimer}>{copy.quickDisclaimer}</p>}
        </div>
      )}
      {(notice || adNote) && <div className={styles.screenMessages}>
        {notice && <p className={styles.notice} role="status">{notice}</p>}
        {adNote}
      </div>}
    </section>
  );
}
