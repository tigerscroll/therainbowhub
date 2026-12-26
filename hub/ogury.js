import pb from "prebid.js";
import "prebid.js/modules/consentManagementTcf";
import "prebid.js/modules/tcfControl";
import "prebid.js/modules/consentManagementGpp";
import "prebid.js/modules/gppControl_usnat";
import "prebid.js/modules/gppControl_usstates";
import "prebid.js/modules/storageControl";
import "prebid.js/metadata/oguryBidAdapter";
import "prebid.js/modules/oguryBidAdapter";

pb.processQueue();
let configured = false;
let registered;

export function clearUnits() {
  if (registered) pb.removeAdUnit();
  registered = undefined;
}

export async function auction(placements) {
  if (!configured) {
    const geo = window.ayManagerEnv?.geoInfo;
    // Wait for the applicable privacy API. Google can still serve independently.
    if (geo?.isEEAOrUK !== false && !window.__tcfapi) return;
    if (geo?.country === "US" && !window.__gpp) return;
    const consentManagement = {};
    if (window.__tcfapi) consentManagement.gdpr = { cmpApi: "iab", timeout: 800, defaultGdprScope: true };
    if (window.__gpp) consentManagement.gpp = { cmpApi: "iab", timeout: 800 };
    pb.bidderSettings.ogury = { bidCpmAdjustment: cpm => cpm * 0.95 };
    pb.setConfig({
      bidderTimeout: 1200, useBidCache: false,
      // Match the network's USD hb_pb line items from $0.01 to $20.00.
      priceGranularity: { buckets: [{ max: 20, increment: 0.01, precision: 2 }] },
      ...(Object.keys(consentManagement).length ? { consentManagement } : {}),
    });
    configured = true;
  }
  // Keep the quiz namespace's visible ad units in sync with the active screen.
  if (registered !== placements) {
    clearUnits();
    pb.addAdUnits(placements.map(({ slot, sizes, footer }) => ({
      code: slot.getSlotElementId(),
      mediaTypes: { banner: { sizes } },
      bids: [{
        bidder: "ogury",
        params: {
          assetKey: "OGY-23DA3DFD891C",
          adUnitId: footer ? "wm-hb-foot-therai-thera-4ae9f2ea5a67" : "wm-hb-iart-therai-thera-6bce397fe36a",
        },
      }],
    })));
    registered = placements;
  }
  const adUnitCodes = placements.map(({ slot }) => slot.getSlotElementId());
  await pb.requestBids({ adUnitCodes });
  return () => pb.setTargetingForGPTAsync(adUnitCodes);
}
