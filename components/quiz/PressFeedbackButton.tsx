import { useState, type ComponentPropsWithoutRef } from "react";
import styles from "./PressFeedbackButton.module.css";

export function PressFeedbackButton({ children, className, selected = false, ...props }: ComponentPropsWithoutRef<"button"> & { selected?: boolean }) {
  const [pressed, setPressed] = useState(false);
  const clearPress = () => setPressed(false);

  return (
    <button
      {...props}
      className={className ? `${styles.button} ${className}` : styles.button}
      data-answer-pressed={pressed || undefined}
      data-answer-selected={selected || undefined}
      onPointerDown={event => {
        if (event.isPrimary && event.button === 0) setPressed(true);
      }}
      onPointerUp={clearPress}
      onPointerCancel={clearPress}
      onPointerLeave={clearPress}
      onLostPointerCapture={clearPress}
      onKeyDown={event => {
        if (event.key === " " || event.key === "Enter") setPressed(true);
      }}
      onKeyUp={event => {
        if (event.key === " " || event.key === "Enter") clearPress();
      }}
      onBlur={clearPress}
    >
      <span className={styles.label}>{children}</span>
    </button>
  );
}
