import styles from "./IntelligenceProgress.module.css";

export function IntelligenceProgress({ className, label, question, total }: {
  className?: string;
  label: string;
  question: number;
  total: number;
}) {
  return (
    <div className={className ? `${styles.progress} ${className}` : styles.progress}>
      <span className={styles.label}>Question {question} of {total}</span>
      <progress className={styles.accessible} aria-label={label} max={total} value={question} />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.fill} data-progress-fill style={{ inlineSize: `${(question / total) * 100}%` }} />
      </span>
    </div>
  );
}
