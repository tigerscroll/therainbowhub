"use strict";
// The footer switcher works on static pages and during a quiz attempt.
document.addEventListener("change", async (event) => {
  const select = event.target;
  if (!select.matches(".locale select")) return;
  const target = select.value + location.search + location.hash;
  select.value = location.pathname;
  if (!document.querySelector("#quiz-copy") || !window.translateQuiz) {
    location.assign(target);
    return;
  }
  // Keep the current attempt in memory, without a second ad request.
  document
    .querySelectorAll(".locale select")
    .forEach((el) => (el.disabled = true));
  try {
    const response = await fetch(target);
    if (!response.ok) throw Error(response.status);
    const next = new DOMParser().parseFromString(
      await response.text(),
      "text/html",
    );
    if (next.documentElement.lang !== select.selectedOptions[0]?.lang) {
      window.translateQuiz(next, target);
    }
  } finally {
    document
      .querySelectorAll(".locale select")
      .forEach((el) => (el.disabled = false));
  }
});
window.addEventListener("pageshow", () =>
  document
    .querySelectorAll(".locale select")
    .forEach((el) => (el.value = el.querySelector("[selected]").value)),
);
