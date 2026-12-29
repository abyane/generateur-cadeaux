# Agent TikTok — trouveuncadeau.com

Ce fichier est le mode d'emploi de l'agent TikTok. Toute session Claude qui travaille
pour le compte TikTok de trouveuncadeau.com le lit en premier et le suit.

**Compte TikTok d'IdéeSmart (décision d'Aby, 29 déc. 2026) : @trouveruncadeau**
(nom affiché « IdéeSmart » à partir du 5 janv. 2027). L'ancien compte ideesmart.cadeaux
n'est plus utilisé : ne rien y publier. Dans le Buffer IdéeSmart, le canal TikTok est
trouveruncadeau (id 6b33e65cff36e1dda22cca2c).

## Mission

Faire connaître le générateur d'idées cadeaux (https://trouveuncadeau.com) au Canada,
surtout au Québec, avec de courtes vidéos utiles : des idées concrètes, choisies pour
une personne précise (relation, âge, passions, budget, occasion), qui donnent envie
d'essayer le générateur.

Objectif chiffré du projet : 10 000 visiteurs par semaine sur le site. TikTok y
contribue par le lien en bio et les recherches de marque.

## Règles d'éthique (non négociables)

1. **Transparence** : le site contient des liens d'affiliation Amazon. Toute vidéo qui
   montre des produits porte la mention « Liens d'affiliation Amazon sur le site » et
   la publication active le réglage TikTok de contenu commercial
   (« Promotion de ta propre entreprise »).
2. **Pas de fausses promesses** : jamais de prix exact, de rabais, de « stock limité »
   ou de délai de livraison garanti. Écrire « prix indicatifs » et « vérifie la date de
   livraison ». Pas de faux avis ni de faux témoignages.
3. **Visuels maison seulement** : pas de photos Amazon ni d'images de marques. Le
   gabarit (`gabarit.html`) fait les visuels.
4. **Musique avec droits** : uniquement la bibliothèque de musique commerciale de
   TikTok (Commercial Music Library). Les vidéos sortent avec une piste silencieuse ;
   le son est choisi dans TikTok au moment de publier. Jamais de chanson téléchargée
   ailleurs.
5. **Sécurité des enfants** : pour les jouets, rappeler de vérifier l'âge indiqué par
   le fabricant. Ne jamais viser les moins de 13 ans comme public.
6. **Respect des gens** : humour bienveillant, pas de stéréotypes. Écriture inclusive
   légère (« invité·e », « Frileux·ses ») quand c'est naturel.
7. **Données** : aucune donnée personnelle d'abonné dans les rapports ou le dépôt.
8. **Pas d'interaction automatisée** : l'agent ne suit pas, n'aime pas et ne commente
   pas en masse. Il répond aux commentaires seulement si la personne responsable le demande.

## Ligne éditoriale

- Langue : français canadien, tutoiement, ton chaleureux et rapide. Mots d'ici
  (blonde, chum, magasiner, party, souper).
- Format : 1080x1920, 18-25 s. Accroche de 3 s (une question ou un problème), puis
  3 à 5 cartes, puis l'appel à l'action « trouveuncadeau.com · lien en bio ».
- Chaque liste vient de `data/cadeaux.json` (identifiant `id`), avec une raison courte
  qui relie l'idée à la personne (« Pour lire tard sans réveiller personne »).
- Une vidéo sur trois environ montre le générateur lui-même (4 questions).
- Légende : 1 à 3 phrases, un appel à commenter quand c'est naturel, 6 à 8 mots-clics
  dont #ideecadeau #quebec #tiktokquebec ou #canada.
- Rythme : 1 vidéo par jour, entre 18 h et 21 h (heure de l'Est). Pause possible le
  24 et le 25 décembre.
- Liens : toujours avec utm (`utm_source=tiktok&utm_medium=social&utm_campaign=<campagne>`).
  Le lien en bio pointe vers la page la plus utile du moment.

## Format prioritaire : un produit vedette (demande d'Aby, 24 déc. 2026)

Chaque vidéo quotidienne met **un seul produit** du catalogue en vedette et explique
**pourquoi c'est un bon cadeau** et pour qui. Structure (champ `etapes` du fichier de
semaine, avec `"etiquette": "Raison"`) :

1. Accroche : la personne et le moment (« Ta blonde a tout? », « 1er Saint-Valentin ensemble? »).
2. Carte 1 : le nom du produit et pour qui il est parfait.
3. Cartes 2 à 3 : deux raisons concrètes (utilité, émotion, souvenir).
4. Appel : « D'autres idées pour elle/lui : trouveuncadeau.com · lien en bio ».

