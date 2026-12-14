import { englishIntelligenceCopy, englishIntelligenceEdition, intelligenceText, type IntelligenceCopy, type IntelligenceEdition } from "./intelligenceCopy.ts";
import type { IntelligenceLocale } from "./intelligenceRoutes.ts";
import { puzzleChoices } from "./intelligenceRounds.ts";
import type { IntelligenceQuestion } from "./intelligenceShortQuiz.ts";
import { intelligenceThirdChoices } from "./intelligenceThirdChoices.ts";
import { intelligenceStages } from "./intelligenceStages.ts";

export const careerIntelligenceCopy = {
  ...englishIntelligenceCopy,
  description: "Try ten IQ-style puzzles and see which jobs use your strongest reasoning skills.",
  adNote: "Watch a short ad to unlock your results.",
  resultsReady: "Your reasoning score, job suggestions and answer review are ready.",
  quickDisclaimer: "This is an informal reasoning quiz, not an IQ test, career assessment or hiring recommendation.",
} satisfies IntelligenceCopy;

export const careerAreas = {
  numerical: {
    label: "Number & pattern reasoning",
    job: "Data analyst",
    detail: "Data analysts compare numbers, spot patterns and explain what the evidence shows. Try taking a small table of information and summarising the most useful pattern in one sentence.",
  },
  logical: {
    label: "Logical deduction",
    job: "Software QA tester",
    detail: "Software QA testers check whether a product follows its rules and work out when a problem appears. Try writing three test cases for a sign-up form, including an input that should be rejected.",
  },
  spatial: {
    label: "Spatial & sequence reasoning",
    job: "Operations coordinator",
    detail: "Operations coordinators organise steps, resources and handovers so work happens in the right order. Try planning an event setup and noting which tasks must happen before the others.",
  },
  verbal: {
    label: "Verbal reasoning",
    job: "Technical writer",
    detail: "Technical writers turn rules and complex ideas into instructions people can follow. Try rewriting a confusing set of directions so a first-time reader can act on it without guessing.",
  },
} as const;

type Area = keyof typeof careerAreas;
export type CareerResultCopy = {
  areas: Record<Area, { label: string; job: string; detail: string }>;
  jobMatch: string;
  strongest: string;
  tiedTitle: string;
  balancedTitle: string;
  tiedDetail: string;
  lowTitle: string;
  lowDetail: string;
  why: string;
};
export type CareerPuzzleText = readonly [question: string, correct: string, distractor1: string, distractor2: string, explanation: string];
export type CareerGuide = { title: string; sections: readonly (readonly [heading: string, ...paragraphs: string[]])[] };
export type CareerTranslation = {
  copy: Pick<IntelligenceCopy, "title" | "description" | "resultsReady" | "quickDisclaimer">;
  questions: readonly CareerPuzzleText[];
  result: CareerResultCopy;
  guide: CareerGuide;
};

export const englishCareerResultCopy: CareerResultCopy = {
  areas: careerAreas,
  jobMatch: "Job to explore: {job}",
  strongest: "{skill} was your strongest area. {detail}",
  tiedTitle: "You have more than one strong match",
  balancedTitle: "Your reasoning is well-rounded",
  tiedDetail: "Your top areas were tied. Try exploring {jobs}. See which work sounds most interesting to you.",
  lowTitle: "Keep exploring your strengths",
  lowDetail: "This run didn’t show a clear strength to match to one job. Use the answer review to see what you’d like to practise, and try the kinds of work that catch your interest.",
  why: "Why:",
};
type CareerPuzzle = {
  area: Area;
  question: string;
  display?: string;
  correct: string;
  distractors: readonly [string, string];
  explanation: string;
};

