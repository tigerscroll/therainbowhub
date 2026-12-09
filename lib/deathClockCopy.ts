import type { DeathClockLocale } from "./deathClockRoutes.ts";
import { clockProfiles, clockRhythms, deathClockQuestions, deathClockTest, type ClockRhythm } from "./deathClockTest.ts";

type QuestionRow = readonly [prompt: string, spontaneous: string, flexible: string, structured: string];
type EditionCopy = {
  title: string;
  subtitle: string;
  description: string;
  calculating: string;
  phases: readonly [string, string, string];
  nudge: string;
  ready: string;
  readyNote: string;
  ageLabel: string;
  age: (age: string) => string;
  answers: string;
  disclaimer: string;
  guide: {title: string; howHeading: string; how: string; resultHeading: string; result: string};
  profiles: Record<ClockRhythm, readonly [name: string, detail: string]>;
};
type LocalizedEdition = EditionCopy & {
  questions: readonly [QuestionRow, QuestionRow, QuestionRow, QuestionRow, QuestionRow, QuestionRow, QuestionRow, QuestionRow, QuestionRow, QuestionRow];
};

const english: EditionCopy = {
  title: deathClockTest.title,
  subtitle: deathClockTest.subtitle,
  description: deathClockTest.description,
  calculating: "Calculating years left…",
  phases: ["Winding up the clock…", "Counting your snoozes, routines and curveballs…", "Giving the hourglass one last shake…"],
  nudge: "Tap the hourglass for a spark",
  ready: "Your Clock Is Ready",
  readyNote: "Your age estimate and clock profile are ready.",
  ageLabel: "For-fun age estimate",
  age: age => `${age} years old`,
  answers: "Your Answers",
  disclaimer: deathClockTest.disclaimer,
  guide: {
    title: "About the Death Clock Test", howHeading: "How to play",
    how: "Tap Start Test and pick the answer that sounds most like you. There are ten questions, from how you react to an early alarm to what you’d do with an extra hour. There’s no timer and no right or wrong answer.",
    resultHeading: "What your result means",
    result: "Your clock profile reflects how much you rely on routines, adapt as you go, or prefer to decide in the moment. You’ll see an age assigned to that profile for fun and can review all ten of your answers.",
  },
  profiles: {
    spontaneous: [clockProfiles.spontaneous.name, clockProfiles.spontaneous.detail],
    flexible: [clockProfiles.flexible.name, clockProfiles.flexible.detail],
    structured: [clockProfiles.structured.name, clockProfiles.structured.detail],
  },
};

