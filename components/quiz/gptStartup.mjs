// Assertive Yield owns page-level configuration and enables PubAds after its
// settings (including singleRequest) are in place. GPT's cmd queue fires when
// the API is available, which can be earlier than PubAds readiness.
export function queueGptAd(tag, run, onUnavailable, waitMs = 8000) {
  let cancelled = false;
  let timer;
  const deadline = Date.now() + waitMs;

  function check() {
    if (cancelled) return;
    if (tag.pubadsReady || tag.apiReady === undefined) {
      run();
      return;
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) { onUnavailable?.(); return; }
    timer = window.setTimeout(check, Math.min(40, remaining));
  }

  tag.cmd.push(check);
  return () => {
    cancelled = true;
    if (timer !== undefined) window.clearTimeout(timer);
  };
}
