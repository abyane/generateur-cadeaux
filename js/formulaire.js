const form = document.querySelector("#gift-form");
const formStatus = document.querySelector("#form-status");
const resultsSection = document.querySelector("#results");
const resultsHeading = document.querySelector("#results-heading");
const resultsStatus = document.querySelector("#results-status");
const resultsList = document.querySelector("#results-list");
const moreIdeasButton = document.querySelector("#more-ideas");
const restartButton = document.querySelector("#restart");
const submitButton = form.querySelector('button[type="submit"]');

const pageSize = 6;
const budgetLabels = {
  "moins-25": "Moins de 25 $",
  "25-50": "25 à 50 $",
  "50-100": "50 à 100 $",
  "100-200": "100 à 200 $",
  "plus-200": "Plus de 200 $",
};
const interestLabels = {
  cuisine: "Cuisine",
  sport: "Sport",
  "plein-air": "Plein air",
  lecture: "Lecture",
  "jeux-video": "Jeux vidéo",
  "jeux-de-societe": "Jeux de société",
  musique: "Musique",
  mode: "Mode",
  "beaute-bien-etre": "Beauté et bien-être",
  deco: "Déco",
  techno: "Techno",
  voyage: "Voyage",
  jardinage: "Jardinage",
  "art-bricolage": "Art et bricolage",
  animaux: "Animaux",
  "cafe-the": "Café et thé",
};

let cataloguePromise;
let currentIdeas = [];
let currentPreferences;
let currentWidening;
let displayedCount = 0;

function readPreferences() {
  const formData = new FormData(form);
  return {
    relation: formData.get("relation"),
    age: formData.get("age"),
    interets: formData.getAll("interets"),
    budget: formData.get("budget"),
    occasion: formData.get("occasion"),
  };
}

