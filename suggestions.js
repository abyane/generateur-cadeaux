(function (global) {
  const budgetOrder = ["moins-25", "25-50", "50-100", "100-200", "plus-200"];
  const relatedInterests = {
    cuisine: ["cafe-the", "jardinage", "art-bricolage", "jeux-de-societe"],
    sport: ["plein-air", "beaute-bien-etre", "voyage"],
    "plein-air": ["sport", "jardinage", "animaux", "voyage"],
    lecture: ["jeux-de-societe", "musique", "art-bricolage", "voyage"],
    "jeux-video": ["techno", "musique", "jeux-de-societe"],
    "jeux-de-societe": ["lecture", "jeux-video", "art-bricolage"],
    musique: ["jeux-video", "jeux-de-societe", "art-bricolage"],
    mode: ["beaute-bien-etre", "voyage", "deco"],
    "beaute-bien-etre": ["sport", "mode", "cafe-the"],
    deco: ["jardinage", "art-bricolage", "cafe-the"],
    techno: ["jeux-video", "musique", "voyage"],
    voyage: ["plein-air", "mode", "lecture", "techno"],
    jardinage: ["plein-air", "cuisine", "deco", "art-bricolage"],
    "art-bricolage": ["deco", "lecture", "mode", "jardinage"],
    animaux: ["plein-air", "jardinage"],
    "cafe-the": ["cuisine", "beaute-bien-etre", "deco"],
  };
  const minimumResults = 6;

  function scoreIdea(idea, preferences) {
    const commonInterests = idea.interets.filter((interest) =>
      preferences.interets.includes(interest),
    ).length;
    const relationMatch = idea.relations.includes(preferences.relation);
    const occasionMatch =
      Boolean(preferences.occasion) && idea.occasions.includes(preferences.occasion);

    return commonInterests * 3 + (relationMatch ? 2 : 0) + (occasionMatch ? 1 : 0);
  }

  function shuffle(items, random) {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
  }

  function rankByScore(ideas, preferences, random) {
    const scoreGroups = new Map();
    for (const idea of ideas) {
      const score = scoreIdea(idea, preferences);
      if (!scoreGroups.has(score)) {
        scoreGroups.set(score, []);
      }
      scoreGroups.get(score).push(idea);
    }

    return [...scoreGroups.keys()]
      .sort((left, right) => right - left)
      .flatMap((score) => shuffle(scoreGroups.get(score), random));
  }

  function conceptName(idea) {
    return idea.nom.split(" — ")[0].trim().toLocaleLowerCase();
  }

  function suggest(catalogue, preferences, random = Math.random) {
    if (!Array.isArray(catalogue)) {
      throw new TypeError("Le catalogue doit être une liste d’idées.");
    }
    if (!budgetOrder.includes(preferences.budget)) {
      throw new RangeError("La tranche de budget n’est pas reconnue.");
    }

    const selectedInterests = new Set(preferences.interets);
    const ageEligible = catalogue.filter((idea) => idea.ages.includes(preferences.age));
    const matchesSelectedInterests = (idea) =>
      selectedInterests.size === 0 ||
      idea.interets.some((interest) => selectedInterests.has(interest));
    const inBudget = (idea, allowedBudgets) => allowedBudgets.has(idea.budget);
    const allowedBudgets = new Set([preferences.budget]);
    const selectedIdeas = new Map();
    const selectedConcepts = new Set();

    const addIdeas = (ideas) => {
      const concepts = new Map();
      for (const idea of ideas) {
        const name = conceptName(idea);
        if (!selectedConcepts.has(name)) {
          if (!concepts.has(name)) {
            concepts.set(name, []);
          }
          concepts.get(name).push(idea);
        }
      }

      for (const [name, variants] of concepts) {
        const index = Math.min(variants.length - 1, Math.floor(random() * variants.length));
        const idea = variants[index];
        selectedIdeas.set(idea.id, idea);
        selectedConcepts.add(name);
      }
    };

    const strictCandidates = ageEligible.filter(
      (idea) => idea.budget === preferences.budget && matchesSelectedInterests(idea),
    );
    addIdeas(strictCandidates);
    const strictCount = selectedIdeas.size;
    let budgetExpanded = false;
    let interestsExpanded = false;
    let allInterestsExpanded = false;

    if (selectedIdeas.size < minimumResults) {
      const selectedBudgetIndex = budgetOrder.indexOf(preferences.budget);
      for (let distance = 1; distance < budgetOrder.length; distance += 1) {
        for (const index of [selectedBudgetIndex - distance, selectedBudgetIndex + distance]) {
          if (budgetOrder[index]) {
            allowedBudgets.add(budgetOrder[index]);
            budgetExpanded = true;
          }
        }

        addIdeas(
          ageEligible.filter(
            (idea) => inBudget(idea, allowedBudgets) && matchesSelectedInterests(idea),
          ),
        );
        if (selectedIdeas.size >= minimumResults) {
          break;
        }
      }
    }

    if (selectedIdeas.size < minimumResults && selectedInterests.size) {
      interestsExpanded = true;
      const interestOptions = new Set(selectedInterests);
      for (const interest of selectedInterests) {
        for (const related of relatedInterests[interest] ?? []) {
          interestOptions.add(related);
        }
      }

      addIdeas(
        ageEligible.filter(
          (idea) =>
            inBudget(idea, allowedBudgets) &&
            idea.interets.some((interest) => interestOptions.has(interest)),
        ),
      );
    }

    if (selectedIdeas.size < minimumResults) {
      allInterestsExpanded = selectedInterests.size > 0;
      addIdeas(ageEligible.filter((idea) => inBudget(idea, allowedBudgets)));
    }

    return {
      items: rankByScore([...selectedIdeas.values()], preferences, random),
      widening: {
        budget: budgetExpanded,
        interests: interestsExpanded,
        allInterests: allInterestsExpanded,
        strictCount,
      },
    };
  }

  global.GiftSuggestions = Object.freeze({ scoreIdea, suggest });
})(window);
