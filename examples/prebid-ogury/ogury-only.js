// One standard 300×250 banner. No Google ad server call or fallback for this slot.
window.mountOguryPrebid = function ({ slotId, assetKey, adUnitId }) {
  const slot = document.getElementById(slotId);
  if (!slot || !assetKey?.trim() || !adUnitId?.trim() || slot.dataset.oguryMounted) return;
  slot.dataset.oguryMounted = "true";

  const googlefc = window.googlefc ??= {};
  const queue = googlefc.callbackQueue ??= [];
  const purposes = [1, 2, 3, 4, 7, 9, 10];
  let allowed = false;
  let started = false;
  let listening = false;

  queue.push({ CONSENT_DATA_READY: () => {
    if (listening || typeof window.__tcfapi !== "function") return;
    listening = true;
    window.__tcfapi("addEventListener", 2, (data, success) => {
      if (success !== true || data?.cmpStatus !== "loaded" ||
          !["tcloaded", "useractioncomplete"].includes(data.eventStatus)) return;
      allowed = data.gdprApplies === true && Boolean(data.tcString) && data.vendor?.consents?.[31] === true &&
        purposes.every(id => {
          const restriction = data.publisher?.restrictions?.[id]?.[31];
          return data.purpose?.consents?.[id] === true && (restriction === undefined || restriction === 1);
        });
      if (!allowed) return slot.replaceChildren();
      if (started || !slot.isConnected || slot.clientWidth < 300) return;
      started = true;

      const pbjs = window.pbjsOguryOnly ??= { que: [] };
      pbjs.que.push(async () => {
        if (!allowed || !slot.isConnected || slot.clientWidth < 300 || typeof pbjs.renderBid !== "function") return;
        pbjs.setConfig({
          consentManagement: { gdpr: { cmpApi: "iab", timeout: 1000 } },
          userSync: { filterSettings: { image: { bidders: ["ogury"], filter: "include" } } },
        });

        const adUnit = {
          code: slotId,
          mediaTypes: { banner: { sizes: [[300, 250]] } },
          bids: [{ bidder: "ogury", params: { assetKey, adUnitId } }],
        };
        try {
          const { bids, timedOut } = await pbjs.requestBids({ adUnits: [adUnit], timeout: 1000 });
          if (!allowed || !slot.isConnected || slot.clientWidth < 300 || timedOut) return;
          const winner = (bids?.[slotId]?.bids ?? [])
            .filter(bid => bid.bidderCode === "ogury" && bid.mediaType === "banner" && bid.adId &&
              bid.width === 300 && bid.height === 250 && bid.cpm > 0)
            .sort((a, b) => b.cpm - a.cpm)[0];
          if (winner) pbjs.renderBid(winner);
        } catch {
          // No fill, aborted auction, or render error: leave the placement empty.
          slot.replaceChildren();
        }
      });

      if (typeof pbjs.requestBids !== "function" && !document.getElementById("ogury-prebid-bundle")) {
        const tag = document.createElement("script");
        tag.id = "ogury-prebid-bundle";
        tag.async = true;
        tag.src = "https://cdn.jsdelivr.net/npm/prebid.js@11.51.0/dist/bundle.js?modules=oguryBidAdapter,safeRendering,consentManagementTcf,tcfControl&globalVarName=pbjsOguryOnly";
        document.head.append(tag);
      }
    });
  } });
};
