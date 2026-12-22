// The quiz records a page view. Article pages only need the pixel when an ad starts.
function initMetaPixel() {
  if (!window.fbq) {
    const fbq = window.fbq = function () {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    };
    window._fbq ||= fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }
  if (!initMetaPixel.initialised) {
    window.fbq("init", "843363384736830");
    initMetaPixel.initialised = true;
  }
}

function trackQuizStart() {
  try {
    initMetaPixel();
    window.fbq("trackCustom", "QuizStart");
    console.log("[QuizStart] Rewarded ad started; Meta event queued.");
  } catch (error) {
    console.warn("[QuizStart] Meta tracking failed.", error);
  }
}
