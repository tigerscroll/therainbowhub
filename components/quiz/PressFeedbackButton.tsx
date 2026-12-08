import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import styles from "./PressFeedbackButton.module.css";

export function PressFeedbackButton({ children, className, onClick, selected = false, ...props }: ComponentPropsWithoutRef<"button"> & { selected?: boolean }) {
  const [pressed, setPressed] = useState(false);
  const releaseTimer = useRef<number | null>(null);

  function cancelRelease() {
    if (releaseTimer.current !== null) window.clearTimeout(releaseTimer.current);
    releaseTimer.current = null;
  }

  function clearPress() {
    cancelRelease();
    setPressed(false);
  }

  function clearUnlessReleasing() {
    if (releaseTimer.current === null) clearPress();
  }

  useEffect(() => cancelRelease, []);

  return (
    <button
      {...props}
      className={className ? `${styles.button} ${className}` : styles.button}
      data-answer-pressed={pressed || undefined}
      data-answer-selected={selected || undefined}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        cancelRelease();
        setPressed(true);
      }}
      onPointerUp={event => {
        if (event.pointerType !== "touch") return clearPress();
        // Touch can release capture and paint before dispatching its click.
        // Hold the press styling through that handoff; this only clears a tap that doesn't click.
        cancelRelease();
        releaseTimer.current = window.setTimeout(clearPress, 150);
      }}
      onPointerCancel={clearPress}
      onPointerLeave={clearUnlessReleasing}
      onLostPointerCapture={clearUnlessReleasing}
      onKeyDown={event => {
        if (event.key === " " || event.key === "Enter") setPressed(true);
      }}
      onKeyUp={event => {
        if (event.key === " " || event.key === "Enter") clearPress();
      }}
      onBlur={clearUnlessReleasing}
      onClick={event => {
        onClick?.(event);
        clearPress();
      }}
    >
      <span className={styles.label}>{children}</span>
    </button>
  );
}
