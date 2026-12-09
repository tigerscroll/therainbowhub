import fs from "node:fs";
import path from "node:path";
import { expandQuizLocale } from "./quiz-schema-v2.mjs";
import { quizTemplateContract } from "./quiz-template-contracts.mjs";
import { resolveQuizLocaleManifest } from "../lib/quiz/localeManifest.mjs";
import { routableQuizSlugs } from "../lib/quiz/publication.mjs";
import process from "node:process";
import { SOCIAL_PROOF_COUNTS } from "./social-proof.mjs";
import { restoredCampaignRoutes } from "./restored-campaign-routes.mjs";

const rootDir = process.cwd();
const errors = [];
const quizEngineSource = fs.readFileSync(path.join(rootDir, "components", "quiz", "QuizEngine.tsx"), "utf8");
const quizRecommendationsSource = fs.readFileSync(path.join(rootDir, "components", "quiz", "QuizRecommendations.tsx"), "utf8");
const quizDataSource = fs.readFileSync(path.join(rootDir, "lib", "quizzes.ts"), "utf8");
const multilingualLocaleFiles = fs.readdirSync(path.join(rootDir, "data/i18n")).filter(file => /^[a-z]{2,3}(?:-[a-z]{4})?\.json$/.test(file)).sort();

if (quizEngineSource.includes('<span className="quiz-engine__eyebrow">{quiz.eyebrow}</span>')) {
  errors.push("The shared landing page must not render a quiz eyebrow above its title.");
}
if (["Loading Ad…", '?? "Challenge progress"', '?? "{value}% complete"'].some((copy) => quizEngineSource.includes(copy))) {
  errors.push("Shared quiz runtime fallbacks must come from localized UI strings.");
}
if (["RECOMMENDED NEXT", "Try another challenge", 'aria-label="Recommended quizzes"'].some((copy) => quizRecommendationsSource.includes(copy))) {
  errors.push("Quiz recommendation chrome must come from localized UI strings.");
}
if (quizDataSource.includes('value.eyebrow ?? "Quiz"')) {
  errors.push("Quiz locale eyebrow must be required rather than silently defaulting to English.");
}

function addError(message) {
  errors.push(message);
}

function walk(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const paths = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      if ([".git", ".next", "node_modules", "out"].includes(entry.name)) continue;
      paths.push(...walk(entryPath));
      continue;
    }

    paths.push(entryPath);
  }

  return paths;
}

function relative(filePath) {
  return path.relative(rootDir, filePath);
}

function requireFile(filePath) {
  if (!fs.existsSync(path.join(rootDir, filePath))) {
    addError(`Missing required production file: ${filePath}`);
  }
}

function dataShape(value) {
  if (Array.isArray(value)) return value.map(dataShape);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, dataShape(value[key])]));
  }
  return typeof value;
}

function lastSelectorCompound(selector) {
  let boundary = -1;
  let round = 0;
  let square = 0;
  for (let index = 0; index < selector.length; index += 1) {
    const character = selector[index];
    if (character === "(") round += 1;
    else if (character === ")") round -= 1;
    else if (character === "[") square += 1;
    else if (character === "]") square -= 1;
    else if (round === 0 && square === 0 && (/\s/.test(character) || character === ">" || character === "+" || character === "~")) boundary = index;
  }
  return selector.slice(boundary + 1).trim();
}

function targetsSharedFlowRoot(selectorList) {
  return selectorList.split(",").some((selector) => {
    const compound = lastSelectorCompound(selector);
    return !compound.includes("::") && /\.quiz-engine__(?:continuous-shell|question-shell|progress-head|progress|checkpoint|results|primary|social)(?![-\w])/.test(compound);
  });
}

const files = walk(rootDir);

for (const filePath of files) {
  const rel = relative(filePath);
  const base = path.basename(filePath);

  if (base === ".DS_Store") {
    addError(`Remove Finder metadata file: ${rel}`);
  }

  if (/\.(?:ts|tsx|js|mjs|json|txt|md|html|css)$/.test(base)) {
    const text = fs.readFileSync(filePath, "utf8");

    if (/https:\/\/i\.pravatar\.cc/.test(text)) {
      addError(`Third-party avatar URL must not be used in production UI: ${rel}`);
    }
    if (/\u200b/.test(text)) {
      addError(`Remove invisible zero-width space from production copy: ${rel}`);
    }
  }
}

