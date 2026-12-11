import type { IntelligenceEdition } from "./intelligenceCopy.ts";
import { intelligenceQuestionPresentation } from "./intelligenceGameCopy.ts";
import { puzzleChoices } from "./intelligenceRounds.ts";
import type { IntelligenceLocale } from "./intelligenceRoutes.ts";
import { intelligenceThirdChoices } from "./intelligenceThirdChoices.ts";

// Ten standalone questions from different topics, in the same order across all editions.
const questionIndices = [2, 5, 5, 5, 3, 7, 4, 6, 1, 0] as const;

const nextNumber = {
  en: "Which number comes next?",
  fr: "Quel nombre vient ensuite ?",
  de: "Welche Zahl kommt als Nächstes?",
  es: "¿Qué número sigue?",
  nl: "Welk getal komt hierna?",
  it: "Quale numero viene dopo?",
  ar: "ما العدد التالي؟",
  pt: "Qual é o próximo número?",
} satisfies Record<IntelligenceLocale, string>;

export function getIntelligenceQuestions(edition: IntelligenceEdition, locale: IntelligenceLocale) {
  return questionIndices.map((index, categoryIndex) => {
    const round = edition.rounds[categoryIndex];
    const puzzle = round.questions[index];
    const third = intelligenceThirdChoices[locale][categoryIndex][index];
    // Present the number sequence with an explicit question. Keep the full
    // working-memory prompt visible instead of inserting a separate study screen.
    const sequence = categoryIndex === 0 ? intelligenceQuestionPresentation(puzzle[0], 0) : null;
    const presentation: {question: string; display?: string} = sequence?.display
      ? {question: `${sequence.question}. ${nextNumber[locale]}`, display: sequence.display}
      : {question: puzzle[0]};
    return {
      category: round.category,
      prompt: presentation.display ? `${presentation.question} ${presentation.display}` : presentation.question,
      presentation,
      choices: puzzleChoices(puzzle, categoryIndex, index, third),
    };
  });
}

export type IntelligenceQuestion = ReturnType<typeof getIntelligenceQuestions>[number] & { explanation?: string };
