import type { IntelligenceLocale } from "./intelligenceRoutes.ts";

// Indices refer to the shared career question bank, not the display order.
// The same permutation drives both the translated questions and career scoring.
export const intelligenceStages = [
  { icon: "🔍", questions: [19, 35, 55, 23, 27, 31, 51, 39, 47, 43] }, // Eagle Eye
  { icon: "🔢", questions: [32, 24, 20, 16, 36, 40, 4, 28, 68, 0] }, // Number Trails
  { icon: "🧪", questions: [17, 29, 25, 21, 33, 37, 45, 41, 49, 85] }, // Symbol Lab
  { icon: "🌀", questions: [30, 18, 22, 42, 38, 34, 26, 2, 50, 14] }, // Mind Benders
  { icon: "🕵️", questions: [81, 57, 99, 77, 53, 73, 61, 65, 1, 13] }, // Mini Mysteries
  { icon: "⏱️", questions: [97, 89, 98, 86, 93, 90, 94, 8, 44, 56] }, // Everyday Maths
  { icon: "🏁", questions: [54, 66, 70, 58, 62, 74, 82, 78, 10, 71] }, // The Line-Up
  { icon: "🎲", questions: [72, 69, 80, 84, 76, 92, 88, 96, 9, 12] }, // Cards & Chance
  { icon: "🔀", questions: [59, 75, 63, 87, 67, 79, 83, 91, 95, 60] }, // Brain Shuffle
  { icon: "👑", questions: [48, 3, 52, 11, 46, 7, 64, 15, 5, 6] }, // Final Boss
] as const;

