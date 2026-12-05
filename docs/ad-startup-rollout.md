# Google tag and ad startup rollout

The custom domain's Cloudflare Google Tag Gateway auto-setup prepends scripts to Next.js's HTML. The page loads cleanly when those scripts are not prepended. Keep the gateway forwarding endpoint, but let the app load the tag itself.

1. Set the Cloudflare Pages **production** build variable `NEXT_PUBLIC_GOOGLE_TAG_GATEWAY_PATH` to the existing same-origin measurement path (`/suwg/`). Leave the variable unset on previews without a gateway endpoint.
2. Coordinate the production release with switching off only the Gateway's automatic tag setup (`set_up_tag`), keeping the Gateway itself enabled, its path and Google tag ID unchanged. Confirm the setting's effect on other hostnames in the same zone before making the change. The app build alone cannot remove scripts injected by Cloudflare.
3. Verify the public HTML no longer has the prepended `google_tags_first_party` bootstrap, the app loads `/suwg/` once, and Tag Assistant shows working first-party hits for the configured Analytics and Ads destinations. Check `/years-left` in Chrome for React #418 and GPT's `setConfig.singleRequest` warning. The Meta `QuizStart` listener is independent and remains unchanged.

Assertive Yield should remain installed: it owns GPT service initialization. The site's ad slots now wait for `pubadsReady` so Assertive Yield can set `singleRequest` before enabling GPT.

For a browser rehearsal, build with `NEXT_PUBLIC_GOOGLE_TAG_GATEWAY_PATH=/suwg/ npm run build`, run a local static preview, then set `QUIZ_TEST_GOOGLE_TAG_GATEWAY_PATH=/suwg/` when running `scripts/test-years-left-extended-flow.mjs`. The test mocks the gateway loader and ad delivery; no real campaign events are needed.
