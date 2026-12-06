export const NURSE_POPUP_BOOT_ATTRIBUTE = "data-nurse-popup";

export function hasNursePopup(search: string): boolean {
  return new URLSearchParams(search).has("fbclid");
}

// Static pages cannot read a request's query. Set the flag while the browser
// parses the head so the prerendered dialog is visible before React runs.
export const nursePopupBootstrapScript = `(function(){if(/^\\/(?:nurse|mobilityscooter|dentalimplants|hearingaids|intelligence)\\/?$/.test(location.pathname)&&new URLSearchParams(location.search).has("fbclid"))document.documentElement.setAttribute("${NURSE_POPUP_BOOT_ATTRIBUTE}","");})()`;
