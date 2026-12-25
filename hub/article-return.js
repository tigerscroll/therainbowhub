// Keep the unlock on this history entry only, including after reload.
const atDirectory = location.pathname === "/article";
const openingAds = Number("{{adCount}}");
if (/^#(selected|pick)=[a-f0-9-]{36}$/.test(location.hash)) {
  const source = document.referrer && new URL(document.referrer);
  const local = !source || source.origin === location.origin;
  const state = { ...history.state };
  if (local && atDirectory && location.hash.startsWith("#pick=")) state.directoryAds = openingAds;
  if (local && !atDirectory && location.hash.startsWith("#selected=") && (!source || source.pathname === "/article"))
    state.pickedArticle = location.pathname;
  history.replaceState(state, "", location.pathname + location.search);
}
if (atDirectory ? history.state?.directoryAds === openingAds : history.state?.pickedArticle === location.pathname)
  document.documentElement.classList.add("portal-open");
