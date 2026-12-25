// The reward belongs to this article's history entry, not future portal visits.
if (/^#selected=[a-f0-9-]{36}$/.test(location.hash)) {
  // Some browsers omit the referrer on a cross-site return.
  const fromPicker = !document.referrer || document.referrer.startsWith("https://archersfishing.com/");
  const state = fromPicker ? { ...history.state, pickedArticle: location.pathname } : history.state;
  history.replaceState(state, "", location.pathname + location.search);
}
if (history.state?.pickedArticle === location.pathname)
  document.documentElement.classList.add("portal-open");
