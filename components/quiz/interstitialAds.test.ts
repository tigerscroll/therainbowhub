import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { INTERSTITIAL_REARM_MS, mountQuizInterstitial } from "./interstitialAds.ts";
import type { GoogleTag, GptEvent, GptSlot, PubAds } from "./gpt.ts";

function fixture(context: TestContext) {
  const queued: Array<() => void> = [];
  const definitions: unknown[][] = [];
  const configs: unknown[] = [];
  const displayed: GptSlot[] = [];
  const destroyed: GptSlot[][] = [];
  const eventListeners = new Map<string, Set<(event: Event) => void>>();
  const documentListeners = new Map<string, Set<(event: Event) => void>>();
  const gptListeners = new Map<string, Set<(event: GptEvent) => void>>();
  const timers = new Map<number, () => void>();
  const slots: GptSlot[] = [];
  const observers = new Set<() => void>();
  let nextTimer = 1;
  let now = 0;
  let overlayOpen = false;

  class Overlay {
    getBoundingClientRect() { return { width: 800, height: 800 }; }
    matches() { return false; }
  }

  class OverlayObserver {
    private callback: () => void;
    constructor(callback: () => void) { this.callback = callback; }
    observe() { observers.add(this.callback); }
    disconnect() { observers.delete(this.callback); }
  }

  const add = (map: Map<string, Set<(event: Event) => void>>, name: string, listener: (event: Event) => void) => {
    const listeners = map.get(name) ?? new Set();
    listeners.add(listener);
    map.set(name, listeners);
  };
  const remove = (map: Map<string, Set<(event: Event) => void>>, name: string, listener: (event: Event) => void) => {
    map.get(name)?.delete(listener);
  };

  const pubads: PubAds = {
    addEventListener(name, listener) {
      const listeners = gptListeners.get(name) ?? new Set();
      listeners.add(listener);
      gptListeners.set(name, listeners);
    },
    removeEventListener(name, listener) { gptListeners.get(name)?.delete(listener); },
  };
  const tag: GoogleTag = {
    cmd: queued,
    enums: { OutOfPageFormat: { INTERSTITIAL: "INTERSTITIAL" } },
    defineOutOfPageSlot(...args) {
      definitions.push(args);
      const slot: GptSlot = { addService() { return this; }, setConfig(value) { configs.push(value); return this; } };
      slots.push(slot);
      return slot;
    },
    pubads: () => pubads,
    pubadsReady: true,
    display(value) { displayed.push(value as GptSlot); },
    destroySlots(slots) { destroyed.push(slots); },
  };
  const fakeWindow = {
    addEventListener(name: string, listener: (event: Event) => void) { add(eventListeners, name, listener); },
    removeEventListener(name: string, listener: (event: Event) => void) { remove(eventListeners, name, listener); },
    clearTimeout(id: number) { timers.delete(id); },
    getComputedStyle() { return { display: "block", opacity: "1", position: "static", visibility: "visible" }; },
    googletag: tag,
    innerHeight: 800,
    innerWidth: 1200,
    setTimeout(callback: () => void) { const id = nextTimer++; timers.set(id, callback); return id; },
  };
  const fakeDocument = {
    documentElement: {},
    addEventListener(name: string, listener: (event: Event) => void) { add(documentListeners, name, listener); },
    removeEventListener(name: string, listener: (event: Event) => void) { remove(documentListeners, name, listener); },
    querySelectorAll() { return overlayOpen ? [new Overlay()] : []; },
    visibilityState: "visible",
  };

  const originalNow = Date.now;
  const globals = { window: fakeWindow, document: fakeDocument, MutationObserver: OverlayObserver, HTMLElement: Overlay };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    context.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  Date.now = () => now;
  context.after(() => { Date.now = originalNow; });

  return {
    queued, definitions, configs, displayed, destroyed, documentListeners, gptListeners, timers, slots, fakeDocument, observers,
    setNow: (time: number) => { now = time; },
    setOverlay: (open: boolean) => { overlayOpen = open; for (const observer of [...observers]) observer(); },
    flush: () => queued.splice(0).forEach(command => command()),
    view: (slot: GptSlot) => { for (const listener of gptListeners.get("impressionViewable") ?? []) listener({ slot }); },
  };
}

