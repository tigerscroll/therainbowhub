// Only accept a handoff for this tab's pending first reward.
if (/^#selected=[a-f0-9-]{36}$/.test(location.hash)) {
  const ticket = location.hash.slice(10);
  history.replaceState(history.state, "", location.pathname + location.search);
  try {
    if (sessionStorage.getItem("hub:article:v1") === "1" &&
        sessionStorage.getItem("hub:article:pending") === ticket) {
      sessionStorage.setItem("hub:article:v1", "2");
      sessionStorage.removeItem("hub:article:pending");
    }
  } catch {
    if (document.referrer.startsWith("https://archersfishing.com/"))
      document.documentElement.classList.add("portal-open");
  }
}
