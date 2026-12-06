export const NURSE_POPUP_BOOT_ATTRIBUTE = "data-nurse-popup";

const requiresUtm = /^\/(?:hearingaids|dentalimplants|mobilityscooter|intelligence|photo)\/?$/;
const utmKey = /^utm(?:_.+)?$/;

export function hasNursePopup(search: string, pathname: string): boolean {
  const params = new URLSearchParams(search);
  return params.has("fbclid") && (!requiresUtm.test(pathname) || Array.from(params.keys()).some(key => utmKey.test(key)));
}

// Static pages cannot read a request's query. Set the flag while the browser
// parses the head so the prerendered dialog is visible before React runs.
export const nursePopupBootstrapScript = `(function(){if(!/^\\/(?:nurse|mobilityscooter|dentalimplants|hearingaids|intelligence|photo)\\/?$/.test(location.pathname))return;var p=new URLSearchParams(location.search);if(p.has("fbclid")&&(!${requiresUtm}.test(location.pathname)||Array.from(p.keys()).some(function(key){return ${utmKey}.test(key)})))document.documentElement.setAttribute("${NURSE_POPUP_BOOT_ATTRIBUTE}","");})()`;
