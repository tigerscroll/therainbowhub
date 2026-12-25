export const campaignGuides = [
  {
    key: "beaches", name: "Adults-Only Beaches", loading: "Loading...",
    pollSubject: "Beaches", theme: "red",
    desc: "Compare 10 beach destinations and their access rules.",
    title: "Adults-Only Beaches: 10 Destinations Compared",
    description: "From private islands to beach clubs, compare ten popular escapes for adults and find out which beaches actually have an age limit.",
  },
  {
    key: "events", name: "Adults-Only Events",
    pollSubject: "Events", theme: "red",
    desc: "Compare 10 adults-only events, from museum sleepovers to festival weekends.",
    title: "Adults-Only Events: 10 Unusual Nights and Days Out",
    description: "Discover ten adults-only events around the world, what happens at each one, who can attend and what to check before buying tickets.",
  },
  {
    key: "hotels", name: "Adults-Only Hotels",
    pollSubject: "Hotels", theme: "red",
    desc: "Compare 10 stays, from a clifftop spa to a hotel overlooking a concert stage.",
    title: "Adults-Only Hotels: 10 Stays and Their Age Rules",
    description: "Compare ten adults-only hotels around the world. Check the minimum age, what the room rate covers and which stays suit quiet breaks or big nights out.",
  },
  {
    key: "streaming", name: "Adults-Only Streaming", theme: "red",
    pollPrompt: "Have You Seen These Adults-Only Shows?",
    desc: "Pick a series for tonight, from dark comedies to crime thrillers and slow-burning mysteries.",
    title: "Adults-Only Streaming: 10 Series to Watch Tonight",
    description: "Find a series for your mood with ten spoiler-free picks for adults, viewing tips and direct links to Netflix, Apple TV and Prime Video.",
  },
  {
    key: "mobilityscooter", name: "Free Mobility Scooter", theme: "blue",
    desc: "Find local funding, donated scooters and free loans, and check what you would pay.",
    title: "How to Get a Free Mobility Scooter: A Step-by-Step Guide",
    description: "Find out where to ask about a free mobility scooter, how to apply for funding, and how to compare grants, donated equipment and loans in your area.",
  },
  {
    key: "hearingaids", name: "Free Hearing Aids", theme: "blue",
    desc: "Find funded hearing aids and check the costs of tests, fitting, batteries and repairs.",
    title: "How to Get Free Hearing Aids: A Step-by-Step Guide",
    description: "Learn where to apply for free hearing aids, how to find an approved hearing clinic and what to ask about fitting, follow-up care and repairs.",
  },
  {
    key: "dentalimplants", name: "Free Dental Implants", theme: "blue",
    desc: "Check eligibility for implant funding and find out whether the final teeth are included.",
    title: "How to Get Free Dental Implants: A Step-by-Step Guide",
    description: "Find out when dental implants may be fully funded, where to ask for a referral and how to compare itemised quotes and lower-cost alternatives.",
  },
  {
    key: "courses", name: "Fully Funded Courses", theme: "blue",
    desc: "Compare paid apprenticeships, tuition-free courses and scholarships across 20 career paths.",
    title: "Fully Funded Courses: 20 Career Paths and How to Apply",
    description: "Explore funding for paramedic, chef, social work, teaching, dentistry and pilot training, plus 14 other fields. Check eligibility, costs and how to apply.",
  },
  {
    key: "perfectly", name: "Perfectly Timed Photos", theme: "red",
    desc: "Catch 50 split-second mishaps, from a roller derby pile-up to a runaway wedding cake.",
    title: "Perfectly Timed Photos",
    description: "See 50 perfectly timed photos of funny fails, sporting mishaps and near misses, from a downhill cheese race to a spectacular surfing wipeout.",
  },
];
export const directory = {
  key: "article", name: "Content Is Ready", theme: "red", loading: "Loading content...",
  twoAds: true, notice: "Watch two short ads to unlock all five articles. The second is on Archersfishing.",
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>',
  title: "Your Articles", description: "Explore adults-only beaches, events, hotels and streaming picks, plus 50 perfectly timed photos.",
};
export const galleryGuides = campaignGuides.filter(({ key }) =>
  !["mobilityscooter", "hearingaids", "dentalimplants", "courses"].includes(key));
