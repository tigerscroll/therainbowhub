# Ogury-only Prebid banner

Open `preview.html` to try the three simulated states. The preview makes no live ad requests. The sample slot is a standard 300 × 250 banner, not a rewarded ad.

To try real demand, first confirm with Ogury that your registered asset and ad unit are configured for a standard 300 × 250 banner. Host `ogury-only.js` on your site and put the following markup where the ad should appear:

```html
<div id="ogury-banner" style="width:min(100%, 300px);margin-inline:auto"></div>
<script src="/ogury-only.js"></script>
<script>
  window.mountOguryPrebid({
    slotId: "ogury-banner",
    assetKey: "", // Your Ogury asset key
    adUnitId: "", // Your Ogury standard-banner ad unit ID
  });
</script>
```

With empty IDs the snippet does nothing. It also does nothing without a Google CMP decision granting Ogury (vendor 31) and its required purposes. The CMP must already be running on the host site. The example does not install GPT, route demand through AdX, or touch any existing ad slots. It uses a separate Prebid global, a single auction and no refresh or backfill.

[Ogury adapter integration](https://support.ogury.com/web/header-bidding/ogury-prebid.js-adapter-integration) · [Prebid Safe Rendering](https://docs.prebid.org/dev-docs/modules/safeRendering.html)
