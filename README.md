# The Rainbow Hub

The [shared shell](shell/README.md) owns the base and quiz styles, header, footer, language menu and publisher tags. The site configuration is in hub/build.mjs. Each row of hub/lesson-notes.txt matches a guide to examples by English title, then supplies a follow-up in en, de, fr, es, it and pt order.

Static, multilingual learning site. Node 22+; npm ci installs the browser test dependency. No network access is needed to build.

- npm test builds out/ and checks routes, assets and quiz data.
- npm run preview starts the local preview on port 4280. It omits third-party tracking and ad tags. Pass a port with npm run preview -- 43818.
- In another terminal run PORT=4280 node hub/browser-check.mjs with Chrome installed to test the interface with simulated ad events.
- npm run build creates the production export. Serve only out/, with clean extensionless URLs, index.html at / and 404.html for missing routes. Do not use a catch-all SPA rewrite.

The only scored quiz is /intelligence and its language equivalents. Content is in hub/*.txt. Language dictionaries in hub/lang use English text as keys. Add translations before building. The footer selector keeps the equivalent path. Guide and example bookmarks use local storage. Quiz progress and tool input are not persisted.

Review the contact mailbox, translations, privacy copy and ad configuration before publishing. Artwork prompts are in hub/art/README.md.
