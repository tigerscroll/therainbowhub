"use client";

import { useEffect, useRef, useState } from "react";
import { intelligenceTest, reasoningQuestions, scoreReasoningAnswers } from "@/lib/intelligenceTest";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./QuickIntelligenceQuiz.module.css";

export function QuickIntelligenceQuiz() {
  const [answers, setAnswers] = useState<Readonly<Record<string, string>>>({});
  const { selected, select } = useDelayedAnswer();
  const questionIndex = Object.keys(answers).length;
  const questionCount = reasoningQuestions.length;
  const question = reasoningQuestions[questionIndex];
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) headingRef.current?.focus({ preventScroll: true });
  }, [questionIndex]);

  function answer(questionId: string, choiceId: string) {
    moved.current = true;
    setAnswers(current => {
      const active = reasoningQuestions[Object.keys(current).length];
      if (active?.id !== questionId || !active.choices.some(choice => choice.id === choiceId)) return current;
      return { ...current, [questionId]: choiceId };
    });
  }

  if (question) return (
    <section className={styles.panel} aria-label="Reasoning challenge" data-quick-intelligence>
      <div className={styles.progress}>
        <span>Question {questionIndex + 1} of {questionCount}</span>
        <progress aria-label="Questions answered" max={questionCount} value={questionIndex} />
      </div>
      <h2 className={styles.question} key={question.id} ref={headingRef} tabIndex={-1}>{question.prompt}</h2>
      <div className={styles.choices} aria-busy={selected !== null}>
        {question.choices.map(choice => (
          <PressFeedbackButton className={styles.choice} data-quick-answer={choice.id} data-google-interstitial="false" key={question.id + ":" + choice.id}
            selected={selected === choice.id} disabled={selected !== null}
            onClick={() => select(choice.id, () => answer(question.id, choice.id))} type="button">{choice.label}</PressFeedbackButton>
        ))}
      </div>
      <p className={styles.note}>Untimed. {intelligenceTest.passScore} correct answers to pass the challenge. Not an IQ assessment.</p>
    </section>
  );

  const score = scoreReasoningAnswers(answers);

  return (
    <section className={styles.panel} aria-label="Quiz results" data-quick-intelligence>
      <h2 className={styles.question} ref={headingRef} tabIndex={-1}>You scored {score} out of {questionCount}</h2>
      <p className={styles.result}>{score >= intelligenceTest.passScore ? "You passed the challenge!" : "Review the answers and see where you got stuck."}</p>
      <button className={styles.retry} data-google-interstitial="false" onClick={() => setAnswers({})} type="button">Try Again</button>
      <details className={styles.review}>
        <summary>Review Answers</summary>
        <ol>
          {reasoningQuestions.map(item => (
            <li key={item.id}>
              <strong>{item.prompt}</strong>
              <p>Your answer: {item.choices.find(choice => choice.id === answers[item.id])?.label}</p>
              <p>Correct answer: {item.choices.find(choice => choice.id === item.correctId)?.label}</p>
              <p>{item.explanation}</p>
            </li>
          ))}
        </ol>
      </details>
      <p className={styles.note}>Your score is for this challenge only. It is not an IQ score.</p>
    </section>
  );
}
