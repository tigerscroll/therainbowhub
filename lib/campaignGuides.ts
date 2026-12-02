import { getPerfectlyTimedPhotosPath, perfectlyTimedPhotoLocales } from "./perfectlyTimedPhotos";
import localizedBeachCampaigns from "@/data/beaches-campaign-copy.json";
import localizedParadiseCampaigns from "@/data/paradise-campaign-copy.json";
import { getSafariPath, safariLocales } from "./safariRoutes";
import { getTvPath, tvLocales } from "./tvRoutes";
import { getMobilityPath, mobilityLocales } from "./mobilityRoutes";

export type CampaignGuideLabels = {
  start: string;
  startLoading: string;
  loading: string;
  startNote: string;
  readNote: string;
  unavailable: string;
  readWithoutAd: string;
  reopen: string;
  fullGuide: string;
};

type CampaignGalleryEntry = {
  path: string;
  popupTitle: string;
  campaignIntro: string;
  startLabel?: string;
  showStartArrow?: boolean;
  editorialBadge?: string;
  continueLabel?: string;
  labels?: CampaignGuideLabels;
};

export const adultEditorialPopupStyle = { editorialBadge: "18+", showStartArrow: true } as const;

export const dentalGuide = {
  path: "/dental",
  title: "How to Find Affordable Dental Care in Retirement",
  description: "A short guide to lower-cost dental care, local support and questions to ask before agreeing to treatment.",
  intro: "If the cost of dental work feels out of reach, start with these steps. What’s available depends on where you live, your income and the treatment you need.",
  campaignIntro: "That dental quote might not be your only option. Before you pay it or put treatment off, find out who to call first, where to look for lower-cost care, and what to ask so the final bill doesn’t catch you by surprise.",
  popupTitle: "Need Dental Work?",
  publishedAt: "2026-11-25",
} as const;

export const mobilityGuide = {
  path: "/mobility",
  title: "How To Claim A Free Mobility Scooter",
  description: "Find out where to check for mobility scooter funding, what approval may require and which costs you might still need to pay.",
  intro: "Can you get a mobility scooter with no out-of-pocket cost? It depends on where you live, your mobility needs and the rules of the programme. Here’s what to check before you pay or apply.",
  campaignIntro: "Before you pay for a mobility scooter, check who might cover it. The order matters: find out where to ask about funding, what approval you may need before buying, and which costs could still come out of your pocket.",
  popupTitle: "Free Mobility Scooter",
  startLabel: "Claim Now",
  startNote: "Short ad first, then continue.",
  publishedAt: "2026-11-25",
} as const;

export const retiredGuide = {
  path: "/retired",
  title: "Everything You Need To Know About Jobs For Retirees",
  description: "Explore flexible work after retirement, where to find genuine openings and what to check before accepting an offer.",
  intro: "Looking for extra income or a reason to get out of the house? Start with the hours and type of work you actually want, then look for roles that fit your life now.",
  campaignIntro: "You don’t have to go back to full-time work to earn again. See which jobs fit the hours you actually want, where to find genuine openings, and what to check before saying yes to an offer.",
  popupTitle: "Retired? Looking For A Job?",
  publishedAt: "2026-11-25",
} as const;

export const retreatsGuide = {
  ...adultEditorialPopupStyle,
  path: "/retreats",
  title: "Adults-Only Business Retreats: What to Know Before You Book",
  description: "A short guide to planning an adults-only business retreat, from choosing a venue to building an agenda and comparing quotes.",
  intro: "A good business retreat gives the team time to work together and room to switch off. If you’re considering an adults-only venue, here’s what to check before you book.",
  campaignIntro: "An adults-only venue can look perfect online and still be wrong for your team. Before you put down a deposit, see which questions can save you a bad booking, what to leave out of the agenda, and which charges to check.",
  popupTitle: "Business Retreats Adults Only",
  publishedAt: "2026-11-26",
} as const;

export const resortsGuide = {
  path: "/resorts",
  title: "Adults Only Resorts",
  description: "What to check before booking an adults-only resort, from the atmosphere and age policy to what’s included in the price.",
  intro: "An adults-only resort can be a quiet escape or a trip built around nightlife. Here’s how to tell the difference and check what your booking actually includes.",
  campaignIntro: "Two adults-only resorts can look identical online. At one, the pool goes quiet by sunset; at the other, the party is just getting started. Here’s how to spot the difference, find out what’s really included, and avoid paying for a trip that isn’t your style.",
  popupTitle: "Adults Only Resorts",
  publishedAt: "2026-11-26",
} as const;