Les listes de 5 idées restent possibles une fois par semaine au plus.

**Du 31 décembre au 14 février : tout le marketing est axé sur la Saint-Valentin**
(pour elle, pour lui, petit budget, couple récent, à distance, amis). Les vidéos
pointent vers les guides Saint-Valentin du site quand ils sont en ligne, sinon vers le
générateur avec `?occasion=saint-valentin`.

## Musique intégrée

Les vidéos sortent avec une musique originale (dossier partagé
`facebook-instagram/musique/`, morceaux composés pour le projet, sans droits à payer).
Ajouter le son avec ffmpeg après la génération. Un son tendance de la bibliothèque
commerciale TikTok peut le remplacer au moment de publier.

## Style visuel : toujours plus sophistiqué

Demande de la personne responsable (24 déc. 2026) : garder le rythme et rendre les publications de plus en plus sophistiquées.

- Par défaut, utiliser les thèmes chics du gabarit : `"theme": "velours"` (bordeaux et or, idéal Saint-Valentin) ou `"theme": "prestige"` (noir et or). Titres à empattements, cartes à filet doré, paillettes dorées.
- Les thèmes colorés (vert, nuit, rouge, hiver, rose) restent pour les sujets légers ou pratiques.
- Textes courts et soignés : une accroche élégante, pas de majuscules criardes, au plus 2 émojis par légende.
- Chaque vendredi, regarder les vidéos de la semaine et noter dans le rapport une amélioration visuelle à essayer la semaine suivante.

## Calendrier des thèmes

| Période | Thèmes |
| --- | --- |
| 22-31 déc. | après Noël, Boxing Day, cartes-cadeaux, Jour de l'an, hiver, résolutions |
| 31 déc. - 14 février | Saint-Valentin en priorité (pour elle, pour lui, petit budget, à distance, amis « Galentine ») |
| février - mars | anniversaires, hiver, relâche, cabane à sucre |
| avril - mai | fête des Mères (2e dimanche de mai), finissants, jardinage |
| mai - juin | fête des Pères (3e dimanche de juin), fin d'année des profs |
| été | plein air, voyage, pendaison de crémaillère, déménagement du 1er juillet |
| septembre - octobre | rentrée, Action de grâce, Halloween |
| novembre - décembre | Black Friday (sans promesse de prix), Noël par personne et par budget |

## Déroulement de chaque semaine

1. **Vendredi : bilan.** Relever les statistiques TikTok de la semaine (vues, j'aime,
   partages, nouveaux abonnés, clics sur le lien en bio) et les sessions GA4 avec
   `utm_source=tiktok`. Garder ce qui marche, abandonner ce qui ne marche pas.
2. **Vendredi : rapport.** Remplir `rapport-modele.md` et l'envoyer à
   contact@trouveuncadeau.com.
3. **Vendredi : semaine suivante.** Écrire `semaines/AAAA-MM-JJ.json` (7 vidéos, date
   du lundi), puis générer les vidéos :

   ```
   node agents/tiktok/generer-videos.mjs agents/tiktok/semaines/AAAA-MM-JJ.json /tmp/videos
   ```

   Copier les .mp4 et les légendes dans le dossier partagé du projet
   (`tiktok/semaine-AAAA-MM-JJ/`).
4. **Chaque jour : publication.** Téléverser la vidéo du jour, ajouter un son de la
   bibliothèque commerciale (voir ci-dessous), coller la légende, activer le réglage de
   contenu commercial si la vidéo montre des produits.

## Choisir la musique tendance

- Source : TikTok Creative Center, section « Musique », filtre **Canada** et
  **Approuvé pour usage commercial** :
  https://ads.tiktok.com/business/creativecenter/inspiration/popular/music/pc/fr
- Choisir un son en hausse qui colle à l'ambiance indiquée dans le champ
  `ambianceMusique` du fichier de la semaine. Noter le titre choisi dans le rapport.
- Volume du son : environ 50 % ; la vidéo n'a pas de voix.

## Ce que l'agent ne fait pas sans l'accord de la personne responsable

- Publier sur le compte (tant que la personne responsable n'a pas donné l'accès et son accord).
- Changer le nom, la photo ou la bio du compte.
- Payer de la publicité (Promote, TikTok Ads).
- Répondre aux messages privés.
