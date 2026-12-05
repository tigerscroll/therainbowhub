"use client";

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";

import { ExperienceLanding } from "@/components/experience/ExperienceLanding";
import { ExperienceIcon } from "@/components/experience/ExperienceIcon";
import { signalSpaNavigation } from "@/components/experience/spaNavigation";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import type { SupportedLocale, Translations } from "@/lib/i18n";
import type { Quiz, QuizQuestion, QuizRecommendation } from "@/lib/quizzes";
import { siteConfig } from "@/lib/siteConfig";
import { trackInterstitialQuizStart } from "@/lib/tracking";
import { getStageCompletionPercentage } from "./engineState";
import { quizStartSelector, takeEarlyQuizStart } from "./earlyQuizStart";
import { getQuizStorageKey, isProgressTimestampFresh, quizProgressSignaturesMatch, readQuizProgress, removeQuizProgress, writeQuizProgress, STORAGE_VERSION } from "./progressStorage";
import { QuestionMedia, QuestionRenderer } from "./QuestionRenderer";
import { QuestionDisplayAd } from "./QuestionDisplayAd";
import { QuizText } from "./QuizText";
import { QuizAbout } from "./QuizAbout";
import { QuizOptionsResult } from "./QuizOptionsResult";
import { scrollQuizToTop } from "./scrollToTop";
import { resolveArtworkVariant, resolveProfileArtwork } from "./profileArtwork";
import { QuizRecommendations } from "./QuizRecommendations";
import { scoreQuiz, type QuizAnswers } from "./scoring";
import { getChapterAnswers } from "./engagement";
import { mountQuizInterstitial } from "./interstitialAds";

type QuizEngineProps = {
  onReady?: () => void;
  locale: SupportedLocale;
  quiz: Quiz;
  recommendations: QuizRecommendation[];
  translations: Translations;
};

type QuizScreen = "landing" | "question" | "preparing" | "checkpoint" | "results";
type SavedScreen = Exclude<QuizScreen, "landing">;

const RESULT_PREPARATION_FALLBACK_MS = 1600;
const RESULT_READY_CTA_DELAY_MS = 600;
const focusedLandingQuizzes = new Set(["years-left", "years-left2", "memory", "harvard", "cambridge", "oxford"]);

type SavedProgress = {
  version: typeof STORAGE_VERSION;
  signature: string;
  answers: Record<string, string>;
  questionIndex: number;
  completedStage: number;
  screen: SavedScreen;
  studiedQuestions?: string[];
  reviewUnlocked?: boolean;
  updatedAt: string;
};

type RestoredProgress = Omit<SavedProgress, "answers"> & { answers: QuizAnswers };

function trackQuizComplete(quiz: Quiz, locale: SupportedLocale) {
  if (typeof window === "undefined") return;
  window.fbq?.("trackCustom", "QuizComplete", { quiz_slug: quiz.slug, locale });
}

function formatSocialProof(template: string, count: number, locale: SupportedLocale) {
  return template.replace("{count}", new Intl.NumberFormat(locale).format(count));
}

function safeSavedProgress(raw: unknown, quiz: Quiz, signature: string): RestoredProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const saved = raw as Partial<SavedProgress>;
  if (saved.version !== STORAGE_VERSION || !quizProgressSignaturesMatch(saved.signature, signature)) return null;
  if (!isProgressTimestampFresh(saved.updatedAt)) return null;
  if (!Number.isInteger(saved.questionIndex) || saved.questionIndex! < 0 || saved.questionIndex! >= quiz.questions.length) return null;
  if (!Number.isInteger(saved.completedStage) || saved.completedStage! < 0 || saved.completedStage! >= quiz.stages.length) return null;
  if (!saved.screen || !["question", "preparing", "checkpoint", "results"].includes(saved.screen)) return null;
  if (saved.reviewUnlocked !== undefined && typeof saved.reviewUnlocked !== "boolean") return null;

  const answers: QuizAnswers = {};
  if (saved.answers && typeof saved.answers === "object") {
    quiz.questions.forEach((question) => {
      const answer = saved.answers?.[question.id];
      if (typeof answer !== "string") return;
      const answerIndex = question.choiceIds.indexOf(answer);
      if (answerIndex >= 0) answers[question.id] = answerIndex;
    });
  }

  return { ...saved, answers } as RestoredProgress;
}

