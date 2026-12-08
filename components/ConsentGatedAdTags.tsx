"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { getAdVendorConsent, type TcData } from "@/lib/adVendorConsent";

type ConsentCallback = { CONSENT_DATA_READY: () => void };
type GoogleConsentWindow = Window & {
  googlefc?: { callbackQueue?: { push(callback: ConsentCallback): unknown } };
  __tcfapi?: {
    (command: "addEventListener", version: 2, callback: (data: TcData | null, success: boolean) => void): void;
    (command: "removeEventListener", version: 2, callback: (success: boolean) => void, listenerId: number): void;
  };
  ggv2id?: string;
};

const OguryConsent = createContext(false);
const presageUrl = "https://mwtw.presage.io/v1/tag.js";
const presageId = "presage-site";
const gumgumId = "gumgum-site";

function insertScript(id: string, src: string, parent: Node, before: Node | null = null, ccid?: string) {
  if (document.getElementById(id)) return;
  const tag = document.createElement("script");
  tag.id = id;
  tag.async = true;
  if (ccid) tag.dataset.ccid = ccid;
  tag.src = src;
  parent.insertBefore(tag, before);
}

export function ConsentGatedAdTags({ children }: { children: ReactNode }) {
  const [oguryAllowed, setOguryAllowed] = useState(false);

  useEffect(() => {
    const consentWindow: GoogleConsentWindow = window;
    const googlefc = consentWindow.googlefc ??= {};
    const callbackQueue = googlefc.callbackQueue ??= [] as ConsentCallback[];
    let active = true;
    let started = false;
    let reloading = false;
    let listenerId: number | undefined;

    callbackQueue.push({ CONSENT_DATA_READY: () => {
      if (!active || started) return;
      started = true;
      consentWindow.__tcfapi?.("addEventListener", 2, (data, success) => {
        if (success && typeof data?.listenerId === "number") listenerId = data.listenerId;
        if (!active) {
          if (listenerId !== undefined) consentWindow.__tcfapi?.("removeEventListener", 2, () => {}, listenerId);
          return;
        }
        const allowed = getAdVendorConsent(data, success);
        if (!allowed || reloading) return;
        if ((!allowed.ogury && document.getElementById(presageId)) ||
            (!allowed.gumgum && document.getElementById(gumgumId))) {
          // Removing a tag does not stop code that has already executed.
          reloading = true;
          window.location.reload();
          return;
        }
        if (allowed.ogury) insertScript(presageId, presageUrl, document.head, null, "CC-EF4723FCDA85");
        if (allowed.gumgum && !document.getElementById(gumgumId)) {
          consentWindow.ggv2id = "r17tdxya";
          insertScript(gumgumId, "https://js.gumgum.com/services.js", document.body);
        }
        setOguryAllowed(allowed.ogury);
      });
    } });

    return () => {
      active = false;
      if (listenerId !== undefined) consentWindow.__tcfapi?.("removeEventListener", 2, () => {}, listenerId);
    };
  }, []);

  return <OguryConsent.Provider value={oguryAllowed}>{children}</OguryConsent.Provider>;
}

export function NurseSlidePresage({ className, children }: { className: string; children: ReactNode }) {
  const allowed = useContext(OguryConsent);
  const paragraph = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const node = paragraph.current;
    if (allowed && node?.parentNode) {
      insertScript("presage-nurse-slide", presageUrl, node.parentNode, node, "CC-4B6E5459AF96");
    }
  }, [allowed]);

  return <p className={className} ref={paragraph}>{children}</p>;
}
