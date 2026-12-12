import { localizedIntelligenceLocales } from "./intelligenceRoutes.ts";

export const NURSE_POPUP_BOOT_ATTRIBUTE = "data-nurse-popup";

const localePrefix = `(?:(?:${localizedIntelligenceLocales.join("|")})/)?`;
const utmOnlyPath = new RegExp(`^/(?:${localePrefix}intelligence|beaches)/?$`);
const clickIdPopupPath = new RegExp(`^/(?:hearingaids|dentalimplants|mobilityscooter|photo|cat|lifehacks|${localePrefix}years)/?$`);
const utmKey = /^utm(?:_.+)?$/;

export function hasNursePopup(search: string, pathname: string): boolean {
  const utmOnly = utmOnlyPath.test(pathname);
  if (!utmOnly && !clickIdPopupPath.test(pathname)) return false;
  const params = new URLSearchParams(search);
  return (utmOnly || params.has("fbclid")) && Array.from(params.keys()).some(key => utmKey.test(key));
}

// Static pages cannot read a request's query. Set the flag while the browser
// parses the head so the prerendered dialog is visible before React runs.
export const nursePopupBootstrapScript = `(function(){var u=${utmOnlyPath}.test(location.pathname);if(!u&&!${clickIdPopupPath}.test(location.pathname))return;var p=new URLSearchParams(location.search);if((u||p.has("fbclid"))&&Array.from(p.keys()).some(function(key){return ${utmKey}.test(key)}))document.documentElement.setAttribute("${NURSE_POPUP_BOOT_ATTRIBUTE}","");})()`;
