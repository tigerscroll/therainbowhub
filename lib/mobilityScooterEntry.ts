export const scooterLandingPath = "/mobilityscooter";
export const scooterGuidePath = "/mobilityscooter/guide";
export const scooterEntryAttribute = "data-scooter-entry";
const rewardKey = "rainbowhub:scooter-entry:1";
const campaignKey = /^utm(?:_.+)?$/i;
const timeframes = ["Now", "Later", "Unsure"] as const;
type Timeframe = (typeof timeframes)[number];
export type ScooterAnswers = { timeframe: Timeframe; hasScooter: boolean };

export function hasScooterCampaign(search: string) {
  return Array.from(new URLSearchParams(search).keys()).some(key => campaignKey.test(key));
}

export function scooterGuideHref(search: string) {
  const params = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(search)) {
    if (campaignKey.test(key)) params.append(key, value);
  }
  return params.size ? `${scooterGuidePath}?${params}` : scooterGuidePath;
}

export function readScooterReward(now = Date.now()): ScooterAnswers | null {
  try {
    const data = JSON.parse(sessionStorage.getItem(rewardKey) ?? "null");
    if (data && data.expires > now && data.expires <= now + 600_000
      && timeframes.includes(data.timeframe) && typeof data.hasScooter === "boolean") {
      return {timeframe: data.timeframe, hasScooter: data.hasScooter};
    }
  } catch { /* The full guide is always accessible. */ }
  return null;
}

export function saveScooterReward(answers: ScooterAnswers) {
  try {
    sessionStorage.setItem(rewardKey, JSON.stringify({...answers, expires: Date.now() + 600_000}));
  } catch { /* Keep the earned checklist in memory on the current page. */ }
}

export const scooterEntryBootScript = `(function(){
  var path=location.pathname;
  if(path.endsWith("/"))path=path.slice(0,-1);
  if(path!==${JSON.stringify(scooterLandingPath)})return;
  if(!Array.from(new URLSearchParams(location.search).keys()).some(function(key){return ${campaignKey}.test(key)}))return;
  try {
    var value=JSON.parse(sessionStorage.getItem(${JSON.stringify(rewardKey)})||"null"), now=Date.now();
    if(value&&value.expires>now&&value.expires<=now+600000&&${JSON.stringify(timeframes)}.includes(value.timeframe)&&typeof value.hasScooter==="boolean")return;
  } catch {}
  document.documentElement.setAttribute(${JSON.stringify(scooterEntryAttribute)},"");
})()`;
