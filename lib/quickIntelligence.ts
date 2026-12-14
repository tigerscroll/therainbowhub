import { englishIntelligenceCopy } from "./intelligenceCopy.ts";
import { puzzleChoices } from "./intelligenceRounds.ts";
import type { IntelligenceQuestion } from "./intelligenceShortQuiz.ts";
import { intelligenceStageCopy } from "./intelligenceStages.ts";

export const quickIntelligenceCopy = {
  ...englishIntelligenceCopy,
  adNote: "Watch a short ad to unlock your results.",
};

// One puzzle per topic, in progress-header order. Keep the choices stable on reload.
const puzzles = [
  {
    question: "Which code matches this one exactly?",
    display: "K7M-42P",
    answer: "K7M-42P", alternatives: ["K7M-24P", "K7N-42P"],
    explanation: "Check the third character and the order of the digits after the dash. Only K7M-42P matches both.",
  },
  {
    question: "The gaps grow by the same amount each time. What comes next?",
    display: "2, 5, 10, 17, 26, …",
    answer: "37", alternatives: ["35", "39"],
    explanation: "The jumps are 3, 5, 7 and 9. The next jump is 11, so 26 becomes 37.",
  },
  {
    question: "Each shape always has the same value. What is the triangle worth?",
    display: "● + ● = 14;  ● + ▲ = 19",
    answer: "12", alternatives: ["5", "7"],
    explanation: "Two circles make 14, so one is worth 7. That leaves 19 minus 7, or 12, for the triangle.",
  },
  {
    question: "A dot is in the top left corner of a square card. You turn the card clockwise a quarter turn twice. Where is the dot?",
    answer: "Bottom right", alternatives: ["Top right", "Bottom left"],
    explanation: "The first turn moves the dot to the top right. The second moves it to the bottom right.",
  },
  {
    question: "Only one person took the key. Ana says “Ben took it.” Ben says “I didn’t.” Cy says “Ana didn’t.” Only one statement is true. Who took it?",
    answer: "Ana", alternatives: ["Ben", "Cy"],
    explanation: "Ana and Ben contradict each other, so one of them must be telling the truth. Cy must be wrong, which means Ana took the key.",
  },
  {
    question: "A clock takes 6 seconds to strike 4 times. At the same steady pace, how long does it take to strike 7 times?",
    answer: "12 seconds", alternatives: ["10.5 seconds", "14 seconds"],
    explanation: "Four strikes have three gaps, each lasting 2 seconds. Seven strikes have six gaps, so they take 12 seconds.",
  },
  {
    question: "In a race with no ties, Mia finishes ahead of Sol but behind Kai. Jo finishes behind Sol. Who finishes third?",
    answer: "Sol", alternatives: ["Mia", "Jo"],
    explanation: "From first to last, the order is Kai, Mia, Sol, Jo. Sol is third.",
  },
  {
    question: "You toss two fair coins independently. Which outcome is most likely?",
    answer: "One head and one tail", alternatives: ["Two heads", "Two tails"],
    explanation: "The four equally likely outcomes are HH, HT, TH and TT. Two give you one of each, but only one gives you two heads or two tails.",
  },
  {
    question: "Three cups are in a row. A coin starts under the middle cup. Swap the middle and right cups, then the left and middle cups. Where is the coin?",
    answer: "On the right", alternatives: ["On the left", "In the middle"],
    explanation: "The first swap moves the coin to the right. The second swap leaves the right cup untouched.",
  },
  {
    question: "A farm has 12 animals, all chickens or goats. You count 32 legs. How many goats are there?",
    answer: "4", alternatives: ["6", "8"],
    explanation: "Twelve chickens would have 24 legs. Each goat adds two extra legs, so the eight extra legs mean four goats.",
  },
];

export const quickIntelligenceQuestions = puzzles.map(({question, display, answer, alternatives, explanation}, index) => ({
  category: intelligenceStageCopy.en[index][0],
  prompt: display ? `${question} ${display}` : question,
  presentation: {question, display},
  choices: puzzleChoices([question, answer, alternatives[0]], 0, [1, 5, 0, 4, 3, 2, 5, 1, 3, 4][index], alternatives[1]),
  explanation,
} satisfies IntelligenceQuestion));
