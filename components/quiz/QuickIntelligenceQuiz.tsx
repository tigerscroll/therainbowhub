"use client";

import { useEffect, useRef, useState } from "react";
import { intelligenceText, type IntelligenceCopy } from "@/lib/intelligenceCopy";
import { intelligenceTest, scoreReasoningAnswers, type ReasoningQuestion } from "@/lib/intelligenceTest";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./QuickIntelligenceQuiz.module.css";

export function QuickIntelligenceQuiz({ copy, questions }: { copy: IntelligenceCopy; questions: readonly ReasoningQuestion[] }) {
  const [answers, setAnswers] = useState<Readonly<Record<string, string>>>({});
  const { selected, select } = useDelayedAnswer();
  const questionIndex = Object.keys(answers).length;
  const questionCount = questions.length;
  const question = questions[questionIndex];
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) headingRef.current?.focus({ preventScroll: true });
  }, [questionIndex]);

  function answer(questionId: string, choiceId: string) {
    moved.current = true;
    setAnswers(current => {
      const active = questions[Object.keys(current).length];
      if (active?.id !== questionId || !active.choices.some(choice => choice.id === choiceId)) return current;
      return { ...current, [questionId]: choiceId };
    });
  }

  if (question) return (
    <section className={styles.panel} aria-label={copy.quickChallenge} data-quick-intelligence>
      <IntelligenceProgress className={styles.progress} label={copy.questionProgress} question={questionIndex + 1} total={questionCount}
        text={intelligenceText(copy.question, {number: questionIndex + 1, total: questionCount})} />
      <h2 className={styles.question} key={question.id} ref={headingRef} tabIndex={-1}>{question.prompt}</h2>
      <div className={styles.choices} aria-busy={selected !== null}>
        {question.choices.map(choice => (
          <PressFeedbackButton className={styles.choice} data-quick-answer={choice.id} data-google-interstitial="false" key={question.id + ":" + choice.id}
            selected={selected === choice.id} disabled={selected !== null}
            onClick={() => select(choice.id, () => answer(question.id, choice.id))} type="button">{choice.label}</PressFeedbackButton>
        ))}
      </div>
      <p className={styles.note}>{intelligenceText(copy.quickNote, {score: intelligenceTest.passScore})}</p>
    </section>
  );

  const score = scoreReasoningAnswers(answers, questions);

  return (
    <section className={styles.panel} aria-label={copy.quickResults} data-quick-intelligence>
      <h2 className={styles.question} ref={headingRef} tabIndex={-1}>{intelligenceText(copy.score, {score, total: questionCount})}</h2>
      <p className={styles.result}>{score >= intelligenceTest.passScore ? copy.quickPassed : copy.quickReviewPrompt}</p>
      <button className={styles.retry} data-google-interstitial="false" onClick={() => setAnswers({})} type="button">{copy.quickRetry}</button>
      <details className={styles.review}>
        <summary>{copy.quickReview}</summary>
        <ol>
          {questions.map(item => (
            <li key={item.id}>
              <strong>{item.prompt}</strong>
              <p>{copy.yourAnswer} {item.choices.find(choice => choice.id === answers[item.id])?.label}</p>
              <p>{copy.correctAnswer} {item.choices.find(choice => choice.id === item.correctId)?.label}</p>
              <p>{item.explanation}</p>
            </li>
          ))}
        </ol>
      </details>
      <p className={styles.note}>{copy.quickDisclaimer}</p>
    </section>
  );
}
