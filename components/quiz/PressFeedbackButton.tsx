import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type PointerEvent, type KeyboardEvent } from "react";
import styles from "./PressFeedbackButton.module.css";

type PressFeedbackProps = { selected?: boolean } & (
  (ComponentPropsWithoutRef<"button"> & { href?: never }) |
  (ComponentPropsWithoutRef<"a"> & { href: string; disabled?: boolean })
);

export function PressFeedbackButton({ children, className, selected = false, ...props }: PressFeedbackProps) {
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

  const feedback = {
      className: className ? `${styles.button} ${className}` : styles.button,
      "data-answer-pressed": pressed || undefined,
      "data-answer-selected": selected || undefined,
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (!event.isPrimary || event.button !== 0) return;
        cancelRelease();
        setPressed(true);
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== "touch") return clearPress();
        // Touch can release capture and paint before dispatching its click.
        // Hold the press styling through that handoff; this only clears a tap that doesn't click.
        cancelRelease();
        releaseTimer.current = window.setTimeout(clearPress, 150);
      },
      onPointerCancel: clearPress,
      onPointerLeave: clearUnlessReleasing,
      onLostPointerCapture: clearUnlessReleasing,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === " " || event.key === "Enter") setPressed(true);
      },
      onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === " " || event.key === "Enter") clearPress();
      },
      onBlur: clearUnlessReleasing,
  };
  const label = <span className={styles.label}>{children}</span>;

  if (props.href !== undefined) {
    const { disabled, onClick, ...link } = props;
    return <a {...link} {...feedback} role="button" aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : link.tabIndex}
      onPointerDown={event => { if (!disabled) feedback.onPointerDown(event); }}
      onKeyDown={event => {
        if (disabled) return;
        if (event.key === " ") event.preventDefault();
        feedback.onKeyDown(event);
      }}
      onKeyUp={event => {
        feedback.onKeyUp(event);
        if (!disabled && event.key === " ") { event.preventDefault(); event.currentTarget.click(); }
      }}
      onClick={event => {
        if (disabled) event.preventDefault();
        else onClick?.(event);
        clearPress();
      }}>{label}</a>;
  }

  return <button {...props} {...feedback} onClick={event => { props.onClick?.(event); clearPress(); }}>{label}</button>;
}
