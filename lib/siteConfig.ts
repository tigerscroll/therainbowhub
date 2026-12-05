const publicEnv = {
  NEXT_PUBLIC_ASSERTIVE_YIELD_MANAGER_URL: process.env.NEXT_PUBLIC_ASSERTIVE_YIELD_MANAGER_URL,
  NEXT_PUBLIC_META_PIXEL_ID: process.env.NEXT_PUBLIC_META_PIXEL_ID,
  NEXT_PUBLIC_GOOGLE_TAG_GATEWAY_PATH: process.env.NEXT_PUBLIC_GOOGLE_TAG_GATEWAY_PATH,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
};

function getPublicEnv(name: keyof typeof publicEnv, fallback: string) {
  return publicEnv[name] || fallback;
}

export function resolveGoogleTagScriptUrl(gatewayPath?: string) {
  if (!gatewayPath) return "https://www.googletagmanager.com/gtag/js?id=G-44LV753KWN";
  if (!/^\/[a-z0-9_-]+\/?$/i.test(gatewayPath)) {
    throw new Error("NEXT_PUBLIC_GOOGLE_TAG_GATEWAY_PATH must be a single same-origin path segment.");
  }
  return gatewayPath.endsWith("/") ? gatewayPath : `${gatewayPath}/`;
}

export const siteConfig = {
  name: "The Rainbow Hub",
  description: "Fast, mobile-friendly IQ and academic-style quiz tests.",
  siteUrl: getPublicEnv("NEXT_PUBLIC_SITE_URL", "https://therainbowhub.com"),
  metaPixelId: getPublicEnv("NEXT_PUBLIC_META_PIXEL_ID", "843363384736830"),
  googleTagScriptUrl: resolveGoogleTagScriptUrl(publicEnv.NEXT_PUBLIC_GOOGLE_TAG_GATEWAY_PATH),
  rewardedAdUnitPath: "/22677279144/rewarded",
  displayAdUnitPath: "/22677279144/display",
  assertiveYieldManagerUrl: getPublicEnv(
    "NEXT_PUBLIC_ASSERTIVE_YIELD_MANAGER_URL",
    "https://j24iGSTy4hDgBLfJR.ay.delivery/manager/j24iGSTy4hDgBLfJR",
  ),
};