requireFile("public/_headers");
requireFile("public/_redirects");
requireFile("public/og-default.svg");
requireFile("app/robots.ts");
requireFile("app/sitemap.ts");
requireFile("app/not-found.tsx");
requireFile("app/global-not-found.tsx");
requireFile("components/GlobalNotFound.tsx");
requireFile("scripts/prepare-quiz-assets.mjs");
requireFile("scripts/create-quiz.mjs");
requireFile("scripts/visual-regression.mjs");
requireFile("docs/shared-quiz-contract.md");
requireFile("docs/shared-article-contract.md");

const siteShellSource = fs.readFileSync(path.join(rootDir, "components", "SiteShell.tsx"), "utf8");
const globalNotFoundSource = fs.readFileSync(path.join(rootDir, "components", "GlobalNotFound.tsx"), "utf8");
for (const contract of ["<Header", "<Footer"]) {
  if (!siteShellSource.includes(contract)) addError(`SiteShell must render the shared chrome component: ${contract.trim()}`);
}
for (const contract of ["<HeaderChrome", "<FooterChrome"]) {
  if (!globalNotFoundSource.includes(contract)) addError(`Global 404 must render the shared chrome component: ${contract.trim()}`);
}

const uiPageFiles = files.filter((filePath) => /(?:^|\/)app\/.+(?:page|not-found)\.tsx$/.test(filePath))
  .filter((filePath) => !filePath.endsWith("app/global-not-found.tsx"));
const sharedShellEntrypoints = ["SiteShell", "ArticleTemplate", "NotFoundContent", "GlobalNotFound", "SportsPhotoRoute", "DeathClockPage"];
const sportsPhotoRoute = fs.readFileSync(path.join(rootDir, "components", "gallery", "SportsPhotoRoute.tsx"), "utf8");
if (!sportsPhotoRoute.includes("<SiteShell")) addError("SportsPhotoRoute must render the shared site shell.");
const galleryRoute = fs.readFileSync(path.join(rootDir, "components", "article", "GalleryRoute.tsx"), "utf8");
if (!galleryRoute.includes("<SiteShell")) addError("GalleryRoute must render the shared site shell.");
const deathClockPage = fs.readFileSync(path.join(rootDir, "components", "quiz", "DeathClockPage.tsx"), "utf8");
if (!deathClockPage.includes("<SiteShell")) addError("DeathClockPage must render the shared site shell.");
for (const filePath of uiPageFiles) {
  const source = fs.readFileSync(filePath, "utf8");
  if (!source.includes("<GalleryRoute") && !sharedShellEntrypoints.some((entrypoint) => source.includes(entrypoint))) {
    addError(`UI page bypasses the shared header/footer shell: ${relative(filePath)}`);
  }
}
if (fs.existsSync(path.join(rootDir, "data", "quizzes", "schema.json"))) {
  addError("Remove the obsolete pre-v2 locale schema; executable validators own the schema-v2 contract.");
}
for (let index = 1; index <= 50; index += 1) {
  requireFile(`public/social-proof/avatars/${String(index).padStart(2, "0")}.webp`);
}

const quizEngineCssPath = path.join(rootDir, "styles", "quiz-engine.css");
const quizEngineCss = fs.readFileSync(quizEngineCssPath, "utf8");
const requiredQuizShellContract = [
  "--quiz-shell-container-width: 900px;",
  "--quiz-shell-header-gap: 18px;",
  "--quiz-shell-side-gutter: 16px;",
  "width: min(var(--quiz-shell-container-width), 100%) !important;",
  "max-width: var(--quiz-shell-container-width) !important;",
  "margin-inline: auto !important;",
  "margin-top: 0 !important;",
  "padding-top: var(--quiz-shell-header-gap) !important;",
  "padding: var(--quiz-shell-header-gap) var(--quiz-shell-side-gutter) 28px !important;",
  "--quiz-shell-header-gap: 6px;",
  "--quiz-shell-side-gutter: 6px;",
  "--quiz-shell-header-gap: 4px;",
  "--quiz-shell-side-gutter: 3px;",
];

