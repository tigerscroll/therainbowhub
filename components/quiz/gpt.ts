export type GptSlot = {
  addService(service: unknown): GptSlot;
  getAdUnitPath?: () => string;
  setConfig?: (config: {
    adExpansion?: { enabled: boolean };
    interstitial?: { triggers?: Partial<Record<"unhideWindow" | "navBar" | "inactivity" | "endOfArticle" | "continueReading" | "backward", boolean>> };
    safeFrame?: { allowOverlayExpansion: boolean; allowPushExpansion: boolean };
  }) => GptSlot | void;
};

export type GptEvent = {
  slot: GptSlot;
  makeRewardedVisible?: () => boolean;
  isEmpty?: boolean;
};

export type PubAds = {
  addEventListener(name: string, listener: (event: GptEvent) => void): void;
  getSlots?: () => GptSlot[];
  isInitialLoadDisabled?: () => boolean;
  removeEventListener?: (name: string, listener: (event: GptEvent) => void) => void;
  refresh?: (slots: GptSlot[], options?: { changeCorrelator: boolean }) => void;
  updateCorrelator?: () => void;
};

export type GoogleTag = {
  apiReady?: boolean;
  cmd: { push(command: () => void): unknown };
  defineSlot?: (path: string, sizes: Array<[number, number] | "fluid">, elementId: string) => GptSlot | null;
  defineOutOfPageSlot?: (path: string, format: unknown) => GptSlot | null;
  destroySlots?: (slots: GptSlot[]) => boolean | void;
  display?: (slotOrElementId: GptSlot | string) => void;
  enableServices?: () => void;
  enums?: { OutOfPageFormat?: { REWARDED?: unknown; INTERSTITIAL?: unknown } };
  getConfig?: (key: "disableInitialLoad") => { disableInitialLoad?: boolean | null };
  pubads?: () => PubAds;
  pubadsReady?: boolean;
};

declare global {
  interface Window {
    googletag?: GoogleTag;
  }
}
