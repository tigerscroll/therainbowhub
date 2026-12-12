import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { getIntelligencePath, intelligenceLocales } from "../lib/intelligenceRoutes.ts";
import { deathClockLocales, getDeathClockPath } from "../lib/deathClockRoutes.ts";

const root = path.resolve(process.cwd(), "out");
const port = Number.parseInt(process.argv[2] ?? "3010", 10);
const photoDemo = process.argv.includes("--photo-demo");
const nurseDemo = process.argv.includes("--nurse-demo");
const lifeHacksDemo = process.argv.includes("--lifehacks-demo");
const mobilityScooterDemo = process.argv.includes("--mobilityscooter-demo");
const dentalImplantsDemo = process.argv.includes("--dentalimplants-demo");
const hearingAidsDemo = process.argv.includes("--hearingaids-demo");
const lostPhotoDemo = process.argv.includes("--lost-photo-demo");
const catDemo = process.argv.includes("--cat-demo");
const intelligenceDemo = process.argv.includes("--intelligence-demo");
const deathClockDemo = process.argv.includes("--years-demo");
const intelligenceDemoPaths = new Set(intelligenceLocales.map(getIntelligencePath));
const deathClockDemoPaths = new Set(deathClockLocales.map(getDeathClockPath));
const photoDemoPaths = photoDemo ? new Set([
  "/perfectly-timed-photos",
  ...Object.keys(JSON.parse(fs.readFileSync(new URL("../data/media/perfectly-timed-photos-ui.json", import.meta.url), "utf8")))
    .map(locale => `/${locale}/perfectly-timed-photos`),
]) : undefined;
const yearsLeftDemo = process.argv.includes("--years-left-demo");
const yearsLeft2Demo = process.argv.includes("--years-left2-demo");
const memoryDemo = process.argv.includes("--memory-demo");
const dentalDemo = process.argv.includes("--dental-demo");
const mobilityDemo = process.argv.includes("--mobility-demo");
const retiredDemo = process.argv.includes("--retired-demo");
const retreatsDemo = process.argv.includes("--retreats-demo");
const beachesDemo = process.argv.includes("--beaches-demo");
const beachesDemoPaths = beachesDemo ? new Set([
  "/beaches",
  ...Object.keys(JSON.parse(fs.readFileSync(new URL("../data/beaches-campaign-copy.json", import.meta.url), "utf8")))
    .map(locale => `/${locale}/beaches`),
]) : undefined;
const resortsDemo = process.argv.includes("--resorts-demo");
const jobsDemo = process.argv.includes("--jobs-demo");
const paradiseDemo = process.argv.includes("--paradise-demo");
const paradiseDemoPaths = paradiseDemo ? new Set([
  "/paradise",
  ...Object.keys(JSON.parse(fs.readFileSync(new URL("../data/paradise-campaign-copy.json", import.meta.url), "utf8")))
    .map(locale => `/${locale}/paradise`),
]) : undefined;
const makeMoneyDemo = process.argv.includes("--makemoney-demo");
const governmentHelpDemo = process.argv.includes("--governmenthelp-demo");
const fullyFundedDemo = process.argv.includes("--fullyfunded-demo");
const eventsDemo = process.argv.includes("--events-demo");
const prostateDemo = process.argv.includes("--prostate-demo");
const tvDemo = process.argv.includes("--tv-demo");
const datingDemo = process.argv.includes("--dating-demo");
const escapesDemo = process.argv.includes("--escapes-demo");
const cruisesDemo = process.argv.includes("--cruises-demo");
const safariDemo = process.argv.includes("--safari-demo");
const streamingDemo = process.argv.includes("--streaming-demo");
const mockQuizPaths = new Set(
  Object.entries({ "years-left": yearsLeftDemo, "years-left2": yearsLeft2Demo, memory: memoryDemo })
    .filter(([, enabled]) => enabled)
    .map(([slug]) => slug)
    .flatMap(slug => JSON.parse(fs.readFileSync(`data/quizzes/${slug}/quiz.json`, "utf8")).activeLocales
      .map(locale => locale === "en" ? `/${slug}` : `/${locale}/${slug}`)),
);
const redirectRules = fs.readFileSync("public/_redirects", "utf8").split("\n")
  .map(line => line.trim().split(/\s+/))
  .filter(([from, to, status]) => from?.startsWith("/") && to?.startsWith("/") && !from.includes(":") && !to.includes(":") && status === "301");
const explicitRedirects = new Map(redirectRules.filter(([from]) => !from.includes("*")).map(([from, to]) => [from, to]));
const prefixRedirects = redirectRules.filter(([from]) => from.endsWith("/*") && from.indexOf("*") === from.length - 1)
  .map(([from, to]) => [from.slice(0, -1), to]);