export const intelligenceStageCopy = {
  en: [
    ["Eagle Eye", "Spot the tiny detail that gives the game away."],
    ["Number Trails", "Follow the jumps. Can you find the missing number?"],
    ["Symbol Lab", "A triangle opens a door. What will the next shape do?"],
    ["Mind Benders", "Spin the shapes in your head and track where they land."],
    ["Mini Mysteries", "A missing snack. A locked door. Which clue cracks the case?"],
    ["Everyday Maths", "Catch the train, scale a recipe and make every minute count."],
    ["The Line-Up", "You pass the runner in second place. Where does that put you?"],
    ["Cards & Chance", "Flip a coin, roll the dice and spot the better odds."],
    ["Brain Shuffle", "Swap, reverse, repeat. Can you keep track of every move?"],
    ["Final Boss", "The rules change with every question. Ready for the last ten?"],
  ],
  fr: [
    ["Œil de lynx", "Repérez le petit détail qui change tout."],
    ["La piste des nombres", "Suivez la suite. Quel nombre manque à l’appel ?"],
    ["Le labo des symboles", "Un triangle ouvre une porte. Que fera la forme suivante ?"],
    ["Rotation mentale", "Faites tourner les formes dans votre tête. Où vont-elles se retrouver ?"],
    ["Mini-enquêtes", "Un fruit disparu, une porte verrouillée… Quel indice vous mettra sur la piste ?"],
    ["Les maths du quotidien", "Un train à prendre, une recette à adapter… À vous de calculer !"],
    ["Dans quel ordre ?", "Vous dépassez la personne en deuxième position. Quelle place occupez-vous ?"],
    ["Cartes et hasard", "Lancez les dés ou une pièce. Quelles sont vos chances ?"],
    ["Remue-méninges", "Échangez, inversez, recommencez. Garderez-vous le fil ?"],
    ["Le défi final", "La règle change à chaque question. Place aux dix dernières !"],
  ],
  de: [
    ["Adlerauge", "Entdeckst du das winzige Detail, das den Unterschied macht?"],
    ["Zahlenspuren", "Folge den Sprüngen. Welche Zahl fehlt?"],
    ["Symbollabor", "Ein Dreieck öffnet eine Tür. Was macht die nächste Form?"],
    ["Kopfkino", "Dreh die Formen im Kopf. Wo landen sie?"],
    ["Mini-Krimis", "Ein verschwundenes Stück Obst, eine verschlossene Tür. Welche Spur führt zur Lösung?"],
    ["Alltagsmathe", "Erwisch den Zug und rechne ein Rezept für mehr Gäste um."],
    ["Wer kommt wann?", "Du überholst die Person auf Platz zwei. Auf welchem Platz bist du jetzt?"],
    ["Karten und Zufall", "Wirf eine Münze, würfle und schätze die Chancen ein."],
    ["Alles verdreht", "Tauschen, umkehren, wiederholen. Behältst du den Überblick?"],
    ["Endgegner", "Bei jeder Frage ändern sich die Regeln. Bereit für die letzten zehn?"],
  ],
  es: [
    ["Ojo de águila", "Encuentra el pequeño detalle que lo cambia todo."],
    ["Pistas numéricas", "Sigue la secuencia. ¿Qué número falta?"],
    ["Laboratorio de símbolos", "Un triángulo abre una puerta. ¿Qué hará la siguiente figura?"],
    ["Giros mentales", "Gira las figuras en tu mente. ¿Dónde acabarán?"],
    ["Pequeños misterios", "Una fruta desaparecida y una puerta cerrada. ¿Qué pista resuelve el caso?"],
    ["Cálculos cotidianos", "Llega a tiempo al tren y adapta una receta para más personas."],
    ["¿Quién va primero?", "Adelantas a quien va en segundo lugar. ¿En qué posición quedas?"],
    ["Cartas y azar", "Lanza una moneda, tira los dados y compara las probabilidades."],
    ["Secuencias revueltas", "Cambia de lugar, invierte y repite. ¿Puedes seguir cada paso?"],
    ["Desafío final", "Las reglas cambian en cada pregunta. ¿Vamos con las últimas diez?"],
  ],
  it: [
    ["Occhio di falco", "Trova il piccolo dettaglio che cambia tutto."],
    ["Sulle tracce dei numeri", "Segui la sequenza. Quale numero manca?"],
    ["Laboratorio di simboli", "Un triangolo apre una porta. Cosa farà la prossima figura?"],
    ["Rotazioni mentali", "Ruota le figure nella tua mente. Dove finiranno?"],
    ["Piccoli misteri", "Un frutto sparito, una porta chiusa a chiave. Quale indizio risolve il caso?"],
    ["Matematica quotidiana", "Prendi il treno in tempo e adatta una ricetta per più persone."],
    ["Tutti in fila", "Superi chi è al secondo posto. In che posizione ti trovi?"],
    ["Carte e probabilità", "Lancia una moneta, tira i dadi e confronta le probabilità."],
    ["Mescola e inverti", "Scambia, inverti e ripeti. Riesci a seguire ogni passaggio?"],
    ["Sfida finale", "Le regole cambiano a ogni domanda. Ci sei per le ultime dieci?"],
  ],
  nl: [
    ["Arendsogen", "Zie jij het kleine detail dat alles verraadt?"],
    ["Getallenspoor", "Volg de sprongen. Welk getal ontbreekt?"],
    ["Symbolenlab", "Een driehoek opent een deur. Wat doet de volgende vorm?"],
    ["Draaien in je hoofd", "Draai de vormen in gedachten. Waar komen ze terecht?"],
    ["Minimysteries", "Een verdwenen stuk fruit, een deur op slot. Welke aanwijzing geeft de doorslag?"],
    ["Rekenen in de praktijk", "Haal je trein en pas een recept aan voor extra gasten."],
    ["Op een rij", "Je haalt de nummer twee in. Op welke plaats loop je nu?"],
    ["Kaarten en kansen", "Gooi met een munt of dobbelstenen. Wanneer heb je de meeste kans?"],
    ["Alles door elkaar", "Verwissel, draai om en herhaal. Kun je elke stap volgen?"],
    ["Eindbaas", "Bij elke vraag veranderen de regels. Klaar voor de laatste tien?"],
  ],
  pt: [
    ["Olhar de águia", "Encontre o pequeno detalhe que faz toda a diferença."],
    ["Pistas numéricas", "Siga a sequência. Que número falta?"],
    ["Laboratório de símbolos", "Um triângulo abre uma porta. O que fará a próxima figura?"],
    ["Rotações mentais", "Imagine uma rotação. Em que posição ficam as figuras?"],
    ["Pequenos mistérios", "Uma fruta desapareceu e uma porta está trancada. Que pista resolve o caso?"],
    ["Matemática do dia a dia", "Calcule o tempo de uma viagem e adapte uma receita para mais pessoas."],
    ["Quem vem primeiro?", "Numa corrida, ultrapassa quem está em segundo lugar. Em que posição fica?"],
    ["Cartas e sorte", "Lance uma moeda e depois os dados. Compare as probabilidades."],
    ["Sequências trocadas", "Troque, inverta e repita. Consegue acompanhar cada passo?"],
    ["Desafio final", "As regras mudam a cada pergunta. Vamos às últimas dez?"],
  ],
  ar: [
    ["عين الصقر", "هل تلاحظ التفصيل الصغير الذي يكشف الفرق؟"],
    ["مسار الأعداد", "تتبّع النمط. ما العدد الناقص؟"],
    ["مختبر الرموز", "مثلث يفتح بابًا. ماذا سيفعل الشكل التالي؟"],
    ["دوران الأشكال", "أدر الأشكال في ذهنك. أين ستستقر؟"],
    ["ألغاز بوليسية", "ثمرة اختفت وباب مغلق. أي دليل يحلّ اللغز؟"],
    ["حسابات يومية", "الحق بالقطار وعدّل مقادير وصفة لتكفي ضيوفًا أكثر."],
    ["سباق الترتيب", "تجاوزت المتسابق الذي يحتل المركز الثاني. في أي مركز أنت الآن؟"],
    ["البطاقات والاحتمالات", "ارمِ قطعة نقود وحجري نرد وقارن بين الاحتمالات."],
    ["خلط التسلسلات", "بدّل المواقع واعكس الترتيب وكرّر. هل تتابع كل خطوة؟"],
    ["التحدي الأخير", "تتغيّر القواعد مع كل سؤال. هل أنت مستعد للأسئلة العشرة الأخيرة؟"],
  ],
} as const satisfies Record<IntelligenceLocale, readonly (readonly [title: string, teaser: string])[]>;
