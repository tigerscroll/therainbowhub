"use strict";
const $ = (s) => document.querySelector(s);
const storageKey = "rainbow-bookmarks";
function bookmarks() {
  try {
    return new Set(JSON.parse(localStorage.getItem(storageKey) || "[]"));
  } catch {
    return new Set();
  }
}
if (location.pathname === "/jobs" && $("#filter"))
  $("#filter").value = new URLSearchParams(location.search).get("q") || "";
const bookmark = $(".bookmark");
function refresh() {
  const saved = bookmarks();
  if (bookmark) {
    const on = saved.has(bookmark.dataset.key);
    bookmark.setAttribute("aria-pressed", on);
    bookmark.textContent = on
      ? "✓ " + bookmark.dataset.remove
      : bookmark.dataset.save;
  }
  if ($("#saved") || $("#filter")) {
    const term = $("#filter")?.value.trim().toLowerCase() || "";
    const topic = $("#topic")?.value;
    let n = 0;
    for (const el of document.querySelectorAll("[data-item]")) {
      el.hidden = $("#saved")
        ? !saved.has(el.dataset.item)
        : !el.textContent.toLowerCase().includes(term) ||
          (!!topic && el.querySelector(".label").textContent !== topic);
      if (!el.hidden) n++;
    }
    $(".list").hidden = !n;
    if ($("#empty")) $("#empty").hidden = !!n;
    if ($("#saved")) {
      $("#saved").classList.add("ready");
      $(".lead p").hidden = !!n;
    }
  }
}
bookmark?.addEventListener("click", () => {
  const saved = bookmarks(),
    key = bookmark.dataset.key;
  if (saved.has(key)) saved.delete(key);
  else saved.add(key);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...saved]));
  } catch {
    bookmark.disabled = true;
  }
  refresh();
});
$("#filter")?.addEventListener("input", refresh);
$("#topic")?.addEventListener("change", refresh);
window.addEventListener("pageshow", refresh);
window.addEventListener("storage", refresh);
refresh();
const form = $("#utility");
if (form) {
  const out = $("output"),
    id = form.dataset.id;
  const labels = JSON.parse($("#labels").textContent);
  const format = new Intl.NumberFormat(document.documentElement.lang, {
    maximumFractionDigits: 5,
  });
  const inputs = [...form.querySelectorAll("input")];
  form.onsubmit = (e) => e.preventDefault();
  if (id === "flashcards") {
    const field = form.querySelector("textarea");
    form.onsubmit = (e) => {
      e.preventDefault();
      const cards = field.value
        .split("\n")
        .filter((s) => s.trim())
        .map((s) => s.split("|").map((x) => x.trim()));
      if (
        !cards.length ||
        cards.some((pair) => pair.length !== 2 || !pair.every(Boolean))
      ) {
        out.textContent = labels[43];
        return;
      }
      form.hidden = true;
      const face = document.createElement("p");
      out.replaceChildren(face);
      let i = 0,
        side = 0;
      const display = () =>
        (face.textContent = `${i + 1} / ${cards.length} · ${cards[i][side]}`);
      const control = (k, fn) => {
        const b = document.createElement("button");
        b.textContent = labels[k];
        b.onclick = fn;
        out.append(b);
      };
      control(39, () => {
        side = 1 - side;
        display();
      });
      control(40, () => {
        side = 0;
        i = (i + 1) % cards.length;
        display();
      });
      control(41, () => {
        form.hidden = false;
        out.replaceChildren();
      });
      display();
    };
  } else if (id === "timer") {
    const [field] = inputs,
      btn = form.querySelector("button");
    let timer, left, end;
    field.min = 1;
    field.max = 1440;
    function display() {
      const seconds = Math.ceil(left / 1000);
      out.textContent = field.validity.valid
        ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
        : labels[42];
    }
    function pause() {
      clearInterval(timer);
      timer = null;
      field.readOnly = false;
      btn.textContent = labels[33];
    }
    function reset() {
      pause();
      left = field.valueAsNumber * 60000;
      display();
    }
    reset();
    field.oninput = reset;
    form.querySelector("[type=button]").onclick = reset;
    form.onsubmit = (e) => {
      e.preventDefault();
      if (timer) {
        pause();
        return;
      }
      if (!left) reset();
      end = Date.now() + left;
      field.readOnly = true;
      btn.textContent = labels[34];
      timer = setInterval(() => {
        left = Math.max(0, end - Date.now());
        display();
        if (!left) {
          pause();
          out.textContent = labels[44];
        }
      }, 150);
    };
  } else {
    function update() {
      const [a, b, c] = inputs.map((el) => el.valueAsNumber);
      const [label, value] = {
        percentage: [0, ((b - a) / a) * 100],
        "unit-price": [8, a / b],
        "study-planner": [14, c > 0 && a >= b ? (a - b) / c : NaN],
        "reading-time": [19, a / b],
        "map-distance": [24, a * b],
        "weighted-mean": [30, c <= 100 ? (a * c + b * (100 - c)) / 100 : NaN],
      }[id];
      out.textContent =
        form.checkValidity() && Number.isFinite(value)
          ? labels[label] +
            ": " +
            format.format(value) +
            (id === "percentage" ? "%" : "")
          : labels[42];
    }
    form.oninput = update;
    update();
  }
}