for (const declaration of requiredQuizShellContract) {
  if (!quizEngineCss.includes(declaration)) {
    addError(`Shared quiz-container contract is missing \`${declaration}\`: styles/quiz-engine.css`);
  }
}

const quizEngineText = fs.readFileSync(path.join(rootDir, "components", "quiz", "QuizEngine.tsx"), "utf8");
const experienceLandingText = fs.readFileSync(path.join(rootDir, "components", "experience", "ExperienceLanding.tsx"), "utf8");
const questionRendererText = fs.readFileSync(path.join(rootDir, "components", "quiz", "QuestionRenderer.tsx"), "utf8");
const rewardedGateText = fs.readFileSync(path.join(rootDir, "components", "experience", "useRewardedGate.ts"), "utf8");
const rewardedAdsText = fs.readFileSync(path.join(rootDir, "components", "quiz", "rewardedAds.ts"), "utf8");
const rootDocumentText = fs.readFileSync(path.join(rootDir, "components", "RootDocument.tsx"), "utf8");
const siteConfigText = fs.readFileSync(path.join(rootDir, "lib", "siteConfig.ts"), "utf8");
for (const declaration of ["useRewardedGate", "onStart={startQuiz}", "onAnswer={answerQuestion}", "window.setTimeout(moveForward", "reloadWithProgress", "mountQuizInterstitial", "quiz.engine.interstitials"]) {
  if (!quizEngineText.includes(declaration)) addError(`Rewarded quiz contract is missing: ${declaration}`);
}
if (/QuizNativeAd|data-quiz-next/.test(quizEngineText)) {
  addError("Quizzes must not restore retired native or legacy Next-link navigation.");
}
for (const source of [quizEngineText, experienceLandingText, rewardedAdsText, siteConfigText, questionRendererText, rootDocumentText, rewardedGateText]) {
  if (/useQuizInterstitial|gamInterstitial|quizInterstitialAdUnitPath|writeQuizHistoryProgress/.test(source)) {
    addError("Retired answer-link navigation code must not exist in the shared quiz flow.");
  }
}
if (!fs.existsSync(path.join(rootDir, "components", "quiz", "interstitialAds.ts"))) {
  addError("Managed SPA interstitial support is missing.");
}
if (!experienceLandingText.includes("onClick={onStart}")) {
  addError("Shared experience landing must connect its primary CTA to onStart.");
}
if (/quiz\.slug\s*={2,3}|quiz\.slug\s*!={1,2}/.test(quizEngineText)) {
  addError("QuizEngine cannot contain slug-specific runtime branches; quiz differences must remain data/theme driven.");
}

const packageJson = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
for (const command of ["node scripts/validate-quizzes.mjs", "node scripts/validate-localizations.mjs", "node scripts/validate-production.mjs"]) {
  if (!packageJson.scripts?.build?.includes(command)) {
    addError(`Production build must run the shared quiz contract validator: ${command}`);
  }
}