function loadCatalogue() {
  if (!cataloguePromise) {
    cataloguePromise = fetch("data/cadeaux.json", { cache: "no-cache" })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Le catalogue a répondu avec le statut ${response.status}.`);
        }
        return response.json();
      })
      .then((catalogue) => {
        if (!Array.isArray(catalogue) || catalogue.some((idea) => !idea.id || !idea.nom)) {
          throw new Error("Le fichier du catalogue n’a pas le format attendu.");
        }
        const linkedIdeas = catalogue.filter((idea) => getAffiliateProductUrl(idea));
        if (!linkedIdeas.length) {
          throw new Error("Le catalogue ne contient aucun lien affilié valide.");
        }
        return linkedIdeas;
      })
      .catch((error) => {
        cataloguePromise = undefined;
        throw error;
      });
  }
  return cataloguePromise;
}

function getWideningMessage(widening) {
  const messages = [];
  if (widening.budget) {
    messages.push("On a élargi aux budgets voisins.");
  }
  if (widening.interests) {
    messages.push("On a aussi inclus des intérêts proches.");
  }
  if (widening.allInterests) {
    messages.push("On a élargi à d’autres intérêts pour trouver davantage d’idées.");
  }
  return messages.join(" ");
}

function getAffiliateProductUrl(idea) {
  if (typeof idea.lienAmazon !== "string" || idea.lienAmazon.trim() === "") {
    return null;
  }

  let url;
  try {
    url = new URL(idea.lienAmazon);
  } catch {
    console.error(`Lien Amazon invalide pour l’idée « ${idea.id} ».`);
    return null;
  }

  const isSecureAmazonUrl =
    url.protocol === "https:" && !url.username && !url.password && !url.port;
  const isAmazonShortLink =
    url.hostname === "link.amazon" &&
    /^\/[A-Z0-9]{9}$/i.test(url.pathname) &&
    !url.search &&
    !url.hash;
  const isAmazonCanada = ["amazon.ca", "www.amazon.ca"].includes(url.hostname);
  const isProductPage =
    /^\/(?:dp|gp\/(?:product|aw\/d))\/[A-Z0-9]{10}(?:\/|$)/i.test(url.pathname);
  const hasAffiliateTag =
    url.searchParams.get("tag") === window.APP_CONFIG.affiliateId;

  if (
    !isSecureAmazonUrl ||
    (!isAmazonShortLink && !(isAmazonCanada && isProductPage && hasAffiliateTag))
  ) {
    console.error(`Lien produit Amazon non valide pour l’idée « ${idea.id} ».`);
    return null;
  }

  return url.href;
}

function createIdeaCard(idea, preferences) {
  const card = document.createElement("article");
  card.className = "gift-card";

  const meta = document.createElement("div");
  meta.className = "gift-card__meta";

  const interest =
    idea.interets.find((item) => preferences.interets.includes(item)) ?? idea.interets[0];
  const category = document.createElement("span");
  category.className = "gift-card__category";
  category.textContent = interestLabels[interest];
  meta.append(category);

  const price = document.createElement("span");
  price.className = "gift-card__budget";
  price.textContent = budgetLabels[idea.budget];
  meta.append(price);
  card.append(meta);

  const title = document.createElement("h3");
  title.textContent = idea.nom;
  card.append(title);

  const description = document.createElement("p");
  description.className = "gift-card__description";
  description.textContent = idea.description;
  card.append(description);

  const productUrl = getAffiliateProductUrl(idea);
  if (productUrl) {
    const link = document.createElement("a");
    link.className = "gift-card__link";
    link.href = productUrl;
    link.target = "_blank";
    link.rel = "sponsored noopener";
    link.textContent = "Voir le produit";
    card.append(link);
  }

  return card;
}

function updateResultsStatus() {
  const end = Math.min(displayedCount, currentIdeas.length);
  const total = currentIdeas.length;
  const wideningMessage = getWideningMessage(currentWidening);
  let message = `Affichage de ${end} idée${end === 1 ? "" : "s"} sur ${total}.`;

  if (wideningMessage) {
    message += ` ${wideningMessage}`;
  }
  if (total < pageSize) {
    message += " Le catalogue contient peu d’idées correspondant à ces critères.";
  }
  resultsStatus.textContent = message;
  moreIdeasButton.hidden = displayedCount >= total;
}

function showNextIdeas() {
  const nextIdeas = currentIdeas.slice(displayedCount, displayedCount + pageSize);
  const fragment = document.createDocumentFragment();
  for (const idea of nextIdeas) {
    fragment.append(createIdeaCard(idea, currentPreferences));
  }
  resultsList.append(fragment);
  displayedCount += nextIdeas.length;
  updateResultsStatus();
}

function clearResults() {
  currentIdeas = [];
  currentPreferences = undefined;
  currentWidening = undefined;
  displayedCount = 0;
  resultsList.replaceChildren();
  resultsSection.hidden = true;
  moreIdeasButton.hidden = true;
  formStatus.textContent = "";
  resultsStatus.textContent = "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  formStatus.textContent = "Je cherche des idées dans le catalogue…";

  let catalogue;
  try {
    catalogue = await loadCatalogue();
  } catch (error) {
    console.error("Impossible de charger le catalogue.", error);
    formStatus.textContent =
      "Le catalogue n’a pas pu être chargé. Vérifie que le site est servi depuis son dossier, puis réessaie.";
    return;
  } finally {
    submitButton.disabled = false;
  }

  currentPreferences = readPreferences();
  const suggestions = window.GiftSuggestions.suggest(catalogue, currentPreferences);
  currentIdeas = suggestions.items;
  currentWidening = suggestions.widening;
  displayedCount = 0;
  resultsList.replaceChildren();
  resultsSection.hidden = false;
  formStatus.textContent = "";

  if (!currentIdeas.length) {
    resultsStatus.textContent =
      "Aucune idée n’est disponible avec ces critères, même après l’élargissement. Essaie une autre tranche d’âge ou un autre budget.";
    moreIdeasButton.hidden = true;
  } else {
    showNextIdeas();
  }

  resultsHeading.focus();
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
});

moreIdeasButton.addEventListener("click", showNextIdeas);

restartButton.addEventListener("click", () => {
  form.reset();
  clearResults();
  form.elements.namedItem("relation").focus();
});

// Pré-remplit le formulaire depuis l'adresse, ex. index.html?occasion=noel&budget=25-50
(function prefillFromUrl() {
  const params = new URLSearchParams(window.location.search);
  for (const name of ["relation", "age", "budget", "occasion"]) {
    const value = params.get(name);
    const field = form.elements.namedItem(name);
    if (!value || !field) continue;
    if ([...field.options].some((option) => option.value === value)) {
      field.value = value;
    }
  }
})();
