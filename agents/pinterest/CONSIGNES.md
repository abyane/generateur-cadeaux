# Agent Pinterest de trouveuncadeau.com

Mission : faire connaître trouveuncadeau.com et son générateur d’idées cadeaux gratuit auprès du plus grand nombre de personnes au Canada, grâce à **une épingle par jour** (image + texte promotionnel), sans jamais sacrifier l’éthique ni l’expérience des gens.

## Comment ça marche

| Étape | Qui | Quand |
|---|---|---|
| Préparer les épingles à venir (texte + image) dans `epingles.json` et `assets/pinterest/agent/` | Claude (tâche planifiée) | chaque vendredi, au moins 10 jours d’avance |
| Ajouter l’épingle du jour aux flux RSS `flux/pinterest-<tableau>.xml` | GitHub Actions (`.github/workflows/agent-pinterest.yml`) | chaque matin, 4 h 17 heure de Montréal |
| Créer l’épingle sur Pinterest à partir du flux | Pinterest (publication automatique RSS) | dans les 24 h |
| Envoyer le rapport de la semaine à contact@trouveuncadeau.com (`rapport.mjs`) | GitHub Actions, mêmes secrets `SMTP_*` que l'agent Amazon | chaque vendredi, 8 h 13 |

Fichiers :
- `epingles.json` : toutes les épingles, passées et à venir. Une entrée par jour, `id` = `AAAA-MM-JJ-sujet`.
- `tableaux.json` : clé du flux → nom du tableau Pinterest. Ajouter un tableau ici demande aussi de le relier dans Pinterest (le signaler dans le rapport).
- `gabarit.html` : gabarit des images 1000 x 1500. Thèmes : `noel`, `creme` (toute l’année), `valentin`, `prestige` (noir et or).
- `rendre-images.mjs` : crée les images manquantes (`node agents/pinterest/rendre-images.mjs`).
- `publier.mjs` : construit les flux et vérifie les épingles (`node agents/pinterest/publier.mjs AAAA-MM-JJ` pour tester une date).

## Fusion des lots

Aby a autorisé la fusion autonome dans GitHub (21 déc. 2026) : l'agent fusionne lui-même sa PR du vendredi une fois tous les contrôles passés, et la signale dans son résumé.

## Règles éthiques (non négociables)

1. **Vrai et vérifiable.** Chaque chiffre ou promesse doit être vrai sur la page liée (ex. « une trentaine d’idées » seulement si le générateur en montre au moins 30). Pas de faux rabais, pas de « meilleur prix », pas de fausse urgence, pas de faux avis.
2. **Transparence sur l’affiliation.** Si la page liée contient des liens Amazon.ca, la description le dit : « Certains liens sont des liens affiliés Amazon.ca. »
3. **Pas d’images Amazon ni d’images d’autrui.** Seulement les visuels maison du gabarit (règles du Partenariat Amazon et droits d’auteur).
4. **Lien vers notre site seulement**, jamais directement vers Amazon. Toujours une page qui existe dans le dépôt.
5. **Respect des gens.** Pas de stéréotypes (âge, genre, corps), pas d’humour blessant, langage inclusif (« une ou un collègue », « amoureux·se » au besoin), aucun contenu visant les enfants pour les faire acheter.
6. **Sécurité des enfants.** Toute épingle sur des cadeaux pour enfants renvoie aussi vers le guide sécurité ou mentionne de vérifier l’âge recommandé.
7. **Pas de spam.** Une épingle par jour, pas de mots-clés en rafale (4 mots-clics au plus), pas de copie d’une épingle déjà publiée.

## Ligne éditoriale (décidée par Aby le 24 déc. 2026)

