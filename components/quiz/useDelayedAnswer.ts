import { useEffect, useRef, useState } from "react";

const ANSWER_DELAY_MS = 500;

export function useDelayedAnswer() {
  const [selected, setSelected] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  function select(choice: string, advance: () => void) {
    if (timer.current !== null) return;
    setSelected(choice);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setSelected(null);
      advance();
    }, ANSWER_DELAY_MS);
  }

  return { selected, select };
}
