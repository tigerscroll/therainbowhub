import { localizedIntelligenceLocales } from "./intelligenceRoutes.ts";

export const NURSE_POPUP_BOOT_ATTRIBUTE = "data-nurse-popup";

const popupPath = new RegExp(`^/(?:hearingaids|dentalimplants|mobilityscooter|intelligence|years|photo|lifehacks|(?:${localizedIntelligenceLocales.join("|")})/(?:intelligence|years))/?$`);
const utmKey = /^utm(?:_.+)?$/;

export function hasNursePopup(search: string, pathname: string): boolean {
  if (!popupPath.test(pathname)) return false;
  const params = new URLSearchParams(search);
  return params.has("fbclid") && Array.from(params.keys()).some(key => utmKey.test(key));
}

// Static pages cannot read a request's query. Set the flag while the browser
// parses the head so the prerendered dialog is visible before React runs.
export const nursePopupBootstrapScript = `(function(){if(!${popupPath}.test(location.pathname))return;var p=new URLSearchParams(location.search);if(p.has("fbclid")&&Array.from(p.keys()).some(function(key){return ${utmKey}.test(key)}))document.documentElement.setAttribute("${NURSE_POPUP_BOOT_ATTRIBUTE}","");})()`;
