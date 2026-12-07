import { useEffect, useRef, useState } from "react";

const answerDelayMs = 1000;

export function useDelayedAnswer() {
  const [selected, setSelected] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  function select(choice: string, advance: () => void) {
    // Lock before React renders the disabled buttons so burst taps can't queue twice.
    if (timer.current !== null) return;
    setSelected(choice);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setSelected(null);
      advance();
    }, answerDelayMs);
  }

  return { selected, select };
}
