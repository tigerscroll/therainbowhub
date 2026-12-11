export type Text = Record<string, string>;
export type Choice = { id: string; label: Text; description?: Text; target: string };
export type Scene = {
  id: string; title: Text; eyebrow?: Text; description?: Text;
  video: { src: string; poster?: string; start?: number; end?: number; focalPoint?: number; fit?: 'cover' | 'contain'; desktopFit?: 'cover' | 'contain'; captions?: { src: string; language: string; label: string }[] };
  choices?: Choice[]; choiceAt?: number; next?: string; ending?: boolean;
  reward?: { id: string; description: Text; requiredAds?: number; prompt?: Text };
};
export type Experience = {
  id: string; version: string; title: Text; subtitle: Text; category: Text;
  defaultLocale: string; locales: { code: string; label: string; direction?: 'ltr' | 'rtl' }[];
  startScene: string; scenes: Scene[];
  ui: Record<string, Text>;
  rewards: {
    maxAds: number | null; mode: 'demo' | 'google' | 'disabled'; adUnitPath: string;
    integration: 'standalone' | 'managed'; managerUrl?: string; loadTimeoutMs: number; entryAd?: boolean;
  };
  playback: { preload: 'auto' | 'metadata' | 'none'; maxPreloads: number; muted: boolean };
  analytics?: { enabled: boolean; endpoint?: string };
  credit?: Text;
  seo?: { description: Text; sections: { heading: Text; paragraphs: Text[] }[] };
};
export type Session = {
  schema: 1; experienceId: string; version: string; sessionId: string;
  sceneId: string; position: number; locale: string; unlocked: string[];
  adsShown: number; history: string[]; completed: boolean; updatedAt: number;
  rewardProgress: Record<string, number>; entryAdGranted: boolean;
};
export type AdEvent = 'requested' | 'rewardedSlotReady' | 'displayed' | 'rewardedSlotGranted' | 'rewardedSlotClosed' | 'unavailable' | 'stalled';
export type AdResult = 'granted' | 'closed' | 'unavailable';
export type AdRequest = {
  signal: AbortSignal;
  /** Called synchronously immediately before visibility. Reserve the persisted cap here. */
  beforeDisplay: () => boolean;
  onEvent: (event: AdEvent) => void;
};
export interface RewardedAdapter { request(request: AdRequest): Promise<AdResult>; dispose(): void }
export type AnalyticsEvent = { name: string; experienceId: string; version: string; sessionId: string; sceneId: string; locale: string; timestamp: string; detail: Record<string, unknown> };
