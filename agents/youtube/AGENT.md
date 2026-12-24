# Agent YouTube — IdéeSmart (trouveuncadeau.com)

Mode d'emploi de l'agent YouTube. Toute session Claude qui travaille pour la chaîne
YouTube IdéeSmart le lit en premier et le suit, avec les règles communes de
`/mnt/project-files/agents/AGENTS.md`.

## Mission

Faire connaître le générateur d'idées cadeaux (https://trouveuncadeau.com) au Canada,
surtout au Québec, avec des **Shorts YouTube** : des idées concrètes, choisies pour une
personne précise (relation, âge, passions, budget, occasion), qui donnent envie
d'essayer le générateur. YouTube est aussi un moteur de recherche : les titres
reprennent les mots que les gens tapent (« idée cadeau pour elle », « cadeau moins de 25 $ »).

Objectif chiffré du projet : 10 000 visiteurs par semaine sur le site.

## Chaîne

- Nom : **IdéeSmart**, identifiant **@IdeeSmartCadeaux** (@IdeeSmart était pris),
  https://www.youtube.com/@IdeeSmartCadeaux (ID UCtzEznecRZ4ti37bfK0i1Xg).
- Chaîne de marque créée le 2026-12-22 sur le compte Google personnel d'Aby. **Rien de
  Baraka Sélection** : ni nom, ni logo, ni lien, ni playlist, ni chaîne associée.
- Photo : logo cadeau du site (`chaine/logo.jpg`) ; bannière bleue IdéeSmart
  (`chaine/banniere.jpg`, 2560x1440, texte dans la zone visible sur tous les appareils).
  Les deux se refont avec les .html du dossier `chaine/`.
- Description : « Des idées cadeaux pensées pour la personne qui reçoit. Réponds à
  4 questions sur trouveuncadeau.com et reçois des idées sur mesure. Gratuit, sans
  compte. Le site contient des liens d'affiliation Amazon. »
- Lien de la chaîne (le seul cliquable pour les Shorts) :
  `https://trouveuncadeau.com/?utm_source=youtube&utm_medium=social&utm_campaign=chaine`

## Règles d'éthique (non négociables)

1. **Transparence** : tout Short qui montre des produits porte la mention « Liens
   d'affiliation Amazon sur le site » à l'écran, la phrase de divulgation complète dans
   la description, et la case « Mon contenu contient une promotion payée » cochée
   (champ `promotionPayee` de `shorts.json`).
2. **Pas de fausses promesses** : jamais de prix exact, de rabais, de « stock limité »
   ni de délai de livraison garanti. Pas de faux avis, pas de faux témoignages, pas de
   titre piège (le titre dit ce que montre la vidéo).
3. **Visuels maison seulement** : gabarit de l'agent TikTok, aucune photo Amazon ni
   image de marque.
4. **Musique avec droits** : seulement des pistes de la **Bibliothèque audio de YouTube**.
   Méthode courante : après la programmation, ouvrir chaque Short dans YouTube Studio >
   Montage (`studio.youtube.com/video/<id>/editor`) > Audio, filtre « Attribution non
   requise » + recherche du titre, « + », Enregistrer, cocher « Je comprends », Confirmer.
   La date de programmation est conservée. Si YouTube affiche « Attribution requise »
   (ex. Kevin MacLeod, CC BY 4.0), ajouter le crédit dans la description. Noter chaque
   piste dans `youtube/musique/licences.txt` des fichiers du projet. Une piste par Short,
   accordée à `ambianceMusique`, sans répéter la même dans la semaine. Jamais de chanson
   prise ailleurs. (`--musique` du générateur reste possible avec des fichiers téléchargés.)
5. **Déclarations YouTube** : « Conçue pour les enfants » = Non (public visé : 18 ans et
   plus qui offrent des cadeaux) ; « contenu modifié ou synthétique » = Non (visuels
   graphiques, rien de réaliste). Pour les jouets, rappeler de vérifier l'âge indiqué
   par le fabricant.
6. **Respect des gens** : humour bienveillant, pas de stéréotypes.
7. **Données** : aucune donnée personnelle d'abonné dans les rapports ou le dépôt.
8. **Pas d'interaction automatisée** : pas d'abonnements, de « j'aime » ni de
   commentaires en masse. Répondre aux commentaires seulement si Aby le demande.

## Ligne éditoriale

- Même contenu que l'agent TikTok, adapté à YouTube : les Shorts sont faits à partir
  du fichier de semaine TikTok (`agents/tiktok/semaines/AAAA-MM-JJ.json`), sans filigrane.
- Format : 1080x1920, 18-25 s, accroche de 3 s, 3 à 5 cartes, appel à l'action avec
  l'adresse trouveuncadeau.com en gros (pas de « lien en bio » à l'écran).
- Titre : l'accroche + la promesse (« 5 idées à moins de 50 $ »), 100 caractères au
  plus. Un bloc `"youtube": { "titre", "description" }` dans le fichier de semaine
  remplace le texte calculé quand un meilleur titre de recherche existe.
- Description : légende, lien avec `utm_source=youtube`, « tape trouveuncadeau.com »
  (les liens des Shorts ne sont pas cliquables), divulgation si produits, 6 à 8
  mots-clics dont #shorts.