// Every question row uses the same rhythm order as the English question bank.
const localized = {
  pt: {
    title: "Teste do Relógio da Morte", subtitle: "Quanto tempo de vida ainda resta?",
    description: "Dez perguntas rápidas sobre hábitos do dia a dia, com um perfil e uma idade simbólica. É um jogo, não uma previsão de quanto tempo resta.",
    calculating: "Cálculo dos anos restantes…",
    phases: ["Hora de dar corda ao relógio…", "De olho nos hábitos e nos imprevistos…", "Só mais uma volta na ampulheta…"],
    nudge: "Toque na ampulheta para ver uma faísca",
    ready: "O resultado está pronto", readyNote: "Já pode ver a idade simbólica e o perfil.",
    ageLabel: "Idade simbólica", age: age => `${age} anos`, answers: "As suas respostas",
    disclaimer: "Este teste não prevê quanto tempo uma pessoa vai viver.",
    guide: {
      title: "Sobre o Teste do Relógio da Morte", howHeading: "Como jogar",
      how: "Selecione “Começar o teste” e escolha a opção que melhor descreve o que faria. São dez perguntas sobre situações do dia a dia. Não há limite de tempo nem respostas certas ou erradas.",
      resultHeading: "O que significa o resultado",
      result: "O perfil mostra a tendência para seguir rotinas, adaptar os planos ou decidir no momento. A idade associada ao perfil faz parte do jogo. No final, pode rever as dez respostas.",
    },
    profiles: {
      spontaneous: ["O Relógio Espontâneo", "Gosta de decidir no momento e deixar espaço para surpresas. As respostas mostram quando prefere improvisar e quando prefere ter um plano."],
      flexible: ["O Relógio Flexível", "Um pouco de rotina, um pouco de improviso. Gosta de ter um plano, desde que possa mudá-lo se aparecer algo melhor."],
      structured: ["O Relógio Constante", "Tende a criar pequenas rotinas em torno do que é importante. As respostas mostram em que momentos esses hábitos fazem mais diferença."],
    },
    questions: [
      ["O despertador toca. Qual é o primeiro passo?", "Começo a negociar mais uns minutos de sono", "Adio o alarme uma vez e depois saio da cama", "Costumo sair da cama por volta da mesma hora"],
      ["O mau tempo estraga o plano de fazer exercício. Qual é a alternativa?", "Desta vez, o tempo ganha", "Talvez escolha outra atividade no dia", "Tenho uma opção de que gosto num local coberto"],
      ["Chega a hora do almoço e ainda há muito para fazer. Qual é o plano?", "Espero até ter fome suficiente para aceitar qualquer coisa", "Vejo qual é a opção mais prática", "Já tenho uma opção simples em mente"],
      ["Chega uma mensagem que pode soar seca ou apenas breve. Qual é a primeira reação?", "Já imagino toda uma história por trás", "Penso um pouco no assunto", "Espero ter mais contexto antes de tirar conclusões"],
      ["Quando usa o telefone para ver uma coisa, com que frequência fica só nisso?", "Raramente. Sempre aparece alguma distração", "Na maioria das vezes, a menos que apareça algo interessante", "Frequentemente. Deixo o telefone de lado assim que termino"],
      ["Alguém de quem gosta vem à mente de repente. O que faz a seguir?", "Penso em enviar uma mensagem e depois esqueço", "Envio uma mensagem se for um bom momento", "Envio uma mensagem breve enquanto ainda me lembro"],
      ["Uma semana intensa finalmente acaba. O que costuma fazer primeiro?", "Encho o dia seguinte com tudo o que deixei para depois", "Vejo quanta energia tenho de manhã", "Deixo algum tempo livre para recuperar"],
      ["Alguém faz um comentário inesperado sobre algo que fez. Qual é a primeira reação?", "Dá-me logo vontade de me defender", "Penso nisso quando tiver um momento", "Peço um exemplo para perceber melhor"],
      ["Ao chegar a casa, onde ficam as chaves ou outros objetos que usa todos os dias?", "Em qualquer lugar que esteja livre", "Num dos lugares onde costumo deixar essas coisas", "Num lugar certo, onde as encontro sem pensar"],
      ["Se amanhã tivesse uma hora a mais, para que serviria?", "Para as mesmas tarefas que já ocupam o resto do dia", "Para pôr algo em dia e fazer alguma coisa agradável", "Para algo que realmente valha o meu tempo"],
    ],
  },
  es: {
    title: "Test del Reloj de la Muerte", subtitle: "¿Cuánto tiempo de vida te queda?",
    description: "Diez preguntas rápidas sobre tus hábitos, con un perfil y una edad simbólica. Es un juego, no una predicción de vida.",
    calculating: "Calculando los años que te quedan…",
    phases: ["Dando cuerda al reloj…", "Repasando tus hábitos y tus imprevistos…", "Dando una última vuelta al reloj de arena…"],
    nudge: "Toca el reloj de arena para ver una chispa",
    ready: "Tu resultado está listo", readyNote: "Ya puedes ver tu edad simbólica y tu perfil.",
    ageLabel: "Edad estimada por diversión", age: age => `${age} años`, answers: "Tus respuestas",
    disclaimer: "Este test no puede predecir cuánto tiempo vivirás.",
    guide: {
      title: "Sobre el Test del Reloj de la Muerte", howHeading: "Cómo jugar",
      how: "Selecciona «Empezar la prueba» y elige la respuesta que más se parezca a lo que harías. Son diez preguntas sobre situaciones cotidianas. No hay límite de tiempo ni respuestas correctas o incorrectas.",
      resultHeading: "Qué significa tu resultado",
      result: "Tu perfil refleja si prefieres seguir rutinas, adaptar tus planes o decidir en el momento. La edad que aparece es parte del juego. Al final puedes revisar las diez respuestas.",
    },
    profiles: {
      spontaneous: ["El Reloj Espontáneo", "Te gusta decidir sobre la marcha y dejar espacio para las sorpresas. Tus respuestas muestran cuándo improvisas y cuándo prefieres tener un plan."],
      flexible: ["El Reloj Flexible", "Un poco de rutina y un poco de improvisación. Te gusta tener un plan que puedas cambiar si surge algo distinto."],
      structured: ["El Reloj Constante", "Sueles organizar pequeñas rutinas en torno a lo que te importa. Tus respuestas muestran en qué momentos se notan más."],
    },
    questions: [
      ["Suena la alarma. ¿Cómo empieza la escena?", "Empiezo a negociar unos minutos más de sueño", "Pospongo la alarma una vez y me levanto", "Me levanto más o menos a la misma hora"],
      ["El mal tiempo arruina tu plan de hacer ejercicio. ¿Qué alternativa tienes?", "Esta vez gana el clima", "Tal vez elija otra actividad ese día", "Tengo una opción bajo techo que me gusta"],
      ["Llega la hora de comer y tienes mucho que hacer. ¿Cuál es tu plan?", "Espero hasta tener tanta hambre que me sirva cualquier cosa", "Busco lo que sea fácil de conseguir", "Ya tengo en mente una comida sencilla"],
      ["Recibes un mensaje que podría sonar molesto o simplemente ser breve. ¿Qué piensas?", "Me invento toda una historia detrás", "Me quedo pensando un rato", "Espero a tener más contexto antes de decidir"],
      ["Abres el teléfono para mirar una cosa. ¿Con qué frecuencia miras solo eso?", "Casi nunca. Siempre aparece una distracción", "Normalmente, salvo que salga algo interesante", "A menudo. Lo cierro en cuanto termino"],
      ["De repente te acuerdas de una amistad. ¿Qué haces?", "Pienso en escribirle y luego se me olvida", "Le escribo si es un buen momento", "Le mando un saludo mientras lo tengo presente"],
      ["Por fin termina una semana agotadora. ¿Qué haces primero?", "Lleno el día siguiente con todo lo que dejé pendiente", "Veo cuánta energía tengo al despertar", "Dejo algo de tiempo libre para recuperarme"],
      ["Alguien te hace un comentario que no esperabas sobre algo que hiciste. ¿Qué haces primero?", "Enseguida me pongo a la defensiva", "Lo pienso cuando tengo un momento", "Pido un ejemplo para entenderlo mejor"],
      ["Al llegar a casa, ¿dónde dejas las llaves u otros objetos de uso diario?", "Donde me encuentre en ese momento", "En uno de varios lugares habituales", "En un lugar fijo, sin tener que pensarlo"],
      ["Si mañana tuvieras una hora más, ¿en qué la usarías?", "En las mismas tareas que ya ocupan el resto del día", "Para poner algo al día y hacer algo agradable", "En algo a lo que de verdad me gustaría dedicar tiempo"],
    ],
  },
  fr: {
    title: "Le Test de l’Horloge de la Mort", subtitle: "Combien de temps vous reste-t-il à vivre ?",
    description: "Dix questions rapides sur vos habitudes, avec un profil et un âge symbolique. Un jeu, pas une prévision de votre durée de vie.",
    calculating: "Calcul des années restantes…",
    phases: ["On remonte l’horloge…", "On repasse vos habitudes et vos imprévus…", "Un dernier tour de sablier…"],
    nudge: "Touchez le sablier pour faire jaillir une étincelle",
    ready: "Votre résultat est prêt", readyNote: "Votre âge symbolique et votre profil sont prêts à être révélés.",
    ageLabel: "Âge estimé pour le jeu", age: age => `${age} ans`, answers: "Vos réponses",
    disclaimer: "Ce test ne peut pas prédire votre durée de vie.",
    guide: {
      title: "À propos du Test de l’Horloge de la Mort", howHeading: "Comment jouer",
      how: "Sélectionnez « Commencer le test », puis choisissez la réponse qui vous ressemble le plus. Les dix questions portent sur des situations du quotidien. Il n’y a ni limite de temps ni bonne ou mauvaise réponse.",
      resultHeading: "Ce que signifie votre résultat",
      result: "Votre profil reflète votre tendance à suivre des routines, à vous adapter ou à décider sur le moment. L’âge associé au profil fait partie du jeu. Vous pouvez ensuite revoir vos dix réponses.",
    },
    profiles: {
      spontaneous: ["L’Horloge Spontanée", "Vous aimez décider sur le moment et laisser de la place aux surprises. Vos réponses montrent quand vous improvisez et quand vous préférez avoir un plan."],
      flexible: ["L’Horloge Souple", "Un peu de routine, un peu d’improvisation. Vous aimez avoir un plan que vous pouvez modifier quand la situation change."],
      structured: ["L’Horloge Régulière", "Vous créez de petites routines autour de ce qui compte pour vous. Vos réponses montrent à quels moments elles se remarquent le plus."],
    },
    questions: [
      ["Votre réveil sonne. Comment commence la scène ?", "Je négocie quelques minutes de sommeil en plus", "Je repousse la sonnerie une fois, puis je me lève", "Je me lève à peu près à la même heure"],
      ["Le mauvais temps bouscule votre projet de faire de l’exercice. Quel est votre plan de secours ?", "La météo gagne cette fois", "Je choisirai peut-être autre chose le jour même", "J’ai une activité en intérieur qui me plaît"],
      ["L’heure du repas arrive alors que vous êtes en plein travail. Quel est le plan ?", "J’attends d’avoir assez faim pour accepter n’importe quoi", "Je regarde ce qui est facile à trouver", "J’ai déjà un repas simple en tête"],
      ["Vous recevez un message qui peut sembler agacé ou simplement bref. Qu’en pensez-vous ?", "Je m’imagine toute une histoire derrière", "J’y réfléchis un moment", "J’attends d’avoir plus de contexte avant de conclure"],
      ["Vous prenez votre téléphone pour vérifier une seule chose. Est-ce que ça s’arrête là ?", "Rarement. Une distraction finit toujours par me trouver", "En général, sauf si quelque chose d’intéressant apparaît", "Souvent. Je le range dès que j’ai terminé"],
      ["Une personne proche vous vient à l’esprit sans raison. Que faites-vous ?", "Je pense à lui écrire, puis j’oublie", "J’envoie un message si le moment s’y prête", "Je lui fais un petit coucou pendant que j’y pense"],
      ["Une semaine chargée se termine enfin. Que faites-vous en premier ?", "Je remplis le lendemain de tout ce que j’ai repoussé", "Je vois combien d’énergie j’ai au réveil", "Je garde un moment libre pour souffler"],
      ["Quelqu’un vous fait une remarque inattendue sur ce que vous avez fait. Quelle est votre première réaction ?", "Je me mets tout de suite sur la défensive", "J’y réfléchis une fois que j’ai un moment", "Je demande un exemple pour mieux comprendre"],
      ["En rentrant, où posez-vous vos clés ou les objets que vous utilisez tous les jours ?", "Là où je trouve une place", "À l’un de quelques endroits habituels", "Toujours au même endroit, sans même y penser"],
      ["Si vous aviez une heure de plus demain, à quoi servirait-elle ?", "Aux mêmes tâches qui prennent déjà tout le reste de la journée", "À rattraper quelque chose et à faire quelque chose d’agréable", "À faire quelque chose qui mérite vraiment mon temps"],
    ],
  },
  de: {
    title: "Der Todesuhr-Test", subtitle: "Wie lange hast du noch zu leben?",
    description: "Zehn schnelle Fragen zu deinen Alltagsgewohnheiten, mit einem Profil und einem spielerischen Alter. Keine Vorhersage deiner Lebensdauer.",
    calculating: "Verbleibende Jahre werden berechnet …",
    phases: ["Die Uhr wird aufgezogen …", "Deine Gewohnheiten und kleinen Überraschungen kommen auf den Prüfstand …", "Die Sanduhr dreht sich ein letztes Mal …"],
    nudge: "Tippe auf die Sanduhr, um einen Funken zu sehen",
    ready: "Dein Ergebnis ist fertig", readyNote: "Dein spielerisches Alter und dein Profil stehen fest.",
    ageLabel: "Geschätztes Alter im Spiel", age: age => `${age} Jahre alt`, answers: "Deine Antworten",
    disclaimer: "Dieser Test kann deine Lebensdauer nicht vorhersagen.",
    guide: {
      title: "Über den Todesuhr-Test", howHeading: "So geht’s",
      how: "Wähle „Test starten“ und dann die Antwort, die am besten zu dir passt. Die zehn Fragen drehen sich um Alltagssituationen. Es gibt kein Zeitlimit und keine richtigen oder falschen Antworten.",
      resultHeading: "Was dein Ergebnis bedeutet",
      result: "Dein Profil zeigt, ob du eher Routinen folgst, dich anpasst oder spontan entscheidest. Das Alter gehört zum Spiel. Anschließend kannst du dir alle zehn Antworten ansehen.",
    },
    profiles: {
      spontaneous: ["Die Spontane Uhr", "Du entscheidest gern aus dem Moment heraus und lässt Platz für Überraschungen. Deine Antworten zeigen, wann du improvisierst und wann du lieber einen Plan hast."],
      flexible: ["Die Flexible Uhr", "Ein bisschen Routine, ein bisschen Improvisation. Du magst Pläne, die sich ändern lassen, wenn etwas dazwischenkommt."],
      structured: ["Die Verlässliche Uhr", "Für Dinge, die dir wichtig sind, findest du kleine Routinen. In deinen Antworten fällt auf, in welchen Situationen sie besonders zum Tragen kommen."],
    },
    questions: [
      ["Dein Wecker klingelt. Wie beginnt die Szene?", "Ich handle ein paar Minuten Schlaf mehr aus", "Einmal auf die Schlummertaste, dann stehe ich auf", "Ich stehe ungefähr zur gleichen Zeit auf"],
      ["Schlechtes Wetter macht deinen Bewegungsplan zunichte. Was ist dein Plan B?", "Diesmal gewinnt das Wetter", "Vielleicht suche ich mir an dem Tag etwas anderes aus", "Ich habe eine Ausweichmöglichkeit drinnen, auf die ich Lust habe"],
      ["Die Mittagspause steht an, aber du hast viel zu tun. Was machst du?", "Ich warte, bis ich so hungrig bin, dass mir alles recht ist", "Ich schaue, was schnell zu bekommen ist", "Ich habe schon eine einfache Idee fürs Mittagessen"],
      ["Eine Nachricht klingt vielleicht genervt oder ist einfach nur knapp. Was denkst du?", "In meinem Kopf entsteht sofort eine ganze Vorgeschichte", "Ich mache mir eine Weile Gedanken darüber", "Ich warte ab, bis ich mehr über die Situation weiß"],
      ["Du nimmst dein Handy, um eine Sache nachzuschauen. Wie oft bleibt es dabei?", "Selten. Irgendetwas lenkt mich immer ab", "Meistens, solange nichts Interessantes auftaucht", "Oft. Wenn ich fertig bin, lege ich es weg"],
      ["Eine befreundete Person geht dir plötzlich durch den Kopf. Was machst du?", "Ich denke ans Schreiben und vergesse es dann", "Ich schreibe, wenn es gerade passt", "Ich schicke gleich einen kurzen Gruß"],
      ["Eine anstrengende Woche ist endlich vorbei. Was machst du zuerst?", "Ich packe alles Aufgeschobene in den nächsten Tag", "Ich schaue morgens, wie viel Energie ich habe", "Ich halte mir etwas Zeit zum Abschalten frei"],
      ["Jemand gibt dir eine unerwartete Rückmeldung. Was machst du zuerst?", "Ich gehe sofort in die Verteidigung", "Ich denke darüber nach, wenn ich einen Moment Zeit habe", "Ich bitte um ein Beispiel, damit ich es besser verstehe"],
      ["Wo landen deine Schlüssel oder andere Alltagsdinge, wenn du nach Hause kommst?", "Irgendwo, wo gerade Platz ist", "An einem von ein paar üblichen Orten", "An einem festen Platz, ohne lange nachzudenken"],
      ["Wenn du morgen eine Stunde mehr hättest, wofür würdest du sie nutzen?", "Für dieselben Aufgaben, die schon den restlichen Tag füllen", "Um etwas nachzuholen und mir etwas Schönes zu gönnen", "Für etwas, wofür ich mir wirklich gern Zeit nehme"],
    ],
  },
  it: {
    title: "Il Test dell’Orologio della Morte", subtitle: "Quanto tempo ti resta da vivere?",
    description: "Dieci domande rapide sulle tue abitudini, con un profilo e un’età simbolica. Un gioco, non una previsione della durata della vita.",
    calculating: "Calcolo degli anni rimanenti…",
    phases: ["Stiamo dando la carica all’orologio…", "Passiamo in rassegna abitudini e imprevisti…", "Un ultimo giro di clessidra…"],
    nudge: "Tocca la clessidra per vedere una scintilla",
    ready: "Il tuo risultato è pronto", readyNote: "Ora puoi scoprire la tua età simbolica e il tuo profilo.",
    ageLabel: "Età stimata per gioco", age: age => `${age} anni`, answers: "Le tue risposte",
    disclaimer: "Questo test non può prevedere quanto vivrai.",
    guide: {
      title: "Sul Test dell’Orologio della Morte", howHeading: "Come si gioca",
      how: "Seleziona «Inizia il test» e scegli la risposta che ti rappresenta di più. Le dieci domande riguardano situazioni quotidiane. Non c’è un limite di tempo e non ci sono risposte giuste o sbagliate.",
      resultHeading: "Cosa significa il tuo risultato",
      result: "Il profilo riflette quanto ti affidi alle abitudini, ti adatti lungo il percorso o decidi sul momento. L’età associata al profilo fa parte del gioco. Alla fine puoi rivedere tutte e dieci le risposte.",
    },
    profiles: {
      spontaneous: ["L’Orologio Spontaneo", "Ti piace decidere sul momento e lasciare spazio alle sorprese. Le tue risposte mostrano quando improvvisi e quando preferisci avere un piano."],
      flexible: ["L’Orologio Flessibile", "Un po’ di routine, un po’ d’improvvisazione. Ti piace avere un piano che puoi cambiare in base a quello che succede."],
      structured: ["L’Orologio Regolare", "Tendi a creare piccole routine intorno a quello che conta per te. Le tue risposte mostrano dove si notano di più."],
    },
    questions: [
      ["Suona la sveglia. Come inizia la scena?", "Comincio a contrattare per qualche minuto di sonno in più", "Rimando la sveglia una volta e poi mi alzo", "Mi alzo più o meno sempre alla stessa ora"],
      ["Il maltempo manda all’aria il tuo programma di fare movimento. Qual è il piano B?", "Stavolta vince il tempo", "Forse sceglierò un’altra attività sul momento", "Ho già un’alternativa al coperto che mi piace"],
      ["È già ora di pranzo, ma hai ancora molto da fare. Qual è il piano?", "Aspetto finché ho abbastanza fame da mangiare qualunque cosa", "Guardo cosa riesco a trovare senza complicazioni", "Ho già in mente un pranzo semplice"],
      ["Ricevi un messaggio che potrebbe essere seccato o semplicemente breve. Che cosa pensi?", "Mi invento subito tutta una storia dietro", "Ci rimugino per un po’", "Aspetto di avere più contesto prima di trarre conclusioni"],
      ["Prendi il telefono per controllare una cosa. Quanto spesso ti fermi lì?", "Raramente. Trovo sempre qualcosa che mi distrae", "Di solito, a meno che non spunti qualcosa di interessante", "Spesso. Metto via il telefono appena finisco"],
      ["Ti viene in mente all’improvviso una persona amica. Che cosa fai?", "Penso di scriverle, poi mi dimentico", "Mando un messaggio se è il momento giusto", "Mando subito un saluto, finché ci penso"],
      ["Una settimana intensa è finalmente finita. Che cosa fai per prima cosa?", "Riempio il giorno dopo con tutto quello che ho rimandato", "Vedo quanta energia ho al risveglio", "Mi lascio un po’ di tempo per staccare"],
      ["Qualcuno ti dà un riscontro che non ti aspettavi. Qual è la tua prima reazione?", "Mi metto subito sulla difensiva", "Ci penso quando ho un momento", "Chiedo un esempio per capire meglio"],
      ["Quando rientri, dove lasci le chiavi o gli oggetti che usi tutti i giorni?", "Dove trovo un po’ di spazio", "In uno dei soliti posti", "Sempre nello stesso posto, senza pensarci"],
      ["Se domani avessi un’ora in più, come la useresti?", "Per le stesse cose che occupano già il resto della giornata", "Per recuperare qualcosa e fare anche qualcosa di piacevole", "Per fare qualcosa a cui tengo davvero"],
    ],
  },
  nl: {
    title: "De Doodskloktest", subtitle: "Hoe lang heb je nog te leven?",
    description: "Tien korte vragen over je dagelijkse gewoonten, met een profiel en een speelse leeftijd. Geen voorspelling van je levensduur.",
    calculating: "Resterende jaren berekenen…",
    phases: ["De klok opwinden…", "Je gewoonten en onverwachte wendingen nalopen…", "De zandloper nog één keer omdraaien…"],
    nudge: "Tik op de zandloper voor een vonkje",
    ready: "Je resultaat is klaar", readyNote: "Je kunt nu je speelse leeftijd en profiel bekijken.",
    ageLabel: "Geschatte leeftijd voor de lol", age: age => `${age} jaar oud`, answers: "Jouw antwoorden",
    disclaimer: "Deze test kan niet voorspellen hoelang je zult leven.",
    guide: {
      title: "Over de Doodskloktest", howHeading: "Hoe speel je?",
      how: "Kies ‘Start de test’ en selecteer het antwoord dat het beste bij je past. De tien vragen gaan over alledaagse situaties. Er is geen tijdslimiet en er zijn geen goede of foute antwoorden.",
      resultHeading: "Wat je resultaat betekent",
      result: "Je profiel laat zien of je graag routines volgt, je onderweg aanpast of spontaan beslist. De leeftijd die bij je profiel staat, hoort bij het spel. Na afloop kun je alle tien de antwoorden bekijken.",
    },
    profiles: {
      spontaneous: ["De Spontane Klok", "Je beslist graag op het moment zelf en houdt ruimte voor verrassingen. Je antwoorden laten zien wanneer je improviseert en wanneer je liever een plan hebt."],
      flexible: ["De Flexibele Klok", "Een beetje routine en een beetje improvisatie. Je hebt graag een plan, zolang je het nog kunt aanpassen als er iets verandert."],
      structured: ["De Stabiele Klok", "Je bouwt graag kleine routines rond wat je belangrijk vindt. Je antwoorden laten zien op welke momenten die het duidelijkst naar voren komen."],
    },
    questions: [
      ["Je wekker gaat af. Hoe begint de scène?", "Ik onderhandel over een paar minuten extra slaap", "Ik druk één keer op snooze en sta dan op", "Ik sta ongeveer op dezelfde tijd op"],
      ["Slecht weer gooit je plan om te bewegen in de war. Wat is je alternatief?", "Het weer wint deze keer", "Misschien bedenk ik op de dag zelf iets anders", "Ik heb een alternatief voor binnen dat ik echt leuk vind"],
      ["Het is ineens lunchtijd en je bent nog volop bezig. Wat is je plan?", "Ik wacht tot ik zo’n honger heb dat alles goed is", "Ik kijk wat ik makkelijk kan regelen", "Ik heb al iets eenvoudigs in gedachten"],
      ["Je krijgt een bericht dat geïrriteerd kan klinken, maar misschien gewoon kort is. Wat denk je?", "Ik verzin er meteen een heel verhaal bij", "Ik denk er nog even over na", "Ik wacht op meer context voor ik conclusies trek"],
      ["Je pakt je telefoon om één ding te bekijken. Hoe vaak blijft het bij dat ene ding?", "Zelden. Er duikt altijd wel iets anders op", "Meestal, tenzij ik iets interessants tegenkom", "Vaak. Ik leg de telefoon weg zodra ik klaar ben"],
      ["Je denkt ineens aan een vriend. Wat doe je daarna?", "Ik denk eraan om te schrijven en vergeet het daarna", "Ik stuur iets als het moment goed uitkomt", "Ik stuur meteen een berichtje, nu ik eraan denk"],
      ["Een drukke week is eindelijk voorbij. Wat doe je als eerste?", "Ik vul de volgende dag met alles wat ik had uitgesteld", "Ik kijk hoeveel energie ik heb als ik wakker word", "Ik houd wat tijd vrij om bij te komen"],
      ["Iemand geeft je feedback die je niet zag aankomen. Wat is je eerste reactie?", "Ik schiet meteen in de verdediging", "Ik denk erover na zodra ik even tijd heb", "Ik vraag om een voorbeeld zodat ik begrijp wat de ander bedoelt"],
      ["Waar laat je je sleutels of andere spullen voor dagelijks gebruik als je thuiskomt?", "Waar toevallig plek is", "Op een van mijn gebruikelijke plekken", "Op een vaste plek, zonder erover na te denken"],
      ["Als morgen een uur langer zou duren, waar zou je dat uur voor gebruiken?", "Voor dezelfde taken die de rest van de dag al opslokken", "Om wat in te halen én iets leuks te doen", "Voor iets waar ik echt tijd voor wil maken"],
    ],
  },
  ar: {
    title: "اختبار ساعة الموت", subtitle: "كم بقي لك من العمر؟",
    description: "عشرة أسئلة سريعة عن عاداتك اليومية، مع نمط شخصي وعمر رمزي. هذه لعبة وليست توقعًا لمدة حياتك.",
    calculating: "جارٍ حساب السنوات المتبقية…",
    phases: ["نهيئ الساعة…", "نراجع عاداتك وطريقتك في التعامل مع المفاجآت…", "نقلب الساعة الرملية للمرة الأخيرة…"],
    nudge: "اضغط على الساعة الرملية لترى شرارة",
    ready: "نتيجتك جاهزة", readyNote: "يمكنك الآن معرفة عمرك الرمزي ونمطك الشخصي.",
    ageLabel: "عمر تقديري للتسلية", age: age => `${age} عامًا`, answers: "إجاباتك",
    disclaimer: "لا يمكن لهذا الاختبار التنبؤ بالمدة التي ستعيشها.",
    guide: {
      title: "عن اختبار ساعة الموت", howHeading: "طريقة اللعب",
      how: "اختر «ابدأ الاختبار»، ثم اختر الإجابة الأقرب إلى تصرفك. الأسئلة العشرة تدور حول مواقف يومية. لا يوجد وقت محدد ولا إجابات صحيحة أو خاطئة.",
      resultHeading: "ماذا تعني نتيجتك؟",
      result: "يعكس نمطك مدى اعتمادك على العادات وقدرتك على تغيير خططك أو اتخاذ القرار في لحظته. العمر المذكور جزء من اللعبة، ويمكنك مراجعة إجاباتك العشر بعد الانتهاء.",
    },
    profiles: {
      spontaneous: ["الساعة العفوية", "تميل إلى اتخاذ القرار في لحظته وترك مجال للمفاجآت. تُظهر إجاباتك متى ترتجل ومتى تفضّل أن تكون لديك خطة."],
      flexible: ["الساعة المرنة", "مزيج من العادات والارتجال. تحب أن تكون لديك خطة يمكنك تغييرها عندما تطرأ ظروف جديدة."],
      structured: ["الساعة المنتظمة", "تميل إلى وضع عادات بسيطة للأمور التي تهمك. وتُظهر إجاباتك المواقف التي تبرز فيها هذه العادات أكثر من غيرها."],
    },
    questions: [
      ["يرن المنبّه. كيف يبدأ المشهد؟", "أساوم نفسي على بضع دقائق إضافية من النوم", "أؤجل المنبّه مرة ثم أنهض", "أنهض في الوقت نفسه تقريبًا"],
      ["أفسد الطقس خطتك لممارسة نشاط بدني. ما البديل؟", "الطقس يفوز هذه المرة", "قد أختار نشاطًا آخر في ذلك اليوم", "لدي نشاط داخلي أستمتع به"],
      ["حان وقت الغداء وأنت منشغل. ما خطتك؟", "أنتظر حتى أشعر بجوع يجعلني أقبل بأي شيء", "أبحث عما يسهل الحصول عليه", "لدي فكرة بسيطة للغداء"],
      ["وصلتك رسالة قد تبدو غاضبة أو تكون مختصرة فحسب. ما أول ما يخطر ببالك؟", "أتخيل قصة كاملة وراءها", "أفكر في الأمر قليلًا", "أنتظر حتى تتضح الصورة قبل أن أحكم"],
      ["تمسك هاتفك لتطّلع على شيء واحد. كم مرة تتوقف عند ذلك الشيء؟", "نادرًا. دائمًا ما يظهر ما يشتت انتباهي", "غالبًا، ما لم يظهر شيء مثير للاهتمام", "كثيرًا. أضع الهاتف جانبًا فور الانتهاء"],
      ["خطر أحد أصدقائك على بالك فجأة. ماذا تفعل؟", "أفكر في مراسلته ثم أنسى", "أراسله إن كان الوقت مناسبًا", "أرسل له تحية سريعة ما دام في بالي"],
      ["انتهى أخيرًا أسبوع حافل. ما أول شيء تفعله عادةً؟", "أملأ اليوم التالي بكل ما أجّلته", "أنتظر حتى أستيقظ لأرى كم لدي من الطاقة", "أترك بعض الوقت للراحة"],
      ["أعطاك أحدهم ملاحظة لم تتوقعها. ما رد فعلك الأول؟", "أبدأ بالدفاع عن نفسي فورًا", "أفكر فيها عندما يتاح لي بعض الوقت", "أطلب مثالًا كي أفهم المقصود"],
      ["أين تضع مفاتيحك أو أغراضك اليومية عندما تعود إلى المنزل؟", "في أي مكان أجد فيه مساحة", "في واحد من أماكنها المعتادة", "في مكان ثابت لا أحتاج إلى التفكير فيه"],
      ["لو كان لديك غدًا ساعة إضافية، كيف ستقضيها؟", "في المهام نفسها التي تستهلك بقية اليوم", "أقضيها بين إنجاز شيء مؤجل وفعل شيء ممتع", "أخصصها لشيء يسعدني أن أجد وقتًا له"],
    ],
  },
} as const satisfies Record<Exclude<DeathClockLocale, "en">, LocalizedEdition>;

export function getDeathClockEdition(locale: DeathClockLocale) {
  const {age, profiles, questions, ...copy} = locale === "en" ? {...english, questions: null} : localized[locale];
  const numbers = new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-arab" : locale);
  return {
    copy,
    questions: deathClockQuestions.map((question, index) => {
      const row = questions?.[index];
      return row ? {
        topic: question.topic,
        prompt: row[0],
        choices: question.choices.map(choice => ({rhythm: choice.rhythm, label: row[clockRhythms.indexOf(choice.rhythm) + 1]})),
      } : question;
    }),
    profiles: Object.fromEntries(clockRhythms.map(rhythm => {
      const [name, detail] = profiles[rhythm];
      return [rhythm, {name, detail, age: age(numbers.format(clockProfiles[rhythm].gameAge))}];
    })) as Record<ClockRhythm, {name: string; detail: string; age: string}>,
  };
}

export type DeathClockEdition = ReturnType<typeof getDeathClockEdition>;