const demoScript = (showRewardDialog) => `<script>
  (() => {
    const listeners = new Map();
    const service = {
      addEventListener: (name, callback) => listeners.set(name, callback),
      removeEventListener: (name, callback) => { if (listeners.get(name) === callback) listeners.delete(name); },
    };
    const emit = (name, slot, args) => listeners.get(name)?.({slot, ...args});
    const slots = new Map();
    const rewardPreviews = new Map();
    function showRewardPreview(slot) {
      const dialog = document.createElement("dialog");
      dialog.setAttribute("aria-label", "Rewarded ad preview");
      dialog.style.cssText = "width:min(90%,24rem);border:1px solid #b5c3be;border-radius:12px;padding:22px;background:#fff;color:#172923;box-shadow:0 0 0 100vmax #0007";
      const title = document.createElement("strong");
      title.textContent = "Rewarded ad preview";
      const note = document.createElement("p");
      note.textContent = "This is a simulated ad. No live ad was requested.";
      const finish = (granted) => {
        if (granted) emit("rewardedSlotGranted", slot);
        emit("rewardedSlotClosed", slot);
      };
      const close = document.createElement("button");
      close.type = "button";
      close.textContent = "Close early";
      close.addEventListener("click", () => finish(false));
      const complete = document.createElement("button");
      complete.type = "button";
      complete.textContent = "Complete demo ad";
      complete.style.marginInlineStart = "8px";
      complete.addEventListener("click", () => finish(true));
      dialog.addEventListener("cancel", event => {
        event.preventDefault();
        finish(false);
      });
      dialog.append(title, note, close, complete);
      document.body.append(dialog);
      rewardPreviews.set(slot, dialog);
      dialog.showModal();
      return true;
    }
    const renderDisplay = id => {
      const node = document.getElementById(id);
      const slot = slots.get(id);
      if (!node || !slot) return;
      const [width, height] = slot.size;
      const creative = document.createElement("div");
      creative.setAttribute("aria-hidden", "true");
      creative.style.cssText = "box-sizing:border-box;margin-inline:auto;max-width:100%;background:#e5ddd0;border:1px dashed #8b7964";
      creative.style.width = width + "px";
      creative.style.height = height + "px";
      node.replaceChildren(creative);
      emit("slotRenderEnded", slot, { isEmpty: false });
    };
    window.gtag = () => {};
    window.fbq = () => {};
    window.googletag ??= {
      cmd: { push: callback => callback() },
      pubads: () => service,
      enums: { OutOfPageFormat: { REWARDED: "rewarded", INTERSTITIAL: "interstitial" } },
      defineSlot(_path, sizes, id) {
        const slot = { id, size: sizes[0], addService() {}, setConfig() {} };
        slots.set(id, slot);
        return slot;
      },
      defineOutOfPageSlot: (_path, format) => ({ format, addService() {} }),
      destroySlots(removed) {
        removed.forEach(slot => {
          slots.delete(slot.id);
          rewardPreviews.get(slot)?.remove();
          rewardPreviews.delete(slot);
        });
        return true;
      },
      display: slot => queueMicrotask(() => typeof slot === "string" ? renderDisplay(slot) : slot.format === "rewarded" && emit("rewardedSlotReady", slot, {
        makeRewardedVisible() {
          if (${showRewardDialog}) return showRewardPreview(slot);
          setTimeout(() => {
            emit("rewardedSlotGranted", slot);
            emit("rewardedSlotClosed", slot);
          }, 400);
          return true;
        },
      })),
    };
  })();
</script>`;

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8",
};

function safeFile(relativePath) {
  const absolutePath = path.resolve(root, relativePath.replace(/^\/+/, ""));
  return absolutePath === root || absolutePath.startsWith(`${root}${path.sep}`) ? absolutePath : undefined;
}

