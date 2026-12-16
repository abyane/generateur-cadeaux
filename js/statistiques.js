// Mesure d'audience Google Analytics 4, chargée seulement après consentement.
(function () {
  const MEASUREMENT_ID = "G-D5WRF8TFW0";
  const STORAGE_KEY = "consentement-statistiques";

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;

  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });

  let loaded = false;
  function loadAnalytics() {
    if (loaded) return;
    loaded = true;
    gtag("consent", "update", { analytics_storage: "granted" });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    document.head.append(script);
    gtag("js", new Date());
    gtag("config", MEASUREMENT_ID);
  }

  function readChoice() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function saveChoice(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Le choix ne sera pas mémorisé si le stockage est bloqué.
    }
  }

  function policyUrl() {
    return window.location.pathname.includes("/pages/")
      ? "confidentialite.html"
      : "pages/confidentialite.html";
  }

  function showBanner() {
    if (document.querySelector(".consent-banner")) return;
    const banner = document.createElement("div");
    banner.className = "consent-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Choix des témoins de statistiques");

    const text = document.createElement("p");
    text.append(
      "On aimerait mesurer la fréquentation du site avec Google Analytics pour l’améliorer. Acceptes-tu ces témoins de statistiques? ",
    );
    const link = document.createElement("a");
    link.href = policyUrl();
    link.textContent = "En savoir plus";
    text.append(link);

    const actions = document.createElement("div");
    actions.className = "consent-banner__actions";
    const accept = document.createElement("button");
    accept.type = "button";
    accept.textContent = "Accepter";
    const refuse = document.createElement("button");
    refuse.type = "button";
    refuse.className = "button-secondary";
    refuse.textContent = "Refuser";

    accept.addEventListener("click", () => {
      saveChoice("oui");
      banner.remove();
      loadAnalytics();
    });
    refuse.addEventListener("click", () => {
      saveChoice("non");
      banner.remove();
    });

    actions.append(accept, refuse);
    banner.append(text, actions);
    document.body.append(banner);
  }

  window.gererTemoinsStatistiques = function () {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    showBanner();
  };

  function init() {
    const choice = readChoice();
    if (choice === "oui") loadAnalytics();
    else if (choice !== "non") showBanner();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
