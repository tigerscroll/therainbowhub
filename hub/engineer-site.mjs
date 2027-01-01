import { engineerLocales } from "./engineer-locales.mjs";

// Keep the full publication in source while only exporting the challenge.
export const engineerOnly = true;
export const informationRoutes = ["about", "contact", "privacy", "terms"];
// Old paths can still return cached HTML for a week after the files disappear.
const retiredSections = ["jobs", "guides", "tools", "examples", "topics"];
const retiredArticles = ["beach", "hotels", "events", "stream", "article", "beaches",
  "photos", "marry", "soulmate", "future", "apartments", "streaming", "mobilityscooter",
  "hearingaids", "dentalimplants", "courses", "perfectly"];
export const challengeRedirects = [
  ...["", "plumber", "harvard", "oxford", "cambridge", "memory", "years-left", ...retiredArticles]
    .map(key => `/${key} /engineer 302`),
  ...Object.keys(engineerLocales).flatMap(lang => {
    const prefix = lang === "en" ? "" : "/" + lang;
    return [
      ...(prefix ? [`${prefix} ${prefix}/engineer 302`] : []),
      ...["intelligence", "nasa", "fishing", "saved", ...retiredSections]
        .map(key => `${prefix}/${key} ${prefix}/engineer 302`),
    ];
  }),
  ...retiredSections.flatMap(key => [`/${key}/* /engineer 302`, `/:lang/${key}/* /engineer 302`]),
].join("\n") + "\n";

const contact = '<a href="mailto:contact@therainbowhub.com">contact@therainbowhub.com</a>';
const ads = "Choosing an answer on questions 1, 10, 20, 30, 40 and 50 starts a short ad. The last one opens your results, including explanations for missed answers. If you close an ad early, you can try again. If no ad is available, you can continue. You never need to click an ad or buy anything.";
export function engineeringInfo(page) {
  function info(key, heading, summary, body) {
    page(key, heading, summary, `<article class="panel reading"><h1>${heading}</h1><p>${summary}</p>${body}</article>`);
  }
  info("about", "About The Rainbow Hub", "The Rainbow Hub is an independent place to practise engineering reasoning.",
    `<h2>From everyday objects to spaceflight</h2>
    <p>Our <a href="/engineer">engineering challenge</a> asks you to predict what happens in 50 situations. You might follow a falling object, compare two bridge designs or work out how long a signal takes to reach Mars and return.</p>
    <p>There is no timer. Each correct answer earns one point. The 70% threshold is for this activity only. Use the five skill scores and explanations to choose what to practise, not to judge your suitability for a job.</p>
    <h2>How the challenge is funded</h2><p>${ads}</p>
    <p>Spotted a missing assumption? <a href="/contact">Send us a correction</a>.</p>`);
  info("contact", "Contact", "Send a correction, report a technical issue or ask about your privacy.",
    `<p>${contact}</p><h2>Questions and translations</h2>
    <p>Include the language, question number and the words or calculation you would change. If two answers seem possible, tell us which assumptions lead to each one.</p>
    <h2>Technical help</h2><p>Tell us your device, browser and what happened. Remove tracking parameters from links and personal information from screenshots. Never send passwords or account details.</p>
    <p>For a <a href="/privacy">privacy</a> enquiry, put “Privacy” in the subject line.</p>`);
  info("privacy", "Privacy", "Your answers and scores are calculated in your browser.",
    `<h2>Progress in this tab</h2><p>The challenge stores your choices and whether the first ad has started in your browser history so that refreshing or switching languages preserves your progress. Restarting clears the current attempt.</p>
    <h2>Advertising and measurement</h2><p>The challenge loads Google Publisher Tag, Assertive Yield, the Google Ads tag and Meta Pixel. Meta Pixel records a page view and when the first ad starts. We do not include your answers or score in that event.</p>
    <p>These services may process cookies, advertising identifiers, your IP address, the page address and ad interactions. Use the privacy controls shown where available, or block or clear cookies in your browser.</p>
    <p>Cloudflare processes requests to deliver this site. Read more about <a href="https://policies.google.com/technologies/partner-sites">Google</a>, <a href="https://www.facebook.com/privacy/policy/">Meta</a> and <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a>.</p>
    <h2>Contact</h2><p>If you email us, we receive your email address and message so we can respond. Send privacy questions to ${contact}.</p>`);
  info("terms", "Terms", "The engineering challenge is an educational exercise, not a professional qualification.",
    `<h2>Using the material</h2><p>The questions use simplified models. Do not rely on them for construction, repairs or other safety decisions. The score is not a hiring assessment.</p>
    <h2>Advertising</h2><p>${ads}</p>
    <h2>Sharing</h2><p>You may share a link to the challenge. To reproduce material in another publication, <a href="/contact">contact us</a> with details of the material and how you intend to use it.</p>`);
  info("404", "Page not found", "This page is no longer available.", '<a href="/engineer">Go to the engineering challenge →</a>');
}
