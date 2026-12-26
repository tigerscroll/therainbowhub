import pb from "prebid.js";
import "prebid.js/modules/consentManagementTcf";
import "prebid.js/modules/tcfControl";
import "prebid.js/modules/consentManagementGpp";
import "prebid.js/modules/gppControl_usnat";
import "prebid.js/modules/gppControl_usstates";
import "prebid.js/modules/gptPreAuction";
import "prebid.js/modules/storageControl";
import "prebid.js/metadata/prebid-core";
import "prebid.js/metadata/oguryBidAdapter";
import "prebid.js/modules/oguryBidAdapter";
import "prebid.js/metadata/gumgumBidAdapter";
import "prebid.js/modules/gumgumBidAdapter";

pb.processQueue();
let configured;
let registered;

function removeUnits() {
  if (registered) pb.removeAdUnit();
  registered = undefined;
}

export function clearUnits() {
  removeUnits();
  if (!configured) return;
  pb.setConfig({ deviceAccess: false, userSync: { syncEnabled: false } });
  for (const bidder of ["ogury", "gumgum"]) pb.bidderSettings[bidder].storageAllowed = false;
  configured = undefined;
}

export async function auction(placements, { tc, ogury, gumgum }) {
  const geo = window.ayManagerEnv?.geoInfo;
  if (geo?.isEEAOrUK !== false && !tc) return;
  if (geo?.country === "US" && !window.__gpp) return;
  if (!configured || configured.tc !== tc || configured.gpp !== window.__gpp) {
    removeUnits();
    const consentManagement = {};
    // Pass the complete CMP response to Prebid, without a second timed lookup.
    if (tc) {
      consentManagement.gdpr = { cmpApi: "static", consentData: tc, defaultGdprScope: true };
      consentManagement.strictStorageEnforcement = true;
    }
    if (window.__gpp) consentManagement.gpp = { cmpApi: "iab", timeout: 800 };
    const bidders = Object.entries({ ogury, gumgum });
    for (const [bidder, allowed] of bidders) {
      pb.bidderSettings[bidder] = {
        storageAllowed: allowed ? ["cookie"] : false,
        bidCpmAdjustment: cpm => cpm * 0.95,
      };
    }
    pb.setConfig({
      gptPreAuction: { enabled: true, useDefaultPreAuction: true },
      deviceAccess: ogury || gumgum,
      storageControl: { enforcement: "strict" },
      userSync: {
        syncEnabled: true, usePoliteSync: true, syncsPerBidder: 3,
        filterSettings: { image: { filter: "include", bidders: bidders.filter(([, allowed]) => allowed).map(([name]) => name) } },
      },
      bidderTimeout: 1000, useBidCache: false,
      // Match the network's USD hb_pb line items from $0.01 to $20.00.
      priceGranularity: { buckets: [{ max: 20, increment: 0.01, precision: 2 }] },
      ...(Object.keys(consentManagement).length ? { consentManagement } : {}),
    });
    configured = { tc, gpp: window.__gpp };
  }
  // Keep the quiz namespace's visible ad units in sync with the active screen.
  if (registered !== placements) {
    removeUnits();
    for (const { slot, sizes, footer } of placements) {
      const bids = [];
      if (ogury) bids.push({
        bidder: "ogury",
        params: {
          assetKey: "OGY-23DA3DFD891C",
          adUnitId: footer ? "wm-hb-foot-therai-thera-4ae9f2ea5a67" : "wm-hb-iart-therai-thera-6bce397fe36a",
        },
      });
      // Zone only (no slot) selects GumGum In-Screen, on the same footer.
      if (footer && gumgum) bids.push({ bidder: "gumgum", params: { zone: "r17tdxya" } });
      if (bids.length) pb.addAdUnits({ code: slot.getSlotElementId(), mediaTypes: { banner: { sizes } }, bids });
    }
    registered = placements;
  }
  const adUnitCodes = pb.adUnits.map(unit => unit.code);
  if (!adUnitCodes.length) return;
  await pb.requestBids({ adUnitCodes });
  return () => pb.setTargetingForGPTAsync(adUnitCodes);
}
