// Use only for sites with this provider list and quiz setup.
const notices = {
  "en": [
    "Google Publisher Tag and Assertive Yield load across this site. Each career challenge also loads the Google Ads tag and uses Meta Pixel to record a page view and when the opening ad starts. These services may process cookies, advertising identifiers, your IP address, the page URL and information about ad interactions. Answers and scores are calculated in your browser and are not included in the start event.",
    "Use the privacy settings shown on the site where available. You can also block or delete cookies in your browser. Clearing site data removes saved items on this device. For questions about your information, contact us and include the page address, not your answers.",
    "In engineering, choosing an answer on question 1 and each multiple of ten starts a short ad to continue or see results. The plumbing and intelligence challenges each have one opening ad and one ad after each of their ten rounds. The answer review is included. If no ad is available, you can continue. %guideAccess% You never need to click on an ad or buy anything."
  ],
  "de": [
    "Auf allen Seiten laden wir Google Publisher Tag und Assertive Yield. Beim Quiz kommen Meta Pixel und das Conversion-Tracking von Google Ads hinzu. Diese Dienste können Cookies, Werbekennungen, IP-Adresse, Seitenadresse und Aktivitäten wie Anzeigenstarts verarbeiten. Antworten und Ergebnisse werden im Browser berechnet und nicht mit unseren Werbeereignissen übermittelt.",
    "Nutze die Datenschutzeinstellungen der Website, sofern verfügbar. Cookies lassen sich auch im Browser blockieren oder löschen. Beim Löschen der Websitedaten gehen gespeicherte Einträge auf diesem Gerät verloren. Bei Datenschutzfragen nenne uns bitte die Seitenadresse, nicht deine Antworten.",
    "Ein kurzer Werbespot öffnet das Quiz, ein weiterer schaltet dein Ergebnis frei. Die Erklärungen zu deinen Fehlern sind darin enthalten. Ratgeber und Werkzeuge sind ohne Ansehen einer Anzeige nutzbar. Du musst weder Anzeigen anklicken noch etwas kaufen."
  ],
  "fr": [
    "Google Publisher Tag et Assertive Yield sont chargés sur tout le site. Le quiz utilise aussi le pixel Meta et le suivi des conversions Google Ads. Ces services peuvent traiter des cookies, des identifiants publicitaires, votre adresse IP, l’adresse de la page et des événements comme le début d’une publicité. Vos réponses et votre score sont traités dans votre navigateur et ne figurent pas dans nos événements publicitaires.",
    "Utilisez les réglages de confidentialité du site lorsqu’ils sont proposés. Vous pouvez aussi bloquer ou supprimer les cookies dans votre navigateur. Effacer les données du site supprime les éléments enregistrés sur cet appareil. Pour toute question, indiquez-nous l’adresse de la page, sans joindre vos réponses.",
    "Une courte publicité permet de commencer le quiz et une autre d’accéder aux résultats. La correction de vos erreurs est incluse. Les guides et outils restent accessibles sans regarder de publicité. Vous n’avez pas à cliquer sur une annonce ni à acheter quoi que ce soit."
  ],
  "es": [
    "Google Publisher Tag y Assertive Yield se cargan en todo el sitio. La prueba también utiliza el píxel de Meta y el seguimiento de conversiones de Google Ads. Estos servicios pueden tratar cookies, identificadores publicitarios, la dirección IP, la URL de la página y eventos como el inicio de un anuncio. Las respuestas y la puntuación se procesan en el navegador y no se incluyen en nuestros eventos publicitarios.",
    "Utiliza las opciones de privacidad del sitio cuando estén disponibles. También puedes bloquear o eliminar las cookies en tu navegador. Si borras los datos del sitio, perderás los elementos guardados en este dispositivo. Para consultas sobre tus datos, envíanos la dirección de la página, no tus respuestas.",
    "Un anuncio breve te permite empezar la prueba y otro te da acceso a los resultados. La revisión de los errores está incluida. Puedes usar las guías y herramientas sin ver anuncios. No tienes que hacer clic en la publicidad ni comprar nada."
  ],
  "it": [
    "Google Publisher Tag e Assertive Yield vengono caricati in tutto il sito. Il quiz usa anche il pixel di Meta e il monitoraggio delle conversioni di Google Ads. Questi servizi possono trattare cookie, identificatori pubblicitari, indirizzo IP, URL della pagina ed eventi come l’avvio di un annuncio. Le risposte e il punteggio vengono elaborati nel browser e non sono inclusi nei nostri eventi pubblicitari.",
    "Usa le impostazioni di riservatezza del sito, se disponibili. Puoi anche bloccare o eliminare i cookie nel browser. Cancellando i dati del sito rimuovi gli elementi salvati su questo dispositivo. Per domande sui dati personali, inviaci l’indirizzo della pagina, non le risposte.",
    "Un breve annuncio ti permette di iniziare il quiz e un altro di vedere i risultati. La revisione degli errori è inclusa. Puoi usare guide e strumenti senza guardare annunci. Non devi fare clic sulla pubblicità né acquistare nulla."
  ],
  "pt": [
    "O Google Publisher Tag e o Assertive Yield são carregados em todo o site. O teste também utiliza o Pixel da Meta e o acompanhamento de conversões do Google Ads. Estes serviços podem tratar cookies, identificadores de publicidade, o endereço IP, o endereço da página e eventos como o início de um anúncio. As respostas e a pontuação são processadas no navegador e não fazem parte dos nossos eventos de publicidade.",
    "Use as opções de privacidade do site quando estiverem disponíveis. Também pode bloquear ou eliminar cookies no navegador. Ao apagar os dados do site, perde os itens guardados neste dispositivo. Em caso de dúvida sobre os seus dados, envie o endereço da página, sem incluir as respostas.",
    "Um anúncio curto dá acesso ao teste e outro aos resultados. A revisão dos erros está incluída. Pode usar os guias e as ferramentas sem ver anúncios. Não é preciso clicar na publicidade nem comprar nada."
  ]
};
export function publisherInfo(lang, { guideAccess = "Guides and tools are available without watching an ad." } = {}) {
  const [ads, choices, rewards] = notices[lang];
  return {
    ads: `<p>${ads}</p><p>${choices}</p>
      <p><a href="https://policies.google.com/technologies/partner-sites">Google ↗</a> · <a href="https://www.facebook.com/privacy/policy/">Meta ↗</a> · <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare ↗</a></p>`,
    rewards: `<p>${rewards.replace("%guideAccess%", guideAccess)}</p>`,
  };
}