export const jobsGuide = {
  path: "/jobs",
  title: "Jobs Available Now: Where to Find Real Openings",
  description: "Find live job listings, search for roles with a near-term start and learn what to check before applying or accepting an offer.",
  intro: "Start with current listings in your area. This guide shows where to look, how to find roles that may start soon and what to check before applying.",
  campaignIntro: "A job marked ‘urgent’ can still be a dead end. Before you send another application, see where to find live openings, which search terms surface jobs with a faster start, and the details that tell you whether a listing is worth your time.",
  popupTitle: "Jobs Available Now",
  publishedAt: "2026-11-26",
} as const;

export const makeMoneyGuide = {
  path: "/makemoney",
  title: "Ways to Make Money Online",
  description: "Compare realistic ways to earn online, work out what you keep after costs, and learn how to spot offers that aren’t worth your time.",
  intro: "Think about what you already know, what you can sell and how much time you have. Use this guide to compare ways to earn online without assuming you’ll make a particular amount.",
  campaignIntro: "Two online gigs can pay the same on paper. One leaves you with a decent hourly rate; the other eats it up in fees and unpaid work. Here’s how to spot the difference before giving up an evening—or paying for a course you don’t need.",
  popupTitle: "Ready To Make Money?",
  continueLabel: "See Which Options Are Worth It",
  publishedAt: "2026-11-26",
} as const;

export const governmentHelpGuide = {
  path: "/governmenthelp",
  title: "Government-Funded Help You Might Be Missing",
  description: "Find official starting points for help with food, bills, housing, healthcare, disability and family costs, and learn how to check eligibility.",
  intro: "Government help can take the form of a payment, a discount or a publicly funded service. What’s available depends on where you live and your circumstances. Here’s where to start checking.",
  campaignIntro: "The help you’re looking for might not be called a grant. It could be a lower energy bill, help with rent or a discount on healthcare. See which kinds of support are worth checking, where to find the official tools, and how to spot the offers you should walk away from.",
  popupTitle: "Government Help Options",
  continueLabel: "See What Help You Might Be Missing",
  publishedAt: "2026-11-26",
} as const;

export const fullyFundedGuide = {
  path: "/fullyfunded",
  title: "Fully Funded Options: What Can Be Covered at No Cost?",
  description: "Explore real funding examples for mobility scooters, hearing aids, home adaptations, energy upgrades, training and more. See who to ask before buying.",
  intro: "Some programmes pay the full approved cost of an item or service. Others offer a loan, a contribution or a rebate. These examples show what to look for and where to check the rules in your area.",
  campaignIntro: "A mobility scooter is only one thing worth checking. Hearing aids, stairlifts, home insulation and even job training can be covered by some programmes. The catch is knowing which costs are included, what you get to keep, and when to get approval before you spend anything.",
  popupTitle: "Fully Funded Opportunities",
  continueLabel: "See What Can Be Fully Funded",
  publishedAt: "2026-11-26",
} as const;

export const prostateGuide = {
  path: "/prostate",
  title: "Hidden Signs Of Prostate Cancer",
  description: "Learn which changes are worth discussing with a clinician, why early prostate cancer often has no symptoms, and what a PSA test can and cannot tell you.",
  intro: "Early prostate cancer often causes no symptoms. Changes in urination and other symptoms can have non-cancer causes, too. This guide explains what to get checked and what may happen at an appointment.",
  campaignIntro: "The surprising part is how little symptoms alone can tell you. Early prostate cancer often has no symptoms, and a change such as getting up more often at night can have other causes. Here’s what’s worth getting checked, what needs urgent care, and what a PSA test can and can’t tell you.",
  popupTitle: "Prostate Cancer Hidden Signs",
  continueLabel: "See Hidden Signs",
  publishedAt: "2026-11-27",
} as const;

