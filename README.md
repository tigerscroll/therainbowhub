# The Rainbow Hub

The [shared shell](shell/README.md) owns the base and quiz styles, header, footer, language menu and publisher tags. The site configuration is in hub/build.mjs. Each row of hub/lesson-notes.txt matches a guide to examples by English title, then supplies a follow-up in en, de, fr, es, it and pt order.

English learning library with a multilingual quiz. Translated library paths redirect to their English equivalents. The language menu and alternates stay on the quiz only. Node 22+; npm ci installs the browser test dependency. No network access is needed to build.

English lesson extensions are pipe-delimited, one record per line. Fieldwork uses the exact guide title, then a heading, scenario, method, follow-up and solution. Tool lessons use a tool ID and the same five fields plus a related example title. Variations use an example title, note, follow-up and solution. Workshops use a topic ID, heading, situation, activity and example title. The builder rejects missing or duplicate lesson keys.

- npm test builds out/ and checks routes, assets and quiz data.
- npm run preview starts the local preview on port 4280. It omits third-party tracking and ad tags. Pass a port with npm run preview -- 43818.
- In another terminal run PORT=4280 node hub/browser-check.mjs with Chrome installed to test the interface with simulated ad events.
- npm run build creates the production export. Serve only out/, with clean extensionless URLs, index.html at / and 404.html for missing routes. Do not use a catch-all SPA rewrite.

The English /intelligence quiz runs ten rounds of 10 questions. It requests a rewarded ad on start and at each checkpoint, including results. Intelligence is the only published quiz. The translated versions use shorter tests with their own reward flow. There are no inline or sticky display slots. Content is in hub/*.txt. Language dictionaries in hub/lang use English text as keys. Add translations before building. The footer selector keeps the equivalent path. Guide and example bookmarks use local storage. The English intelligence test keeps answers and checkpoint state in the current history entry; a fresh link starts a new attempt.

Review the contact mailbox, translations, privacy copy and ad configuration before publishing. Artwork prompts are in hub/art/README.md.