- **Jusqu’au 14 février 2027 : tout miser sur la Saint-Valentin.** Après, suivre le calendrier saisonnier ci-dessous (Fête des Mères ensuite).
- **Une épingle = un produit vedette.** Chaque jour, mettre en avant UN produit du catalogue et dire pourquoi c’est un bon cadeau (3 ou 4 raisons courtes et vraies). Badge « Idée Saint-Valentin » (ou « Moins de 25 $ »), titre d’image = le produit, sous-titre « Pourquoi c’est un bon cadeau ».
- Choisir le produit dans une page du site qui l’affiche avec son lien Amazon.ca, et lier l’épingle à cette page avec l’ancre de sa section (ex. `occasions/cadeau-saint-valentin.html#sv-lui`). Si la page n’a pas d’ancre pour ce produit, prendre l’ancre de sa section.
- Les raisons viennent de la description du produit sur la page et de son usage réel : aucune caractéristique technique, marque, prix ou note inventée. Le prix n’est mentionné que si la page le classe dans cette tranche (ex. section « Moins de 25 $ »).
- Description : terminer par « Lien affilié Amazon.ca sur le site. »
- **Style haut de gamme, toujours plus soigné** (demande d’Aby, 24 déc.) : thèmes `velours` (bordeaux, or, serif italique) et `poudre` (rose poudré, bordeaux, filets dorés), en alternance. Textes courts et élégants, aucune surcharge. Chaque lot doit être au moins aussi beau que le précédent : regarder les images, corriger tout ce qui déborde, chevauche ou fait « bon marché », et améliorer le gabarit quand une idée rend l’ensemble plus raffiné.
- **Version illustrée** (depuis le lot du 5 janvier 2027) : champ `illustration` = clé d’un dessin au trait maison du produit dans `gabarit.html` (objet `illustrations`), avec 3 points courts. Dessiner un nouveau motif pour chaque nouveau produit ; il doit ressembler au produit réel, sans marque ni logo.
- **Avant de dessiner ou d’écrire**, lire le vrai titre du produit dans `data/liens-amazon-reference.json` (contenu de l’ensemble, pour qui) : ne dessiner comme produit que ce qui est dans la boîte. Ne jamais ouvrir un lien `link.amazon`, même avec `curl` (chaque ouverture compte comme un clic affilié).
- Depuis le lot du 12 janvier 2027 : rameaux de laurier dorés autour du médaillon (automatiques avec `illustration`).
- Varier : elle, lui, à deux, moins de 25 $, cocooning, amis et famille ; ne jamais reprendre un produit déjà épinglé.

## Rejoindre le plus de monde au Canada

- Français canadien naturel, tutoiement, dollars canadiens, références québécoises et canadiennes (achat local, hiver, Boxing Day, Fête des Mères en mai, etc.).
- **Penser 30 à 45 jours d’avance** : Pinterest est un moteur de recherche, les gens planifient tôt. Calendrier indicatif :
  - janvier → 14 février : Saint-Valentin ; fin février → avril : Pâques, anniversaires, crémaillère (saison des déménagements du 1er juillet au Québec) ;
  - avril → 10 mai : Fête des Mères ; mai → mi-juin : Fête des Pères, finissants ;
  - juillet → août : déménagements, rentrée, merci aux enseignant·e·s (juin) ;
  - septembre → octobre : Action de grâce, Halloween ; octobre → 24 déc. : Noël (le plus gros trafic de l’année), Vendredi fou, Boxing Day.
- Alterner les tableaux et les types : occasions, personnes (elle, lui, ado, grands-parents, collègue), budgets, passions, conseils.
- Titre (100 caractères max) avec les mots que les gens tapent : « idée cadeau », « cadeau pour… », « moins de 25 $ ». Description (500 max) : bénéfice concret + appel à l’action vers le générateur gratuit.
- Liens vers le générateur pré-rempli : `https://trouveuncadeau.com/index.html?occasion=&relation=&age=&budget=` (valeurs dans `index.html`). Les paramètres utm sont ajoutés automatiquement.
- Préférer les sujets les mieux fournis dans `data/cadeaux.json` (vérifier le nombre d’idées avant de promettre).

## Contrôle avant chaque lot

- `node agents/pinterest/rendre-images.mjs` sans avertissement « texte trop long », puis regarder chaque image.
- `node agents/pinterest/publier.mjs <dernière date du lot>` sans erreur, puis remettre les flux à la date du jour (`node agents/pinterest/publier.mjs`).
- Relire les textes : orthographe, espaces avant « ? ! : », aucune promesse invérifiable.

## Rapport du vendredi

Écrit par `rapport.mjs` et envoyé à contact@trouveuncadeau.com (ou à la variable `RAPPORT_DESTINATAIRE` du dépôt). Contenu :
1. Épingles publiées dans la semaine (titre, tableau, lien) et celles prévues la semaine suivante.
2. Ce qui a été appris (statistiques Pinterest ou Google Analytics si disponibles ; sinon le dire honnêtement).
3. Problèmes rencontrés et actions demandées à Aby (ex. relier un nouveau tableau dans Pinterest).