export const tvGuide = {
  path: "/tv",
  title: "Unforgettable Forecast Slip-Ups That Took Over the Internet On Live TV",
  description: "Real live-TV weather bloopers, from an impossible Arizona heat map to a forecaster who multiplied on screen and guests who stole the show.",
  intro: "The weather forecast is supposed to be the predictable part of the news. In these five live broadcasts, the graphics or the guests had other plans. Each story links to the original broadcaster’s account or clip.",
  campaignIntro: "One weather map showed impossible heat. Another made the forecaster multiply. Then a surprise guest crawled into a live forecast and grabbed the presenter’s leg. The best part isn’t what went wrong—it’s what each presenter did next.",
  popupTitle: "Unforgettable Slip-Ups",
  startLabel: "SEE MORE",
  showStartArrow: true,
  continueLabel: "See What Went Wrong",
  publishedAt: "2026-11-27",
} as const;

export const datingGuide = {
  path: "/dating",
  title: "Adults Only Dating",
  description: "A practical guide to dating as an adult, from choosing how to meet people to planning a first date and spotting red flags.",
  intro: "Dating apps, singles events and introductions through friends can all work. The best starting point is the one that fits how you like to meet people and what you’re looking for.",
  campaignIntro: "A great chat doesn’t always mean a great first date. Before you swap numbers or make plans, here’s one question that can reveal a mismatch early—and which red flags are worth taking seriously.",
  popupTitle: "Adults Only Dating",
  continueLabel: "See What to Check Before You Meet",
  publishedAt: "2026-11-27",
} as const;

export const escapesGuide = {
  path: "/escapes",
  title: "Adults Only Escapes",
  description: "See what resort photos leave out: how private your room really is, where the party happens, and which extras can change the cost of an adults-only escape.",
  intro: "The best-looking room in the gallery can have the worst spot in the resort. A look at the property map, the evening schedule and the extras can tell you whether you’ve found a quiet escape or booked a front-row seat to the party.",
  campaignIntro: "That pool looks deserted. That terrace looks private. Now look at what the photos don’t show: who can walk past your room, which pool your booking actually gets you into, and how loud it gets after dark. A room map and a few recent reviews can tell you more than the whole photo gallery.",
  popupTitle: "Adults Only Escapes",
  continueLabel: "See What the Photos Leave Out",
  publishedAt: "2026-11-27",
} as const;

export const cruisesGuide = {
  path: "/cruises",
  title: "Adults Only Cruises",
  description: "What to check before booking an adults-only cruise: cabin locations, quiet decks, evening entertainment and what the fare actually includes.",
  intro: "Two cabins can have the same sea view and completely different nights. One is surrounded by other cabins. The other sits directly below the dance floor. Here’s how to read the deck plan and the fare before choosing an adults-only cruise.",
  campaignIntro: "The brochure shows you the sunset. It doesn’t show you the dance floor that might be directly above your cabin—or whether that quiet adults-only deck comes with your fare. Before you pick a ship, find out what really changes after dark, where to look on the deck plan and which extras can turn a cheap fare into an expensive week.",
  popupTitle: "Adults Only Cruises",
  continueLabel: "See What the Brochure Leaves Out",
  publishedAt: "2026-11-27",
} as const;

export const safariGuide = {
  ...adultEditorialPopupStyle,
  path: "/safari",
  title: "Safari Lodges Strictly Adults Only",
  description: "Find adults-only safari stays, check which age rules apply on game drives and compare what’s included before you book.",
  intro: "A lodge can be strictly adults-only and still put you on a shared safari vehicle. Here’s how to check where the age rule applies, compare different kinds of lodge stays and work out what your booking includes.",
  campaignIntro: "The photos show a plunge pool and elephants at sunrise. They don’t tell you who’s in the safari vehicle with you, whether the lodge really means 18+, or what you’ll pay for the drive. Check those three details before you put down a deposit.",
  popupTitle: "Safari Lodges Strictly Adults Only",
  startLabel: "SEE IT",
  continueLabel: "See What the Lodge Photos Leave Out",
  publishedAt: "2026-11-30",
} as const;

export const streamingGuide = {
  path: "/streaming",
  title: "Streaming Shows Strictly For Adults",
  description: "Five mature-audience streaming picks across dark comedy, spy drama, science fiction and horror, with spoiler-free descriptions and official listings.",
  intro: "A mature rating doesn’t tell you what kind of night you’re in for. These five streaming shows range from a bitter feud played for laughs to a horror story best saved for when you actually want to be unsettled.",
  campaignIntro: "A petty road-rage incident, a job you can’t remember leaving and a rich family with more secrets than heirs. All three sound like very different nights in, even though the shows carry the same U.S. maturity rating. Here’s how to pick the one you’re actually in the mood for.",
  popupTitle: "Adult Streaming Shows",
  startLabel: "See Now",
  continueLabel: "See What to Watch Next",
  publishedAt: "2026-12-01",
} as const;