const quizTemplateText = fs.readFileSync(path.join(rootDir, "components", "QuizTemplate.tsx"), "utf8");
const experienceThemeBoundaryText = fs.readFileSync(path.join(rootDir, "components", "experience", "ExperienceThemeBoundary.tsx"), "utf8");
const quizLoaderText = fs.readFileSync(path.join(rootDir, "lib", "quizzes.ts"), "utf8");
const quizShellContractText = fs.readFileSync(path.join(rootDir, "styles", "quiz-shell-contract.css"), "utf8");
const requiredContinuousShellContract = [
  'data-quiz-flow="continuous"',
  "shellCssHref={quiz.shellCssHref}",
  "href={shellCssHref}",
  "data-quiz-shell-contract",
  "quiz-shell-contract.${",
  "--quiz-flow-width: var(--quiz-shell-container-width);",
  "--quiz-flow-min-height: clamp(590px, 82svh, 860px);",
  "--quiz-shell-action-width: 480px;",
  "--quiz-shell-action-height: 80px;",
  "--quiz-shell-answer-height: 80px;",
  "--quiz-shell-action-radius: 14px;",
  "--quiz-shell-control-radius: 12px;",
  "--quiz-shell-border: 2px solid var(--quiz-text);",
  "--quiz-shell-radius: 4px;",
  "--quiz-shell-proof-width: 416px;",
  "margin: 18px auto !important;",
  '.quiz-engine__landing,\n.quiz-theme[data-quiz-flow="continuous"] .quiz-engine__continuous-shell',
  "border: var(--quiz-shell-border) !important;",
  "border-radius: var(--quiz-shell-radius) !important;",
  "background: var(--quiz-flow-background, var(--quiz-surface)) !important;",
  "box-shadow: var(--quiz-flow-shadow, 0 24px 60px rgba(22, 24, 28, .14)) !important;",
  "width: min(100%, var(--quiz-shell-action-width)) !important;",
  "min-height: var(--quiz-shell-action-height) !important;",
  "min-height: var(--quiz-shell-answer-height) !important;",
  "border-radius: var(--quiz-shell-action-radius) !important;",
  "border-radius: var(--quiz-shell-control-radius) !important;",
  "padding-right: 0 !important;",
  "padding-left: 0 !important;",
  "--quiz-shell-header-gap: 5px;",
  "quiz-engine__primary-arrow",
  "quiz-engine__landing--start-instruction",
  "quiz-engine__start-instruction-return",
  "quiz-engine__flow-container",
  ".quiz-engine__flow-container > .quiz-engine__about",
  "min-height: calc(100svh - var(--site-header-height, 40px) - 12px) !important;",
];
const continuousShellSources = `${quizTemplateText}\n${experienceThemeBoundaryText}\n${quizLoaderText}\n${quizShellContractText}`;
for (const declaration of requiredContinuousShellContract) {
  if (!continuousShellSources.includes(declaration)) {
    addError(`Shared continuous-shell contract is missing \`${declaration}\`.`);
  }
}

for (const retiredFile of [
  "app/article-data/[slug]/[section]/route.ts",
  "app/[locale]/[slug]/[section]/page.tsx",
  "components/article/ArticleTemplate.tsx",
  "components/article/ArticleQuiz.tsx",
  "components/article/ArticleUnlock.tsx",
  "components/article/ArticleDisplayAd.tsx",
  "components/article/articleAds.ts",
  "data/articles/cloudstorage/en.json",
  "data/articles/monetize/en.json",
  "data/articles/makemoney/en.json",
]) {
  if (fs.existsSync(path.join(rootDir, retiredFile))) addError(`Retired article setup must not exist: ${retiredFile}`);
}
for (const file of ["app/[locale]/page.tsx", "app/[locale]/[slug]/page.tsx", "lib/contentCatalogue.ts", "lib/seo.ts", "app/globals.css"]) {
  const source = fs.readFileSync(path.join(rootDir, file), "utf8");
  if (/ArticleTemplate|getAllArticles|getAllArticleManifests|embeddedQuiz|article-engine\.css|@\/lib\/articles/.test(source)) {
    addError(`The quiz-only site must not load or publish articles: ${file}`);
  }
}
requireFile("app/[locale]/page.tsx");
requireFile("app/[locale]/[slug]/page.tsx");
requireFile("lib/contentCatalogue.ts");
if (quizTemplateText.includes("getAllQuizzes")) {
  addError("QuizTemplate must select its lightweight recommendation pool server-side.");
}
if (!quizTemplateText.includes("getQuizRecommendations")) {
  addError("QuizTemplate must use the cached server-side recommendation selector.");
}

const quizThemeRoot = path.join(rootDir, "data", "quizzes");
for (const slug of fs.readdirSync(quizThemeRoot)) {
  const themeFile = path.join(quizThemeRoot, slug, "theme.css");
  if (!fs.existsSync(themeFile)) continue;
  const themeCss = fs.readFileSync(themeFile, "utf8");
  if (/--quiz-shell-[a-z0-9-]+\s*:/i.test(themeCss)) {
    addError(`Quiz themes cannot declare protected --quiz-shell-* geometry tokens: data/quizzes/${slug}/theme.css`);
  }
}

