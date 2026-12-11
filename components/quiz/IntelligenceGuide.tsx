import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import styles from "./IntelligenceExperience.module.css";

const guides = {
  en: {
    title: "About the Intelligence and Job Fit Quiz",
    sections: [
      ["How to play",
        "Select Start Test and choose one of three answers for each of the 16 IQ-style questions. Each puzzle has one correct answer. There’s no speed bonus, and you won’t need information from a previous question. If an ad is needed to open the quiz or view the results, the screen will tell you.",
        "Take a moment to check what the question actually asks. A conclusion that could be true is different from one that must be true. On a rotation question, picture the starting position and work through each move in the order given."],
      ["What the questions cover",
        "There are four questions in each of four areas. Number and pattern reasoning uses sequences, proportions and probability. Logical deduction asks what follows from a rule and which evidence could prove it wrong.",
        "Spatial and sequence reasoning tests how you track changes in position and fit steps into a required order. Verbal reasoning asks you to spot relationships between words and tell which of two statements actually means the same thing. No job-specific training is needed to answer any of them."],
      ["How your answers suggest jobs",
        "Each correct answer counts towards both your total out of 16 and the score for that skill out of four. The job suggestion comes from your strongest area, not the total alone. Two people can score the same overall and get different ideas because they got different questions right.",
        "A strong number-and-pattern result points towards trying data analysis. Deduction suggests software quality assurance, where it helps to test the limits of a rule. Spatial and sequence reasoning suggests operations coordination, where the order of tasks matters. Verbal reasoning suggests technical writing, where a small change in wording can make an instruction much clearer.",
        "If two or more areas share the highest score, the quiz gives you several directions to explore. If none shows a clear strength on this run, it won’t force a job match."],
      ["How to read and use your result",
        "The result shows your overall score, how you did in each area, and a review of all 16 answers with short explanations. If you missed a question, look for the reason: did you miss a word, make an arithmetic slip, or test the wrong clue? That gives you a clearer next step than the score alone.",
        "Try a small task from the role that interests you. Compare trends in a table, write test cases for a simple form, put a set of tasks into order, or rewrite unclear instructions. Notice which tasks you enjoy as well as which ones you get right. A good career fit also depends on interests, experience, training and the kind of work you want to do day to day."],
      ["Is this an IQ test or a career assessment?",
        "No. These are IQ-style puzzles, but the score is only for this quiz. It isn’t an IQ score, a formal measure of intelligence or a hiring assessment. The suggested jobs are starting points for exploration, not predictions about what you can or can’t do.",
        "If you’re practising for an aptitude test, use this quiz to identify question types you’d like to revisit. Check the official practice material for any assessment you actually plan to take, since its format, timings and scoring may be very different."],
    ],
  },
  fr: {
    title: "À propos du test d’intelligence",
    sections: [
      ["Comment jouer", "Lancez le test et choisissez une réponse parmi trois pour chacune des dix questions. Votre score et les bonnes réponses s’affichent à la fin."],
      ["Ce que le test propose", "Essayez les suites de nombres, le calcul mental, les énigmes de logique et les exercices de raisonnement spatial. Certaines questions font appel à la mémoire de travail et à l’attention aux détails."],
      ["À quoi servent ces capacités ?", "Repérer des régularités peut aider à remarquer un montant inhabituel dans un budget. L’esprit critique aide à comparer des explications, et la mémoire de travail à suivre les étapes d’une tâche. Votre résultat correspond uniquement à ce jeu : ce n’est ni un score de QI ni un bilan d’aptitudes."],
      ["Conseils pour résoudre les énigmes",
        "Dans une suite de nombres, commencez par comparer les écarts entre deux valeurs successives. En calcul mental, une estimation permet parfois d’écarter les options manifestement trop grandes ou trop petites. Pour les questions de logique, distinguez ce que les indices imposent de ce qui est seulement possible.",
        "Pour une question sur la mémoire de travail, gardez la suite en tête et appliquez les consignes une par une. Pour un déplacement dans une grille, gardez le même point de départ et suivez les indications dans l’ordre."],
      ["S’entraîner et comprendre son résultat",
        "Ces exercices permettent de se familiariser avec certains raisonnements utilisés dans les tests d’aptitude ou les évaluations psychométriques. Un recrutement peut toutefois imposer un temps limité et des exercices différents, notamment des tableaux ou des graphiques. Consultez les exemples officiels de l’épreuve que vous préparez.",
        "Votre score est sur 10. Le corrigé compare vos réponses aux bonnes réponses pour chacune des questions. En relisant vos erreurs, cherchez si vous avez mal lu une consigne, oublié un détail ou choisi la mauvaise règle."],
    ],
  },
  de: {
    title: "Über den Intelligenztest",
    sections: [
      ["So funktioniert das Quiz", "Starte den Test und wähle bei jeder der zehn Fragen eine von drei Antworten. Dein Ergebnis und die richtigen Antworten siehst du am Ende."],
      ["Welche Aufgaben vorkommen", "Löse Zahlenfolgen, Kopfrechenaufgaben und Rätsel zum logischen und räumlichen Denken. Bei anderen Fragen kommt es darauf an, dir eine kurze Folge zu merken oder auf kleine Details zu achten."],
      ["Warum diese Fähigkeiten im Alltag helfen", "Muster zu erkennen hilft dir, einen ungewöhnlichen Betrag in einem Budget zu bemerken. Kritisches Denken hilft beim Abwägen von Erklärungen, das Arbeitsgedächtnis beim Merken mehrerer Arbeitsschritte. Dein Ergebnis gilt nur für dieses Quiz und ist weder ein IQ-Wert noch ein offizieller Eignungstest."],
      ["Tipps für Zahlen- und Logikaufgaben",
        "Vergleiche bei Zahlenfolgen zuerst die Abstände zwischen benachbarten Werten. Eine grobe Schätzung hilft beim Kopfrechnen, unplausible Antworten auszusortieren. Bei Logikrätseln ist wichtig, ob eine Aussage aus den Hinweisen folgen muss oder lediglich möglich ist.",
        "Bei einer Aufgabe zum Arbeitsgedächtnis hilft es, die Folge im Kopf zu behalten und jede Änderung einzeln vorzunehmen. Bei Bewegungen auf einem Raster solltest du den Startpunkt festhalten und die Anweisungen der Reihe nach abarbeiten."],
      ["Für Eignungstests üben und Ergebnisse einordnen",
        "Einige Aufgaben ähneln Übungen zum numerischen oder logischen Denken in psychometrischen Tests. Ein Einstellungstest kann jedoch andere Vorgaben, Zeitlimits und Aufgabentypen haben, etwa Tabellen oder Diagramme. Nutze dafür die offiziellen Beispiele des jeweiligen Anbieters.",
        "Am Ende siehst du dein Ergebnis von insgesamt 10 Punkten und kannst bei jeder Frage deine Antwort mit der richtigen vergleichen. Prüfe bei Fehlern, ob du einen Hinweis übersehen, die Aufgabe falsch verstanden oder eine unpassende Regel verwendet hast."],
    ],
  },
  es: {
    title: "Sobre la prueba de inteligencia",
    sections: [
      ["Cómo jugar", "Empieza la prueba y elige una de las tres opciones en cada una de las diez preguntas. Al final verás tu puntuación y podrás revisar todas las respuestas correctas."],
      ["Qué incluye la prueba", "Encontrarás series numéricas, cálculo mental y acertijos de razonamiento lógico y espacial. Algunas preguntas requieren recordar una secuencia breve o fijarse en detalles fáciles de pasar por alto."],
      ["Por qué importan estas habilidades", "Reconocer patrones ayuda a detectar una cifra inusual en un presupuesto. El pensamiento crítico ayuda a comparar explicaciones y la memoria de trabajo a recordar los pasos de una tarea. La puntuación solo corresponde a este juego: no es una medida del cociente intelectual ni una evaluación formal de aptitudes."],
      ["Consejos para resolver los problemas",
        "En una serie numérica, compara las diferencias entre valores consecutivos antes de elegir una regla. Una estimación rápida puede descartar respuestas poco razonables en cálculo mental. En lógica, pregúntate si una conclusión se deduce de las pistas o simplemente parece posible.",
        "En los ejercicios de memoria de trabajo, mantén la secuencia en mente y aplica los cambios uno por uno. Si el problema te pide que te muevas por una cuadrícula, conserva el punto de partida y sigue los pasos en el orden indicado."],
      ["Practicar para pruebas de aptitud y revisar tu puntuación",
        "Algunas preguntas sirven para familiarizarse con ejercicios de razonamiento que aparecen en pruebas psicométricas de selección. Una evaluación de empleo puede usar otros formatos, límites de tiempo o gráficos y tablas. Para prepararte, revisa también los ejemplos oficiales de esa prueba.",
        "Al terminar, verás tu puntuación sobre 10 y podrás comparar lo que elegiste con la respuesta correcta de cada pregunta. Si fallaste alguna, intenta distinguir entre una instrucción mal leída, un detalle que no viste y una regla incorrecta."],
    ],
  },
  nl: {
    title: "Over de intelligentietest",
    sections: [
      ["Zo speel je", "Start de test en kies bij elk van de tien vragen één van drie antwoorden. Je score en de juiste antwoorden zie je pas aan het einde."],
      ["Wat je kunt verwachten", "Je krijgt getallenreeksen, hoofdrekenopgaven en puzzels over logisch en ruimtelijk inzicht. Bij andere vragen onthoud je een korte reeks of let je op details die je makkelijk over het hoofd ziet."],
      ["Waarom deze vaardigheden nuttig zijn", "Patronen herkennen helpt je een ongewoon bedrag in een begroting op te merken. Kritisch denken helpt je verklaringen te vergelijken. Met je werkgeheugen houd je stappen van een taak in gedachten. Je score geldt alleen voor deze quiz en is geen IQ-score of officiële capaciteitentest."],
      ["Tips voor reken- en logische puzzels",
        "Vergelijk bij een getallenreeks eerst het verschil tussen opeenvolgende getallen. Bij hoofdrekenen kan een snelle schatting helpen om onwaarschijnlijke antwoorden weg te strepen. Vraag je bij logica af welke conclusie noodzakelijk volgt uit de aanwijzingen, in plaats van alleen mogelijk te zijn.",
        "Houd bij een werkgeheugenvraag de reeks in gedachten en pas elke wijziging apart toe. Houd bij een puzzel op een raster hetzelfde vertrekpunt aan en voer iedere beweging uit in de volgorde van de opdracht."],
      ["Oefenen voor een capaciteitentest en je uitslag bekijken",
        "Met deze puzzels raak je vertrouwd met sommige vormen van numeriek en logisch redeneren uit psychometrische tests. Een selectieprocedure kan andere vraagtypen, tijdslimieten, tabellen of grafieken gebruiken. Bekijk daarom ook de officiële oefenopgaven voor die test.",
        "Je krijgt een score op 10 en kunt bij elke vraag jouw antwoord met het juiste vergelijken. Bekijk of je bij een fout antwoord een detail miste, een instructie anders las of de verkeerde regel koos."],
    ],
  },
  it: {
    title: "Informazioni sul test di intelligenza",
    sections: [
      ["Come giocare", "Avvia il test e scegli una delle tre risposte per ciascuna delle dieci domande. Alla fine vedrai il punteggio e potrai rivedere tutte le risposte corrette."],
      ["Quali domande troverai", "Il test propone sequenze numeriche, calcolo a mente e quesiti di ragionamento logico e spaziale. Alcune domande richiedono di ricordare una breve sequenza o di notare dettagli facili da trascurare."],
      ["A cosa servono queste capacità", "Riconoscere uno schema aiuta a notare una cifra insolita in un bilancio. Il pensiero critico aiuta a confrontare spiegazioni diverse, mentre la memoria di lavoro aiuta a ricordare i passaggi di un compito. Il punteggio vale solo per questo quiz: non misura il QI e non è una valutazione attitudinale ufficiale."],
      ["Suggerimenti per i quesiti di calcolo e logica",
        "In una sequenza numerica, confronta prima le differenze tra valori consecutivi. Un calcolo approssimativo può aiutare a escludere risposte poco plausibili. Nei quesiti di logica distingui ciò che deriva necessariamente dagli indizi da ciò che è soltanto possibile.",
        "Nei quesiti di memoria di lavoro, tieni a mente la sequenza e applica una modifica alla volta. Se devi muoverti su una griglia, tieni fisso il punto di partenza e segui ogni istruzione nell’ordine indicato."],
      ["Allenarsi per i test attitudinali e leggere il risultato",
        "I quesiti ricordano alcuni esercizi di ragionamento numerico e logico presenti nei test psicometrici. Una selezione di lavoro può però prevedere limiti di tempo, grafici, tabelle o domande diverse. Consulta anche gli esempi ufficiali della prova che devi sostenere.",
        "Alla fine vedrai il punteggio su 10 e potrai confrontare ogni tua risposta con quella corretta. Per ogni errore, chiediti se hai saltato un dettaglio, interpretato male una consegna o seguito una regola sbagliata."],
    ],
  },
  ar: {
    title: "عن اختبار الذكاء",
    sections: [
      ["طريقة اللعب",
        "اضغط على «ابدأ الاختبار»، واختر إجابة واحدة من ثلاث إجابات في كل سؤال من الأسئلة العشرة. يظهر اختيارك للحظات قبل السؤال التالي. سترى نتيجتك وكل الإجابات الصحيحة في النهاية.",
        "اقرأ السؤال كاملًا قبل اختيار الإجابة، وانتبه خصوصًا إلى كلمات مثل «فقط» و«دائمًا» و«لا بد». في سؤال الذاكرة العاملة، احتفظ بالتسلسل في ذهنك وطبّق التعليمات خطوة بخطوة."],
      ["ما الموضوعات التي يغطيها الاختبار؟",
        "ستجد أنماطًا عددية، ومنطق الرموز، وحسابًا ذهنيًا، وألغاز استنتاج، وتفكيرًا مكانيًا، وأسئلة عن التفاصيل والمنطق اليومي والترتيب والاحتمالات والذاكرة العاملة. قد يكون المطلوب استنتاج قاعدة من رموز، أو تتبّع اتجاهات على شبكة، أو اكتشاف تفصيل صغير يغيّر الإجابة.",
        "عند حلّ متتالية عددية، قارن الفروق بين الأعداد المتجاورة أولًا. إذا تغيّرت الفروق، فابحث عن قاعدة تفسّر تغيّرها. وفي الحساب الذهني يمكن أن يساعدك التقدير على استبعاد جواب أكبر أو أصغر بكثير مما تتوقع."],
      ["لماذا يفيد الاستدلال في الحياة اليومية؟",
        "الذكاء أوسع من القدرة على حلّ الأحجيات. لكن للتفكير المنطقي والاستدلال العددي والذاكرة العاملة استخدامات يومية: مقارنة سعرين، أو الانتباه إلى رقم غير معتاد في ميزانية، أو تذكّر خطوات مهمة متعددة. ويساعدك التفكير النقدي على مقارنة تفسيرين والنظر في الأدلة قبل اتخاذ قرار.",
        "في أسئلة المنطق جرّب فصل ما تؤكّده المعطيات عمّا يبدو معقولًا فقط. إذا طُلب منك تحديد ما لا بد أن يكون صحيحًا، فابحث عن مثال يجعل أحد الخيارات خاطئًا. وفي مسائل الاتجاهات، ثبّت نقطة البداية ونفّذ الخطوات بالترتيب."],
      ["التدريب لاختبارات القدرات",
        "قد تساعدك بعض الأسئلة على التعرّف إلى نماذج من الاستدلال المنطقي والعددي الشائعة في اختبارات القدرات. لكن اختبارات التوظيف قد تستخدم تعليمات مختلفة، أو وقتًا محددًا، أو جداول ورسومًا بيانية بدل المتتاليات. استخدم هذا الاختبار للتدرّب على التفكير، وارجع إلى الأمثلة الرسمية للاختبار الذي ستخوضه."],
      ["كيف تقرأ نتيجتك؟",
        "تحصل على نتيجة من 10، ويمكنك مقارنة إجابتك بالإجابة الصحيحة لكل سؤال. راجع أخطاءك لتعرف إن كنت قد أغفلت تفصيلًا، أو أخطأت في قراءة الشرط، أو استخدمت قاعدة غير مناسبة.",
        "هذا اختبار ترفيهي للاستدلال وليس اختبارًا معياريًا لمعامل الذكاء، ولا يُستخدم للتشخيص أو لتحديد الأهلية للدراسة أو العمل."],
    ],
  },
  pt: {
    title: "Sobre o teste de inteligência",
    sections: [
      ["Como jogar",
        "Selecione «Começar o teste» e escolha uma das três respostas para cada uma das dez perguntas. A resposta escolhida fica destacada por instantes antes da próxima pergunta. A pontuação e as respostas corretas aparecem no final.",
        "Leia toda a pergunta antes de responder. Preste atenção a palavras como «apenas» e «sempre»: podem mudar o sentido do enunciado. Nas perguntas de memória de trabalho, mantenha a sequência em mente e siga as instruções uma de cada vez."],
      ["O que o teste inclui",
        "As perguntas incluem sequências numéricas, lógica com símbolos, cálculo mental, raciocínio espacial, atenção aos detalhes, probabilidade e memória de trabalho. Há perguntas sobre regras escondidas numa sequência, deduções a partir de pistas e movimentos num tabuleiro. O desafio é descobrir qual regra se aplica, não responder depressa.",
        "Para praticar raciocínio numérico, experimente comparar os intervalos entre números consecutivos. Se os intervalos também mudarem, veja se seguem uma segunda regra. No cálculo mental, uma estimativa ajuda a excluir opções muito acima ou abaixo do valor esperado."],
      ["Por que estas capacidades são úteis",
        "A inteligência não se resume a resolver enigmas. Ainda assim, o raciocínio e a capacidade de resolver problemas são úteis em tarefas do dia a dia: comparar o preço por unidade de dois produtos, notar um valor fora do habitual num orçamento ou perceber se uma explicação é apoiada pelos dados. A memória de trabalho ajuda a manter informação em mente enquanto se executa uma tarefa, como seguir instruções por etapas.",
        "Num problema de raciocínio lógico, procure separar o que os indícios mostram do que apenas parece possível. Se a pergunta pedir uma conclusão obrigatória, tente imaginar um exemplo que torne cada opção falsa. Se houver um exemplo válido, essa opção não é uma conclusão garantida."],
      ["Prática para testes de aptidão",
        "Alguns exercícios podem ajudar a conhecer os tipos de raciocínio usados em testes de aptidão, testes psicométricos e avaliações de seleção profissional. Um teste real pode usar tabelas, gráficos, instruções diferentes e limites de tempo. Este desafio não é uma simulação oficial, por isso convém consultar os exemplos da avaliação específica que pretende fazer."],
      ["Como interpretar a pontuação",
        "A pontuação é de 0 a 10. Para cada pergunta, pode comparar a sua resposta com a correta. Reveja os erros um de cada vez: leu mal uma instrução, não reparou num detalhe ou escolheu a regra errada?",
        "Este é um jogo de raciocínio. O resultado não é uma medida de QI, um diagnóstico nem uma avaliação formal de inteligência."],
    ],
  },
} satisfies Record<IntelligenceLocale, {title: string; sections: readonly (readonly [heading: string, ...paragraphs: string[]])[]}>;

export function IntelligenceGuide({ locale }: { locale: IntelligenceLocale }) {
  const {title, sections} = guides[locale];
  return (
    <section className={styles.guide} aria-labelledby="intelligence-guide-title" data-intelligence-guide>
      <div>
        <h2 id="intelligence-guide-title">{title}</h2>
        {sections.map(([heading, ...paragraphs]) => (
          <section key={heading}>
            <h3>{heading}</h3>
            {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
      </div>
    </section>
  );
}
