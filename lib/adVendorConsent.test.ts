import assert from "node:assert/strict";
import test from "node:test";
import { getAdVendorConsent, type TcData } from "./adVendorConsent.ts";

const granted: TcData = {
  gdprApplies: true, cmpStatus: "loaded", eventStatus: "tcloaded", tcString: "test-only",
  vendor: {consents: {31: true, 61: true}},
  purpose: {consents: {1: true, 2: true, 3: true, 4: true, 7: true, 9: true, 10: true}},
};

test("only a saved or completed TCF decision can authorize vendors", () => {
  for (const data of [undefined, {...granted, eventStatus: "cmpuishown"}, {...granted, cmpStatus: "loading"}]) {
    assert.equal(getAdVendorConsent(data, true), undefined);
  }
  assert.equal(getAdVendorConsent(granted, false), undefined);
  assert.deepEqual(getAdVendorConsent({...granted, gdprApplies: false}, true), {ogury: false, gumgum: false});
  assert.deepEqual(getAdVendorConsent({...granted, gdprApplies: undefined}, true), {ogury: false, gumgum: false});
  assert.deepEqual(getAdVendorConsent({...granted, tcString: undefined}, true), {ogury: false, gumgum: false});
  assert.deepEqual(getAdVendorConsent(granted, true), {ogury: true, gumgum: true});
});

test("both vendor and every required purpose must be allowed independently", () => {
  assert.deepEqual(getAdVendorConsent({...granted, vendor: {consents: {31: true}}}, true), {ogury: true, gumgum: false});
  assert.deepEqual(getAdVendorConsent({...granted, purpose: {consents: {...granted.purpose?.consents, 9: false}}}, true), {ogury: false, gumgum: true});
  assert.deepEqual(getAdVendorConsent({...granted, purpose: {consents: {...granted.purpose?.consents, 1: false}}}, true), {ogury: false, gumgum: false});
});

test("publisher restrictions may deny scripts even when consent bits are set", () => {
  assert.deepEqual(getAdVendorConsent({...granted, publisher: {restrictions: {2: {61: 2}, 9: {31: 0}}}}, true), {ogury: false, gumgum: false});
  assert.deepEqual(getAdVendorConsent({...granted, publisher: {restrictions: {2: {61: 1}, 9: {31: 1}}}}, true), {ogury: true, gumgum: true});
});
