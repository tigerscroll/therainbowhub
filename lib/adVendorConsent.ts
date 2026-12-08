type ConsentBits = Record<number, boolean>;

export type TcData = {
  gdprApplies?: boolean;
  cmpStatus?: string;
  eventStatus?: string;
  tcString?: string;
  listenerId?: number;
  vendor?: { consents?: ConsentBits };
  purpose?: { consents?: ConsentBits };
  publisher?: { restrictions?: Record<number, Record<number, number>> };
};

// IAB Europe Global Vendor List v188, using each vendor's declared consent purposes.
const ogury = { id: 31, purposes: [1, 2, 3, 4, 7, 9, 10] };
const gumgum = { id: 61, purposes: [1, 2, 3, 4, 7] };

export function getAdVendorConsent(data: TcData | null | undefined, success: boolean) {
  if (success !== true || data?.cmpStatus !== "loaded" ||
      (data.eventStatus !== "tcloaded" && data.eventStatus !== "useractioncomplete")) return;

  function allows(vendor: { id: number; purposes: number[] }) {
    // A region with no TCF consent signal is not affirmative consent.
    return data?.gdprApplies === true && Boolean(data.tcString) && data.vendor?.consents?.[vendor.id] === true &&
      vendor.purposes.every(purpose => {
        const restriction = data.publisher?.restrictions?.[purpose]?.[vendor.id];
        return data.purpose?.consents?.[purpose] === true && (restriction === undefined || restriction === 1);
      });
  }

  return { ogury: allows(ogury), gumgum: allows(gumgum) };
}
