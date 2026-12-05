import assert from "node:assert/strict";
import test from "node:test";
import type { GoogleTag } from "./gpt.ts";
import { queueGptAd } from "./gptStartup.mjs";

test("ad requests wait for the GPT service owner, time out, and cancel cleanly", (context) => {
  const timers = new Map<number, () => void>();
  const queue: Array<() => void> = [];
  let nextTimer = 0;
  let now = 1000;
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const previousNow = Date.now;
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    setTimeout(callback: () => void) { timers.set(++nextTimer, callback); return nextTimer; },
    clearTimeout(id: number) { timers.delete(id); },
  } });
  Date.now = () => now;
  context.after(() => {
    Date.now = previousNow;
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
  });

  const tag: GoogleTag = { apiReady: true, cmd: queue };
  const operations: string[] = [];
  const tick = (ms: number) => {
    now += ms;
    const pending = [...timers.values()];
    timers.clear();
    pending.forEach(callback => callback());
  };

  queueGptAd(tag, () => operations.push("display"));
  queue.shift()?.();
  assert.deepEqual(operations, [], "being in cmd does not mean services are ready");
  tag.pubadsReady = true;
  tick(40);
  assert.deepEqual(operations, ["display"]);

  tag.pubadsReady = false;
  queueGptAd(tag, () => operations.push("late display"), () => operations.push("unavailable"), 80);
  queue.shift()?.();
  tick(80);
  assert.deepEqual(operations, ["display", "unavailable"]);

  const cancel = queueGptAd(tag, () => operations.push("cancelled display"));
  queue.shift()?.();
  cancel();
  tag.pubadsReady = true;
  tick(40);
  assert.deepEqual(operations, ["display", "unavailable"]);
});
