import assert from "node:assert/strict";
import { languages } from "./index.mjs";

export function assertShell(html, page, {ads = true, singleLanguage = false, locales = languages, navigationLang, footerRoutes} = {}) {
  const head = html.split("</head>")[0];
  for (const tag of ["ay.delivery/manager/", "securepubads.g.doubleclick.net/tag/js/gpt.js"]) {
    assert.equal(head.split(tag).length - 1, Number(ads), page + " head: " + tag);
    assert.equal(html.split(tag).length, head.split(tag).length, page + " duplicate " + tag);
  }
  const footer = html.match(/<footer class="site-foot">([\s\S]*?)<\/footer>/)?.[1];
  assert(footer && footer.includes("foot-grid"), page);
  assert.equal(footer.split('class="locale"').length - 1, singleLanguage ? 0 : 1, page);
  assert.equal(footer.split("<option lang=").length - 1, singleLanguage ? 0 : Object.keys(locales).length, page);
  assert.match(footer, /<p>[^<]{65,}<\/p>/, page);
  const lang = navigationLang ?? html.match(/<html lang="(\w+)"/)[1];
  for (const route of footerRoutes ?? ["about", "contact", "terms", "privacy", "guides", "tools"])
    assert(footer.includes('href="' + (lang === "en" ? "" : "/" + lang) + "/" + route + '"'), page + " " + route);
  assert(!html.includes("undefined"), page);
}
