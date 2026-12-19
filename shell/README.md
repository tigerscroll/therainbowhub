# Shared static site shell

Keep this directory together. Both builds import this module. It emits ordinary HTML, CSS, JS and font licences to each site's own output folder. No site makes a request to another site at runtime. Rebuild and publish each consumer after changing the shell.

## Add a site

Use Node 22+. Point the import at this directory from your static build. Supply a write(relativeFile, contents) function that creates parent directories and accepts strings and buffers. Use your own site name, local logo file, routes and translated copy. For example:

```js
import { createShell, shellAssets, languages, localized } from "./shell/index.mjs";

const sharedHead = shellAssets(write); // once per build, publisher tags off by default
const frame = createShell({
  name: "Example",
  logo: "/mark.svg",
  quiz: ["/test", "Quiz"],
  navigation: [["/topics", "Topics"], ["/guides", "Guides"], ["/tools", "Tools"]],
  information: [["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]],
  description: "Describe who the site serves and what visitors can do with its guides, practical tools and quiz.",
});
for (const lang of Object.keys(languages)) {
  const userPath = localized(lang, "/guides");
  const body = frame({
    lang, path: "/guides", content: renderGuides(lang),
    translate: text => lang === "en" ? text : dictionaries[lang][text],
  });
  // Include sharedHead once in <head>, body after </head>, then close </body></html>.
  // Use userPath in the canonical URL, sitemap and output filename.
}
```

Generate every linked route in each supported language. Pass unprefixed routes with no trailing slash, except / for home. Use /404.html for missing pages. On the quiz route pass mode: "quiz" and include id="exam". The language menu can preserve progress via window.translateQuiz(nextDocument, targetURL). Use trusted HTML only for content. Navigation labels and the description are plain text.

## Publishing

- For an approved publisher setup only, pass {ads: true} as the second argument to shellAssets. Check the publisher/manager ID, privacy setup and consent configuration before enabling it. Do not copy tags into individual page heads. Per-site ad units, pixel IDs, ads.txt and conversion logic stay separate.
- Use publisher.mjs only if its provider list, rewards and practices actually match the new site.
- Call assertShell(html, page, {ads: false}) from check.mjs on each page (or {ads: true} where enabled). Check local links, translations, quiz behaviour and narrow screens. Keep external ad calls disabled during QA.
- Deploy only the site's output. Keep the source available to the build environment, either in the same repository or as a sibling checkout. Never serve the build directory as source.
