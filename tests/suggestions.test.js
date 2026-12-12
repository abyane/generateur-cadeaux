const output = document.querySelector("#test-results");
const tests = [];

function test(name, run) {
  tests.push({ name, run });
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function makeIdea(id, overrides = {}) {
  return {
    id,
    nom: id,
    description: "Idée de test.",
    ages: ["26-40"],
    relations: ["ami"],
    interets: ["cuisine"],
    budget: "25-50",
    occasions: ["anniversaire"],
    motsCles: id,
    ...overrides,
  };
}

const preferences = {
  relation: "ami",
  age: "26-40",
  interets: ["cuisine"],
  budget: "25-50",
  occasion: "anniversaire",
};

test("filtre sur l’âge et le budget avant le classement", () => {
  const catalogue = [
    ...Array.from({ length: 6 }, (_, index) => makeIdea(`bon-${index}`)),
    makeIdea("mauvais-age", { ages: ["18-25"] }),
    makeIdea("mauvais-budget", { budget: "50-100" }),
  ];
  const result = GiftSuggestions.suggest(catalogue, preferences, () => 0.5);
  assert(result.items.length === 6, "Les idées qui respectent les critères doivent rester.");
  assert(
    result.items.every((idea) => idea.id.startsWith("bon-")),
    "Les idées hors âge ou budget doivent être exclues.",
  );
});

test("score les intérêts, la relation et l’occasion", () => {
  const idea = makeIdea("score", {
    interets: ["cuisine", "cafe-the"],
    relations: ["ami"],
    occasions: ["anniversaire"],
  });
  const twoInterestPreferences = {
    ...preferences,
    interets: ["cuisine", "cafe-the"],
  };
  assert(
    GiftSuggestions.scoreIdea(idea, twoInterestPreferences) === 9,
    "Le score attendu est 2 intérêts × 3, plus la relation et l’occasion.",
  );
});

test("évite d’afficher plusieurs variantes du même concept", () => {
  const catalogue = [
    ...Array.from({ length: 6 }, (_, index) =>
      makeIdea(`concept-${index}`, { nom: `Concept ${index}` }),
    ),
    makeIdea("variante-concept-0", { nom: "Concept 0 — pour la maison" }),
  ];
  const result = GiftSuggestions.suggest(catalogue, preferences, () => 0.5);
  const uniqueNames = new Set(result.items.map((idea) => idea.nom.split(" — ")[0]));
  assert(uniqueNames.size === result.items.length, "Chaque idée affichée doit être distincte.");
});

test("élargit le budget avant les intérêts", () => {
  const catalogue = [makeIdea("strict")];
  for (let index = 0; index < 5; index += 1) {
    catalogue.push(makeIdea(`budget-${index}`, { budget: "50-100" }));
  }
  const result = GiftSuggestions.suggest(catalogue, preferences, () => 0.5);
  assert(result.items.length === 6, "Les idées des budgets voisins doivent compléter la liste.");
  assert(result.widening.budget, "L’élargissement du budget doit être signalé.");
  assert(!result.widening.interests, "Les intérêts ne doivent pas être élargis trop tôt.");
});

test("élargit aux intérêts proches si les budgets voisins ne suffisent pas", () => {
  const catalogue = [
    makeIdea("cuisine"),
    ...Array.from({ length: 5 }, (_, index) =>
      makeIdea(`the-${index}`, { interets: ["cafe-the"] }),
    ),
  ];
  const result = GiftSuggestions.suggest(catalogue, preferences, () => 0.5);
  assert(result.items.length === 6, "Les idées d’intérêts proches doivent compléter la liste.");
  assert(result.widening.interests, "L’élargissement aux intérêts proches doit être signalé.");
});

const failures = [];
for (const { name, run } of tests) {
  try {
    run();
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
  }
}

output.textContent = failures.length
  ? `ÉCHEC (${failures.length}/${tests.length})\n${failures.join("\n")}`
  : `Réussite : ${tests.length} tests passés.`;
