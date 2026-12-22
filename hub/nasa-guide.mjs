// These links are shared, but the surrounding text and link labels are localised.
const agency = "https://www.nasa.gov/about/";
const rover = "https://science.nasa.gov/mission/mars-2020-perseverance/";
const relay = "https://science.nasa.gov/mars/mars-relay-network/";
const station = "https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/";
const network = "https://www.nasa.gov/directorates/somd/space-communications-navigation-program/dsn-functions/";

export const nasaGuide = {
  en: `
    <h3>What does NASA do?</h3>
    <p>When a spacecraft sends home a picture of Mars, who decides where to point the camera? A scientist might want a closer look at a layer of rock. Engineers need to work out whether the rover can reach it, how much power the trip will take and when the picture can travel back to Earth. This quiz puts you in the middle of decisions like these.</p>
    <p><a href="${agency}">NASA</a> stands for National Aeronautics and Space Administration. The US civilian space agency began work in 1958. Alongside its human spaceflight programme, it studies Earth from orbit, develops aircraft technology and sends robotic explorers to places people have never visited.</p>
    <h3>How to take the test</h3>
    <p>Two short ads unlock the quiz. After the first, select Continue to watch the second. Each of the ten questions has four options and one correct answer. Your choice takes you straight to the next question. There’s no timer or speed bonus, so check what the question asks for before you tap. All the figures you need are in the question.</p>
    <p>You can switch languages in the footer without losing your answers. Keep the page open, though: reloading it starts a new attempt.</p>
    <h3>Navigation: where did the rover end up?</h3>
    <p>NASA chose Jezero Crater for <a href="${rover}">Perseverance</a> because a river once flowed into a lake there. Sediments in the ancient delta could preserve traces of past microbial life. That gives a route planner a specific goal: reach a promising patch of rock, not simply cover as much ground as possible.</p>
    <p>Try sketching a route. Move five squares north, then two south. You travelled seven squares, yet you’re only three squares north of the start. On a map, keep a separate tally for east–west and north–south movement.</p>
    <h3>Mission timing: why Mars can’t answer immediately</h3>
    <p>Radio signals travel at the speed of light. Even so, the <a href="${relay}">journey between Earth and Mars</a> takes roughly 3 to 22 minutes each way as the planets move around the Sun. The time you receive a message is different from the time the event happened.</p>
    <p>Imagine sending a command at 09:00. With six minutes of travel each way and two minutes to run a check, the command arrives at 09:06. The reply leaves at 09:08 and reaches you at 09:14. Drawing those four times makes it easier to catch a missing step.</p>
    <h3>Life support: what happens to the water?</h3>
    <p>On the International Space Station, the <a href="${station}">life support system</a> recovers water, checks its quality and sends it through treatment again if needed. Some of that purified water can be split into hydrogen and oxygen to supply the crew with breathable oxygen.</p>
    <p>For a simple planning exercise, suppose a fictional filter recovers 9 litres out of every 10. After processing 40 litres, you have 36 litres back and a shortfall of 4. Which figure matters depends on whether you’re checking storage space or ordering supplies.</p>
    <h3>Telemetry: what the numbers tell you</h3>
    <p>Telemetry is information sent from a distance. NASA’s <a href="${network}">Deep Space Network</a> receives scientific observations and engineering readings from spacecraft. A camera image tells you what the spacecraft saw. A temperature reading can help you judge how the camera itself is doing.</p>
    <p>If a sensor reports 2, 2 and 14 degrees, the average is 6. No reading was actually 6. Looking at the individual values reveals a jump that the average alone would hide.</p>
    <h3>Troubleshooting: what would you check first?</h3>
    <p>Suppose two cameras stop sending pictures at the same moment. They have different lenses but share a power supply. Checking the shared supply is a useful first step. It isn’t proof that the supply failed. In the logic questions, look for the difference between a possible cause and the only cause that fits every clue.</p>
    <h3>How to read your score</h3>
    <p>Each correct answer earns one point. A score of 7 out of 10 passes this quiz. Each skill accounts for two questions, so a single mistake changes that skill score by half. Your result is a snapshot of this attempt, not an IQ score or an assessment of your suitability for a job at NASA.</p>
    <p>After the last question, your score and a breakdown by skill appear automatically. If you missed a question, you’ll see your answer, the correct answer and an explanation. There are no further ads.</p>
    <h3>Try a second mission</h3>
    <p>Pick a question you found difficult and change just one condition. For example, in the radio exercise above, let the check take five minutes instead of two. The reply should now arrive at 09:17. If you can explain why only three minutes were added, you’ve understood the timing rather than memorised the answer.</p>`,
  de: `
    <h3>Was macht die NASA?</h3>
    <p>Wenn ein Foto vom Mars auf der Erde eintrifft, wer hat dann entschieden, wohin die Kamera zeigen soll? Vielleicht möchte eine Geologin eine bestimmte Gesteinsschicht genauer untersuchen. Das Team am Boden muss prüfen, ob der Rover die Stelle erreichen kann, wie viel Energie die Fahrt kostet und wann sich das Bild zur Erde übertragen lässt. Um solche Überlegungen geht es in diesem Quiz.</p>
    <p>Die Abkürzung <a href="${agency}">NASA</a> steht für National Aeronautics and Space Administration. Die zivile US-Raumfahrtbehörde nahm 1958 ihre Arbeit auf. Neben der bemannten Raumfahrt erforscht sie die Erde aus dem All, entwickelt neue Technologien für die Luftfahrt und schickt Sonden an Orte, die noch kein Mensch besucht hat.</p>
    <h3>So läuft das Quiz ab</h3>
    <p>Zwei kurze Werbespots schalten das Quiz frei. Wähle nach dem ersten „Weiter“, um den zweiten anzusehen. Bei jeder der zehn Fragen ist genau eine von vier Antworten richtig. Sobald du eine auswählst, erscheint die nächste Frage. Es gibt weder ein Zeitlimit noch Extrapunkte für Schnelligkeit. Alle Zahlen, die du brauchst, stehen in der Aufgabe.</p>
    <p>Du kannst unten auf der Seite die Sprache wechseln. Deine bisherigen Antworten bleiben erhalten. Wenn du die Seite neu lädst, beginnt dagegen ein neuer Versuch.</p>
    <h3>Navigation: Wo steht der Rover jetzt?</h3>
    <p>Die NASA wählte den Jezero-Krater als Landeplatz für <a href="${rover}">Perseverance</a>. Dort mündete einst ein Fluss in einen See. In den Ablagerungen des früheren Flussdeltas könnten sich Spuren von Mikroorganismen erhalten haben. Bei der Routenplanung zählt deshalb, welche Gesteinsstellen der Rover erreicht, nicht allein die gefahrene Strecke.</p>
    <p>Zeichne auf kariertem Papier fünf Kästchen nach Norden und dann zwei zurück nach Süden. Du hast sieben Kästchen zurückgelegt, bist aber nur drei Kästchen nördlich vom Start. Bei längeren Wegen hilft es, die Bewegungen in Ost-West- und Nord-Süd-Richtung getrennt zu notieren.</p>
    <h3>Zeitplanung: Wie lange dauert eine Antwort vom Mars?</h3>
    <p>Funksignale breiten sich mit Lichtgeschwindigkeit aus. Trotzdem brauchen sie für die <a href="${relay}">Strecke zwischen Erde und Mars</a> je nach Stellung der Planeten etwa 3 bis 22 Minuten pro Richtung. Wenn ein Signal auf der Erde eintrifft, liegt das gemeldete Ereignis also schon einige Zeit zurück.</p>
    <p>Angenommen, du sendest um 09:00 Uhr einen Befehl. Das Signal braucht sechs Minuten pro Richtung, die Prüfung an Bord dauert zwei Minuten. Der Befehl kommt um 09:06 Uhr an. Die Antwort geht um 09:08 Uhr auf die Reise und erreicht dich um 09:14 Uhr. Mit einer kleinen Zeitleiste vergisst du den Rückweg nicht.</p>
    <h3>Lebenserhaltung: Was passiert mit dem Wasser?</h3>
    <p>Auf der Internationalen Raumstation gewinnt das <a href="${station}">Lebenserhaltungssystem</a> Wasser zurück, prüft dessen Qualität und bereitet es bei Bedarf erneut auf. Ein Teil des gereinigten Wassers lässt sich in Wasserstoff und Sauerstoff aufspalten. Den Sauerstoff braucht die Besatzung zum Atmen.</p>
    <p>Stell dir für eine Rechenaufgabe einen Filter vor, der von zehn Litern neun zurückgewinnt. Bei 40 Litern erhältst du 36 Liter zurück. Vier Liter fehlen. Für die Größe des Speichertanks ist die erste Zahl wichtig, für den Nachschub die zweite.</p>
    <h3>Telemetrie: Was verraten die Messwerte?</h3>
    <p>Telemetrie bedeutet, dass Messdaten aus der Ferne übertragen werden. Über das <a href="${network}">Deep Space Network</a> empfängt die NASA wissenschaftliche Daten und technische Messwerte von Raumsonden. Ein Bild zeigt, was die Kamera aufgenommen hat. Ihre Temperatur kann etwas über den Zustand des Geräts verraten.</p>
    <p>Ein Sensor meldet nacheinander 2, 2 und 14 Grad. Der Mittelwert beträgt 6 Grad, obwohl der Sensor nie 6 Grad gemessen hat. Erst die einzelnen Werte zeigen den plötzlichen Anstieg.</p>
    <h3>Fehlersuche: Wo würdest du anfangen?</h3>
    <p>Zwei Kameras liefern gleichzeitig keine Bilder mehr. Sie haben getrennte Objektive, aber eine gemeinsame Stromversorgung. Dort zuerst nachzusehen ist sinnvoll. Dass die Stromversorgung tatsächlich ausgefallen ist, steht damit noch nicht fest. Achte bei den Logikfragen darauf, ob eine Erklärung nur möglich ist oder als einzige zu allen Hinweisen passt.</p>
    <h3>So liest du dein Ergebnis</h3>
    <p>Jede richtige Antwort bringt einen Punkt. Mit 7 von 10 Punkten bestehst du das Quiz. Pro Bereich gibt es nur zwei Fragen. Ein Fehler kostet dich dort also schon die Hälfte der Punkte. Das Ergebnis sagt weder etwas über deinen IQ noch über deine Eignung für eine Stelle bei der NASA aus.</p>
    <p>Nach der letzten Frage siehst du automatisch dein Ergebnis und die Punkte für jeden Bereich. Bei Fehlern siehst du deine Antwort, die richtige Lösung und eine Erklärung. Weitere Werbung gibt es nicht.</p>
    <h3>Eine zweite Mission zum Üben</h3>
    <p>Ändere bei einer schwierigen Aufgabe nur eine Bedingung. Was wäre zum Beispiel, wenn die Prüfung im Funkbeispiel fünf statt zwei Minuten dauern würde? Die Antwort käme um 09:17 Uhr an. Kannst du erklären, warum sich die Ankunft nur um drei Minuten verschiebt?</p>`,
  fr: `
    <h3>Que fait la NASA ?</h3>
    <p>Quand une photo de Mars arrive sur Terre, qui a décidé où pointer la caméra ? Une géologue souhaite peut-être examiner une couche de roche. L’équipe au sol doit déterminer si le robot peut s’en approcher, combien d’énergie le trajet exigera et à quel moment l’image pourra être transmise. Le quiz vous invite à résoudre des problèmes de ce genre.</p>
    <p>Le sigle <a href="${agency}">NASA</a> signifie National Aeronautics and Space Administration. L’agence spatiale civile des États-Unis a commencé ses activités en 1958. En plus des vols habités, elle étudie la Terre depuis l’espace, développe des technologies pour l’aviation et envoie des sondes explorer des lieux où personne n’est encore allé.</p>
    <h3>Comment participer au défi ?</h3>
    <p>Pour accéder au quiz, regardez deux courtes publicités. Après la première, sélectionnez « Continuer » pour voir la seconde. Chacune des dix questions propose quatre réponses, dont une seule est juste. Dès que vous faites votre choix, la question suivante apparaît. Il n’y a ni chronomètre ni bonus de rapidité. Prenez le temps de repérer la grandeur demandée. Toutes les données nécessaires figurent dans l’énoncé.</p>
    <p>Vous pouvez changer de langue en bas de page sans perdre vos réponses. En revanche, si vous rechargez la page, vous recommencez au début.</p>
    <h3>Navigation : où se trouve le robot à l’arrivée ?</h3>
    <p>La NASA a choisi le cratère Jezero pour y faire atterrir <a href="${rover}">Perseverance</a>. Un cours d’eau s’y jetait autrefois dans un lac. Les sédiments de l’ancien delta pourraient avoir conservé des traces de vie microbienne. L’intérêt d’un trajet tient donc aux roches qu’il permet d’étudier, pas seulement à la distance parcourue.</p>
    <p>Sur du papier quadrillé, avancez de cinq cases vers le nord, puis de deux vers le sud. Vous avez parcouru sept cases, mais vous vous trouvez à trois cases au nord du départ. Pour un trajet plus complexe, notez séparément les déplacements sur les axes est-ouest et nord-sud.</p>
    <h3>Durée des transmissions : pourquoi faut-il attendre ?</h3>
    <p>Les signaux radio se déplacent à la vitesse de la lumière. Pourtant, selon la position des deux planètes, le <a href="${relay}">trajet entre la Terre et Mars</a> prend environ 3 à 22 minutes dans chaque sens. L’heure de réception d’un message diffère donc de celle de l’événement qu’il décrit.</p>
    <p>Imaginons un ordre envoyé à 9 h. Le signal met six minutes à l’aller et autant au retour. Le robot reçoit l’ordre à 9 h 06, effectue une vérification de deux minutes et répond à 9 h 08. Le centre reçoit la réponse à 9 h 14. Inscrire les quatre horaires sur une ligne aide à ne rien oublier.</p>
    <h3>Vie à bord : que devient l’eau ?</h3>
    <p>À bord de la Station spatiale internationale, le <a href="${station}">système de survie</a> récupère l’eau, en vérifie la qualité et la traite de nouveau si nécessaire. Une partie de l’eau purifiée peut être décomposée en hydrogène et en oxygène. Ce dernier sert à alimenter l’air que respire l’équipage.</p>
    <p>Supposons qu’un filtre fictif récupère 9 litres sur 10. Pour 40 litres traités, on récupère 36 litres et on en perd 4. Pour choisir un réservoir, on s’intéresse aux 36 litres. Pour prévoir le ravitaillement, ce sont les 4 litres manquants qui comptent.</p>
    <h3>Télémétrie : que disent les mesures ?</h3>
    <p>La télémétrie permet de transmettre des mesures à distance. Grâce au <a href="${network}">Deep Space Network</a>, la NASA reçoit des observations scientifiques et des données techniques envoyées par les sondes. Une photo montre ce que la caméra a vu. La température de la caméra renseigne sur le fonctionnement de l’appareil.</p>
    <p>Un capteur indique successivement 2, 2 et 14 degrés. La moyenne est de 6 degrés, alors que le capteur n’a jamais indiqué cette valeur. Seul le détail des mesures révèle la hausse soudaine.</p>
    <h3>Diagnostic : par où commencer ?</h3>
    <p>Deux caméras cessent d’envoyer des images au même instant. Elles ont chacune leur objectif, mais partagent une alimentation électrique. Vérifier cette alimentation est une première piste raisonnable. Cela ne prouve pas qu’elle est en panne. Dans les questions de logique, distinguez une hypothèse plausible de la seule explication compatible avec tous les indices.</p>
    <h3>Comment interpréter votre résultat ?</h3>
    <p>Chaque bonne réponse vaut un point. Il faut 7 bonnes réponses sur 10 pour réussir. Avec seulement deux questions par compétence, une erreur représente la moitié des points de la rubrique. Ce résultat ne mesure ni votre QI ni votre aptitude à travailler à la NASA.</p>
    <p>Après la dernière question, votre score et vos résultats par compétence s’affichent automatiquement. Pour chaque erreur, vous pouvez comparer votre réponse à la bonne réponse et lire l’explication. Aucune autre publicité ne s’affiche.</p>
    <h3>Une deuxième mission pour vous entraîner</h3>
    <p>Reprenez une question difficile en modifiant une seule donnée. Dans l’exemple du message envoyé vers Mars, imaginez que la vérification dure cinq minutes au lieu de deux. La réponse arrive alors à 9 h 17. Pouvez-vous expliquer pourquoi le délai n’augmente que de trois minutes ?</p>`,
  es: `
    <h3>¿A qué se dedica la NASA?</h3>
    <p>Cuando llega una foto de Marte a la Tierra, ¿quién ha decidido hacia dónde apuntar la cámara? Quizá una geóloga quiera examinar una capa de roca. El equipo de la misión debe averiguar si el vehículo puede acercarse, cuánta energía consumirá el trayecto y cuándo podrá enviar la imagen. En este desafío tendrás que tomar decisiones parecidas.</p>
    <p>Las siglas <a href="${agency}">NASA</a> corresponden a National Aeronautics and Space Administration. La agencia espacial civil de Estados Unidos inició sus actividades en 1958. Además de organizar vuelos tripulados, estudia la Tierra desde el espacio, desarrolla tecnologías para la aviación y envía sondas a lugares que ninguna persona ha visitado.</p>
    <h3>Cómo hacer la prueba</h3>
    <p>Para acceder a la prueba, mira dos anuncios breves. Después del primero, selecciona «Continuar» para ver el segundo. Cada una de las diez preguntas tiene cuatro opciones y una sola respuesta correcta. En cuanto elijas una, aparecerá la siguiente pregunta. No hay límite de tiempo ni puntos extra por responder antes. Lee bien qué se pide: el enunciado incluye todos los datos necesarios.</p>
    <p>Puedes cambiar de idioma al pie de la página sin perder tus respuestas. Si vuelves a cargar la página, empezarás de nuevo.</p>
    <h3>Navegación: ¿dónde terminó el recorrido?</h3>
    <p>La NASA eligió el cráter Jezero para el aterrizaje de <a href="${rover}">Perseverance</a>. Allí, un río desembocaba en un antiguo lago. Los sedimentos del delta podrían conservar indicios de vida microbiana del pasado. Al planificar la ruta, importa llegar a las rocas que interesa estudiar, aunque otro camino permita recorrer más distancia.</p>
    <p>Prueba a dibujar el recorrido en papel cuadriculado. Avanza cinco casillas hacia el norte y luego dos hacia el sur. Has recorrido siete casillas, pero estás a solo tres al norte del punto de partida. En rutas más complejas, anota por separado los movimientos de este a oeste y de norte a sur.</p>
    <h3>Tiempos de misión: ¿cuándo llegará la respuesta?</h3>
    <p>Las señales de radio viajan a la velocidad de la luz. Aun así, según la posición de los planetas, el <a href="${relay}">viaje entre la Tierra y Marte</a> dura entre 3 y 22 minutos aproximadamente en cada sentido. La hora en que recibes una noticia no coincide con la hora en que ocurrió el evento.</p>
    <p>Imagina que envías una orden a las 09:00. Si la señal tarda seis minutos en cada sentido, el vehículo recibe la orden a las 09:06. Realiza una comprobación de dos minutos y responde a las 09:08. La respuesta llega a las 09:14. Anotar las cuatro horas ayuda a no olvidar el viaje de vuelta.</p>
    <h3>Soporte vital: ¿qué ocurre con el agua?</h3>
    <p>En la Estación Espacial Internacional, el <a href="${station}">sistema de soporte vital</a> recupera agua, comprueba su calidad y vuelve a tratarla si hace falta. Parte del agua purificada se puede descomponer en hidrógeno y oxígeno. Este último permite abastecer de oxígeno a la tripulación.</p>
    <p>Supón que un filtro imaginario recupera 9 de cada 10 litros. Al procesar 40 litros, se recuperan 36 y se pierden 4. Para elegir la capacidad del depósito te interesan los 36 litros. Para calcular cuánta agua hay que reponer, te interesan los 4 que faltan.</p>
    <h3>Telemetría: ¿qué cuentan los datos?</h3>
    <p>La telemetría permite transmitir mediciones a distancia. A través de la <a href="${network}">Red del Espacio Profundo</a>, la NASA recibe observaciones científicas y datos técnicos de las sondas. Una foto muestra lo que captó una cámara. La temperatura de esa cámara puede dar pistas sobre su funcionamiento.</p>
    <p>Si un sensor registra 2, 2 y 14 grados, la media es de 6 grados. Sin embargo, ninguna lectura fue de 6. Al revisar los valores uno por uno, se ve un salto que la media por sí sola no revela.</p>
    <h3>Detección de fallos: ¿por dónde empezarías?</h3>
    <p>Dos cámaras dejan de enviar imágenes al mismo tiempo. Tienen objetivos distintos, pero comparten una fuente de alimentación. Conviene revisar primero esa fuente, aunque aún no hay pruebas de que haya fallado. En los problemas de lógica, distingue entre una causa posible y la única explicación que encaja con todas las pistas.</p>
    <h3>Cómo interpretar tu puntuación</h3>
    <p>Cada acierto vale un punto. Para aprobar necesitas 7 de 10. Como solo hay dos preguntas por habilidad, un error supone la mitad de los puntos de ese apartado. El resultado refleja tu desempeño en este intento. No mide tu coeficiente intelectual ni determina si podrías trabajar en la NASA.</p>
    <p>Al terminar, verás automáticamente tu puntuación total y los resultados de cada habilidad. Si te has equivocado, podrás comparar tu respuesta con la correcta y leer la explicación. No habrá más anuncios.</p>
    <h3>Una segunda misión para practicar</h3>
    <p>Vuelve a una pregunta que te haya costado y cambia un solo dato. En el ejemplo de la señal de radio, imagina que la comprobación dura cinco minutos en lugar de dos. Ahora la respuesta llega a las 09:17. ¿Puedes explicar por qué el tiempo total solo aumenta tres minutos?</p>`,
  it: `
    <h3>Di che cosa si occupa la NASA?</h3>
    <p>Quando sulla Terra arriva una foto di Marte, chi ha deciso dove puntare la fotocamera? Forse una geologa vuole esaminare uno strato di roccia. Il gruppo di lavoro a terra deve capire se il rover può avvicinarsi, quanta energia richiede il tragitto e quando sarà possibile trasmettere l’immagine. In questo quiz incontrerai problemi simili.</p>
    <p>La sigla <a href="${agency}">NASA</a> sta per National Aeronautics and Space Administration. L’agenzia spaziale civile degli Stati Uniti ha iniziato la sua attività nel 1958. Oltre a organizzare voli con equipaggio, osserva la Terra dallo spazio, sviluppa tecnologie per l’aviazione e invia sonde in luoghi che nessuno ha ancora visitato di persona.</p>
    <h3>Come si svolge il test</h3>
    <p>Per accedere al quiz, guarda due brevi annunci. Dopo il primo, seleziona «Continua» per vedere il secondo. Per ognuna delle dieci domande ci sono quattro opzioni e una sola risposta corretta. Appena scegli, compare la domanda successiva. Non ci sono limiti di tempo né punti extra per la velocità. Controlla bene che cosa devi trovare: il testo contiene tutti i dati necessari.</p>
    <p>Puoi cambiare lingua in fondo alla pagina senza perdere le risposte. Se invece ricarichi la pagina, il quiz ricomincia da capo.</p>
    <h3>Navigazione: dove è arrivato il rover?</h3>
    <p>La NASA ha scelto il cratere Jezero per l’atterraggio di <a href="${rover}">Perseverance</a>. Un tempo, in quel punto, un fiume sfociava in un lago. I sedimenti dell’antico delta potrebbero conservare tracce di vita microbica passata. Per chi pianifica il percorso, raggiungere le rocce più interessanti può contare più dei metri percorsi.</p>
    <p>Prova a disegnare un tragitto su un foglio a quadretti. Spostati di cinque quadretti verso nord e poi di due verso sud. Ne hai percorsi sette, ma ti trovi soltanto tre quadretti a nord della partenza. Per i tragitti più complessi, tieni separati gli spostamenti lungo gli assi est-ovest e nord-sud.</p>
    <h3>Tempi di missione: perché la risposta tarda ad arrivare?</h3>
    <p>I segnali radio viaggiano alla velocità della luce. Eppure, a seconda della posizione dei pianeti, per coprire la <a href="${relay}">distanza tra la Terra e Marte</a> impiegano da 3 a 22 minuti circa in ciascuna direzione. Quando ricevi un messaggio, l’evento descritto è già avvenuto da diversi minuti.</p>
    <p>Immagina di inviare un comando alle 09:00. Il segnale impiega sei minuti per tratta. Il rover lo riceve alle 09:06, esegue un controllo di due minuti e risponde alle 09:08. La risposta arriva alle 09:14. Scrivere i quattro orari in fila aiuta a non dimenticare il viaggio di ritorno.</p>
    <h3>Supporto vitale: che fine fa l’acqua?</h3>
    <p>Sulla Stazione Spaziale Internazionale, il <a href="${station}">sistema di supporto vitale</a> recupera l’acqua, ne controlla la qualità e, se necessario, ripete il trattamento. Una parte dell’acqua depurata si può scindere in idrogeno e ossigeno. L’ossigeno viene immesso nell’aria che respira l’equipaggio.</p>
    <p>Per esercitarti, immagina un filtro che recupera 9 litri su 10. Se ne tratti 40, ne recuperi 36 e ne perdi 4. Per scegliere la capacità del serbatoio ti servono i 36 litri. Per pianificare il rifornimento contano i 4 litri mancanti.</p>
    <h3>Telemetria: che cosa rivelano i numeri?</h3>
    <p>La telemetria permette di trasmettere misurazioni a distanza. Attraverso il <a href="${network}">Deep Space Network</a>, la NASA riceve dalle sonde osservazioni scientifiche e dati tecnici. Una fotografia mostra ciò che la fotocamera ha ripreso. La temperatura della fotocamera può dare indicazioni sul suo funzionamento.</p>
    <p>Un sensore rileva in sequenza 2, 2 e 14 gradi. La media è di 6 gradi, ma il sensore non ha mai registrato quel valore. Solo esaminando le singole letture si nota il brusco aumento.</p>
    <h3>Ricerca dei guasti: da dove partiresti?</h3>
    <p>Due fotocamere smettono di inviare immagini nello stesso istante. Hanno obiettivi diversi ma un alimentatore in comune. Controllare prima l’alimentatore è ragionevole, ma non hai ancora la prova che sia guasto. Nei quesiti di logica, distingui una causa plausibile dall’unica spiegazione compatibile con tutti gli indizi.</p>
    <h3>Come leggere il punteggio</h3>
    <p>Ogni risposta corretta vale un punto. Per superare il quiz ne servono 7 su 10. Ogni abilità viene valutata con due sole domande, quindi basta un errore per perdere metà dei punti di quella sezione. Il risultato non misura il tuo quoziente intellettivo e non indica se hai i requisiti per lavorare alla NASA.</p>
    <p>Dopo l’ultima domanda vedrai automaticamente il punteggio totale e i risultati per ogni abilità. Per ogni errore potrai confrontare la tua risposta con quella corretta e leggere la spiegazione. Non ci saranno altri annunci.</p>
    <h3>Una seconda missione per fare pratica</h3>
    <p>Riprendi una domanda che ti ha messo in difficoltà e modifica un solo dato. Nell’esempio del segnale radio, immagina che il controllo richieda cinque minuti anziché due. La risposta arriva alle 09:17. Sai spiegare perché il tempo totale aumenta di soli tre minuti?</p>`,
  pt: `
    <h3>O que faz a NASA?</h3>
    <p>Quando uma fotografia de Marte chega à Terra, quem escolheu o que fotografar? Talvez uma geóloga queira analisar uma camada de rocha. Para conseguir essa imagem, é preciso saber se o veículo de exploração pode chegar ao local, quanta energia vai gastar no percurso e quando poderá enviar a fotografia. São decisões como estas que inspiram o desafio.</p>
    <p>A sigla <a href="${agency}">NASA</a> vem de National Aeronautics and Space Administration. A agência espacial civil dos Estados Unidos iniciou as suas atividades em 1958. Além dos voos tripulados, estuda a Terra a partir do espaço, desenvolve tecnologias para a aviação e envia sondas a lugares onde nenhum ser humano esteve.</p>
    <h3>Como fazer o teste</h3>
    <p>Para ter acesso ao teste, veja dois anúncios curtos. Após o primeiro, selecione «Continuar» para ver o segundo. Cada uma das dez perguntas tem quatro opções e apenas uma resposta correta. Assim que escolher uma opção, surge a pergunta seguinte. Não há limite de tempo nem pontos extra pela rapidez. Antes de responder, confirme o que a pergunta pede. A pergunta inclui todos os dados necessários.</p>
    <p>É possível mudar de idioma no rodapé sem perder as respostas. Se atualizar a página, o teste recomeça do início.</p>
    <h3>Navegação: onde terminou o percurso?</h3>
    <p>A NASA escolheu a cratera Jezero para a chegada do veículo <a href="${rover}">Perseverance</a> a Marte. No passado, um rio desaguava ali num lago. Os sedimentos do antigo delta podem guardar vestígios de vida microbiana. Ao escolher uma rota, o mais importante pode ser chegar a certas rochas, mesmo que outro caminho permita percorrer uma distância maior.</p>
    <p>Experimente traçar um percurso em papel quadriculado. Avance cinco quadrados para norte e depois dois para sul. Percorreu sete quadrados, mas terminou apenas três quadrados a norte do ponto de partida. Em percursos mais longos, anote em separado os movimentos no eixo leste-oeste e no eixo norte-sul.</p>
    <h3>Tempo de missão: quanto demora a resposta?</h3>
    <p>Os sinais de rádio viajam à velocidade da luz. Mesmo assim, conforme a posição dos planetas, o <a href="${relay}">trajeto entre a Terra e Marte</a> demora cerca de 3 a 22 minutos em cada sentido. A hora de chegada de uma mensagem é diferente da hora em que o evento ocorreu.</p>
    <p>Imagine que envia um comando às 09:00. O sinal demora seis minutos em cada sentido. O veículo recebe o comando às 09:06, faz uma verificação de dois minutos e envia a resposta às 09:08. A resposta chega à Terra às 09:14. Anotar os quatro horários ajuda a não esquecer o tempo que o sinal leva a voltar.</p>
    <h3>Suporte de vida: o que acontece à água?</h3>
    <p>Na Estação Espacial Internacional, o <a href="${station}">sistema de suporte de vida</a> recupera água, verifica a qualidade e repete o tratamento sempre que necessário. A bordo, a eletrólise de parte da água purificada ajuda a manter o ar da cabine respirável para a tripulação.</p>
    <p>Para praticar, imagine um filtro que recupera 9 litros em cada 10. Depois de tratar 40 litros, sobram 36 e perdem-se 4. Para calcular a capacidade necessária de um reservatório, interessam os 36 litros. Para saber quanta água é preciso repor, contam os 4 litros em falta.</p>
    <h3>Telemetria: o que revelam os números?</h3>
    <p>A telemetria permite transmitir medições à distância. Através da rede de antenas <a href="${network}">Deep Space Network</a>, a NASA recebe observações científicas e dados técnicos das sondas. Uma fotografia mostra o que o instrumento captou. A temperatura do próprio instrumento pode ajudar a avaliar o seu funcionamento.</p>
    <p>Um sensor indica 2, 2 e 14 graus em três leituras consecutivas. A média é de 6 graus, mas nenhuma leitura foi de 6. Só ao observar os valores individuais se nota a subida repentina.</p>
    <h3>Diagnóstico: por onde começar?</h3>
    <p>Dois aparelhos deixam de enviar imagens ao mesmo tempo. Cada um tem a sua própria lente, mas ambos usam a mesma fonte de alimentação. Faz sentido verificar primeiro essa fonte. Isso não prova que exista uma falha na alimentação. Nas perguntas de lógica, procure distinguir uma causa possível da única explicação que corresponde a todas as pistas.</p>
    <h3>Como interpretar o resultado</h3>
    <p>Cada resposta correta vale um ponto. Para passar no teste, são necessários 7 pontos em 10. Cada área tem apenas duas perguntas, por isso um erro representa metade dos pontos dessa área. O resultado não mede o QI nem determina se alguém tem o perfil adequado para trabalhar na NASA.</p>
    <p>Após a última pergunta, a pontuação total e os resultados de cada competência aparecem automaticamente. Em caso de erro, pode comparar a sua resposta com a resposta correta e ler a explicação. Não há mais anúncios.</p>
    <h3>Uma segunda missão para praticar</h3>
    <p>Escolha uma pergunta que tenha causado alguma dificuldade e altere apenas um dado. No exemplo do sinal de rádio, imagine que a verificação demora cinco minutos em vez de dois. A resposta chega às 09:17. Consegue explicar por que motivo o tempo total aumenta apenas três minutos?</p>`,
};
