import { useState, type ComponentPropsWithoutRef } from "react";

export function PressFeedbackButton({ selected = false, ...props }: ComponentPropsWithoutRef<"button"> & { selected?: boolean }) {
  const [pressed, setPressed] = useState(false);
  const clearPress = () => setPressed(false);

  return (
    <button
      {...props}
      data-answer-pressed={pressed || undefined}
      data-answer-selected={selected || undefined}
      onPointerDown={event => {
        if (event.isPrimary && event.button === 0) setPressed(true);
      }}
      onPointerUp={clearPress}
      onPointerCancel={clearPress}
      onPointerLeave={clearPress}
      onLostPointerCapture={clearPress}
      onBlur={clearPress}
    />
  );
}
