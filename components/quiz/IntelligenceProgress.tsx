import styles from "./IntelligenceProgress.module.css";

export function IntelligenceProgress({ className, label, text, question, total, topic, icon }: {
  className?: string;
  topic?: string;
  icon?: string;
  label: string;
  text: string;
  question: number;
  total: number;
}) {
  return (
    <div className={className ? `${styles.progress} ${className}` : styles.progress}>
      {topic ? (
        <div className={styles.header}>
          <span className={styles.topic} data-stage-title>
            <span className={styles.icon} aria-hidden="true">{icon}</span>{topic}
          </span>
          <span className={styles.count}>{text}</span>
        </div>
      ) : <span className={styles.label}>{text}</span>}
      <progress className={styles.accessible} aria-label={label} max={total} value={question} />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.fill} data-progress-fill style={{ inlineSize: `${(question / total) * 100}%` }} />
      </span>
    </div>
  );
}
