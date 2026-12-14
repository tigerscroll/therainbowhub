export const intelligenceTest = {
  path: "/intelligence",
  title: "Quick Intelligence Test",
  description: "Take on 10 rounds of seven puzzles, from visual memory to logical reasoning. Track your game IQ score and review the answers at the end.",
  publishedAt: "2026-12-06",
  passScore: 6,
  popup: {
    title: "Are You Ready To Begin?",
    intro: "Most adults cannot pass this.",
    cta: "Start Test",
    adNote: "Short ad first, then continue.",
  },
} as const;

type Choice = { id: string; label: string };
export type ReasoningQuestion = {
  id: string;
  prompt: string;
  choices: readonly [Choice, Choice, Choice, Choice];
  correctId: string;
  explanation: string;
};

export const reasoningQuestions: readonly ReasoningQuestion[] = [
  {
    id: "increasing-gaps",
    prompt: "The gaps grow by 2 each time: 3, 7, 13, 21, 31. What comes next?",
    choices: [{id: "41", label: "41"}, {id: "43", label: "43"}, {id: "45", label: "45"}, {id: "47", label: "47"}],
    correctId: "43",
    explanation: "The gaps are 4, 6, 8 and 10. The next gap is 12, so add 12 to 31.",
  },
  {
    id: "compass",
    prompt: "Every map club member owns a compass. Jo owns a compass. What can you conclude?",
    choices: [
      {id: "member", label: "Jo is definitely a member."},
      {id: "not-member", label: "Jo cannot be a member."},
      {id: "all-owners", label: "Everyone with a compass is a member."},
      {id: "unknown", label: "Jo might or might not be a member."},
    ],
    correctId: "unknown",
    explanation: "Every member has a compass, but people outside the club can own one too.",
  },
  {
    id: "arrival-order",
    prompt: "Three friends arrive at different times. Sana arrives before Leo but after Max. Who arrives second?",
    choices: [{id: "sana", label: "Sana"}, {id: "leo", label: "Leo"}, {id: "max", label: "Max"}, {id: "unknown", label: "There’s not enough information."}],
    correctId: "sana",
    explanation: "Max comes before Sana, and Sana comes before Leo. Sana is in the middle.",
  },
  {
    id: "letter-shift",
    prompt: "Move each letter one place forward in the alphabet: CAT becomes DBU. What does DOG become?",
    choices: [{id: "eph", label: "EPH"}, {id: "dph", label: "DPH"}, {id: "epg", label: "EPG"}, {id: "fqi", label: "FQI"}],
    correctId: "eph",
    explanation: "D moves to E, O moves to P and G moves to H.",
  },
  {
    id: "machine-rate",
    prompt: "Four machines make four parts in four minutes. At the same rate, how many parts do eight identical machines make in eight minutes?",
    choices: [{id: "8", label: "8"}, {id: "12", label: "12"}, {id: "16", label: "16"}, {id: "32", label: "32"}],
    correctId: "16",
    explanation: "Each machine makes one part every four minutes. Eight machines make two parts each in eight minutes.",
  },
  {
    id: "direction",
    prompt: "You’re facing north. You make a quarter-turn right, another quarter-turn right, then a quarter-turn left. Which way are you facing?",
    choices: [{id: "north", label: "North"}, {id: "east", label: "East"}, {id: "south", label: "South"}, {id: "west", label: "West"}],
    correctId: "east",
    explanation: "The two right turns take you to east and then south. The left turn takes you back to east.",
  },
  {
    id: "matching-colours",
    prompt: "A bag has 3 red, 2 blue and 1 green counter. What’s the fewest you must pull out without looking to guarantee two of the same colour?",
    choices: [{id: "2", label: "2"}, {id: "3", label: "3"}, {id: "4", label: "4"}, {id: "5", label: "5"}],
    correctId: "4",
    explanation: "Your first three could be one of each colour. The fourth must match one of those three.",
  },
  {
    id: "hidden-key",
    prompt: "Exactly one of three boxes holds a key, and exactly one label is true. A: ‘The key is not in A.’ B: ‘The key is in A.’ C: ‘The key is not in B.’ Where is the key?",
    choices: [{id: "a", label: "Box A"}, {id: "b", label: "Box B"}, {id: "c", label: "Box C"}, {id: "unknown", label: "There’s not enough information."}],
    correctId: "b",
    explanation: "The labels on A and B contradict each other, so one of those must be true. C’s label must therefore be false: the key is in B.",
  },
];

export function scoreReasoningAnswers(answers: Readonly<Record<string, string>>, questions = reasoningQuestions) {
  return questions.reduce((score, question) => score + Number(answers[question.id] === question.correctId), 0);
}
