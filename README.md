# Rainbow Hub quiz engine

Published quizzes use **10 themed rounds × 7 questions**, the same chapter layout, automatic question progression, topic-profile checkpoints and a final result screen. They currently support 49 languages.

## Add a quiz

Add one folder under `data/quizzes/`:

```text
my-quiz/
  quiz.json       # Shared structure, scoring, listing and theme
  en.json         # Visible English content
  fr.json
  de.json
  it.json
  nl.json
  es.json
  pt.json
  ar.json
  theme.css       # Optional custom styling
  assets/         # Optional artwork
```

Folders containing `quiz.json` are discovered automatically for authoring and validation. Add the slug to [the publication list](lib/quiz/publication.mjs) to include it on the home page, in recommendations, and in the static routes, sitemap, and public assets. Remove it from that list to unpublish it without deleting its source. Rebuild the static site after adding or changing content.

Direct-link variants go in `unlistedQuizSlugs` in the same file. They are exported with their quiz data, but excluded from the home page, recommendations and sitemap. `/years-left2` uses a 20-question template that saves progress and reloads on Next.

For an authoring scaffold:

```sh
npm run create:quiz -- my-quiz --title "My Quiz"
```

This creates the 70-question English structure. Replace its placeholder questions, answers, result profiles and artwork, then add the required localized JSON files before publishing. The scaffold is a starting point, not finished quiz content.

## JSON structure

Use `schemaVersion: 2` and `template: "ten-stage-seven-question-v1"` in `quiz.json`. The manifest defines ten stages with seven stable question IDs each. Each question has four stable answer IDs; the locale files provide the corresponding visible question and answer text.

- Knowledge quizzes use `engine.scoring: "correct-answer"`, `correctAnswerId` and a result category.
- Personality quizzes use `engine.scoring: "weighted-profile"` and `choiceMeanings` keyed by answer ID.
- Each locale has matching `stages`, `career.stages`, result profiles and dimensions. Translation must preserve IDs and scoring meanings, adapting wordplay and terminology where necessary.

See an existing normal quiz folder for a complete example. English headlines and landing subtitles stay in `en.json`; translations stay alongside it. There are no alternate edition directories.

The shared template supplies the flow, checkpoint layout, finite animations, reduced-motion support and question transitions. Only the question transitions between answers; the topic heading stays mounted. Checkpoints preview the completed topic and tease the next one, without showing the overall journey length. Result sharing is disabled.

English buttons are `Start`, `Continue` and `See My Result`; the UI adds the arrows. Shared labels such as loading and restart live in `data/i18n/<locale>.json`. Topic titles, questions, result text and checkpoint copy belong in the quiz locale JSON.

Quizzes use rewarded ads only on `/22677279144/rewarded`: Start (or the first answer on a direct-entry quiz), chapter checkpoints, final result reveal and optional result breakdowns request a reward. There are no Fluid, display or interstitial placements. Selecting an answer automatically advances after the selection feedback, then scrolls to the top. Each checkpoint saves progress and reloads the document. Quiz answer and primary CTA buttons are 80px tall, growing only when text needs more space. Closing an ad early leaves the current step available to retry; bounded no-fill retries allow the quiz to continue when inventory is unavailable. `QuizComplete` fires only when the final result is revealed. Browser checks use mock ads and do not verify live inventory.

## Presentation and language

Questions can use text, icons, sequences, grids, codes, spatial artwork or study cues. A study cue is part of a question, not an extra scored interaction. Numeric examples must state units, and answer keys must agree with localized diagrams and recall cues.

Use English that readers in the UK, Australia, Canada and US can understand. Portuguese should use vocabulary shared by Brazil and Portugal or explain both names when needed. Arabic uses native prose with isolated Latin puzzle codes and arithmetic; ordered memory boards retain the visual order used by the answer key.

Normal colors, typography, layout and artwork are configured in `quiz.json`. Optional `theme.css` is discovered automatically. Scope its selectors under `[data-quiz-theme="my-quiz"]`.

Quiz progress is saved locally for 30 minutes per quiz and language. A structural signature rejects incompatible saved progress after content changes. Restart clears the current quiz's saved session.

## Check the site

```sh
npm run lint
npm run build
npm run preview -- 3198
npm run test:chapter-flows
```

Run lint and build sequentially because both prepare public assets. Build validates all quiz content and exports the static site to `out/`. The [localization workflow](scripts/chapter-locales/README.md) describes optional authoring tools and the browser test matrix. JSON files are the runtime source; building the site never calls a translation service.

## Beach video

The Next build completion adapter publishes the standalone interactive beach player to `https://therainbowhub.com/beaches` after the Next static export, including when hosting runs `next build` directly. Its source is in `src/interactive-video`, its publisher configuration and media are in `public/beaches-video`, and `scripts/build-beaches-video.mjs` emits only `out/beaches.html` and fingerprinted assets under `/assets/beaches-video/`. Other routes and beach translations keep their existing export.

Only URLs with a bare `utm` flag or a `utm_*` parameter show the player and lock page scrolling. Other visits show the readable beach guide. Five completed Google rewarded ads are required; partial credits persist, retries are unlimited, and playback waits for the fifth reward grant and close. The existing hardcoded Assertive Yield and GPT tags are included once each. The old Articles-host address remains unchanged. Run `npm run test:beaches` to check the host, assets, reward requirement, UTM routing and persistence.