const puzzles: readonly CareerPuzzle[] = [
  {
    area: "numerical", question: "Which number comes next?", display: "4, 7, 13, 25, 49, …",
    correct: "97", distractors: ["73", "98"],
    explanation: "The gaps double: 3, 6, 12, 24, then 48. Adding 48 to 49 gives 97.",
  },
  {
    area: "logical", question: "Every blue token is square. No square token is striped. What must be true?",
    correct: "No blue token is striped.", distractors: ["Every square token is blue.", "Every unstriped token is square."],
    explanation: "Blue tokens are a subset of square tokens, and the rule rules out stripes for every square token.",
  },
  {
    area: "spatial", question: "An arrow points up. Turn it 90° clockwise, then 180° anticlockwise. Where does it point?",
    correct: "Left", distractors: ["Right", "Down"],
    explanation: "The first turn points it right. A half-turn then points it in the opposite direction: left.",
  },
  {
    area: "verbal", question: "Compass is to direction as thermometer is to what?",
    correct: "Temperature", distractors: ["Length", "Humidity"],
    explanation: "The relationship is the instrument and what it indicates: a compass shows direction, and a thermometer shows temperature.",
  },
  {
    area: "numerical", question: "The average of 6, 11 and a missing number is 10. What’s the missing number?",
    correct: "13", distractors: ["10", "17"],
    explanation: "Three values with an average of 10 total 30. Subtract 6 and 11, leaving 13.",
  },
  {
    area: "logical", question: "A valid code must contain exactly one vowel and end in an even digit. Which could be valid?",
    correct: "KAT6", distractors: ["REO8", "LIN3"],
    explanation: "KAT6 has just one vowel, A, and ends in 6. REO8 has two vowels, and LIN3 ends in an odd digit.",
  },
  {
    area: "spatial", question: "Fold a sheet in half left to right, then bottom to top. Punch one hole through all layers, away from the folds. How many holes will appear when you unfold it?",
    correct: "4", distractors: ["2", "8"],
    explanation: "Each fold doubles the number of layers. One hole through four layers becomes four separate holes.",
  },
  {
    area: "verbal", question: "Which statement means exactly the same as “The lamp turns on only when the room is dark”?",
    correct: "If the lamp turns on, the room is dark.", distractors: ["The lamp always turns on when the room is dark.", "If the lamp is off, the room is bright."],
    explanation: "Darkness is necessary for the lamp to turn on. The original statement doesn’t say darkness alone is enough.",
  },
  {
    area: "numerical", question: "A mixture contains 3 parts red to 5 parts blue. It has 48 parts in total. How many more parts are blue than red?",
    correct: "12", distractors: ["6", "18"],
    explanation: "There are eight parts in each ratio group, so the multiplier is six. Blue is 30 and red is 18; the difference is 12.",
  },
  {
    area: "logical", question: "A card has a letter on one side and a digit on the other. The rule is: a vowel must have an even digit on the reverse. You see A, K, 4 and 7. Which two must you turn over?",
    correct: "A and 7", distractors: ["A and 4", "K and 7"],
    explanation: "A could hide an odd digit, and 7 could hide a vowel. The rule says nothing about what must be on the reverse of a consonant or an even digit.",
  },
  {
    area: "spatial", question: "Four tasks happen one at a time. R is before P, S is after P, and Q is before R. Which task is third?",
    correct: "P", distractors: ["R", "S"],
    explanation: "The only order that satisfies all three clues is Q, R, P, S.",
  },
  {
    area: "verbal", question: "Editor is to manuscript as sculptor is to what?",
    correct: "Stone", distractors: ["Gallery", "Visitor"],
    explanation: "A manuscript is material an editor shapes. Stone can be the material a sculptor shapes.",
  },
  {
    area: "numerical", question: "You toss a fair coin twice. You’re told at least one toss was heads. What’s the chance both were heads?",
    correct: "1 in 3", distractors: ["1 in 2", "1 in 4"],
    explanation: "The information rules out tails–tails. Heads–heads, heads–tails and tails–heads are equally likely; only one is two heads.",
  },
  {
    area: "logical", question: "Exactly two of three lamps are on. If the green lamp is on, red is off. Green and blue are either both on or both off. Which must be off?",
    correct: "Red", distractors: ["Green", "Blue"],
    explanation: "If green and blue were both off, only red could be on. To have exactly two on, green and blue must both be on, so red is off.",
  },
  {
    area: "spatial", question: "A dot starts in the top-middle cell of a 3 × 3 grid. Rotate the grid 90° clockwise, then mirror it left to right. Where does the dot finish?",
    correct: "Middle left", distractors: ["Middle right", "Bottom middle"],
    explanation: "The rotation moves the dot to middle right. The mirror swaps left and right without changing the row.",
  },
  {
    area: "verbal", question: "Which statement means exactly the same as “At least one of the two doors must stay unlocked”?",
    correct: "The two doors cannot both be locked.", distractors: ["Exactly one door must stay unlocked.", "Neither door can be locked."],
    explanation: "The original rule allows either one or both doors to be unlocked. It forbids only the case where both are locked.",
  },
];

export const originalCareerQuestionCount = puzzles.length;

function fromRound(round: number, positions: number[]) {
  return positions.map(question => ({ round, question }));
}