const infoRoot = path.join(rootDir, "data", "info-pages");
const referenceInfo = JSON.parse(fs.readFileSync(path.join(infoRoot, "en.json"), "utf8"));
const referenceInfoShape = JSON.stringify(dataShape(referenceInfo));
for (const file of fs.readdirSync(infoRoot).filter((name) => name.endsWith(".json"))) {
  const info = JSON.parse(fs.readFileSync(path.join(infoRoot, file), "utf8"));
  if (JSON.stringify(dataShape(info)) !== referenceInfoShape) {
    addError(`Info-page structure differs from en.json: data/info-pages/${file}`);
  }
  for (const [slug, page] of Object.entries(info)) {
    if (typeof page.metaDescription !== "string" || page.metaDescription.trim().length < 50 || page.metaDescription.length > 160) {
      addError(`Info-page meta description must be 50–160 characters: data/info-pages/${file}#${slug}`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(page.lastModified ?? "") || Number.isNaN(Date.parse(`${page.lastModified}T00:00:00Z`))) {
      addError(`Info-page lastModified must be a valid ISO date: data/info-pages/${file}#${slug}`);
    }
  }
}

const quizRoot = path.join(rootDir, "data", "quizzes");
if (new Set(Object.values(SOCIAL_PROOF_COUNTS).filter(count => count > 0)).size !== Object.values(SOCIAL_PROOF_COUNTS).filter(count => count > 0).length) {
  addError("Positive social-proof counts must be unique; disabled counts may be zero.");
}
for (const entry of fs.readdirSync(quizRoot, { withFileTypes: true })) {
  if (!entry.isDirectory() || !fs.existsSync(path.join(quizRoot, entry.name, "quiz.json"))) continue;
  const localeFiles = fs.readdirSync(path.join(quizRoot, entry.name))
    .filter((file) => file.endsWith(".json") && file !== "quiz.json");
  const quizConfigPath = path.join(quizRoot, entry.name, "quiz.json");
  const quizConfig = JSON.parse(fs.readFileSync(quizConfigPath, "utf8"));
  const activeLocales = quizConfig.activeLocales ?? localeFiles.map((file) => file.replace(/\.json$/, ""));
  const activeLocaleFiles = activeLocales.map((locale) => `${locale}.json`);
  const sortedLocaleFiles = activeLocaleFiles.sort();
  const expectedLocaleFiles = multilingualLocaleFiles;
  const englishContentPath = path.join(quizRoot, entry.name, "en.json");
  const independentLocales = quizConfig.engine?.localeParity === "independent";
  if (!activeLocaleFiles.every((file) => localeFiles.includes(file)) || !sortedLocaleFiles.includes("en.json") || (!quizConfig.activeLocales && !independentLocales && JSON.stringify(sortedLocaleFiles) !== JSON.stringify(expectedLocaleFiles))) {
    addError(`Quiz locale set is invalid: data/quizzes/${entry.name} (${independentLocales ? "English plus any completed supported locales" : `exactly ${expectedLocaleFiles.join(", ")}`} required; found ${localeFiles.join(", ") || "none"})`);
  }
  const templateContract = quizTemplateContract(resolveQuizLocaleManifest(quizConfig, "en").template);
  if (!templateContract) {
    addError(`Unsupported quiz template: data/quizzes/${entry.name}/quiz.json`);
    continue;
  }
  const expectedStageCount = templateContract.stageCount;
  const expectedQuestionsPerStage = templateContract.questionsPerStage;
  const proofCount = quizConfig.listing?.socialProofCount;
  if (!Number.isInteger(proofCount) || !(proofCount >= 1000 || (proofCount === 0 && quizConfig.listing.showSocialProof === false))) {
    addError(`Quiz social proof needs a valid count, or zero with social proof disabled: data/quizzes/${entry.name}/quiz.json`);
  }
  if (JSON.stringify(quizConfig.theme?.layout) !== JSON.stringify({ landing: "split", questions: "card", results: "immersive" })) {
    addError(`Quiz layout must use the shared landing/question/result template: data/quizzes/${entry.name}/quiz.json`);
  }
  if (quizConfig.theme?.artwork?.landing !== undefined) {
    addError(`Landing artwork panels are not supported by the shared template: data/quizzes/${entry.name}/quiz.json`);
  }
  if (!["flow", "advance", "feedback", "checkpoint", "startOnLoad", "rewarded", "advanceDelayMs"].every((key) => quizConfig.engine?.[key] === undefined)) {
    addError(`Shared engine settings cannot be overridden by an individual manifest: data/quizzes/${entry.name}/quiz.json`);
  }
  if (fs.existsSync(englishContentPath)) {
    const englishContent = expandQuizLocale(quizConfig, JSON.parse(fs.readFileSync(englishContentPath, "utf8")), "en");
    if (englishContent.stages?.length !== expectedStageCount || englishContent.stages.some((stage) => stage.questions?.length !== expectedQuestionsPerStage)) {
      addError(`Quiz content must match ${quizConfig.template}: data/quizzes/${entry.name}/en.json`);
    }
    const obsoleteCareerKeys = ["hideJourneyLength", "continuousShell", "showStageResults", "stageResultMode", "showCurrentScore", "showResultProgress", "compactGate"];
    if (!englishContent.career || obsoleteCareerKeys.some((key) => englishContent.career[key] !== undefined)) {
      addError(`Shared shell behavior must not be duplicated in locale content: data/quizzes/${entry.name}/en.json`);
    }
    if (!englishContent.career?.stages?.slice(0, -1).every((stage) => Boolean(stage.preAdButton?.trim()) && stage.preAdChecks === undefined && stage.next?.button === undefined)) {
      addError(`Every quiz must use the shared intermediate Continue checkpoint: data/quizzes/${entry.name}/en.json`);
    }
    if (englishContent.career?.stages?.at(-1)?.preAdChecks?.length !== 3) {
      addError(`Every quiz must reserve its three-row result checklist for the final checkpoint: data/quizzes/${entry.name}/en.json`);
    }
    if (englishContent.stages?.flatMap((stage) => stage.questions ?? []).some((question) => question.explanation !== undefined)) {
      addError(`Question explanations are forbidden by the shared quiz contract: data/quizzes/${entry.name}/en.json`);
    }
    if (!(typeof englishContent.landing?.cta === "string" && englishContent.landing.cta.trim())) {
      addError(`Landing CTA copy must remain configurable and non-empty: data/quizzes/${entry.name}/en.json`);
    }
    if (englishContent.landing?.socialProof !== undefined) {
      addError(`Landing social-proof wording must come from shared i18n: data/quizzes/${entry.name}/en.json`);
    }
    if (Object.keys(englishContent.landing ?? {}).some(key => key !== "cta" && key !== "intro")) {
      addError(`Landing content may contain only intro and CTA copy: data/quizzes/${entry.name}/en.json`);
    }

  }
  const themeRelativePath = `data/quizzes/${entry.name}/theme.css`;
  const themePath = path.join(rootDir, themeRelativePath);
  // The shared shell and manifest theme are sufficient for JSON-only quizzes.
  // Responsive images are generated only when a local thumbnail is supplied.
  if (routableQuizSlugs.includes(entry.name) && typeof quizConfig.listing?.thumbnail === "string" && !quizConfig.listing.thumbnail.startsWith("/")) {
    requireFile(`public/quizzes/${entry.name}/assets/thumbnail-480.webp`);
    requireFile(`public/quizzes/${entry.name}/assets/thumbnail-960.webp`);
  }

  if (!fs.existsSync(themePath)) continue;
  const themeCss = fs.readFileSync(themePath, "utf8");

  const manifestPaletteValues = [
    ...Object.values(quizConfig.theme?.colors ?? {}),
    ...Object.values(quizConfig.theme?.header ?? {}),
  ].filter((value) => typeof value === "string" && value.trim());
  for (const value of manifestPaletteValues) {
    if (themeCss.toLocaleLowerCase().includes(value.toLocaleLowerCase())) {
      addError(`Manifest palette value ${JSON.stringify(value)} is duplicated in ${themeRelativePath}; use the shared --quiz-* token instead.`);
    }
  }

  if (themeCss.includes("--quiz-shell-")) {
    addError(`Quiz themes cannot redefine reserved shared geometry variables: ${themeRelativePath}`);
  }
  if (/\[data-round=["'](?:6|7|8|9|10)["']\]/.test(themeCss)) {
    addError(`Five-stage quiz themes cannot contain selectors for removed rounds 6–10: ${themeRelativePath}`);
  }
  if (/\.quiz-engine__(?:stage-result(?:-icon)?|stage-score|stage-insight|career-current-score|career-next-action|career-final)\b/.test(themeCss)) {
    addError(`Quiz theme references a component removed from the shared shell: ${themeRelativePath}`);
  }

  const blockPattern = /([^{}]+)\{([^{}]*)\}/g;
  let block;
  while ((block = blockPattern.exec(themeCss))) {
    const selector = block[1];
    const declarations = block[2];
    const targetsProtectedContainer = /\.quiz-engine__(?:landing|about)(?![-\w])/.test(selector);
    const forcesProtectedGeometry = /(?:^|;)\s*(?:width|max-width|margin(?:-(?:top|left|right|inline(?:-start|-end)?))?)\s*:[^;]*!important/i.test(declarations);

    if (targetsProtectedContainer && forcesProtectedGeometry) {
      addError(`Quiz themes cannot force landing/About width or alignment outside the shared site rule: ${themeRelativePath}`);
      break;
    }

    const targetsSharedFlow = targetsSharedFlowRoot(selector);
    const declaresSharedGeometry = /(?:^|;)\s*(?:display|position|inset|width|min-width|max-width|height|min-height|max-height|margin(?:-[\w-]+)?|padding(?:-[\w-]+)?|gap|row-gap|column-gap|grid-template(?:-[\w-]+)?|flex(?:-[\w-]+)?|align-(?:items|content|self)|justify-(?:items|content|self)|border-radius|overflow(?:-[xy])?)\s*:/i.test(declarations);
    if (targetsSharedFlow && declaresSharedGeometry) {
      addError(`Quiz themes may style the shared flow visually but cannot redefine its shared geometry: ${themeRelativePath}`);
      break;
    }
  }
}

const articleRoot = path.join(rootDir, "data", "articles");
const supportedLocaleSegments = new Set(fs.readdirSync(infoRoot)
  .filter((name) => name.endsWith(".json"))
  .map((name) => name.slice(0, -5)));
const quizRouteSegments = new Set(routableQuizSlugs);
const articleRoutesByLocale = new Map();

for (const entry of fs.readdirSync(articleRoot, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  for (const filename of fs.readdirSync(path.join(articleRoot, entry.name)).filter((name) => name.endsWith(".json"))) {
    const locale = filename.slice(0, -5);
    const manifest = JSON.parse(fs.readFileSync(path.join(articleRoot, entry.name, filename), "utf8"));
    const routeSlug = manifest.routeSlug ?? manifest.slug;
    const routeKey = `${locale}:${routeSlug}`;

    if (articleRoutesByLocale.has(routeKey)) {
      addError(`Duplicate article route /${locale === "en" ? "" : `${locale}/`}${routeSlug}: ${articleRoutesByLocale.get(routeKey)} and ${entry.name}/${filename}`);
    }
    articleRoutesByLocale.set(routeKey, `${entry.name}/${filename}`);

    if (locale === "en") {
      if (quizRouteSegments.has(routeSlug) || supportedLocaleSegments.has(routeSlug)) {
        addError(`English article route /${routeSlug} conflicts with a quiz or locale route.`);
      }
      if (!restoredCampaignRoutes.has(`/${routeSlug}`) && fs.existsSync(path.join(rootDir, "app", "(default)", routeSlug, "page.tsx"))) {
        addError(`Article /${routeSlug} must use the automatic JSON router; remove its handwritten app/(default) wrapper.`);
      }
    }
  }
}

if (errors.length) {
  console.error("Production validation failed:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log("Production validation passed.");
