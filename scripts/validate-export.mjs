import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { createHash } from "node:crypto";
import { restoredCampaignRoutes } from "./restored-campaign-routes.mjs";
import { routableQuizSlugs, unlistedQuizSlugs } from "../lib/quiz/publication.mjs";
import { getQuizSlugs } from "./quiz-catalogue.mjs";

const root = process.cwd();
const outputRoot = path.join(root, "out");
const quizRoot = path.join(root, "data", "quizzes");
const articleRoot = path.join(root, "data", "articles");
const locales = fs.readdirSync(path.join(root, "data", "i18n"))
  .filter((file) => file.endsWith(".json"))
  .map((file) => file.slice(0, -5))
  .sort();
const siteLocales = new Set(fs.readdirSync(path.join(root, "data", "info-pages"))
  .filter((file) => file.endsWith(".json"))
  .map((file) => file.slice(0, -5)));
const errors = [];
const articlePopupCta = JSON.parse(fs.readFileSync(path.join(root, "data", "article-popup-cta.json"), "utf8"));
const shellCss = fs.readFileSync(path.join(root, "styles", "quiz-shell-contract.css"), "utf8");
const shellHash = createHash("sha256").update(shellCss).digest("hex").slice(0, 12);
const shellHref = `/styles/quiz-shell-contract.${shellHash}.css`;

function addError(message) {
  errors.push(message);
}

for (const locale of siteLocales) {
  if (typeof articlePopupCta[locale] !== "string" || !articlePopupCta[locale].trim()) {
    addError(`Missing article popup CTA for ${locale}.`);
  }
}

