import type { IntelligenceLocale } from "./intelligenceRoutes.ts";

const english = {
  memorise: "Memorise this sequence",
  ready: "Ready to answer",
  correct: "Nice one!",
  wrong: "Not quite",
  streak: "{count} in a row",
  everything: "All {total} rounds complete",
  perfectRound: "Perfect round!",
  sharpRound: "That was sharp!",
  halfway: "Halfway there!",
  nextTopic: "Up next",
  flawless: "Flawless run!",
  sharp: "Sharp thinking!",
  rhythm: "You found your rhythm!",
  finished: "You went the distance!",
  bestStreak: "Best streak",
  perfectRounds: "Perfect rounds",
  bestRound: "Best round score",
  replay: "Play Again",
  breakdown: "Round Breakdown",
  record: "Personal best · {score}/{total}",
  newRecord: "New personal best!",
};

type GameCopy = Record<keyof typeof english, string>;

export const intelligenceGameCopy = {
  en: english,
  fr: {
    memorise: "Mémorisez cette suite",
    ready: "Je suis prêt à répondre",
    correct: "Bien joué !",
    wrong: "Pas tout à fait",
    streak: "{count} de suite",
    everything: "Les {total} manches sont terminées",
    perfectRound: "Manche sans faute !",
    sharpRound: "Bravo, quel résultat !",
    halfway: "Vous êtes à mi-parcours !",
    nextTopic: "À suivre",
    flawless: "Un sans-faute !",
    sharp: "Quel esprit vif !",
    rhythm: "Vous avez trouvé votre rythme !",
    finished: "Vous êtes allé jusqu’au bout !",
    bestStreak: "Meilleure série",
    perfectRounds: "Manches sans faute",
    bestRound: "Meilleure manche",
    replay: "Rejouer",
    breakdown: "Résultats par manche",
    record: "Record personnel · {score}/{total}",
    newRecord: "Nouveau record personnel !",
  },
  de: {
    memorise: "Präg dir diese Folge ein",
    ready: "Bereit für die Frage",
    correct: "Gut gemacht!",
    wrong: "Nicht ganz",
    streak: "{count} in Folge",
    everything: "Alle {total} Runden abgeschlossen",
    perfectRound: "Fehlerfreie Runde!",
    sharpRound: "Starke Runde!",
    halfway: "Halbzeit!",
    nextTopic: "Als Nächstes",
    flawless: "Alles richtig!",
    sharp: "Richtig stark!",
    rhythm: "Du hast deinen Rhythmus gefunden!",
    finished: "Du hast bis zum Schluss durchgehalten!",
    bestStreak: "Längste Serie",
    perfectRounds: "Fehlerfreie Runden",
    bestRound: "Beste Runde",
    replay: "Noch einmal spielen",
    breakdown: "Alle Rundenergebnisse",
    record: "Persönliche Bestleistung · {score}/{total}",
    newRecord: "Neue persönliche Bestleistung!",
  },
  es: {
    memorise: "Memoriza esta secuencia",
    ready: "Ya puedo responder",
    correct: "¡Bien hecho!",
    wrong: "No del todo",
    streak: "{count} seguidas",
    everything: "Completaste las {total} rondas",
    perfectRound: "¡Ronda perfecta!",
    sharpRound: "¡Una gran ronda!",
    halfway: "¡Ya estás a mitad de camino!",
    nextTopic: "A continuación",
    flawless: "¡Sin un solo error!",
    sharp: "¡Excelente resultado!",
    rhythm: "¡Encontraste tu ritmo!",
    finished: "¡Llegaste hasta el final!",
    bestStreak: "Mejor racha",
    perfectRounds: "Rondas perfectas",
    bestRound: "Mejor ronda",
    replay: "Volver a jugar",
    breakdown: "Resultados por ronda",
    record: "Récord personal · {score}/{total}",
    newRecord: "¡Nuevo récord personal!",
  },
} satisfies Record<IntelligenceLocale, GameCopy>;

export function intelligenceQuestionPresentation(prompt: string, round: number) {
  if (round === 0) {
    const pattern = prompt.match(/^(.*?)[\s:]+((?:\d+,\s*)+\d+\s*,?\s*…)$/u);
    if (pattern) return {question: pattern[1], display: pattern[2]};
  }
  if (round === 9) {
    const memory = prompt.match(/^.*?((?:\d–){2,}\d)\.\s+(.+)$/u);
    if (memory) return {question: memory[2], study: memory[1]};
  }
  return {question: prompt};
}