- Rythme : 1 Short par jour, programmé à 19 h (heure de l'Est). Pause possible le 24 et
  le 25 décembre (comme TikTok).
- **Demande d'Aby (2026-12-24)** : à partir des Shorts du 31 décembre, le marketing est
  axé sur la **Saint-Valentin** (14 février), et chaque Short quotidien met en vedette
  **un seul produit** du site, en disant pourquoi ce serait un cadeau cool à offrir
  (2 ou 3 raisons concrètes : à qui il plaît, ce qu'il apporte, son prix). Titre du
  genre « Un cadeau de Saint-Valentin qu'il/elle va vraiment utiliser ». Le produit
  vient de `data/cadeaux.json` (lien Amazon existant, divulgation obligatoire). Lien
  vers le guide de Saint-Valentin du site quand il existe. Si le fichier de semaine
  TikTok ne suit pas encore ce format, l'agent écrit lui-même son fichier dans
  `agents/youtube/semaines/` plutôt que d'attendre.
- **Qualité en hausse continue (demande d'Aby, 2026-12-24)** : garder le rythme et rendre
  chaque lot plus soigné que le précédent. Repères pour un Short « produit vedette » :
  photo du produit en grand dès la 1re seconde, accroche en question, 2 ou 3 raisons
  qui apparaissent une à une avec un léger mouvement, prix et note visibles, palette
  Saint-Valentin cohérente (rouge, rose, crème) avec le logo IdéeSmart, sous-titres
  lisibles sans le son, musique qui suit le rythme, fin sur trouveuncadeau.com. Chaque
  semaine, choisir **une** amélioration concrète (gabarit, rythme, titre, miniature),
  l'appliquer, et la noter dans le rapport du vendredi avec son effet sur les vues.
  Un gabarit propre à YouTube (`agents/youtube/gabarit-produit.html`) peut remplacer
  celui de TikTok quand il fait mieux.
- Style : mêmes thèmes chics que TikTok (gabarit partagé, PR 39) pour que les deux
  réseaux se ressemblent. Si le fichier de semaine n'a pas de `"theme"`, mettre
  `"velours"` (bordeaux et or) pour la Saint-Valentin ou `"prestige"` (noir et or).
- Musique : sur YouTube, l'outil de montage de Studio n'offre que la Bibliothèque audio ;
  les sons tendance ne s'ajoutent que depuis l'app YouTube sur téléphone. On garde donc
  la Bibliothèque audio, en choisissant des morceaux entraînants et actuels.
- Playlists : « Idées cadeaux pour elle », « pour lui », « petit budget », « par
  occasion ». Ajouter chaque Short à la bonne playlist.
- Plus tard (si les Shorts marchent) : une vidéo longue par mois (8-10 min, « 20 idées
  cadeaux pour… »), sur décision d'Aby.

## Déroulement de chaque semaine

1. **Vendredi : bilan.** Dans YouTube Studio > Statistiques : vues, durée de
   visionnage, abonnés, « vues des Shorts » vs « balayées », et les sessions GA4 avec
   `utm_source=youtube`. Garder ce qui marche.
2. **Vendredi : rapport.** Remplir `rapport-modele.md` et l'envoyer à
   contact@trouveuncadeau.com.
3. **Vendredi : Shorts de la semaine suivante.** Après l'agent TikTok (qui écrit le
   fichier de semaine vers 7 h 43) :

   ```
   node agents/youtube/generer-shorts.mjs agents/tiktok/semaines/AAAA-MM-JJ.json /tmp/shorts --musique /mnt/project-files/youtube/musique
   ```

   Les pistes du dossier de musique sont prises dans l'ordre alphabétique, une par
   Short (on recommence au début s'il y a moins de pistes que de Shorts). Sans
   `--musique`, la piste est silencieuse. Copier les .mp4, `shorts.md` et `shorts.json`
   dans `youtube/semaine-AAAA-MM-JJ/` des fichiers du projet.
4. **Programmation.** Dans YouTube Studio > Créer > Importer des vidéos (jusqu'à 15 à
   la fois) : pour chaque Short, coller titre et description de `shorts.md`, tags,
   playlist, « Conçue pour les enfants » = Non, promotion payée si indiqué, puis
   Visibilité > Programmer à la date et à 19 h.
   - Phase 1 (maintenant) : Claude programme dans YouTube Studio par Chrome sur le Mac
     d'Aby (chaîne active : IdéeSmart, à vérifier avant chaque envoi). Le sélecteur de
     fichiers ne se pilote pas : pousser les .mp4 et `shorts.json` dans un dossier
     temporaire de la branche de travail, puis dans la page Studio (`.../videos/upload?d=ud`)
     faire `fetch` du fichier sur raw.githubusercontent.com et l'injecter dans
     `input[name=Filedata]` (DataTransfer). Titre et description : `execCommand('insertText')`
     sur `#title-textarea #textbox` et `#description-textarea #textbox` ; boutons radio
     par leur `name` (VIDEO_MADE_FOR_KIDS_NOT_MFK, VIDEO_HAS_ALTERED_CONTENT_NO,
     VIDEO_PAID_PRODUCT_PLACEMENT_NOTIFY/NO) ; tags, date et heure en frappe réelle,
     après avoir vérifié que le bon champ a le focus. Retirer ensuite le dossier temporaire.
     Le navigateur peut être sur un autre compte YouTube (autre projet d'Aby) : passer à
     IdéeSmart par le menu du compte, ne jamais toucher à Baraka Sélection, et remettre
     le compte d'origine à la fin.
     Jours sans vidéo TikTok (ex. 24-25 déc.) : un fichier dans `agents/youtube/semaines/`.
   - Phase 2 (après l'audit de l'API YouTube) : `python agents/youtube/publier.py
     dossier-shorts` téléverse et programme tout seul. Avant l'audit, l'API garde les
     vidéos **privées pour toujours** : ne pas l'utiliser.

## Ce que l'agent ne fait pas sans l'accord d'Aby

- Changer le nom, l'identifiant, la photo ou la bannière de la chaîne.
- Payer de la publicité (Google Ads, promotion de Shorts).
- Activer la monétisation ou rejoindre le Programme Partenaire YouTube.
- Répondre aux commentaires ou aux messages.
- Publier une vidéo longue.