function routeFile(route) {
  const pathname = route.replace(/^\//, "");
  const candidates = [
    path.join(outputRoot, `${pathname}.html`),
    path.join(outputRoot, pathname, "index.html"),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function assetFile(url) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(url, "https://export.invalid").pathname);
  } catch {
    return undefined;
  }
  return path.join(outputRoot, pathname.replace(/^\//, ""));
}

if (!fs.existsSync(outputRoot)) {
  addError("Static export directory is missing. Run the production build first.");
} else {
  const slugs = routableQuizSlugs;
  const unpublishedSlugs = getQuizSlugs(quizRoot).filter(slug => !slugs.includes(slug));
  for (const slug of unpublishedSlugs) {
    for (const locale of locales) {
      const route = locale === "en" ? `/${slug}` : `/${locale}/${slug}`;
      if (routeFile(route)) addError(`Unpublished quiz route is still exported: ${route}.`);
      if (fs.existsSync(path.join(outputRoot, "quiz-data", locale, `${slug}.json`))) addError(`Unpublished quiz payload: ${locale}/${slug}.`);
    }
  }

  for (const slug of slugs) {
    const quizConfig = JSON.parse(fs.readFileSync(path.join(quizRoot, slug, "quiz.json"), "utf8"));
    const hasCustomTheme = fs.existsSync(path.join(quizRoot, slug, "theme.css"));
    const activeLocales = quizConfig.activeLocales ?? locales;
    if (!activeLocales.includes('en') || activeLocales.some(locale => !locales.includes(locale)) || new Set(activeLocales).size !== activeLocales.length) {
      addError(`${slug}: activeLocales must contain English and unique supported locales.`);
    }
    for (const locale of locales.filter(locale => !activeLocales.includes(locale))) {
      if (routeFile(`/${locale}/${slug}`)) addError(`${slug}: inactive locale ${locale} must not have an exported quiz route.`);
      if (fs.existsSync(path.join(outputRoot, 'quiz-data', locale, `${slug}.json`))) addError(`${slug}: inactive locale ${locale} must not have an exported quiz payload.`);
    }
    for (const locale of activeLocales) {
      if (!fs.existsSync(path.join(quizRoot, slug, `${locale}.json`))) {
        addError(`${slug}: missing quiz translation for ${locale}.`);
        continue;
      }
      const route = locale === "en" ? `/${slug}` : `/${locale}/${slug}`;
      const file = routeFile(route);
      if (!file) {
        addError(`Missing exported quiz route: ${route}`);
        continue;
      }
      const html = fs.readFileSync(file, "utf8");
      if (route === "/harvard") {
        const examScript = html.match(/src="\/harvard\/(exam\.[a-f0-9]{12}\.js)"/)?.[1];
        if (!html.includes('data-action="start"') || html.includes("/_next/") ||
            !/href="\/harvard\/style\.css(?:\?v=\d+)?"/.test(html) || !examScript) {
          addError("/harvard must export the standalone exam with its Start button and assets.");
          continue;
        }
        const examFile = path.join(outputRoot, "harvard", examScript);
        if (fs.existsSync(examFile) && !createHash("sha256").update(fs.readFileSync(examFile)).digest("hex").startsWith(examScript.split(".")[1])) {
          addError("/harvard: update the script filename and HTML to match the first 12 SHA-256 characters.");
        }
        for (const asset of ["style.css", examScript, "reward.js", "fonts/fraunces-latin-wght-normal.woff2"]) {
          if (!fs.existsSync(path.join(outputRoot, "harvard", asset))) addError(`/harvard missing ${asset}`);
        }
        continue;
      }
      if (unlistedQuizSlugs.includes(slug) && !/<meta name="robots" content="noindex, follow"\s*\/?>/.test(html)) {
        addError(`${route}: direct-link quiz must be marked noindex.`);
      }
      if (/<section\b[^>]*class="quiz-engine__landing\b/.test(html)) {
        const start = html.match(/<(?:button|a)\b[^>]*\bdata-quiz-start=""[^>]*>/)?.[0];
        if (!start || /\sdisabled(?:[\s=>])/.test(start)) addError(`${route}: Start must be enabled on first paint.`);
      }
      if (slug === "years-left" && !siteLocales.has(locale)) {
        if (routeFile(`/${locale}`) || routeFile(`/${locale}/info/privacy-policy`)) {
          addError(`${route}: quiz-only locale must not publish home or info pages.`);
        }
        if (!/<a\b[^>]*hreflang="en"[^>]*href="\/info\/privacy-policy"|<a\b[^>]*href="\/info\/privacy-policy"[^>]*hreflang="en"/i.test(html)) {
          addError(`${route}: English policy link must be available as an explicit language fallback.`);
        }
      }
      if (slug === "vision") {
        for (const question of Object.values(quizConfig.structure.questions)) {
          if (!question.image) continue;
          const src = question.image.localizedSrc?.[locale] ?? question.image.src;
          const hash = createHash("sha256").update(fs.readFileSync(assetFile(src))).digest("hex").slice(0, 12);
          if (!html.includes(`${src}?v=${hash}`)) {
            addError(`${route}: Vision artwork must use its current content version: ${src}`);
          }
        }
      }
      if (!html.includes("data-quiz-shell-contract") || !html.includes(shellHref)) {
        addError(`${route}: shared cacheable shell stylesheet is not linked.`);
      }
      if (hasCustomTheme && (!html.includes(`data-quiz-css=\"${slug}\"`) || !new RegExp(`/quizzes/${slug}/theme(?:\\.\\d+)?\\.css\\?v=`).test(html))) {
        addError(`${route}: versioned quiz theme stylesheet is not linked.`);
      }
      if (/data-quiz-shell-contract[^>]*>[^<]*<style/i.test(html) || html.includes("data-quiz-shell-styles")) {
        addError(`${route}: shared shell CSS was inlined instead of linked.`);
      }
      // English-only previews intentionally omit the language switcher.
      for (const availableLocale of activeLocales.length > 1 ? activeLocales : []) {
        const languageRoute = availableLocale === "en" ? `/${slug}` : `/${availableLocale}/${slug}`;
        if (!html.includes(`href="${languageRoute}"`)) {
          addError(`${route}: language switcher is missing ${languageRoute}.`);
        }
      }
      for (const unavailableLocale of locales.filter(locale => !activeLocales.includes(locale))) {
        if (html.includes(`href="/${unavailableLocale}/${slug}"`)) addError(`${route}: links to an inactive quiz translation.`);
      }

      for (const match of html.matchAll(/<(?:script|img|link)\b[^>]*(?:src|href)=\"([^\"]+)\"/gi)) {
        const url = match[1];
        if (!/^\/(?:_next|styles|quizzes|social-proof)\//.test(url)) continue;
        const asset = assetFile(url);
        if (asset && !fs.existsSync(asset)) addError(`${route}: referenced asset is missing from export: ${url}`);
      }
      for (const match of html.matchAll(/<meta\b[^>]*(?:name|property)=\"(?:og:image|twitter:image)\"[^>]*content=\"([^\"]+)\"/gi)) {
        const asset = assetFile(match[1]);
        if (asset && !fs.existsSync(asset)) addError(`${route}: page metadata image is missing from export: ${match[1]}`);
      }
    }
  }

  const publicQuizRoot = path.join(root, "public", "quizzes");
  const exportedQuizRoot = path.join(outputRoot, "quizzes");
  // JSON-only quizzes use the shared shell and need no per-quiz asset folder.
  // Preparation validates declared assets; every prepared file must be exported.
  const assetDirectories = (directory) => fs.existsSync(directory)
    ? fs.readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
    : [];
  const preparedSlugs = assetDirectories(publicQuizRoot);
  const exportedSlugs = assetDirectories(exportedQuizRoot);
  for (const slug of new Set([...preparedSlugs, ...exportedSlugs])) {
    if (!slugs.includes(slug)) addError(`Quiz assets remain for an inactive quiz: ${slug}.`);
  }
  if (preparedSlugs.join("\n") !== exportedSlugs.join("\n")) {
    addError("Exported quiz asset folders do not match the prepared assets.");
  }
  const assetFiles = (directory, prefix = "") => fs.existsSync(directory)
    ? fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const relative = path.join(prefix, entry.name);
      return entry.isDirectory() ? assetFiles(path.join(directory, entry.name), relative) : [relative];
    }).sort()
    : [];
  if (assetFiles(publicQuizRoot).join("\n") !== assetFiles(exportedQuizRoot).join("\n")) {
    addError("Exported quiz asset files do not exactly match the prepared assets.");
  }

  for (const directory of [path.join(root, "public", "styles"), path.join(outputRoot, "styles")]) {
    const files = fs.existsSync(directory) ? fs.readdirSync(directory).filter((file) => file.startsWith("quiz-shell-contract.")) : [];
    if (files.length !== 1 || files[0] !== path.basename(shellHref)) {
      addError(`${path.relative(root, directory)} must contain exactly the current content-hashed shell stylesheet.`);
    }
  }

  const savedArticleSlugs = fs.readdirSync(articleRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(articleRoot, entry.name, "en.json")))
    .map((entry) => {
      const manifest = JSON.parse(fs.readFileSync(path.join(articleRoot, entry.name, "en.json"), "utf8"));
      return manifest.routeSlug ?? manifest.slug;
    });
  const removedArticles = [...savedArticleSlugs, "cloudstorage", "monetize", "makemoney"];
  const galleryRegistry = fs.readFileSync(path.join(root, "lib", "galleries.ts"), "utf8");
  const registeredGalleryNames = new Set(
    galleryRegistry.match(/const galleryManifests = \[([\s\S]*?)\]\.map/)?.[1].match(/\b\w+\b/g) ?? [],
  );
  const activeGalleryRoutes = new Set(
    [...galleryRegistry.matchAll(/import (\w+) from "@\/data\/galleries\/([^"\n]+\.json)";/g)]
      .filter(([, name]) => registeredGalleryNames.has(name))
      .map(([, , filename]) => {
        const manifest = JSON.parse(fs.readFileSync(path.join(root, "data", "galleries", filename), "utf8"));
        return `${manifest.locale === "en" ? "" : `/${manifest.locale}`}/${manifest.slug}`;
      }),
  );
  for (const galleryRoute of activeGalleryRoutes) {
    if (!routeFile(galleryRoute)) addError(`Missing exported gallery route: ${galleryRoute}`);
  }
  const englishBeaches = routeFile("/beaches");
  if (englishBeaches) {
    const html = fs.readFileSync(englishBeaches, "utf8");
    if (!html.includes("data-rewarded-article-landing") || !html.includes("3 short ads to open the guide.")
      || !html.includes("adult-only-beaches-47") || html.includes("beaches-player-shell")) {
      addError("/beaches must export the full three-reward English article, not the standalone player.");
    }
  }
  const sitemap = fs.readFileSync(path.join(outputRoot, "sitemap.xml"), "utf8");
  const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  for (const route of sitemapPaths) {
    if ([...unpublishedSlugs, ...unlistedQuizSlugs].includes(route.split("/").at(-1))) addError(`Non-listed quiz is still in the sitemap: ${route}.`);
  }
  const photoTranslations = JSON.parse(fs.readFileSync(path.join(root, "data", "media", "perfectly-timed-photos-ui.json"), "utf8"));
  for (const locale of ["en", ...Object.keys(photoTranslations)]) {
    const route = `${locale === "en" ? "" : `/${locale}`}/perfectly-timed-photos`;
    if (!routeFile(route)) addError(`Missing exported photo gallery: ${route}`);
    if (sitemapPaths.filter(entry => entry === route).length !== 1) addError(`Photo gallery must appear once in the sitemap: ${route}`);
  }
  for (const route of restoredCampaignRoutes) {
    if (!routeFile(route)) addError(`Missing restored campaign guide: ${route}`);
    if (sitemapPaths.filter(entry => entry === route).length !== 1) addError(`Restored campaign guide must appear once in the sitemap: ${route}`);
  }
  for (const slug of removedArticles) {
    for (const prefix of ["", ...locales.map((locale) => `/${locale}`)]) {
      const articleRoute = `${prefix}/${slug}`;
      const restored = activeGalleryRoutes.has(articleRoute) || restoredCampaignRoutes.has(articleRoute);
      if (!restored && routeFile(articleRoute)) addError(`Removed article page is still exported: ${articleRoute}`);
      const artifactRoot = path.join(outputRoot, articleRoute.replace(/^\//, ""));
      if (fs.existsSync(artifactRoot) && (!restored || fs.readdirSync(artifactRoot)
        .some((file) => !/^__next\..+\.txt$/.test(file)))) {
        addError(`Removed article chapter or embed assets remain: ${articleRoute}`);
      }
      if (sitemapPaths.some((route) => (!restored && route === articleRoute) || route.startsWith(`${articleRoute}/`))) {
        addError(`Removed article is still listed in the sitemap: ${articleRoute}`);
      }
    }
  }
  if (fs.existsSync(path.join(outputRoot, "article-data"))) {
    addError("Removed article-data payloads must not be exported.");
  }

  if (routeFile("/mcdonalds")) addError("Removed /mcdonalds route must not be present in the static export.");
}

if (errors.length) {
  console.error("Static export validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Static export validation passed for every quiz and locale; retired article routes and payloads are absent.");