// Add 21 from each skill area using the existing localized question bank.
// Keep these indices stable: the stage plan refers to this bank by position.
const supplemental = {
  numerical: [...fromRound(0, [0, 1, 2, 3, 4, 5, 6]), ...fromRound(2, [0, 1, 2, 3, 4, 6, 7]), ...fromRound(8, [0, 1, 2, 3, 4, 5, 6])],
  logical: [...fromRound(1, [0, 1, 2, 3, 4, 5, 6, 7, 9]), ...fromRound(3, [0, 1, 2, 4, 5, 6, 7, 8, 9]), ...fromRound(6, [3, 6, 9])],
  spatial: [...fromRound(4, [1, 2, 3, 4, 5, 6, 7, 8, 9]), ...fromRound(7, [0, 1, 2, 3, 5, 6, 7, 8]), ...fromRound(6, [0, 1, 4, 7])],
  verbal: [...fromRound(5, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), ...fromRound(9, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), ...fromRound(3, [3])],
} satisfies Record<Area, { round: number; question: number }[]>;
const areas = Object.keys(careerAreas) as Area[];
const supplementalPlan = supplemental.numerical.flatMap((_, i) => areas.map(area => ({ area, ...supplemental[area][i] })));
const questionOrder = intelligenceStages.flatMap(stage => stage.questions);

export function getCareerIntelligenceQuestions(translation?: CareerTranslation, edition: IntelligenceEdition = englishIntelligenceEdition, locale: IntelligenceLocale = "en") {
  if (translation && translation.questions.length !== puzzles.length) {
    throw new Error("An Intelligence career translation must include every puzzle.");
  }
  const opening = puzzles.map((puzzle, index) => {
    const [question, correct, distractor1, distractor2, explanation] = translation?.questions[index] ??
      [puzzle.question, puzzle.correct, ...puzzle.distractors, puzzle.explanation];
    const {area, display} = puzzle;
    return {
      area,
      category: (translation?.result.areas ?? careerAreas)[area].label,
      prompt: display ? `${question} ${display}` : question,
      presentation: {question, display},
      choices: puzzleChoices([question, correct, distractor1], 0, index, distractor2),
      explanation,
    };
  });
  const bank = [...opening, ...supplementalPlan.map(({ area, round, question }, index) => {
    const puzzle = edition.rounds[round].questions[question];
    return {
      area,
      category: (translation?.result.areas ?? careerAreas)[area].label,
      prompt: puzzle[0],
      presentation: { question: puzzle[0], display: undefined },
      choices: puzzleChoices(puzzle, 0, opening.length + index, intelligenceThirdChoices[locale][round][question]),
      explanation: undefined,
    };
  })] satisfies readonly IntelligenceQuestion[];
  return questionOrder.map(index => bank[index]);
}
export const careerIntelligenceQuestions = getCareerIntelligenceQuestions();
export type CareerQuestion = (typeof careerIntelligenceQuestions)[number];

// One puzzle per topic, in the same order as the progress header.
export const quickCareerQuestions = [0, 19, 22, 37, 48, 57, 68, 79, 82, 93]
  .map(index => careerIntelligenceQuestions[index]);

export function matchIntelligenceCareers(hits: readonly boolean[], copy = englishCareerResultCopy, locale: IntelligenceLocale = "en", questions: readonly CareerQuestion[] = careerIntelligenceQuestions) {
  const breakdown = areas.map(area => {
    let score = 0;
    let total = 0;
    questions.forEach((puzzle, index) => {
      if (puzzle.area !== area) return;
      total++;
      if (hits[index]) score++;
    });
    return {...copy.areas[area], score, total};
  });
  // The short test has two or three puzzles per skill, so compare accuracy.
  const accuracy = (item: typeof breakdown[number]) => item.total ? item.score / item.total : 0;
  const high = Math.max(...breakdown.map(accuracy));
  const matches = high >= .5 ? breakdown.filter(item => accuracy(item) === high) : [];
  if (matches.length === 1) {
    const [match] = matches;
    return {
      title: intelligenceText(copy.jobMatch, {job: match.job}),
      detail: intelligenceText(copy.strongest, {skill: match.label, detail: match.detail}),
      breakdown,
    };
  }
  if (matches.length > 1) {
    const jobs = new Intl.ListFormat(locale).format(matches.map(item => locale === "en" ? item.job.toLowerCase() : item.job));
    return {
      title: matches.length === breakdown.length ? copy.balancedTitle : copy.tiedTitle,
      detail: intelligenceText(copy.tiedDetail, {jobs}),
      breakdown,
    };
  }
  return {
    title: copy.lowTitle,
    detail: copy.lowDetail,
    breakdown,
  };
}
