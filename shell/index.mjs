import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

export const languages = {
  en: "English", de: "Deutsch", fr: "Français", es: "Español", it: "Italiano", pt: "Português",
};
const labels = {
  en: ["Explore", "Information", "Language", "Take quiz", "Main navigation"],
  de: ["Entdecken", "Informationen", "Sprache", "Zum Quiz", "Hauptmenü"],
  fr: ["Explorer", "Informations", "Langue", "Faire le quiz", "Menu principal"],
  es: ["Explorar", "Información", "Idioma", "Hacer el test", "Menú principal"],
  it: ["Esplora", "Informazioni", "Lingua", "Fai il quiz", "Menu principale"],
  pt: ["Explorar", "Informações", "Idioma", "Fazer o teste", "Menu principal"],
};

export const localized = (lang, path) =>
  lang === "en" ? path : "/" + lang + (path === "/" ? "" : path);

const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function versionedAsset(write, file, data) {
  const version = createHash("sha256").update(data).digest("hex").slice(0, 12);
  const target = file.replace(/\.[^.]+$/, `.${version}$&`);
  write(target, data);
  write(file, data); // Keep older cached HTML working.
  return "/" + target;
}

export function shellAssets(write, { base = "assets/style.css", site = "assets/site.css",
  language = "assets/language.js", fonts = "assets/fonts", ads = false } = {}) {
  const read = file => readFileSync(new URL(file, import.meta.url));
  for (const file of ["fraunces-LICENSE.txt", "dm-sans-LICENSE.txt"])
    write(fonts + "/" + file, read("fonts/" + file));
  const css = versionedAsset(write, base, read("style.css"));
  const theme = versionedAsset(write, site, read("site.css"));
  const js = versionedAsset(write, language, read("language.js"));
  const tags = ads ? `<!-- publisher tags -->
  <script async referrerpolicy="no-referrer-when-downgrade" src="https://j24iGSTy4hDgBLfJR.ay.delivery/manager/j24iGSTy4hDgBLfJR"></script>
  <script async src="https://securepubads.g.doubleclick.net/tag/js/gpt.js"></script>
  <!-- /publisher tags -->` : "";
  return `<link rel="stylesheet" href="${css}"><link rel="stylesheet" href="${theme}"><script defer src="${js}"></script>${tags}`;
}

// All labels are plain text; paths are root-relative and omit the locale.
// Only the page body is trusted HTML, produced by the site's own renderer.
export function createShell({ name, logo, quiz, quizLabel, navigation, information, extra = [], description }) {
  return ({ lang, path, content, mode = "", translate = s => s, singleLanguage = false, showQuizButton = true,
    locales = languages, localizePath = localized, shellLabels = labels[lang], navigationLang = lang }) => {
    const [explore, info, language, start, main] = shellLabels;
    const url = target => target === path ? localizePath(lang, target) : localized(navigationLang, target);
    const text = key => escape(translate(key));
    const link = ([target, label], active = false) => {
      const current = active && (path === target || path.startsWith(target + "/"));
      return `<a href="${url(target)}"${current ? ' aria-current="page"' : ""}>${text(label)}</a>`;
    };
    const brand = `<a class="brand" href="${url("/")}"><img src="${logo}" width="47" height="43" alt="">${escape(name)}</a>`;
    const options = Object.entries(locales).map(([id, label]) =>
      `<option lang="${id}" value="${localizePath(id, path === "/404.html" ? "/" : path)}"${lang === id ? " selected" : ""}>${label}</option>`).join("");
    const footerNav = (title, items) => `<nav aria-label="${title}"><strong>${title}</strong>${items.map(item => link(item)).join("")}</nav>`;
    return `<body class="site ${mode}">
<header><div class="wrap">${brand}<nav aria-label="${main}">${navigation.map(item => link(item, true)).join("")}</nav>
${showQuizButton ? `<a class="btn yellow small" href="${mode === "quiz" || path === quiz[0] ? "#exam" : url(quiz[0])}">${quizLabel ? text(quizLabel) : start} <span aria-hidden="true">→</span></a>` : ""}</div></header>
<main class="wrap">${content}</main>
<footer class="site-foot"><div class="wrap">
<div class="foot-grid"><div>${brand}<p>${text(description)}</p></div>
${footerNav(explore, [...navigation, ...extra, quiz])}
${footerNav(info, information)}</div>
<div class="foot-base"><small>© ${new Date().getUTCFullYear()} ${escape(name)}</small>
${singleLanguage ? "" : `<label class="locale"><span aria-hidden="true">${locales[lang]} ⌄</span><select aria-label="${language}">${options}</select></label>`}</div>
</div></footer>`;
  };
}
