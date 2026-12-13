"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { requestRewardedAd, type RewardedResult } from "@/components/quiz/rewardedAds";
import { siteConfig } from "@/lib/siteConfig";

type RewardedGateOptions = {
  attempts: number;
  preload?: boolean;
  onAdStarted?: () => void;
  requireClose?: boolean;
};

type RunGateOptions = {
  onUnavailable?: () => void;
  onAdGranted?: () => void;
  retryOnClose?: boolean;
  scrollAfter?: boolean;
  scrollBehavior?: ScrollBehavior;
  minimumVisibleDelayMs?: number;
};

function waitUntil(time: number, signal: AbortSignal) {
  if (signal.aborted || Date.now() >= time) return Promise.resolve();
  return new Promise<void>(resolve => {
    const done = () => {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = window.setTimeout(done, time - Date.now());
    signal.addEventListener("abort", done, {once: true});
  });
}

function scrollExperienceToTop(behavior: ScrollBehavior) {
  window.scrollTo({ top: 0, behavior });
  window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior }));
}

export function useRewardedGate({ attempts, preload = false, onAdStarted, requireClose = false }: RewardedGateOptions) {
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const prepared = useRef<{controller: AbortController; activate: (time: number, onGranted?: () => void) => void; outcome: Promise<RewardedResult>} | null>(null);

  const cancelGate = useCallback(() => {
    generation.current += 1;
    controller.current?.abort();
    prepared.current?.controller.abort();
    prepared.current = null;
    controller.current = null;
    active.current = false;
    setBusy(false);
  }, []);

  useEffect(() => () => {
    generation.current += 1;
    controller.current?.abort();
    prepared.current?.controller.abort();
  }, []);

  useEffect(() => {
    if (!preload || active.current || prepared.current) return;
    const requestController = new AbortController();
    let allowDisplay!: (time: number) => void;
    let onGranted: (() => void) | undefined;
    const consent = new Promise<number>(resolve => {allowDisplay = resolve;});
    requestController.signal.addEventListener("abort", () => allowDisplay(Date.now()), {once: true});
    const cached = {
      controller: requestController,
      activate(time: number, onReward?: () => void) {
        onGranted = onReward;
        allowDisplay(time);
      },
      outcome: requestRewardedAd({
        adUnitPath: siteConfig.rewardedAdUnitPath,
        attempts: 1,
        onAdStarted,
        onAdGranted: () => onGranted?.(),
        requireClose,
        signal: requestController.signal,
        retryOnClose: false,
        beforeVisible: async () => waitUntil(await consent, requestController.signal),
      }),
    };
    prepared.current = cached;
    return () => {
      if (active.current) return;
      requestController.abort();
      if (prepared.current === cached) prepared.current = null;
    };
  }, [preload, onAdStarted, requireClose]);

  const runGate = useCallback(async (
    onComplete: () => void,
    { onUnavailable, onAdGranted, retryOnClose = true, scrollAfter = true, scrollBehavior = "auto", minimumVisibleDelayMs = 0 }: RunGateOptions = {},
  ) => {
    if (active.current) return;
    const requestGeneration = ++generation.current;
    const cached = prepared.current;
    prepared.current = null;
    const requestController = cached?.controller ?? new AbortController();
    const visibleAt = Date.now() + Math.max(0, minimumVisibleDelayMs);
    const onGranted = onAdGranted ? () => {
      if (generation.current === requestGeneration && !requestController.signal.aborted) onAdGranted();
    } : undefined;
    controller.current = requestController;
    active.current = true;
    setBusy(true);

    try {
      cached?.activate(visibleAt, onGranted);
      let outcome = cached ? await cached.outcome : "unavailable";
      if (!cached || outcome === "unavailable") outcome = await requestRewardedAd({
        adUnitPath: siteConfig.rewardedAdUnitPath,
        attempts,
        onAdStarted,
        onAdGranted: onGranted,
        requireClose,
        retryOnClose,
        signal: requestController.signal,
        beforeVisible: minimumVisibleDelayMs > 0 ? () => waitUntil(visibleAt, requestController.signal) : undefined,
      });
      await waitUntil(visibleAt, requestController.signal);
      if (requestGeneration !== generation.current) return;
      controller.current = null;
      active.current = false;
      if (outcome === "closed") {
        setBusy(false);
        return;
      }
      // A strict content unlock must not mistake no-fill for an earned reward.
      // Other experiences retain their existing unavailable-ad fallback.
      if (outcome === "unavailable" && onUnavailable) {
        flushSync(() => {
          onUnavailable();
          setBusy(false);
        });
        return;
      }
      flushSync(() => {
        onComplete();
        setBusy(false);
      });
      if (scrollAfter) scrollExperienceToTop(scrollBehavior);
    } catch {
      if (requestGeneration !== generation.current) return;
      controller.current = null;
      active.current = false;
      setBusy(false);
    }
  }, [attempts, onAdStarted, requireClose]);

  return { busy, cancelGate, runGate };
}
