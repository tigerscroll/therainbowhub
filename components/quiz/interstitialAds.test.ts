import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { INTERSTITIAL_REARM_MS, mountQuizInterstitial } from "./interstitialAds.ts";
import type { GoogleTag, GptEvent, GptSlot, PubAds } from "./gpt.ts";

function fixture(context: TestContext, disableInitialLoad = false) {
  const queued: Array<() => void> = [];
  const definitions: unknown[][] = [];
  const configs: unknown[] = [];
  const displayed: GptSlot[] = [];
  const destroyed: GptSlot[][] = [];
  const refreshed: GptSlot[][] = [];
  const eventListeners = new Map<string, Set<(event: Event) => void>>();
  const documentListeners = new Map<string, Set<(event: Event) => void>>();
  const gptListeners = new Map<string, Set<(event: GptEvent) => void>>();
  const timers = new Map<number, () => void>();
  const slots: GptSlot[] = [];
  let nextTimer = 1;
  let now = 0;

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
    refresh(slots) { refreshed.push(slots); },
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
    getConfig: () => ({ disableInitialLoad }),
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
    addEventListener(name: string, listener: (event: Event) => void) { add(documentListeners, name, listener); },
    removeEventListener(name: string, listener: (event: Event) => void) { remove(documentListeners, name, listener); },
    querySelectorAll() { return []; },
    visibilityState: "visible",
  };

  const originalNow = Date.now;
  const globals = { window: fakeWindow, document: fakeDocument };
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
    queued, definitions, configs, displayed, destroyed, refreshed, eventListeners, documentListeners, gptListeners, timers, slots, fakeDocument,
    setNow: (time: number) => { now = time; },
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

test("a Years Left impression never resets the slot by itself or on passive SPA events", async (context) => {
  const env = fixture(context);
  const placement = "/22677279144/rewarded";
  const cleanup = mountQuizInterstitial(placement, { rearm: "quiz-input" });
  await Promise.resolve();
  env.flush();
  env.view(env.slots[0]);
  await Promise.resolve();
  env.setNow(INTERSTITIAL_REARM_MS * 2);
  for (const name of ["rainbowhub:spa-navigation", "popstate", "hashchange"]) {
    for (const listener of env.eventListeners.get(name) ?? []) listener(new Event(name));
  }
  for (const listener of env.documentListeners.get("visibilitychange") ?? []) listener(new Event("visibilitychange"));
  env.view(env.slots[0]);
  env.flush();
  assert.deepEqual(env.definitions, [[placement, "INTERSTITIAL"]]);
  assert.deepEqual(env.displayed, [env.slots[0]]);
  assert.deepEqual(env.destroyed, [], "nothing in the app closes a viewable interstitial");
  assert.equal(env.gptListeners.get("impressionViewable")?.size, 1);
  assert.equal(env.timers.size, 0);
  cleanup();
  assert.deepEqual(env.destroyed, [[env.slots[0]]], "the only teardown is when the quiz unmounts");
});

test("Intelligence fetches each fresh /display interstitial slot once with initial loading disabled", async context => {
  const env = fixture(context, true);
  const path = "/22677279144/display";
  const cleanup = mountQuizInterstitial(path, { requestWithInitialLoadDisabled: true });
  await Promise.resolve();
  env.flush();
  assert.deepEqual(env.definitions, [[path, "INTERSTITIAL"]]);
  assert.deepEqual(env.refreshed, [[env.slots[0]]]);
  env.view(env.slots[0]);
  env.setNow(INTERSTITIAL_REARM_MS);
  for (const timer of [...env.timers.values()]) timer();
  env.flush();
  assert.deepEqual(env.refreshed, [[env.slots[0]], [env.slots[1]]]);
  assert.deepEqual(env.destroyed, [[env.slots[0]]]);
  cleanup();
});