function resolveRequest(pathname) {
  const cleanPath = decodeURIComponent(pathname);
  const hasExtension = Boolean(path.extname(cleanPath));
  const candidates = cleanPath === "/"
    ? ["index.html"]
    : hasExtension
      ? [cleanPath]
      : [cleanPath, `${cleanPath}.html`, path.join(cleanPath, "index.html")];

  for (const candidate of candidates) {
    const file = safeFile(candidate);
    if (file && fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }

  return undefined;
}

const server = http.createServer((request, response) => {
  const {pathname, search} = new URL(request.url ?? "/", "http://localhost");
  const redirect = explicitRedirects.get(pathname) ?? prefixRedirects.find(([prefix]) => pathname.startsWith(prefix))?.[1];
  if (redirect) {
    response.writeHead(301, { Location: redirect + search });
    response.end();
    return;
  }
  const file = resolveRequest(pathname) ?? safeFile("404.html");

  if (!file || !fs.existsSync(file)) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  const status = resolveRequest(pathname) ? 200 : 404;
  const isQuizPayload = file.startsWith(path.join(root, "quiz-data") + path.sep);
  const mockNurseAds = nurseDemo && /^\/nurse\/?$/.test(pathname);
  const mockLifeHacksAds = lifeHacksDemo && /^\/lifehacks\/?$/.test(pathname);
  const mockLostPhotoAds = lostPhotoDemo && /^\/photo\/?$/.test(pathname);
  const mockCatAds = catDemo && /^\/cat\/?$/.test(pathname);
  const mockAds = status === 200 && (
    photoDemoPaths?.has(pathname.replace(/\/$/, "")) ||
    mockNurseAds ||
    mockLifeHacksAds ||
    mobilityScooterDemo && /^\/mobilityscooter\/?$/.test(pathname) ||
    dentalImplantsDemo && /^\/dentalimplants\/?$/.test(pathname) ||
    hearingAidsDemo && /^\/hearingaids\/?$/.test(pathname) ||
    mockLostPhotoAds ||
    mockCatAds ||
    intelligenceDemo && intelligenceDemoPaths.has(pathname.replace(/\/$/, "")) ||
    deathClockDemo && deathClockDemoPaths.has(pathname.replace(/\/$/, "")) ||
    mockQuizPaths.has(pathname.replace(/\/$/, "")) ||
    dentalDemo && /^\/dental\/?$/.test(pathname) ||
    mobilityDemo && /^(?:\/[a-z]{2,3})?\/mobility\/?$/.test(pathname) ||
    retiredDemo && /^\/retired\/?$/.test(pathname) ||
    retreatsDemo && /^\/retreats\/?$/.test(pathname) ||
    beachesDemoPaths?.has(pathname.replace(/\/$/, "")) ||
    resortsDemo && /^\/resorts\/?$/.test(pathname) ||
    jobsDemo && /^\/jobs\/?$/.test(pathname) ||
    paradiseDemoPaths?.has(pathname.replace(/\/$/, "")) ||
    makeMoneyDemo && /^\/makemoney\/?$/.test(pathname) ||
    governmentHelpDemo && /^\/governmenthelp\/?$/.test(pathname) ||
    fullyFundedDemo && /^\/fullyfunded\/?$/.test(pathname) ||
    eventsDemo && /^\/events\/?$/.test(pathname) ||
    prostateDemo && /^\/prostate\/?$/.test(pathname) ||
    tvDemo && /^(?:\/[a-z]{2,3})?\/tv\/?$/.test(pathname) ||
    datingDemo && /^\/dating\/?$/.test(pathname) ||
    escapesDemo && /^\/escapes\/?$/.test(pathname) ||
    cruisesDemo && /^\/cruises\/?$/.test(pathname) ||
    safariDemo && /^(?:\/[a-z]{2,3})?\/safari\/?$/.test(pathname) ||
    streamingDemo && /^\/streaming\/?$/.test(pathname)
  );
  response.writeHead(status, {
    "Cache-Control": "no-cache",
    "Content-Type": isQuizPayload
      ? "application/json; charset=utf-8"
      : contentTypes[path.extname(file).toLowerCase()] ?? "application/octet-stream",
    ...(mockAds ? { "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src 'none'; connect-src 'self'" } : {}),
  });

  if (request.method === "HEAD") {
    response.end();
    return;
  }

  if (mockAds) response.end(fs.readFileSync(file, "utf8").replace("<head>", `<head>${demoScript(mockNurseAds || mockLifeHacksAds || mockLostPhotoAds || mockCatAds)}`));
  else fs.createReadStream(file).pipe(response);
});

const defaultHost = nurseDemo || lifeHacksDemo || mobilityScooterDemo || dentalImplantsDemo || hearingAidsDemo || lostPhotoDemo || catDemo || intelligenceDemo || deathClockDemo || photoDemo || mockQuizPaths.size || dentalDemo || mobilityDemo || retiredDemo || retreatsDemo || beachesDemo || resortsDemo || jobsDemo || paradiseDemo || makeMoneyDemo || governmentHelpDemo || fullyFundedDemo || eventsDemo || prostateDemo || tvDemo || datingDemo || escapesDemo || cruisesDemo || safariDemo || streamingDemo ? "127.0.0.1" : "0.0.0.0";
const host = process.argv.find(arg => arg.startsWith("--host="))?.slice("--host=".length) || defaultHost;
server.listen(port, host, () => {
  console.log(`Static export ready at http://${host}:${port}`);
});
