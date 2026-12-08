import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import styles from "./IntelligenceExperience.module.css";

const guides = {
  en: {
    title: "About the Intelligence Test",
    sections: [
      ["How to play",
        "Select Start Test, then choose one of three answers for each question. The quiz has 10 rounds of 10 questions. Your selection is highlighted briefly before the next question appears. After each round, you’ll see how many you got right and which topic comes next. Some visitors may be asked to watch a short ad at a checkpoint; the screen tells you when that applies.",
        "You don’t need to rush. Read the whole question before looking at the choices, especially when it uses words like “only”, “always” or “must”. The working-memory round has an extra step: study the sequence first, then reveal the question. Try holding the sequence in mind before you move on."],
      ["What the 10 rounds cover",
        "The challenge moves through number patterns, symbol logic, mental maths, detective logic, spatial reasoning, observation, everyday logic, ordering and sequences, probability, and working memory. The topics ask you to think in different ways. One puzzle might ask you to infer a rule from a set of symbols; another might ask you to follow directions across a grid or spot a detail that changes the answer.",
        "For numerical reasoning practice, look for the relationship between values before trying to calculate the answer. With a number sequence, compare the differences between neighbours. If those differences change, check whether they follow a rule of their own. In a mental maths question, a quick estimate can help you rule out an option that is clearly too large or too small before you calculate exactly.",
        "For logical reasoning practice, separate what the clues actually say from what you expect them to say. If the question asks which conclusion must be true, try finding an example where each option would be false. An option that sounds plausible is not necessarily supported by the clues. With spatial reasoning, keep a fixed starting point and track each turn or movement in the order given."],
      ["Why reasoning and problem-solving skills matter",
        "Intelligence is broader than getting puzzle answers right. The skills this quiz uses are useful because they help you make sense of unfamiliar information. Numerical reasoning can help you compare unit prices or spot an unusual figure in a budget. Critical thinking can help you decide whether two explanations fit the same evidence. Attention to detail can help you notice that a chart starts at a different value from the one you expected.",
        "Working memory helps you keep a few pieces of information in mind while you do something with them. Following directions, holding a running total or remembering the next step in a task all use it. These examples are about recognising the skills you already use, not claiming that a single quiz can measure your ability in every part of life."],
      ["Using the quiz alongside aptitude test practice",
        "If you’re preparing for an employment aptitude test or a psychometric assessment, these puzzles can help you get familiar with some common types of reasoning questions. Use the results to choose what to revisit: if you miss number patterns, practise identifying the rule; if spatial questions are harder, try sketching the movements on paper.",
        "A real cognitive ability assessment may use different question types, time limits and scoring rules. Some numerical reasoning assessments ask you to interpret tables or graphs rather than complete number sequences. This quiz is not a mock exam for a particular employer or provider. Check the instructions and official practice material for the assessment you’ll actually take."],
      ["How to read your results",
        "Your final total is out of 100. The round breakdown shows how you did in each topic, and the review shows the questions you missed alongside the correct answers. Start with one missed answer and ask why you picked it. Did you misread a clue, miss a detail, or choose the wrong rule? That gives you something more useful to work on than the total score alone.",
        "If you play again, remember that recognising a question from your first attempt can change your score. Compare how you approach the problems, not just how many points you gained."],
      ["Is this an IQ test?",
        "No. The score reflects your answers to these 100 puzzles. It isn’t an IQ score, a diagnosis or a formal measure of intelligence. Treat it as a reasoning quiz and a way to explore which types of problem you enjoy or want to practise further."],
    ],
  },
  fr: {
    title: "À propos du test d’intelligence",
    sections: [
      ["Comment jouer", "Lancez le test et choisissez une réponse parmi trois. Le test comporte 10 manches de 10 questions. Vous verrez votre score après chaque manche. À la fin, vous pourrez revoir les questions auxquelles vous avez mal répondu."],
      ["Ce que le test propose", "Essayez les suites de nombres, le calcul mental, les énigmes de logique et les exercices de raisonnement spatial. Certaines questions font appel à la mémoire de travail et à l’attention aux détails."],
      ["À quoi servent ces capacités ?", "Repérer des régularités peut aider à remarquer un montant inhabituel dans un budget. L’esprit critique aide à comparer des explications, et la mémoire de travail à suivre les étapes d’une tâche. Votre résultat correspond uniquement à ce jeu : ce n’est ni un score de QI ni un bilan d’aptitudes."],
      ["Conseils pour résoudre les énigmes",
        "Dans une suite de nombres, commencez par comparer les écarts entre deux valeurs successives. En calcul mental, une estimation permet parfois d’écarter les options manifestement trop grandes ou trop petites. Pour les questions de logique, distinguez ce que les indices imposent de ce qui est seulement possible.",
        "Dans la manche de mémoire de travail, prenez le temps d’observer la suite avant d’afficher la question. Pour un déplacement dans une grille, gardez le même point de départ et suivez les indications dans l’ordre."],
      ["S’entraîner et comprendre son résultat",
        "Ces exercices permettent de se familiariser avec certains raisonnements utilisés dans les tests d’aptitude ou les évaluations psychométriques. Un recrutement peut toutefois imposer un temps limité et des exercices différents, notamment des tableaux ou des graphiques. Consultez les exemples officiels de l’épreuve que vous préparez.",
        "Votre total sur 100 est accompagné d’un résultat par manche. En relisant vos erreurs, cherchez si vous avez mal lu une consigne, oublié un détail ou choisi la mauvaise règle. Rejouer peut aussi vous aider à repérer les énigmes dont vous avez surtout retenu la réponse."],
    ],
  },
  de: {
    title: "Über den Intelligenztest",
    sections: [
      ["So funktioniert das Quiz", "Starte den Test und wähle pro Frage eine von drei Antworten. Es gibt 10 Runden mit je 10 Fragen. Nach jeder Runde siehst du dein Ergebnis. Am Ende kannst du deine falschen Antworten noch einmal ansehen."],
      ["Welche Aufgaben vorkommen", "Löse Zahlenfolgen, Kopfrechenaufgaben und Rätsel zum logischen und räumlichen Denken. Bei anderen Fragen kommt es darauf an, dir eine kurze Folge zu merken oder auf kleine Details zu achten."],
      ["Warum diese Fähigkeiten im Alltag helfen", "Muster zu erkennen hilft dir, einen ungewöhnlichen Betrag in einem Budget zu bemerken. Kritisches Denken hilft beim Abwägen von Erklärungen, das Arbeitsgedächtnis beim Merken mehrerer Arbeitsschritte. Dein Ergebnis gilt nur für dieses Quiz und ist weder ein IQ-Wert noch ein offizieller Eignungstest."],
      ["Tipps für Zahlen- und Logikaufgaben",
        "Vergleiche bei Zahlenfolgen zuerst die Abstände zwischen benachbarten Werten. Eine grobe Schätzung hilft beim Kopfrechnen, unplausible Antworten auszusortieren. Bei Logikrätseln ist wichtig, ob eine Aussage aus den Hinweisen folgen muss oder lediglich möglich ist.",
        "Schau dir in der Gedächtnisrunde die Folge an, bevor du die Frage einblendest. Bei Bewegungen auf einem Raster hilft es, den Startpunkt festzuhalten und jede Anweisung in der vorgegebenen Reihenfolge abzuarbeiten."],
      ["Für Eignungstests üben und Ergebnisse einordnen",
        "Einige Aufgaben ähneln Übungen zum numerischen oder logischen Denken in psychometrischen Tests. Ein Einstellungstest kann jedoch andere Vorgaben, Zeitlimits und Aufgabentypen haben, etwa Tabellen oder Diagramme. Nutze dafür die offiziellen Beispiele des jeweiligen Anbieters.",
        "Am Ende siehst du deinen Punktestand von 100 und die Ergebnisse pro Runde. Prüfe bei jeder falschen Antwort, ob du einen Hinweis übersehen, die Aufgabe falsch verstanden oder eine unpassende Regel verwendet hast. Ein höherer Wert beim Wiederholen kann auch daran liegen, dass du die Aufgaben schon kennst."],
    ],
  },
  es: {
    title: "Sobre la prueba de inteligencia",
    sections: [
      ["Cómo jugar", "Empieza la prueba y elige una de las tres respuestas de cada pregunta. Hay 10 rondas de 10 preguntas. Al final de cada ronda verás tu puntuación. Cuando termines, podrás repasar las preguntas que fallaste."],
      ["Qué incluye la prueba", "Encontrarás series numéricas, cálculo mental y acertijos de razonamiento lógico y espacial. Algunas preguntas requieren recordar una secuencia breve o fijarse en detalles fáciles de pasar por alto."],
      ["Por qué importan estas habilidades", "Reconocer patrones ayuda a detectar una cifra inusual en un presupuesto. El pensamiento crítico ayuda a comparar explicaciones y la memoria de trabajo a recordar los pasos de una tarea. La puntuación solo corresponde a este juego: no es una medida del cociente intelectual ni una evaluación formal de aptitudes."],
      ["Consejos para resolver los problemas",
        "En una serie numérica, compara las diferencias entre valores consecutivos antes de elegir una regla. Una estimación rápida puede descartar respuestas poco razonables en cálculo mental. En lógica, pregúntate si una conclusión se deduce de las pistas o simplemente parece posible.",
        "En los ejercicios de memoria de trabajo, mira bien la secuencia antes de mostrar la pregunta. Si el problema te pide que te muevas por una cuadrícula, conserva el punto de partida y sigue los pasos en el orden indicado."],
      ["Practicar para pruebas de aptitud y revisar tu puntuación",
        "Algunas preguntas sirven para familiarizarse con ejercicios de razonamiento que aparecen en pruebas psicométricas de selección. Una evaluación de empleo puede usar otros formatos, límites de tiempo o gráficos y tablas. Para prepararte, revisa también los ejemplos oficiales de esa prueba.",
        "Al terminar, verás el total sobre 100 y el resultado de cada ronda. Si fallaste una pregunta, intenta distinguir entre una instrucción mal leída, un detalle que no viste y una regla incorrecta. Al repetir, una mejora también puede deberse a que recuerdas las preguntas."],
    ],
  },
  nl: {
    title: "Over de intelligentietest",
    sections: [
      ["Zo speel je", "Start de test en kies bij elke vraag één van drie antwoorden. Er zijn 10 rondes met elk 10 vragen. Na elke ronde zie je je score. Aan het einde kun je terugkijken welke vragen je fout had."],
      ["Wat je kunt verwachten", "Je krijgt getallenreeksen, hoofdrekenopgaven en puzzels over logisch en ruimtelijk inzicht. Bij andere vragen onthoud je een korte reeks of let je op details die je makkelijk over het hoofd ziet."],
      ["Waarom deze vaardigheden nuttig zijn", "Patronen herkennen helpt je een ongewoon bedrag in een begroting op te merken. Kritisch denken helpt je verklaringen te vergelijken. Met je werkgeheugen houd je stappen van een taak in gedachten. Je score geldt alleen voor deze quiz en is geen IQ-score of officiële capaciteitentest."],
      ["Tips voor reken- en logische puzzels",
        "Vergelijk bij een getallenreeks eerst het verschil tussen opeenvolgende getallen. Bij hoofdrekenen kan een snelle schatting helpen om onwaarschijnlijke antwoorden weg te strepen. Vraag je bij logica af welke conclusie noodzakelijk volgt uit de aanwijzingen, in plaats van alleen mogelijk te zijn.",
        "Bekijk in de geheugensronde de reeks voordat je doorgaat naar de vraag. Houd bij een puzzel op een raster hetzelfde vertrekpunt aan en voer iedere beweging uit in de volgorde van de opdracht."],
      ["Oefenen voor een capaciteitentest en je uitslag bekijken",
        "Met deze puzzels raak je vertrouwd met sommige vormen van numeriek en logisch redeneren uit psychometrische tests. Een selectieprocedure kan andere vraagtypen, tijdslimieten, tabellen of grafieken gebruiken. Bekijk daarom ook de officiële oefenopgaven voor die test.",
        "Je ziet een totaalscore op 100 en de scores per ronde. Bekijk of je bij een fout antwoord een detail miste, een instructie anders las of de verkeerde regel koos. Een hogere score bij een volgende poging kan ook betekenen dat je een vraag nog herkende."],
    ],
  },
  it: {
    title: "Informazioni sul test di intelligenza",
    sections: [
      ["Come giocare", "Avvia il test e scegli una delle tre risposte per ogni domanda. Ci sono 10 round da 10 domande. Al termine di ogni round vedrai il tuo punteggio. Alla fine potrai rivedere le domande a cui hai risposto male."],
      ["Quali domande troverai", "Il test propone sequenze numeriche, calcolo a mente e quesiti di ragionamento logico e spaziale. Alcune domande richiedono di ricordare una breve sequenza o di notare dettagli facili da trascurare."],
      ["A cosa servono queste capacità", "Riconoscere uno schema aiuta a notare una cifra insolita in un bilancio. Il pensiero critico aiuta a confrontare spiegazioni diverse, mentre la memoria di lavoro aiuta a ricordare i passaggi di un compito. Il punteggio vale solo per questo quiz: non misura il QI e non è una valutazione attitudinale ufficiale."],
      ["Suggerimenti per i quesiti di calcolo e logica",
        "In una sequenza numerica, confronta prima le differenze tra valori consecutivi. Un calcolo approssimativo può aiutare a escludere risposte poco plausibili. Nei quesiti di logica distingui ciò che deriva necessariamente dagli indizi da ciò che è soltanto possibile.",
        "Nelle domande di memoria di lavoro, osserva la sequenza prima di mostrare il quesito. Se devi muoverti su una griglia, tieni fisso il punto di partenza e segui ogni istruzione nell’ordine indicato."],
      ["Allenarsi per i test attitudinali e leggere il risultato",
        "I quesiti ricordano alcuni esercizi di ragionamento numerico e logico presenti nei test psicometrici. Una selezione di lavoro può però prevedere limiti di tempo, grafici, tabelle o domande diverse. Consulta anche gli esempi ufficiali della prova che devi sostenere.",
        "Alla fine vedrai il totale su 100 e il punteggio di ogni round. Per ogni errore, chiediti se hai saltato un dettaglio, interpretato male una consegna o seguito una regola sbagliata. Se ripeti il quiz, un risultato migliore può dipendere anche dal fatto che ricordi alcune domande."],
    ],
  },
  ar: {
    title: "عن اختبار الذكاء",
    sections: [
      ["طريقة اللعب",
        "اضغط على «ابدأ الاختبار»، واختر إجابة واحدة من ثلاث إجابات في كل سؤال. يتكوّن الاختبار من 10 جولات، وفي كل جولة 10 أسئلة. يظهر اختيارك للحظات قبل ظهور السؤال التالي. بعد الجولة سترى عدد الإجابات الصحيحة وموضوع الجولة التالية. إذا تطلّبت المتابعة مشاهدة إعلان قصير، فستجد تنبيهًا واضحًا على الشاشة.",
        "اقرأ السؤال كاملًا قبل اختيار الإجابة، وانتبه خصوصًا إلى كلمات مثل «فقط» و«دائمًا» و«لا بد». في أسئلة الذاكرة العاملة التي تعرض تسلسلًا للحفظ، خذ وقتك في مراجعته قبل الانتقال إلى السؤال."],
      ["ما الموضوعات التي يغطيها الاختبار؟",
        "ستجد أنماطًا عددية، ومنطق الرموز، وحسابًا ذهنيًا، وألغاز استنتاج، وتفكيرًا مكانيًا، وأسئلة عن التفاصيل والمنطق اليومي والترتيب والاحتمالات والذاكرة العاملة. قد يكون المطلوب استنتاج قاعدة من رموز، أو تتبّع اتجاهات على شبكة، أو اكتشاف تفصيل صغير يغيّر الإجابة.",
        "عند حلّ متتالية عددية، قارن الفروق بين الأعداد المتجاورة أولًا. إذا تغيّرت الفروق، فابحث عن قاعدة تفسّر تغيّرها. وفي الحساب الذهني يمكن أن يساعدك التقدير على استبعاد جواب أكبر أو أصغر بكثير مما تتوقع."],
      ["لماذا يفيد الاستدلال في الحياة اليومية؟",
        "الذكاء أوسع من القدرة على حلّ الأحجيات. لكن للتفكير المنطقي والاستدلال العددي والذاكرة العاملة استخدامات يومية: مقارنة سعرين، أو الانتباه إلى رقم غير معتاد في ميزانية، أو تذكّر خطوات مهمة متعددة. ويساعدك التفكير النقدي على مقارنة تفسيرين والنظر في الأدلة قبل اتخاذ قرار.",
        "في أسئلة المنطق جرّب فصل ما تؤكّده المعطيات عمّا يبدو معقولًا فقط. إذا طُلب منك تحديد ما لا بد أن يكون صحيحًا، فابحث عن مثال يجعل أحد الخيارات خاطئًا. وفي مسائل الاتجاهات، ثبّت نقطة البداية ونفّذ الخطوات بالترتيب."],
      ["التدريب لاختبارات القدرات",
        "قد تساعدك بعض الأسئلة على التعرّف إلى نماذج من الاستدلال المنطقي والعددي الشائعة في اختبارات القدرات. لكن اختبارات التوظيف قد تستخدم تعليمات مختلفة، أو وقتًا محددًا، أو جداول ورسومًا بيانية بدل المتتاليات. استخدم هذا الاختبار للتدرّب على التفكير، وارجع إلى الأمثلة الرسمية للاختبار الذي ستخوضه."],
      ["كيف تقرأ نتيجتك؟",
        "تحصل على نتيجة من 100 وتفاصيل أدائك في كل جولة. راجع الإجابات غير الصحيحة لتعرف إن كنت قد أغفلت تفصيلًا، أو أخطأت في قراءة الشرط، أو استخدمت قاعدة غير مناسبة. إذا لعبت مجددًا، فقد تتذكّر بعض الأسئلة، لذلك قد لا تعكس زيادة النتيجة تغيّرًا في مهارتك وحدها.",
        "هذا اختبار ترفيهي للاستدلال وليس اختبارًا معياريًا لمعامل الذكاء، ولا يُستخدم للتشخيص أو لتحديد الأهلية للدراسة أو العمل."],
    ],
  },
  pt: {
    title: "Sobre o teste de inteligência",
    sections: [
      ["Como jogar",
        "Selecione «Começar o teste» e escolha uma das três respostas para cada pergunta. O teste tem 10 etapas de 10 perguntas. A resposta escolhida fica destacada por instantes antes de surgir a próxima pergunta. No fim de cada etapa, verá quantas respostas acertou e qual será o próximo tema. Quando for necessário ver um breve anúncio para continuar, surge um aviso.",
        "Leia toda a pergunta antes de responder. Preste atenção a palavras como «apenas» e «sempre»: podem mudar o sentido do enunciado. Nas perguntas de memória de trabalho que mostram uma sequência, observe-a antes de avançar."],
      ["O que o teste inclui",
        "As etapas incluem sequências numéricas, lógica com símbolos, cálculo mental, raciocínio espacial, atenção aos detalhes, probabilidade e memória de trabalho. Há perguntas sobre regras escondidas numa sequência, deduções a partir de pistas e movimentos num tabuleiro. O desafio é descobrir qual regra se aplica, não responder depressa.",
        "Para praticar raciocínio numérico, experimente comparar os intervalos entre números consecutivos. Se os intervalos também mudarem, veja se seguem uma segunda regra. No cálculo mental, uma estimativa ajuda a excluir opções muito acima ou abaixo do valor esperado."],
      ["Por que estas capacidades são úteis",
        "A inteligência não se resume a resolver enigmas. Ainda assim, o raciocínio e a capacidade de resolver problemas são úteis em tarefas do dia a dia: comparar o preço por unidade de dois produtos, notar um valor fora do habitual num orçamento ou perceber se uma explicação é apoiada pelos dados. A memória de trabalho ajuda a manter informação em mente enquanto se executa uma tarefa, como seguir instruções por etapas.",
        "Num problema de raciocínio lógico, procure separar o que os indícios mostram do que apenas parece possível. Se a pergunta pedir uma conclusão obrigatória, tente imaginar um exemplo que torne cada opção falsa. Se houver um exemplo válido, essa opção não é uma conclusão garantida."],
      ["Prática para testes de aptidão",
        "Alguns exercícios podem ajudar a conhecer os tipos de raciocínio usados em testes de aptidão, testes psicométricos e avaliações de seleção profissional. Um teste real pode usar tabelas, gráficos, instruções diferentes e limites de tempo. Este desafio não é uma simulação oficial, por isso convém consultar os exemplos da avaliação específica que pretende fazer."],
      ["Como interpretar a pontuação",
        "O resultado final é apresentado numa escala de 0 a 100, com uma pontuação por etapa. Reveja uma resposta incorreta de cada vez: leu mal uma instrução, não reparou num detalhe ou escolheu a regra errada? Se jogar novamente, pode reconhecer algumas perguntas. Uma pontuação mais alta não significa, por si só, que a capacidade de raciocínio mudou.",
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