test("the default interstitial behavior still re-arms after one minute and only in a visible tab", async (context) => {
  const {queued, definitions, configs, displayed, destroyed, documentListeners, gptListeners, timers, slots, fakeDocument, setNow} = fixture(context);
  const placement = "/22677279144/rewarded";
  mountQuizInterstitial(placement)();
  const cleanup = mountQuizInterstitial(placement);
  await Promise.resolve();
  queued.splice(0).forEach((command) => command());
  assert.deepEqual(definitions, [[placement, "INTERSTITIAL"]]);
  assert.deepEqual(configs, [{ interstitial: { triggers: {
    navBar: false, unhideWindow: false, inactivity: false,
    endOfArticle: false, continueReading: false, backward: false,
  } } }]);
  assert.deepEqual(displayed, [slots[0]]);

  for (const listener of gptListeners.get("impressionViewable") ?? []) listener({ slot: slots[0] });
  assert.equal(timers.size, 1);
  setNow(INTERSTITIAL_REARM_MS);
  for (const callback of [...timers.values()]) callback();
  queued.splice(0).forEach((command) => command());

  assert.deepEqual(definitions, [
    [placement, "INTERSTITIAL"],
    [placement, "INTERSTITIAL"],
  ]);
  assert.deepEqual(displayed, [slots[0], slots[1]]);
  assert.deepEqual(destroyed, [[slots[0]]]);
  assert.equal(gptListeners.get("impressionViewable")?.size, 1);

  for (const listener of gptListeners.get("impressionViewable") ?? []) listener({ slot: slots[0] });
  assert.equal(timers.size, 0, "events from the retired slot cannot re-arm the controller");
  for (const listener of gptListeners.get("impressionViewable") ?? []) listener({ slot: slots[1] });
  setNow(INTERSTITIAL_REARM_MS * 2);
  for (const callback of [...timers.values()]) callback();
  fakeDocument.visibilityState = "hidden";
  queued.splice(0).forEach((command) => command());
  assert.equal(displayed.length, 2, "a tab hidden while a GPT command was queued is not re-armed");
  fakeDocument.visibilityState = "visible";
  for (const listener of documentListeners.get("visibilitychange") ?? []) listener(new Event("visibilitychange"));
  queued.splice(0).forEach((command) => command());
  assert.deepEqual(definitions[2], [placement, "INTERSTITIAL"]);
  assert.deepEqual(displayed, [slots[0], slots[1], slots[2]]);
  assert.deepEqual(destroyed, [[slots[0]], [slots[1]]]);
  assert.equal(gptListeners.get("impressionViewable")?.size, 1);

  cleanup();
  cleanup();
  assert.deepEqual(destroyed, [[slots[0]], [slots[1]], [slots[2]]]);
});

test("Years Left immediately re-arms on the same path without any client cooldown", async (context) => {
  const env = fixture(context);
  const placement = "/22677279144/rewarded";
  const cleanup = mountQuizInterstitial(placement, { rearmDelayMs: 0 });
  await Promise.resolve();
  env.flush();
  env.setOverlay(true);
  env.view(env.slots[0]);
  await Promise.resolve();
  assert.deepEqual(env.destroyed, [], "the open advert is not interrupted");
  assert.equal(env.observers.size, 1);
  assert.equal(env.timers.size, 0);

  // Removing the overlay is enough, even if the page was backgrounded.
  env.fakeDocument.visibilityState = "hidden";
  env.setOverlay(false);
  env.flush();
  assert.deepEqual(env.displayed, [env.slots[0], env.slots[1]]);
  assert.deepEqual(env.destroyed, [[env.slots[0]]]);
  assert.equal(env.observers.size, 0);

  // Late events from the old slot and duplicate events from the new one
  // cannot create duplicate reservations. No passage of time is simulated.
  env.view(env.slots[0]);
  env.view(env.slots[1]);
  env.view(env.slots[1]);
  await Promise.resolve();
  env.flush();
  assert.deepEqual(env.definitions, Array.from({length: 3}, () => [placement, "INTERSTITIAL"]));
  assert.deepEqual(env.destroyed, [[env.slots[0]], [env.slots[1]]]);
  assert.equal(env.timers.size, 0);

  env.setOverlay(true);
  env.view(env.slots[2]);
  await Promise.resolve();
  assert.equal(env.observers.size, 1);
  cleanup();
  env.setOverlay(false);
  env.flush();
  assert.equal(env.observers.size, 0);
  assert.equal(env.displayed.length, 3);
});