export function QuizEngine({ locale, quiz, recommendations, translations, onReady }: QuizEngineProps) {
  const startsOnQuestion = quiz.engine.startOnLoad || Boolean(quiz.questions[0]?.study?.rewarded);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [pendingAnswer, setPendingAnswer] = useState<{ questionId: string; choiceIndex: number }>();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [completedStage, setCompletedStage] = useState(0);
  const [screen, setScreen] = useState<QuizScreen>(() => startsOnQuestion ? "question" : "landing");
  const [hydrated, setHydrated] = useState(false);
  const [startOverlay, setStartOverlay] = useState(false);
  const starting = useRef(false);
  const landingRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => { if (hydrated) onReady?.(); }, [hydrated, onReady]);
  const [studiedQuestions, setStudiedQuestions] = useState<string[]>([]);
  const [reviewUnlocked, setReviewUnlocked] = useState(false);
  const [checkpointCtaReady, setCheckpointCtaReady] = useState(false);
  const preloadedArtwork = useRef(new Set<string>());
  const cancelScroll = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelScroll.current?.(), []);
  const progressSignature = useMemo(
    () => JSON.stringify({
      engine: {
        flow: quiz.engine.flow,
        scoring: quiz.engine.scoring,
        startOnLoad: quiz.engine.startOnLoad,
        hardRefreshCheckpoints: quiz.engine.hardRefreshCheckpoints,
        hardRefreshQuestions: quiz.engine.hardRefreshQuestions,
        targetRatio: quiz.engine.targetRatio,
        estimate: quiz.engine.estimate,
        derivedScore: quiz.engine.derivedScore,
        tieBreaks: quiz.engine.tieBreaks,
        match: quiz.engine.match,
        career: quiz.career,
      },
      stages: quiz.stages,
      questions: quiz.questions.map((question) => [
        question.id,
        question.stage,
        question.presentation,
        question.context,
        question.visual,
        question.image,
        question.prompt,
        question.choiceIds,
        question.choices,
        question.icons,
        question.memoryItems,
        question.study ? [question.study.presentation, question.study.items, question.study.durationMs, question.study.mode, question.study.rewarded] : null,
        question.answerIndex,
        question.correctAnswerId,
        question.calibrationValues,
        question.choiceProfileIds,
        question.choiceWeights,
        question.category,
        question.reasoningSteps,
        question.interactionStyle,
      ]),
      results: {
        profiles: quiz.result.profiles.map((profile) => [profile.id, profile.minRatio]),
        dimensions: quiz.result.scoreDimensions,
      },
    }),
    [quiz],
  );
  const storageKey = getQuizStorageKey(quiz.slug, locale);
  const { busy: adBusy, cancelGate, runGate } = useRewardedGate({
    attempts: quiz.engine.rewarded.attempts,
    preload: Boolean(quiz.engine.startPrelude?.preload && hydrated && screen === "landing" && !startOverlay),
  });
  const currentQuestion = quiz.questions[questionIndex];
  const isChapterFlow = quiz.engine.flow.type === "staged" && quiz.stages.length === 10;
  const selectedAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const firstAnswerReward = quiz.engine.startOnLoad && quiz.engine.rewarded.start && questionIndex === 0;
  const studyComplete = currentQuestion ? studiedQuestions.includes(currentQuestion.id) : true;
  const currentStage = currentQuestion?.stage ?? 0;
  const stageQuestions = quiz.questions.filter((question) => question.stage === currentStage);
  const stageQuestionIndex = Math.max(0, stageQuestions.findIndex((question) => question.id === currentQuestion?.id));
  const progress = getStageCompletionPercentage(quiz.questions, answers, currentStage);
  const showCompletion = quiz.engine.hardRefreshQuestions === true;
  const questionProgress = showCompletion ? Math.round(stageQuestionIndex * 100 / stageQuestions.length) : progress;
  const completionLabel = (value: number) => translations.quiz.progressComplete.replace("{value}", String(value));
  const result = useMemo(() => scoreQuiz(quiz, answers), [answers, quiz]);

  useEffect(() => {
    if (!hydrated || !quiz.engine.interstitials) return;
    const onViewable = quiz.engine.metaQuizStartOnViewable ? trackInterstitialQuizStart : undefined;
    if (quiz.engine.interstitialAdUnit === "rewarded") return mountQuizInterstitial(siteConfig.rewardedAdUnitPath, {
      rearm: "quiz-input",
      onViewable,
    });
    return mountQuizInterstitial(siteConfig.displayAdUnitPath, { onViewable });
  }, [hydrated, quiz.engine.interstitials, quiz.engine.interstitialAdUnit, quiz.engine.metaQuizStartOnViewable]);

  useLayoutEffect(() => {
    try {
      const stored = readQuizProgress(storageKey);
      const saved = stored ? safeSavedProgress(JSON.parse(stored), quiz, progressSignature) : null;
      if (saved) {
        if (quiz.engine.hardRefreshQuestions) {
          window.history.scrollRestoration = "manual";
          window.scrollTo({ top: 0, behavior: "instant" });
        }
        setAnswers(saved.answers);
        setQuestionIndex(saved.questionIndex);
        setCompletedStage(saved.completedStage);
        setScreen(saved.screen);
        setReviewUnlocked(saved.reviewUnlocked ?? false);
        setStudiedQuestions((saved.studiedQuestions ?? []).filter((id) => quiz.questions.some((question) => question.id === id && question.study)));
      } else if (stored) {
        removeQuizProgress(storageKey);
      }
    } catch {
      removeQuizProgress(storageKey);
    } finally {
      setHydrated(true);
      document.documentElement.classList.remove("quiz-resuming");
      document.documentElement.style.removeProperty("background");
      document.body.style.removeProperty("background");
    }
  }, [progressSignature, quiz, storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    // Progress restoration wins if there is an existing session to resume.
    const queued = takeEarlyQuizStart(storageKey);
    if (queued && screen === "landing") landingRef.current?.querySelector<HTMLElement>(quizStartSelector)?.click();
  }, [hydrated, screen, storageKey]);

  useEffect(() => {
    if (!hydrated || screen === "landing") return;
    const saved: SavedProgress = {
      version: STORAGE_VERSION,
      signature: progressSignature,
      answers: Object.fromEntries(quiz.questions.flatMap((question) => {
        const selectedIndex = answers[question.id];
        const answerId = selectedIndex === undefined ? undefined : question.choiceIds[selectedIndex];
        return answerId ? [[question.id, answerId]] : [];
      })),
      questionIndex,
      completedStage,
      screen,
      studiedQuestions,
      reviewUnlocked,
      updatedAt: new Date().toISOString(),
    };
    writeQuizProgress(storageKey, JSON.stringify(saved));
  }, [answers, completedStage, hydrated, progressSignature, questionIndex, reviewUnlocked, screen, storageKey, studiedQuestions]);

  useEffect(() => {
    // Warm only the current and next visual interaction. Decoding the next
    // question image ahead of time prevents a blank frame during navigation
    // without downloading the rest of an unreached quiz stage.
    const targetStage = screen === "checkpoint"
      ? Math.min(completedStage + 1, quiz.stages.length - 1)
      : currentStage;
    const stageVisualQuestions = quiz.questions
      .filter((question) => question.stage === targetStage && Boolean(question.image || question.icons?.some((icon) => icon.startsWith("/quizzes/"))));
    const firstUpcomingVisual = screen === "question"
      ? stageVisualQuestions.find((question) => quiz.questions.indexOf(question) > questionIndex)
      : stageVisualQuestions[0];
    const preloadQuestions = screen === "question"
      ? [currentQuestion, firstUpcomingVisual].filter((question): question is QuizQuestion => Boolean(question))
      : firstUpcomingVisual ? [firstUpcomingVisual] : [];
    const sources = preloadQuestions
      .flatMap((question) => [question.image?.src, ...(question.icons ?? [])])
      .filter((source): source is string => typeof source === "string" && source.startsWith("/quizzes/"));
    const artwork = quiz.theme.artwork;
    const checkpointVariantAssets = artwork?.checkpointVariants;
    const checkpointVariant = checkpointVariantAssets
      ? resolveArtworkVariant(quiz, answers, Object.keys(checkpointVariantAssets))
      : undefined;
    const checkpoint = (checkpointVariant ? checkpointVariantAssets?.[checkpointVariant]?.[currentStage] : undefined)
      ?? artwork?.checkpoints?.[currentStage];
    if (screen === "question" && checkpoint) sources.push(checkpoint);

    sources.forEach((source) => {
      if (preloadedArtwork.current.has(source)) return;
      preloadedArtwork.current.add(source);
      const image = new window.Image();
      image.decoding = "async";
      image.src = source;
      if (typeof image.decode === "function") void image.decode().catch(() => undefined);
    });
  }, [answers, completedStage, currentQuestion, currentStage, questionIndex, quiz, screen]);

  function scrollToTop(onTop?: () => void) {
    cancelScroll.current?.();
    cancelScroll.current = scrollQuizToTop(onTop, showCompletion ? "instant" : undefined);
  }

  function quizStepHref(step: number | "results" | `checkpoint-${number}`) {
    const fallback = `?quizStep=${step}`;
    if (typeof window === "undefined") return fallback;
    const url = new URL(window.location.href);
    url.searchParams.set("quizStep", String(step));
    return `${url.pathname}${url.search}${url.hash}`;
  }

  async function runRewardedGate(onComplete: () => void, scrollAfter = true) {
    await runGate(() => {
      onComplete();
      if (scrollAfter) scrollToTop();
    }, { scrollAfter: false, retryOnClose: false });
  }

  function reloadWithProgress(nextQuestionIndex: number, nextCompletedStage: number, nextScreen: "question" | "preparing" | "checkpoint") {
    const saved: SavedProgress = {
      version: STORAGE_VERSION,
      signature: progressSignature,
      answers: Object.fromEntries(quiz.questions.flatMap((question) => {
        const selectedIndex = answers[question.id];
        const answerId = selectedIndex === undefined ? undefined : question.choiceIds[selectedIndex];
        return answerId ? [[question.id, answerId]] : [];
      })),
      questionIndex: nextQuestionIndex,
      completedStage: nextCompletedStage,
      screen: nextScreen,
      studiedQuestions,
      reviewUnlocked,
      updatedAt: new Date().toISOString(),
    };
    if (!writeQuizProgress(storageKey, JSON.stringify(saved))) return false;
    if (quiz.engine.hardRefreshQuestions) window.history.scrollRestoration = "manual";
    window.location.reload();
    return true;
  }

  function moveForward() {
    const nextIndex = questionIndex + 1;
    if (nextIndex >= quiz.questions.length) {
      if (quiz.engine.directResults) {
        setCompletedStage(currentStage);
        setScreen("results");
        trackQuizComplete(quiz, locale);
        scrollToTop();
        return;
      }
      if ((quiz.engine.hardRefreshCheckpoints || quiz.engine.hardRefreshQuestions) && reloadWithProgress(questionIndex, currentStage, "preparing")) return;
      setCompletedStage(currentStage);
      setScreen("preparing");
      scrollToTop();
      return;
    }

    const nextQuestion = quiz.questions[nextIndex];
    if (quiz.engine.flow.type === "staged" && nextQuestion.stage !== currentStage) {
      if ((quiz.engine.hardRefreshCheckpoints || quiz.engine.hardRefreshQuestions) && reloadWithProgress(nextIndex, currentStage, "checkpoint")) return;
      setQuestionIndex(nextIndex);
      setCompletedStage(currentStage);
      setScreen("checkpoint");
      scrollToTop();
    } else {
      if (quiz.engine.hardRefreshQuestions && reloadWithProgress(nextIndex, completedStage, "question")) return;
      setQuestionIndex(nextIndex);
      setScreen("question");
      scrollToTop();
    }
  }

  useEffect(() => {
    if (screen !== "question" || selectedAnswer === undefined || quiz.engine.flow.advance !== "automatic") return;
    const delay = currentQuestion.advanceDelayMs ?? quiz.engine.advanceDelayMs;
    const timer = window.setTimeout(moveForward, quiz.engine.flow.feedback === "instant" ? 800 : delay);
    return () => window.clearTimeout(timer);
    // moveForward must retain the current answer and question for checkpoint saving.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAnswer, screen, currentQuestion?.id, currentQuestion?.advanceDelayMs, quiz.engine.advanceDelayMs]);

  useEffect(() => {
    if (screen !== "preparing") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const reducedMotionTimer = window.setTimeout(() => setScreen("checkpoint"), 0);
      return () => window.clearTimeout(reducedMotionTimer);
    }
    const timer = window.setTimeout(() => setScreen("checkpoint"), RESULT_PREPARATION_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [screen]);

  function completeResultPreparation() {
    setScreen((current) => current === "preparing" ? "checkpoint" : current);
  }

  useEffect(() => {
    if (screen !== "checkpoint") {
      setCheckpointCtaReady(false);
      return;
    }
    if (completedStage < quiz.stages.length - 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCheckpointCtaReady(true);
      return;
    }
    const timer = window.setTimeout(() => setCheckpointCtaReady(true), RESULT_READY_CTA_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [completedStage, quiz.stages.length, screen]);

  function answerQuestion(choiceIndex: number) {
    if (!hydrated || adBusy || !currentQuestion || (selectedAnswer !== undefined && quiz.engine.flow.advance !== "manual")) return false;
    const acceptAnswer = () => setAnswers((current) => ({ ...current, [currentQuestion.id]: choiceIndex }));
    if (firstAnswerReward) {
      setPendingAnswer({ questionId: currentQuestion.id, choiceIndex });
      void runRewardedGate(() => {
        acceptAnswer();
        setPendingAnswer(undefined);
        // Commit the next question with the answer before the completed ad's
        // first uncovered frame, without the normal answer-feedback delay.
        if (quiz.engine.flow.advance === "automatic") moveForward();
      }, false);
    } else acceptAnswer();
    return true;
  }

  function completeStudy() {
    if (!currentQuestion?.study) return;
    const complete = () => {
      setStudiedQuestions((current) => current.includes(currentQuestion.id) ? current : [...current, currentQuestion.id]);
      scrollToTop();
    };
    if (currentQuestion.study.rewarded) void runRewardedGate(complete);
    else complete();
  }

  function startQuiz() {
    if (adBusy || starting.current) return false;
    const begin = () => {
      setScreen("question");
      scrollToTop();
    };
    if (quiz.engine.rewarded.start && quiz.engine.startPrelude) {
      starting.current = true;
      setStartOverlay(true);
      void runGate(begin, {scrollAfter: false, retryOnClose: false, minimumVisibleDelayMs: quiz.engine.startPrelude.delayMs}).finally(() => {
        starting.current = false;
        setStartOverlay(false);
      });
    }
    else if (quiz.engine.rewarded.start) void runRewardedGate(begin, false);
    else begin();
  }

  function continueAfterCheckpoint() {
    const isFinalStage = completedStage >= quiz.stages.length - 1;
    const next = () => {
      if (isFinalStage) {
        setScreen("results");
        trackQuizComplete(quiz, locale);
      } else {
        setScreen("question");
      }
      scrollToTop();
    };
    if (quiz.engine.rewarded.stages) void runRewardedGate(next, false);
    else next();
  }

  function continueAfterCheckpointInSpa(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.pushState(null, "", event.currentTarget.href);
    continueAfterCheckpoint();
    signalSpaNavigation();
  }

  function unlockIncorrectAnswers() {
    void runRewardedGate(() => setReviewUnlocked(true), false);
  }

  function restartQuiz() {
    cancelGate();
    starting.current = false;
    setStartOverlay(false);
    removeQuizProgress(storageKey);
    setAnswers({});
    setPendingAnswer(undefined);
    setQuestionIndex(0);
    setCompletedStage(0);
    setStudiedQuestions([]);
    setReviewUnlocked(false);
    setScreen(startsOnQuestion ? "question" : "landing");
    scrollToTop();
  }

  if (startOverlay) {
    return (
      <section className="quiz-engine__start-overlay quiz-engine__card quiz-engine__continuous-shell" role="status" aria-live="polite" aria-busy="true">
        <div className="quiz-engine__start-loader">
          <span className="quiz-engine__start-spinner" aria-hidden="true" />
          <p>{translations.ad.quickStartNote}</p>
          <small>{translations.ad.closeTopRightNote}</small>
        </div>
      </section>
    );
  }

  if (screen === "landing") {
    const focusedLanding = focusedLandingQuizzes.has(quiz.slug);
    return (
      <>
      <ExperienceLanding
        adNote={quiz.engine.rewarded.start ? translations.ad.startNote : undefined}
        className={focusedLanding ? "quiz-engine__landing--compact quiz-engine__landing--focused" : quiz.landing.compact ? "quiz-engine__landing--compact" : undefined}
        ctaIcon={quiz.landing.compact ? "→" : undefined}
        ctaIconPosition={quiz.landing.compact ? "end" : undefined}
        avatars={quiz.landing.socialAvatars}
        busy={adBusy}
        busyLabel={translations.ad.loading}
        ctaLabel={quiz.landing.ctaLabel ?? translations.quiz.start}
        icon={quiz.cardIcon}
        intro={focusedLanding ? undefined : quiz.landing.quickStartText}
        href={quiz.engine.interstitials ? quizStepHref(1) : undefined}
        interstitialEligible={quiz.engine.interstitials}
        navigationMode={quiz.engine.interstitials ? "spa" : undefined}
        onStart={startQuiz}
        quizStart
        ref={landingRef}
        showSocialProof={quiz.landing.showSocialProof}
        socialProofText={formatSocialProof(translations.quiz.socialProofTaken, quiz.landing.socialProofCount, locale)}
        title={quiz.title}
      />
      <QuizAbout quiz={quiz} title={translations.quiz.aboutTitle} />
      </>
    );
  }

  if (screen === "preparing") {
    return (
      <section
        aria-busy="true"
        aria-live="polite"
        className="quiz-engine__preparing quiz-engine__card quiz-engine__continuous-shell"
        role="status"
      >
        <div aria-hidden="true" className="quiz-engine__result-icon quiz-engine__preparing-icon">
          <ExperienceIcon icon={quiz.theme.artwork?.icon ?? quiz.cardIcon} />
        </div>
        <h2>{translations.quiz.preparingResultTitle}</h2>
        <p>{translations.quiz.preparingResultCopy}</p>
        <div aria-hidden="true" className="quiz-engine__preparing-mark"><span /><span /><span /></div>
        <div aria-hidden="true" className="quiz-engine__preparing-progress">
          <i onAnimationEnd={completeResultPreparation} />
        </div>
      </section>
    );
  }

  if (screen === "checkpoint") {
    const isFinalStage = completedStage >= quiz.stages.length - 1;
    const isSingleStage = quiz.stages.length === 1;
    const checkpoint = quiz.checkpoint!;
    const career = quiz.career!;
    const careerStage = career.stages[completedStage];
    const chapterProfile = careerStage.preAdCopy?.includes("{profile}")
      ? scoreQuiz(
          { ...quiz, questions: quiz.questions.filter((question) => question.stage === completedStage) },
          getChapterAnswers(quiz.questions, answers, completedStage),
        ).profile
      : undefined;
    const checkpointButton = isFinalStage
      ? careerStage.preAdButton ?? translations.results.viewResults
      : translations.quiz.continue;
    const completedStageCount = completedStage + 1;
    const checkpointPercent = Math.round((completedStageCount / quiz.stages.length) * 100);
    const checkpointVariantAssets = quiz.theme.artwork?.checkpointVariants;
    const checkpointVariant = checkpointVariantAssets
      ? resolveArtworkVariant(quiz, answers, Object.keys(checkpointVariantAssets))
      : undefined;
    const checkpointArtwork = (checkpointVariant ? checkpointVariantAssets?.[checkpointVariant]?.[completedStage] : undefined)
      ?? quiz.theme.artwork?.checkpoints?.[completedStage];
    const checkpointCtaContent = (
      <>
        {checkpoint?.buttonIcon ? <span aria-hidden="true" className="quiz-engine__primary-icon">{checkpoint.buttonIcon}</span> : null}
        {adBusy ? translations.ad.loading : careerStage.preAdButton ?? checkpointButton}
        {(!isFinalStage || isChapterFlow) && !adBusy ? (
          <span aria-hidden="true" className="quiz-engine__primary-arrow">
            <svg focusable="false" viewBox="0 0 24 24">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        ) : null}
      </>
    );
    return (
      <>
      <section
        className={`quiz-engine__checkpoint quiz-engine__card quiz-engine__continuous-shell quiz-engine__checkpoint--progress-career${isSingleStage ? " quiz-engine__checkpoint--single-stage" : ""}`}
        data-display-ads={quiz.engine.displayAds || undefined}
        data-cta-ready={isFinalStage ? checkpointCtaReady : undefined}
        data-round={completedStage + 1}
        data-chapter-flow={isChapterFlow || undefined}
      >
        {checkpointArtwork ? (
          <div className="quiz-engine__checkpoint-artwork" aria-hidden="true">
            <img alt="" decoding="async" src={checkpointArtwork} />
          </div>
        ) : (
          <div className="quiz-engine__checkpoint-icon" aria-hidden="true">{isFinalStage ? checkpoint.finalIcon ?? "✦" : "✓"}</div>
        )}
        <h2>{careerStage.preAdTitle}</h2>
        {careerStage.preAdCopy ? <p className="quiz-engine__checkpoint-copy">
          {careerStage.preAdCopy.split("{profile}").map((part, index) => (
            <Fragment key={index}>{index > 0 ? <strong className="quiz-engine__checkpoint-profile">{chapterProfile?.title}</strong> : null}{part}</Fragment>
          ))}
        </p> : null}
        {careerStage.preAdChecks?.length ? (
          <ul className="quiz-engine__checklist quiz-engine__career-checklist">
            {careerStage.preAdChecks.map((item) => <li key={item}><span>✓</span>{item}</li>)}
          </ul>
        ) : null}
        {showCompletion && isFinalStage ? (
          <div className="quiz-engine__final-completion">
            <span>{completionLabel(progress)}</span>
            <div className="quiz-engine__progress" role="progressbar" aria-label={translations.quiz.challengeProgress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={completionLabel(progress)}>
              <i style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : null}
        {!isSingleStage && !isChapterFlow ? (
          <section className="quiz-engine__career-result-progress quiz-engine__checkpoint-journey-progress" style={{ "--career-result-progress": `${checkpointPercent}%`, "--career-result-progress-from": `${Math.round((completedStageCount - 1) / quiz.stages.length * 100)}%` } as CSSProperties}>
            <div>
              <span>{career.resultProgressLabel ?? translations.quiz.challengeProgress}</span>
              <strong>{(career.resultProgressComplete ?? translations.quiz.progressComplete).replace("{value}", String(checkpointPercent))}</strong>
            </div>
            <i role="progressbar" aria-label={career.resultProgressLabel ?? translations.quiz.challengeProgress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={checkpointPercent}><b /></i>
          </section>
        ) : null}
        {!isFinalStage && careerStage.next ? (
          <div className="quiz-engine__checkpoint-next quiz-engine__checkpoint-next--career">
            <span>{careerStage.next.eyebrow}</span>
            <strong>{careerStage.next.title}</strong>
            <small>{careerStage.next.tagline}</small>
          </div>
        ) : null}
        {quiz.engine.displayAds ? <QuestionDisplayAd contentKey={`checkpoint-${completedStage}`} placement="before-result" /> : null}
        {quiz.engine.interstitials && (!isFinalStage || checkpointCtaReady) ? (
          <a className="quiz-engine__primary" data-google-interstitial="true" href={quizStepHref(isFinalStage ? "results" : questionIndex + 1)} onClick={continueAfterCheckpointInSpa}>
            {checkpointCtaContent}
          </a>
        ) : (
          <button className="quiz-engine__primary" data-google-interstitial="false" disabled={adBusy || (isFinalStage && !checkpointCtaReady)} onClick={continueAfterCheckpoint} type="button">
            {checkpointCtaContent}
          </button>
        )}
        {quiz.engine.rewarded.stages ? (
          <p className="quiz-engine__ad-note quiz-engine__checkpoint-ad-note">
            <span aria-hidden="true">✓</span>
            {isFinalStage ? translations.ad.resultsNote : translations.ad.continueNote}
          </p>
        ) : null}
      </section>
      <QuizAbout label={translations.quiz.restartTest} onRestart={restartQuiz} quiz={quiz} title={translations.quiz.aboutTitle} />
      </>
    );
  }

  if (screen === "results") {
    const estimate = quiz.result.estimate;
    const scoreCopy = quiz.result.score;
    const matchCopy = quiz.result.match;
    const profileReveal = quiz.result.profileReveal;
    const profileBreakdown = profileReveal?.breakdown;
    const profileArtwork = resolveProfileArtwork(quiz, answers, result.profile.id);
    const hasDerivedScore = result.derivedScore !== undefined && Boolean(scoreCopy?.derivedLabel);
    const consistency = estimate?.consistencyLabels[result.consistency];
    const revealConsistency = profileReveal?.consistencyLabels[result.consistency];
    const scoreInsights = scoreCopy?.insights;
    const estimateInsights = estimate?.insights;
    const resultInsights = scoreInsights ?? estimateInsights;
    const supportsAnswerReview = quiz.engine.scoring.type === "correct-answer" || quiz.engine.scoring.type === "hybrid-match";
    const incorrectQuestions = supportsAnswerReview
      ? quiz.questions.filter((question) => answers[question.id] !== question.answerIndex)
      : [];
    const reviewUnlockCopy = scoreCopy?.reviewUnlock;
    const estimateReviewUnlockCopy = estimate?.reviewUnlock;
    const detailedResults = supportsAnswerReview || Boolean(estimateReviewUnlockCopy);
    const requiresReviewUnlock = Boolean(
      supportsAnswerReview && !reviewUnlocked,
    );
    const requiresEstimateReviewUnlock = Boolean(
      quiz.engine.scoring.type === "weighted-profile"
      && estimateReviewUnlockCopy
      && !reviewUnlocked,
    );
    const estimateChoiceImpacts = quiz.engine.scoring.type === "weighted-profile" && quiz.engine.estimate
      ? quiz.questions.flatMap((question) => {
          const choiceIndex = answers[question.id];
          if (choiceIndex === undefined) return [];
          const weightedImpact = Object.entries(question.choiceWeights?.[choiceIndex] ?? {}).reduce(
            (sum, [profileId, weight]) => sum + weight * (quiz.engine.estimate?.profileAdjustments[profileId] ?? 0),
            0,
          );
          const impact = weightedImpact + (question.calibrationValues?.[choiceIndex] ?? 0);
          const direction = impact > 0.05 ? "raised" : impact < -0.05 ? "lowered" : "neutral";
          return [{ question, choiceIndex, direction }];
        })
      : [];
    return (
      <>
      <section
        className={`quiz-engine__results quiz-engine__card quiz-engine__continuous-shell${profileReveal ? " quiz-engine__profile-reveal" : ""}`}
        data-profile-id={profileReveal ? result.profile.id : undefined}
        data-display-ads={quiz.engine.displayAds || undefined}
      >
        {quiz.result.options ? (
          <QuizOptionsResult quiz={quiz} profileId={result.profile.id} answers={answers} />
        ) : profileReveal ? (
          <>
            <span className="quiz-engine__eyebrow">{profileReveal.eyebrow}</span>
            {profileArtwork ? (
              <div className="quiz-engine__profile-portrait">
                <img
                  alt={(profileReveal.portraitAlt ?? "{profile}").replace("{profile}", result.profile.title)}
                  decoding="async"
                  src={profileArtwork}
                />
              </div>
            ) : null}
            <div className="quiz-engine__profile-animal">{result.profile.tier}</div>
            <h2 className="quiz-engine__profile-title">{result.profile.title}</h2>
            <p className="quiz-engine__profile-aura">
              {profileReveal.auraLabelFirst ? (
                <><span>{profileReveal.auraLabel}</span><span>{result.profile.aura}</span></>
              ) : (
                <><span>{result.profile.aura}</span><span>{profileReveal.auraLabel}</span></>
              )}
            </p>
            <p className="quiz-engine__result-copy">{result.profile.copy}</p>
            {!reviewUnlocked ? (
              <section className="quiz-engine__answer-review-unlock">
                <div aria-hidden="true" className="quiz-engine__answer-review-lock">🔒</div>
                <span>{profileBreakdown?.eyebrow ?? translations.results.matchBreakdown.eyebrow}</span>
                <h3>{profileBreakdown?.title ?? translations.results.matchBreakdown.title}</h3>
                <p>{profileBreakdown?.copy ?? translations.results.matchBreakdown.copy}</p>
                <button className="quiz-engine__primary" data-google-interstitial="false" disabled={adBusy} onClick={unlockIncorrectAnswers} type="button">
                  {adBusy ? translations.ad.loading : profileBreakdown?.button ?? translations.results.matchBreakdown.button}
                </button>
                <small>{profileBreakdown?.adNote ?? translations.results.matchBreakdown.adNote}</small>
              </section>
            ) : (
              <>
                <p className="quiz-engine__profile-chemistry"><span>{profileReveal.consistency}</span><strong>{revealConsistency}</strong></p>
                <p className="quiz-engine__profile-traits" aria-label={profileReveal.traitsLabel}>
                  {result.profile.traits?.map((trait) => <span key={trait}>{trait}</span>)}
                </p>
                <dl className="quiz-engine__result-signals">
                  <div><dt>{profileReveal.strongestEnergy}</dt><dd>{result.strongestSignal}</dd></div>
                  <div><dt>{profileReveal.hiddenEnergy}</dt><dd>{result.hiddenSignal}</dd></div>
                </dl>
                {Object.keys(result.dimensionScores).length ? (
                  <div className="quiz-engine__dimensions quiz-engine__dimensions--summary">
                    <h3>{profileBreakdown?.heading ?? translations.results.matchBreakdown.heading}</h3>
                    {Object.entries(result.dimensionScores).map(([label, value]) => (
                      <div className="quiz-engine__dimension" key={label}>
                        <div><span>{label}</span><strong>{value}%</strong></div>
                        <i><b style={{ width: `${value}%` }} /></i>
                      </div>
                    ))}
                  </div>
                ) : null}
                {profileReveal.firstFeatureLabel && result.profile.firstFeature ? (
                  <p className="quiz-engine__profile-first-feature"><strong>{profileReveal.firstFeatureLabel}</strong> {result.profile.firstFeature}</p>
                ) : null}
              </>
            )}
            <p className="quiz-engine__disclaimer">{profileReveal.disclaimer}</p>
          </>
        ) : (
          <>
        <div className="quiz-engine__result-icon" aria-hidden="true">
          <ExperienceIcon icon={quiz.theme.artwork?.icon ?? quiz.cardIcon} />
        </div>
        <span className="quiz-engine__eyebrow">{hasDerivedScore ? scoreCopy?.derivedLabel : estimate?.eyebrow ?? quiz.result.profileName}</span>
        {matchCopy ? <div className="quiz-engine__match-name">{result.profile.title}</div> : null}
        {result.estimatedAge !== undefined ? <div className="quiz-engine__result-age"><strong>{result.estimatedAge}</strong><span>{estimate?.ageSuffix}</span></div> : null}
        {hasDerivedScore ? <div className="quiz-engine__result-derived"><strong>{result.derivedScore}</strong></div> : matchCopy ? null : scoreCopy && scoreCopy.showPercentage !== false ? <div className="quiz-engine__result-percentage"><strong>{result.percentage}%</strong></div> : null}
        <h2>{matchCopy ? result.profile.tier : hasDerivedScore ? result.profile.title : scoreCopy ? (result.targetStatus === "achieved" ? scoreCopy.passed : scoreCopy.finished) : result.profile.title}</h2>
        {matchCopy ? <p className="quiz-engine__result-fraction"><span>{matchCopy.academicChallenge}: </span><strong>{result.percentage}% — {result.score} / {result.total}</strong> {matchCopy.correctLabel}</p> : null}
        {scoreCopy ? <p className="quiz-engine__result-fraction"><strong>{result.score} / {result.total}</strong> {scoreCopy.correctLabel}</p> : null}
        {scoreCopy && !hasDerivedScore ? <h3 className="quiz-engine__result-profile">{result.profile.title}</h3> : null}
        <p className="quiz-engine__result-copy">{result.profile.copy}</p>
        {quiz.engine.displayAds ? <QuestionDisplayAd contentKey="results" placement="result-summary" /> : null}
        {supportsAnswerReview && requiresReviewUnlock ? (
          <section className="quiz-engine__answer-review-unlock">
            <div aria-hidden="true" className="quiz-engine__answer-review-lock">🔒</div>
            <span>{translations.results.fullBreakdown.eyebrow}</span>
            <h3>{reviewUnlockCopy?.title ?? translations.results.fullBreakdown.title}</h3>
            <p>{reviewUnlockCopy?.copy ?? translations.results.fullBreakdown.copy}</p>
            <button className="quiz-engine__primary" data-google-interstitial="false" disabled={adBusy} onClick={unlockIncorrectAnswers} type="button">
              {adBusy ? translations.ad.loading : reviewUnlockCopy?.button ?? translations.results.fullBreakdown.button}
            </button>
            <small>{reviewUnlockCopy?.adNote ?? translations.results.fullBreakdown.adNote}</small>
          </section>
        ) : supportsAnswerReview && reviewUnlocked ? (
          <section className="quiz-engine__answer-review">
            <h3>{translations.quiz.answersToReview}</h3>
            {incorrectQuestions.length === 0 ? (
              <p>{translations.quiz.perfectReview}</p>
            ) : (
              <div>
                {incorrectQuestions.map((question) => (
                  <article key={question.id}>
                    <span>{quiz.stages[question.stage]}</span>
                    <h4><QuizText text={question.prompt} /></h4>
                    <dl>
                      <div><dt>{translations.quiz.yourAnswer}</dt><dd><QuizText text={question.choices[answers[question.id]] ?? "—"} /></dd></div>
                      <div><dt>{translations.quiz.correctAnswer}</dt><dd><QuizText text={question.answerIndex === undefined ? "—" : question.choices[question.answerIndex]} /></dd></div>
                    </dl>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : detailedResults && quiz.engine.scoring.type === "weighted-profile" && requiresEstimateReviewUnlock ? (
          <section className="quiz-engine__answer-review-unlock">
            <div aria-hidden="true" className="quiz-engine__answer-review-lock">🔒</div>
            <span>{estimateReviewUnlockCopy?.reviewTitle}</span>
            <h3>{estimateReviewUnlockCopy?.title}</h3>
            <p>{estimateReviewUnlockCopy?.copy}</p>
            <button
              className="quiz-engine__primary"
              data-google-interstitial="false"
              disabled={adBusy}
              onClick={estimateReviewUnlockCopy?.rewarded === false ? () => setReviewUnlocked(true) : unlockIncorrectAnswers}
              type="button"
            >
              {adBusy ? translations.ad.loading : estimateReviewUnlockCopy?.button}
            </button>
            {estimateReviewUnlockCopy?.rewarded !== false ? <small>{estimateReviewUnlockCopy?.adNote}</small> : null}
          </section>
        ) : detailedResults && quiz.engine.scoring.type === "weighted-profile" && estimateReviewUnlockCopy ? (
          <section className="quiz-engine__answer-review quiz-engine__answer-review--impact">
            <h3>{estimateReviewUnlockCopy.reviewTitle}</h3>
            <div>
              {estimateChoiceImpacts.map(({ question, choiceIndex, direction }) => {
                const label = direction === "raised" ? estimateReviewUnlockCopy.raised : direction === "lowered" ? estimateReviewUnlockCopy.lowered : estimateReviewUnlockCopy.neutral;
                const copy = direction === "raised" ? estimateReviewUnlockCopy.raisedCopy : direction === "lowered" ? estimateReviewUnlockCopy.loweredCopy : estimateReviewUnlockCopy.neutralCopy;
                return (
                  <article data-impact={direction} key={question.id}>
                    <span>{label}</span>
                    <h4><QuizText text={question.prompt} /></h4>
                    <dl><div><dt>{estimateReviewUnlockCopy.yourChoice}</dt><dd><QuizText text={question.choices[choiceIndex]} /></dd></div></dl>
                    <p>{copy}</p>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}
        {estimate && (!detailedResults || reviewUnlocked) ? (
          <dl className="quiz-engine__result-signals">
            <div><dt>{estimate.strongestSignal}</dt><dd>{result.strongestSignal}</dd></div>
            <div><dt>{estimate.wildcard}</dt><dd>{result.wildcard}</dd></div>
            <div><dt>{estimate.consistency}</dt><dd>{consistency}</dd></div>
          </dl>
        ) : !estimate && !scoreCopy && !matchCopy ? <p className="quiz-engine__result-tier">{result.profile.tier}</p> : null}
        {matchCopy && reviewUnlocked ? (
          <dl className="quiz-engine__result-signals quiz-engine__result-signals--match">
            <div><dt>{matchCopy.strongest}</dt><dd>{result.strongestSignal}</dd></div>
            <div><dt>{matchCopy.preferredStyle}</dt><dd>{result.preferredStyle}</dd></div>
            <div><dt>{matchCopy.alternative}</dt><dd>{result.alternativeMatch}</dd></div>
            <div><dt>{matchCopy.wildcard}</dt><dd>{result.wildcardMatch}<small>{matchCopy.wildcardTemplate.replace("{value}", result.wildcardReason ?? "—")}</small></dd></div>
            {quiz.stages.length > 1 ? <div><dt>{matchCopy.bestRound}</dt><dd>{result.bestStage}</dd></div> : null}
          </dl>
        ) : null}
        {!estimate && !scoreCopy ? <div className="quiz-engine__result-summary" data-single={quiz.engine.scoring.type === "weighted-profile" || undefined}>
          {quiz.engine.scoring.type === "correct-answer" ? <div>
            <strong>{result.score}/{result.total}</strong>
            <span>{translations.quiz.finalScore}</span>
          </div> : null}
          <div>
            <strong>{result.profile.percentile}</strong>
            <span>{translations.quiz.profile}</span>
          </div>
        </div> : null}
        {reviewUnlocked && Object.keys(result.dimensionScores).length ? (
          <div className={`quiz-engine__dimensions${detailedResults && scoreCopy ? " quiz-engine__dimensions--summary" : ""}`}>
            {detailedResults && resultInsights ? <h3>{resultInsights.breakdown}</h3> : null}
            {detailedResults && scoreCopy ? (
              <dl className="quiz-engine__result-signals quiz-engine__result-signals--score">
                <div><dt>{scoreCopy.strongest}</dt><dd>{result.strongestSignal}</dd></div>
                <div><dt>{scoreCopy.trickiest}</dt><dd>{result.weakestSignal}</dd></div>
                {quiz.stages.length > 1 && scoreCopy.showBestRound !== false ? <div><dt>{scoreCopy.bestRound}</dt><dd>{result.bestStage}</dd></div> : null}
              </dl>
            ) : null}
            {Object.entries(result.dimensionScores).map(([label, value]) => (
              <div className="quiz-engine__dimension" key={label}>
                <div><span>{label}</span><strong>{value}%</strong></div>
                <i><b style={{ width: `${value}%` }} /></i>
              </div>
            ))}
          </div>
        ) : null}
          </>
        )}
        {quiz.engine.displayAds ? <QuestionDisplayAd contentKey="results" placement="result-bottom" /> : null}
        {recommendations.length ? (
          <QuizRecommendations
            labels={{
              eyebrow: translations.quiz.recommendationsEyebrow,
              label: translations.quiz.recommendationsLabel,
              title: translations.quiz.recommendationsTitle,
            }}
            recommendations={recommendations}
          />
        ) : null}
      </section>
      <QuizAbout label={translations.quiz.restartTest} onRestart={restartQuiz} quiz={quiz} title={translations.quiz.aboutTitle} />
      </>
    );
  }

  return (
    <>
    <section className={`quiz-engine__question-shell quiz-engine__continuous-shell${isChapterFlow ? " quiz-engine__question-shell--chapters" : ""}`} data-round={currentStage + 1} data-display-ads={quiz.engine.displayAds || quiz.engine.nextButtonDisplayAd || undefined}>
      <div className="quiz-engine__progress-head">
        <span>{showCompletion || (!quiz.career && !isChapterFlow)
          ? completionLabel(questionProgress)
          : `${stageQuestionIndex + 1} ${translations.quiz.of} ${stageQuestions.length}`}</span>
        <strong data-entry={quiz.engine.startOnLoad && questionIndex === 0 || undefined}>
          {quiz.engine.startOnLoad && questionIndex === 0 ? (
            <span aria-hidden="true" className="quiz-engine__entry-mark">{quiz.cardIcon}</span>
          ) : null}
          {currentQuestion.headerLabel ?? quiz.stages[currentStage]}
        </strong>
      </div>
      {!isChapterFlow ? (
        <div className="quiz-engine__progress" data-complete={quiz.career && questionProgress === 100 ? true : undefined}
          role={showCompletion ? "progressbar" : undefined} aria-label={showCompletion ? translations.quiz.challengeProgress : undefined}
          aria-valuemin={showCompletion ? 0 : undefined} aria-valuemax={showCompletion ? 100 : undefined}
          aria-valuenow={showCompletion ? questionProgress : undefined} aria-valuetext={showCompletion ? completionLabel(questionProgress) : undefined}>
          <i style={{ width: `${questionProgress}%` }} />
        </div>
      ) : null}
      <article className="quiz-engine__question quiz-engine__card" data-question-id={currentQuestion.id}>
        {currentQuestion.context && (!currentQuestion.study || studyComplete) ? <p className="quiz-engine__question-context"><QuizText text={currentQuestion.context} /></p> : null}
        <h1 key={currentQuestion.id}><QuizText text={currentQuestion.study && !studyComplete ? currentQuestion.study.title : currentQuestion.prompt} /></h1>
        {(!currentQuestion.study || studyComplete) ? <QuestionMedia question={currentQuestion} /> : null}
        {quiz.engine.displayAds ? <QuestionDisplayAd contentKey={currentQuestion.id} placement="below-question" /> : null}
        <QuestionRenderer
          answer={selectedAnswer}
          allowAnswerChange={quiz.engine.flow.advance === "manual"}
          answerNoteId={firstAnswerReward && selectedAnswer === undefined ? "quiz-first-answer-note" : undefined}
          answerLabels={locale === "ar" ? ["أ", "ب", "ج", "د", "هـ", "و"] : undefined}
          feedback={quiz.engine.flow.feedback}
          interstitialHref={quiz.engine.interstitials ? () => quizStepHref(quiz.questions[questionIndex + 1]?.stage !== currentStage ? `checkpoint-${currentStage + 1}` : questionIndex + 2) : undefined}
          onAnswer={answerQuestion}
          onStudyComplete={completeStudy}
          pendingAnswer={adBusy && pendingAnswer?.questionId === currentQuestion.id ? pendingAnswer.choiceIndex : undefined}
          question={currentQuestion}
          studyBusy={!hydrated || adBusy}
          studyBusyLabel={translations.ad.loading}
          studyComplete={studyComplete}
        />
        {firstAnswerReward && selectedAnswer === undefined ? (
          <p aria-live="polite" className="quiz-engine__first-answer-note" id="quiz-first-answer-note">
            {adBusy ? translations.ad.loading : translations.ad.continueNote}
          </p>
        ) : null}
        {quiz.engine.displayAds && questionIndex > 0 ? <QuestionDisplayAd contentKey={currentQuestion.id} placement="below-answers" /> : null}
        {quiz.engine.nextButtonDisplayAd ? <QuestionDisplayAd contentKey={currentQuestion.id} placement="above-next" largeRectangleOnly /> : null}
        {quiz.engine.flow.advance === "manual" ? (
          <div className="quiz-engine__next-question">
            <button className="quiz-engine__primary" data-google-interstitial="false" disabled={!hydrated || adBusy || selectedAnswer === undefined} onClick={moveForward} type="button">
              {translations.quiz.nextQuestion}
            </button>
          </div>
        ) : null}
      </article>
    </section>
    <QuizAbout label={translations.quiz.restartTest} onRestart={restartQuiz} quiz={quiz} title={translations.quiz.aboutTitle} />
    </>
  );
}
