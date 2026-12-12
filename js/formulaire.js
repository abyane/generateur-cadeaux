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
        return catalogue;
      })
      .catch((error) => {
        cataloguePromise = undefined;
        throw error;
      });
  }
  return cataloguePromise;
}

function getSelectedLabels(name) {
  return [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((input) =>
    input.closest("label").textContent.trim(),
  );
}

function getOptionLabel(name) {
  const select = form.elements.namedItem(name);
  return select.options[select.selectedIndex].textContent.trim();
}

function getReason(idea, preferences) {
  const matchingInterests = idea.interets.filter((interest) =>
    preferences.interets.includes(interest),
  );
  const interestLabels = new Map(
    [...form.querySelectorAll('input[name="interets"]:checked')].map((input) => [
      input.value,
      input.closest("label").textContent.trim(),
    ]),
  );
  const reasons = [];

  if (matchingInterests.length) {
    const matchedLabels = matchingInterests
      .map((interest) => interestLabels.get(interest) ?? interest)
      .map((label) => `« ${label} »`)
      .join(", ")
      .replace(/, ([^,]*)$/, " et $1");
    reasons.push(`Parce que tu as sélectionné ${matchedLabels}.`);
  } else {
    reasons.push(
      `Une idée qui correspond au lien choisi : ${getOptionLabel("relation").toLowerCase()}.`,
    );
  }

  if (preferences.occasion && idea.occasions.includes(preferences.occasion)) {
    reasons.push(`Pour marquer l’occasion « ${getOptionLabel("occasion").toLowerCase()} ».`);
  }

  return reasons.join(" ");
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

  const reason = document.createElement("p");
  reason.className = "gift-card__reason";
  reason.textContent = getReason(idea, preferences);
  card.append(reason);

  const link = document.createElement("a");
  link.className = "gift-card__link";
  const affiliateId = window.APP_CONFIG.affiliateId;
  const search = new URLSearchParams({
    k: idea.motsCles,
    tag: affiliateId,
  });
  link.href = `https://www.amazon.ca/s?${search.toString()}`;
  link.target = "_blank";
  link.rel = "sponsored noopener";
  link.textContent = "Voir les options";
  card.append(link);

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