// These galleries retain their original titles, article text and sitemap entries.
export const campaignGalleryEntries: readonly CampaignGalleryEntry[] = [
  {
    path: "/beaches",
    ...adultEditorialPopupStyle,
    popupTitle: "Adults Only Beaches",
    startLabel: "SEE MORE",
    campaignIntro: "An adults-only resort doesn’t always mean the beach is adults-only. Before you book, see what’s actually private, what a day pass might not include, and how to tell a quiet escape from a beach party.",
  },
  {
    path: "/paradise",
    popupTitle: "Adults Only Paradise",
    continueLabel: "See What Happens After Dark",
    campaignIntro: "The pool may look peaceful by day, but some adults-only escapes change completely after sunset. See which swim-up suites are actually private, what ‘all-inclusive’ might leave out, and how to tell a quiet hideaway from a resort that parties late.",
  },
  {
    path: "/events",
    popupTitle: "Adults Only Events",
    campaignIntro: "The invitation tells you where to go, but not always what to expect. From dress codes and guest lists to phone rules and personal boundaries, here’s what to check before you show up.",
  },
  ...Object.entries(localizedBeachCampaigns).map(([locale, copy]) => ({ path: `/${locale}/beaches`, ...copy, ...adultEditorialPopupStyle })),
  ...Object.entries(localizedParadiseCampaigns).map(([locale, copy]) => ({
    path: `/${locale}/paradise`,
    ...copy,
    labels: localizedBeachCampaigns[locale as keyof typeof localizedParadiseCampaigns].labels,
  })),
];

export const campaignGuides = [dentalGuide, mobilityGuide, retiredGuide, retreatsGuide, resortsGuide, jobsGuide, makeMoneyGuide, governmentHelpGuide, fullyFundedGuide, prostateGuide, tvGuide, datingGuide, escapesGuide, cruisesGuide, safariGuide, streamingGuide] as const;
export const campaignGuideBootAttribute = "data-campaign-guide-boot";
const campaignParameter = /^utm_.+/i;

export function hasGuideCampaign(search: string) {
  return [...new URLSearchParams(search).keys()].some(key => campaignParameter.test(key));
}

const editorialPopupPaths = [
  ...[...campaignGuides, ...campaignGalleryEntries].filter(entry => "editorialBadge" in entry).map(entry => entry.path),
  ...perfectlyTimedPhotoLocales.map(getPerfectlyTimedPhotosPath),
  ...safariLocales.filter(locale => locale !== "en").map(getSafariPath),
];
const campaignEntryPaths = [...new Set([
  ...[...campaignGuides, ...campaignGalleryEntries].map(entry => entry.path),
  ...tvLocales.filter(locale => locale !== "en").map(getTvPath),
  ...mobilityLocales.filter(locale => locale !== "en").map(getMobilityPath),
  ...editorialPopupPaths,
])];

export const campaignGuideBootScript = `(function () {
  var path = location.pathname.replace(/\\/$/, "");
  if (${JSON.stringify(campaignEntryPaths)}.includes(path) &&
    Array.from(new URLSearchParams(location.search).keys()).some(function(key) { return ${campaignParameter}.test(key); })) {
    document.documentElement.setAttribute("${campaignGuideBootAttribute}", ${JSON.stringify(editorialPopupPaths)}.includes(path) ? "editorial" : "");
  }
})();`;

export const campaignGuideBootStyle = `
  html[${campaignGuideBootAttribute}], html[${campaignGuideBootAttribute}] body { background: #edf6f0; overflow: hidden; }
  html[${campaignGuideBootAttribute}="editorial"], html[${campaignGuideBootAttribute}="editorial"] body { background: #eee7d9; }
  html[${campaignGuideBootAttribute}] .site-shell { visibility: hidden; }
  html[${campaignGuideBootAttribute}] [data-campaign-guide-preview] { visibility: visible; }
  html:not([${campaignGuideBootAttribute}]) [data-campaign-guide-preview] { display: none; }
`;
