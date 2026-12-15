# Projet : générateur d'idées cadeaux en français (Canada)

Lis ce document en entier. Avant d'écrire du code, propose-moi un plan détaillé
étape par étape et attends ma validation. Je sais un peu coder : explique brièvement
ce que tu fais et pourquoi, en français.

## Contexte
- Je crée une page web gratuite qui suggère des idées cadeaux.
- Public : francophones du Canada (Québec en priorité). Prix en dollars canadiens.
- Modèle économique : liens d'affiliation (Amazon.ca au départ), plus tard d'autres
  boutiques canadiennes. Pas de publicité au lancement.
- Budget : zéro. Hébergement gratuit (GitHub Pages ou Netlify).

## Ce que fait la page (première version)
1. Le visiteur remplit un formulaire court :
   - Pour qui (relation) : conjoint·e, mère, père, ami·e, collègue, enfant, amoureux·se, grand-parent
   - Âge (tranches) : 0-2, 3-5, 6-9, 10-13, 14-17, 18-25, 26-40, 41-60, 61 et plus
   - Centres d'intérêt (plusieurs choix) : cuisine, sport, plein air, lecture, jeux vidéo,
     jeux de société, musique, mode, beauté et bien-être, déco, techno, voyage, jardinage,
     art et bricolage, animaux, café et thé
   - Budget : moins de 25 $, 25-50 $, 50-100 $, 100-200 $, plus de 200 $
   - Occasion (facultatif) : anniversaire, Noël, Saint-Valentin, fête des Mères,
     fête des Pères, remerciement, pendaison de crémaillère
2. Il clique sur « Trouver des idées ».
3. La page affiche 6 à 9 idées classées de la plus pertinente à la moins pertinente.
   Pour chacune : nom, courte description (1-2 phrases), pourquoi elle correspond
   (ex. « Parce qu'elle aime le plein air »), fourchette de prix, bouton « Voir les options ».
4. Bouton « Autres idées » pour afficher les suivantes, et « Recommencer ».

## Les données : un catalogue local, sans IA en direct
- IMPORTANT : les suggestions affichées sur le site proviennent uniquement du catalogue
  `data/cadeaux.json` : la première version n'appelle aucune API d'IA en direct. Une API ou une IA
  peut être utilisée si nécessaire pour aider à préparer ou compléter le catalogue, mais les
  idées retenues doivent être vérifiées et enregistrées dans ce fichier. Chaque visite doit rester
  gratuite pour moi.
- Crée un catalogue de départ d'environ 800 idées variées, réalistes au Canada, avec pour chacune :
  `id`, `nom`, `description`, `ages` (liste de tranches), `relations`, `interets`,
  `budget` (tranche), `occasions`, `motsCles` (pour le lien de recherche).
- Le format doit me permettre d'ajouter ou modifier des idées facilement à la main.
- Ne mets PAS de liens vers des produits précis ni de prix exacts inventés : ils changent
  et deviennent faux. Utilise des fourchettes de prix et des liens de recherche (voir plus bas).

## L'algorithme de suggestion
- Filtre d'abord ce qui est éliminatoire : tranche d'âge et budget.
- Puis attribue un score : +3 par centre d'intérêt commun, +2 si la relation correspond,
  +1 si l'occasion correspond. Trie par score.
- Ajoute un peu de variété (ne pas toujours afficher les mêmes idées à égalité de score).
- Si moins de 6 résultats, élargis automatiquement (budget voisin, puis intérêts proches)
  et indique-le au visiteur.
- Écris ce code dans un fichier séparé et testable (ex. `js/suggestions.js`), avec quelques
  tests simples.

## Liens d'affiliation
- Le bouton « Voir les options » mène à une recherche Amazon.ca construite à partir des
  `motsCles`, avec mon identifiant de partenaire en paramètre.
- Mets l'identifiant dans UNE seule variable de configuration (ex. `config.js`,
  valeur provisoire `MON-ID-20`), pour que je puisse le changer en un seul endroit.
- Les liens s'ouvrent dans un nouvel onglet avec `rel="sponsored noopener"`.
- Affiche une mention claire, visible près des résultats et en bas de page, indiquant que
  la page contient des liens affiliés et que je peux toucher une commission. Je vérifierai
  moi-même la formulation exacte exigée par le programme Partenaires d'Amazon.ca.

## Design
- En français, ton chaleureux et simple, tutoiement.
- Pensé d'abord pour le téléphone (la majorité des visiteurs), puis ordinateur.
- Rapide et léger. Lisible : bon contraste, grandes zones cliquables.
- Accessible : vrais `label` sur les champs, navigation au clavier, textes alternatifs.
- Style propre et festif sans être chargé. Pas d'images de marques ni de logos de tiers.

## Référencement (SEO)
- Balises `title`, `meta description`, Open Graph, `lang="fr-CA"`.
- Un texte d'introduction utile sous le générateur (comment bien choisir un cadeau).
- Prévois une structure qui me permettra plus tard de générer des pages statiques ciblées
  à partir du catalogue (ex. « Idées cadeaux pour une mère qui aime le jardinage, moins de 50 $ »).
  Ne les crée pas encore : propose juste comment faire.
- Pages simples : « À propos », « Mentions et affiliation », « Confidentialité ».

## Vie privée
- Aucune donnée du formulaire n'est envoyée ni stockée : tout se passe dans le navigateur.
- Pas de témoins (cookies) ni d'outil de statistiques dans cette version.
- Dis-le clairement dans la page « Confidentialité ».

## Contraintes techniques
- HTML, CSS et JavaScript simples, sans framework et sans étape de compilation.
- Structure claire : `index.html`, `css/`, `js/`, `data/`, `pages/`.
- Fonctionne en ouvrant les fichiers localement et une fois en ligne.
- Un `README.md` en français qui explique : comment voir le site en local, comment ajouter
  une idée au catalogue, comment changer l'identifiant d'affiliation, comment publier
  sur GitHub Pages ou Netlify.

## Ce que tu ne dois pas faire
- Aucun appel à une API depuis le site; pas de clé API, de serveur ou de base de données
  dans la première version. Une API ou une IA peut uniquement aider à préparer le catalogue
  hors du site, si nécessaire.
- Pas de produits, prix ou avis inventés présentés comme réels.
- Pas de dépendances inutiles.
- Ne publie rien en ligne et ne crée aucun compte à ma place : tu me donnes les étapes.

## Façon de travailler
1. Propose le plan (fichiers, étapes, choix techniques) et attends mon accord.
2. Construis étape par étape. Après chaque étape, dis-moi quoi tester et comment.
3. Commence par le formulaire et l'algorithme avec 15 idées, puis complète le catalogue jusqu'à
   environ 800 idées.
4. Si une information manque ou qu'un choix est important, pose-moi la question au lieu
   de deviner.

## Critères de réussite de la première version
- Je remplis le formulaire sur mon téléphone et j'obtiens au moins 6 idées pertinentes
  en moins d'une seconde.
- Changer l'âge ou le budget change visiblement les résultats.
- Les liens mènent à une recherche Amazon.ca contenant mon identifiant.
- La mention d'affiliation est visible.
- Je peux ajouter une idée au catalogue en modifiant un seul fichier.
