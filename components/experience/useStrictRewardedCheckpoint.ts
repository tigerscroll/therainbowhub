"use client";

import { useCallback, useRef } from "react";
import { useRewardedGate } from "./useRewardedGate";

export function useStrictRewardedCheckpoint({
  preload = false,
  onAdStarted,
  onIncomplete,
}: {
  preload?: boolean;
  onAdStarted?: () => void;
  onIncomplete: (result: "closed" | "unavailable") => void;
}) {
  const { busy, cancelGate: cancel, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted, preload });
  const pendingReward = useRef<symbol | null>(null);

  const cancelGate = useCallback(() => {
    pendingReward.current = null;
    cancel();
  }, [cancel]);

  async function passRewardGate(complete: () => void, { unlockOnGrant = false, onRewardClosed }: {
    unlockOnGrant?: boolean;
    onRewardClosed?: () => void;
  } = {}) {
    if (busy || pendingReward.current !== null) return;
    const request = Symbol();
    pendingReward.current = request;
    let earned = false;
    let unavailable = false;
    let current = false;
    const completeOnce = () => {
      if (earned || pendingReward.current !== request) return;
      earned = true;
      complete();
    };
    try {
      await runGate(() => {
        if (pendingReward.current !== request) return;
        completeOnce();
        onRewardClosed?.();
      }, {
        retryOnClose: false,
        scrollAfter: false,
        onAdGranted: unlockOnGrant ? completeOnce : undefined,
        onUnavailable: () => { unavailable = true; },
      });
    } finally {
      current = pendingReward.current === request;
      if (current) pendingReward.current = null;
    }
    if (current && !earned) onIncomplete(unavailable ? "unavailable" : "closed");
  }

  return { busy, cancelGate, passRewardGate };
}
