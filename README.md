# Générateur d’idées cadeaux

Petit site statique en français canadien pour trouver des idées cadeaux selon la
relation, l’âge, les intérêts, le budget et l’occasion. Il utilise uniquement
HTML, CSS, JavaScript et le catalogue local `data/cadeaux.json` : aucune API,
aucun compte et aucune étape de compilation.

## Prévisualiser le site

Comme la page charge le catalogue avec `fetch`, ouvre-la depuis un serveur local
plutôt qu’en double-cliquant sur `index.html` :

1. Installe Python 3 si nécessaire.
2. À la racine du projet, lance :

   ```sh
   python3 -m http.server 8000
   ```

3. Ouvre `http://localhost:8000` dans ton navigateur.
4. Pour exécuter les tests du moteur, ouvre
   `http://localhost:8000/tests/suggestions.test.html`.
5. Arrête le serveur avec `Ctrl+C`.

## Modifier le catalogue

`data/cadeaux.json` est la seule source des suggestions affichées. Le fichier
contient une liste d’objets avec les champs suivants :

```json
{
  "id": "exemple-idee-cadeau",
  "nom": "Une idée cadeau concrète",
  "description": "Une ou deux phrases utiles pour aider à choisir.",
  "ages": ["18-25", "26-40"],
  "relations": ["ami", "conjoint"],
  "interets": ["lecture"],
  "budget": "25-50",
  "occasions": ["anniversaire"],
  "motsCles": "idée cadeau lecture"
}
```

Ajoute ou modifie une idée dans ce fichier, sans virgule après le dernier
élément. Chaque `id` doit être unique. Garde les valeurs de `ages`, `relations`,
`interets`, `budget` et `occasions` conformes aux options du formulaire. Les
budgets sont des estimations par tranche, pas des prix garantis. Vérifie les
consignes d’âge et de sécurité du fabricant pour les idées destinées aux enfants.

Le champ facultatif `lienAmazon` peut contenir un lien direct vers un produit
Amazon.ca avec l’identifiant de suivi configuré, ou un lien court HTTPS de la
forme `https://link.amazon/XXXXXXXXX` généré dans les outils Partenaires
Amazon. Les liens courts sont conservés tels quels; vérifie qu’ils ont été
créés dans ton compte et qu’ils redirigent vers le bon produit. Les autres
domaines et formats ne sont pas acceptés. Sans lien valide, aucun bouton n’est
affiché : le site ne remplace pas ce lien par une recherche Amazon.
Le catalogue publié ne contient que les idées avec un lien affilié valide; seules
celles-ci sont proposées par le générateur. Le catalogue complet de 800 idées
demeure dans les fichiers Numbers et Excel de consultation.

Le classeur `data/catalogue-cadeaux.xlsx` est un export de consultation; le site
ne le lit pas. Le JSON demeure la référence utilisée par le générateur.

## Configurer les liens Amazon.ca

L’identifiant de suivi Amazon.ca est centralisé dans `js/config.js`. Utilise
uniquement l’identifiant fourni dans ton compte Partenaires Amazon.ca. Les
commissions dépendent de l’admissibilité du compte et des achats; vérifie les
exigences à jour dans la
[documentation officielle du programme](https://associates.amazon.ca/help/operating/agreement?language=fr_CA)
et adapte la page `pages/mentions-affiliation.html` à ta situation réelle.

## Pages de contenu et référencement

- `pages/a-propos.html` explique le fonctionnement du générateur.
- `pages/confidentialite.html` décrit le traitement local des réponses et les
  limites liées à l’hébergement et aux liens externes.
- `pages/mentions-affiliation.html` présente les règles de transparence et le
  fonctionnement des liens affiliés.
- `pages/guides-cadeaux.html` regroupe les guides éditoriaux du site.
- `pages/guide-choisir-un-cadeau.html` propose des conseils originaux.
- Les autres pages `pages/guide-*.html` approfondissent des occasions et des
  critères particuliers.
- Le répertoire contient dix guides individuels; leur nombre ne garantit pas
  l’acceptation au Programme Partenaires, qui évalue aussi leur qualité et leur
  valeur pour les lecteurs.
- `assets/cadeaux-og.svg` est la source de l’image de partage PNG.
- `assets/cadeaux-og.png` est l’image de partage utilisée par Open Graph.

Les balises Open Graph utilisent des chemins relatifs pour fonctionner depuis la
racine du projet. Après avoir choisi l’adresse publique, ajoute une balise
`og:url` absolue et remplace `og:image` par l’adresse absolue de l’image, puis
vérifie l’aperçu avec les outils de partage des plateformes visées.

## Publier gratuitement

Le site n’a pas été publié par ce projet. Avant de le mettre en ligne, complète
les coordonnées de contact de la page de confidentialité, vérifie la divulgation
d’affiliation, remplace l’identifiant provisoire seulement si tu es admissible,
et valide les liens et le catalogue.

### GitHub Pages

1. Crée un dépôt GitHub et envoie-y le contenu du projet.
2. Dans **Settings → Pages**, choisis le déploiement depuis une branche.
3. Sélectionne la branche principale et le dossier `/ (root)`, puis enregistre.
4. Une fois le site publié, teste l’accueil, les pages dans `pages/`, le catalogue
   JSON et les liens de recherche.

### Netlify

1. Crée un compte Netlify ou connecte ton dépôt Git.
2. Pour un déploiement manuel, dépose le dossier du projet dans l’interface
   Netlify; pour un déploiement continu, sélectionne le dépôt.
3. Laisse la commande de construction vide : le site est statique et n’a pas
   d’étape de compilation.
4. Vérifie les mêmes pages et ressources après le déploiement.
