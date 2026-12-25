// Prépare les Shorts YouTube d'une semaine à partir du fichier de semaine de l'agent TikTok.
// Usage :
//   node agents/youtube/generer-shorts.mjs agents/tiktok/semaines/2026-12-22.json dossier-sortie [--musique dossier] [--seulement 3] [--metadonnees]
//
// Pour chaque vidéo : rendu 1080x1920 avec le gabarit TikTok (visuels maison),
// appel à l'action adapté à YouTube, musique de la bibliothèque audio YouTube mixée
// si --musique est donné (un .mp3 par vidéo, choisi selon son rang, voir AGENT.md),
// puis titre, description, tags et heure de publication (19 h, heure de Toronto)
// écrits dans shorts.json et shorts.md. --metadonnees écrit seulement ces deux fichiers.
// Un bloc "youtube": { "titre", "description" } dans une vidéo du fichier de semaine
// remplace le texte calculé.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ici = dirname(fileURLToPath(import.meta.url));
const racine = resolve(ici, "..", "..");

const args = process.argv.slice(2);
const option = (nom) => {
  const i = args.indexOf(nom);
  if (i === -1) return undefined;
  const valeur = args[i + 1];
  args.splice(i, 2);
  return valeur;
};
const seulementMeta = args.includes("--metadonnees");
if (seulementMeta) args.splice(args.indexOf("--metadonnees"), 1);
const dossierMusique = option("--musique");
const seulement = option("--seulement");
const [fichierSemaine, dossierSortie = "shorts"] = args;
if (!fichierSemaine) {
  console.error("Usage : node generer-shorts.mjs semaine.json dossier-sortie [--musique dossier] [--seulement N] [--metadonnees]");
  process.exit(1);
}

const semaine = JSON.parse(readFileSync(fichierSemaine, "utf8"));
const catalogue = JSON.parse(readFileSync(join(racine, "data", "cadeaux.json"), "utf8"));
const parId = new Map(catalogue.map((idee) => [idee.id, idee]));
const budgets = {
  "moins-25": "Moins de 25 $",
  "25-50": "25 à 50 $",
  "50-100": "50 à 100 $",
  "100-200": "100 à 200 $",
  "plus-200": "Plus de 200 $",
};
const FPS = 30;
const HEURE_PUBLICATION = 19;
const FUSEAU = "America/Toronto";
const DIVULGATION =
  "Transparence : IdéeSmart (trouveuncadeau.com) participe au Programme Partenaires d'Amazon.ca. " +
  "Si tu achètes via un lien du site, nous recevons une commission, sans frais pour toi. " +
  "Prix indicatifs : vérifie le prix et la date de livraison sur Amazon avant d'acheter.";

// « lien en bio » n'existe pas sur YouTube : les liens des Shorts ne sont pas cliquables,
// on renvoie vers le lien de la chaîne ou on donne le nom du site à taper.
const versYoutube = (texte = "") =>
  texte
    .replace(/[Ll]ien en bio/g, (m) => (m[0] === "L" ? "Lien sur la chaîne" : "lien sur la chaîne"))
    .replace(/utm_source=tiktok/g, "utm_source=youtube");

const sansEtoiles = (texte = "") => texte.replace(/\*/g, "");

function decalage(date) {
  // Décalage horaire de Toronto ce jour-là (-05:00 l'hiver, -04:00 l'été).
  const partie = new Intl.DateTimeFormat("en-US", { timeZone: FUSEAU, timeZoneName: "longOffset" })
    .formatToParts(new Date(`${date}T12:00:00Z`))
    .find((p) => p.type === "timeZoneName").value;
  return partie.replace("GMT", "") || "+00:00";
}

function hashtags(video) {
  const liste = (video.hashtags || []).filter((h) => !/tiktok/i.test(h));
  return ["#shorts", ...liste.filter((h) => h.toLowerCase() !== "#shorts")].slice(0, 8);
}

function titre(video) {
  if (video.youtube?.titre) return video.youtube.titre;
  const base = sansEtoiles(video.accroche).trim();
  const complement = sansEtoiles(video.sousAccroche || "").trim();
  const lien = /[\p{L}\p{N}]$/u.test(base) ? " · " : " ";
  let t = complement ? `${base}${lien}${complement} 🎁` : `${base} 🎁`;
  if (t.length > 90) t = `${base} 🎁`;
  return t.slice(0, 100);
}

function description(video) {
  if (video.youtube?.description) return video.youtube.description;
  const lignes = [versYoutube(video.legende), ""];
  lignes.push(`👉 Les idées et le générateur gratuit (4 questions, sans compte) : ${versYoutube(video.lien)}`);
  lignes.push("Tu peux aussi taper trouveuncadeau.com dans ton navigateur.");
  if (video.produitsAffilies) lignes.push("", DIVULGATION);
  lignes.push("", hashtags(video).join(" "));
  return lignes.join("\n");
}

function tags(video) {
  const mots = hashtags(video)
    .filter((h) => h !== "#shorts")
    .map((h) => h.slice(1));
  return [...new Set(["idée cadeau", "IdéeSmart", "trouveuncadeau", ...mots])];
}

function preparer(video) {
  const idees = (video.idees || []).map((entree) => {
    const idee = parId.get(entree.id);
    if (!idee) throw new Error(`Idée introuvable dans data/cadeaux.json : ${entree.id}`);
    return { nom: entree.nom || idee.nom, pourquoi: entree.pourquoi, budget: budgets[idee.budget], pour: entree.pour || "" };
  });
  // Format « produit vedette » : une étape peut porter l'id du produit (nom et budget tirés du catalogue).
  const etapes = (video.etapes || []).map((etape) => {
    if (!etape.id) return etape;
    const idee = parId.get(etape.id);
    if (!idee) throw new Error(`Idée introuvable dans data/cadeaux.json : ${etape.id}`);
    return { ...etape, nom: etape.nom || idee.nom, budget: budgets[idee.budget] };
  });
  // À l'écran, l'adresse du site est déjà en gros : on retire « lien en bio ».
  const sous = (video.appel?.sous || "").replace(/\s*·?\s*lien en bio\s*/i, "").trim();
  const appel = video.appel ? { ...video.appel, sous } : video.appel;
  return { ...video, idees, etapes, appel };
}

function musiques() {
  if (!dossierMusique) return [];
  if (!existsSync(dossierMusique)) throw new Error(`Dossier de musique introuvable : ${dossierMusique}`);
  return readdirSync(dossierMusique)
    .filter((f) => /\.(mp3|m4a|wav)$/i.test(f))
    .sort()
    .map((f) => join(dossierMusique, f));
}

async function rendre(page, video, sortie, piste) {
  await page.setContent(readFileSync(join(ici, "..", "tiktok", "gabarit.html"), "utf8"));
  await page.evaluate((v) => window.monter(v), video);
  await page.evaluate(() => document.fonts.ready);
  const duree = await page.evaluate(() => window.duree);
  const audio = piste
    ? ["-stream_loop", "-1", "-i", piste]
    : ["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"];
  // Musique à environ 50 % (-6 dB), fondu de sortie sur la dernière seconde.
  const filtre = piste
    ? ["-filter:a", `volume=0.5,afade=t=out:st=${Math.max(0, duree - 1).toFixed(2)}:d=1`]
    : [];
  const ffmpeg = spawn("ffmpeg", [
    "-loglevel", "error", "-y",
    "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
    ...audio,
    "-map", "0:v", "-map", "1:a", ...filtre, "-t", duree.toFixed(2),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "20",
    "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", sortie,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  const total = Math.round(duree * FPS);
  for (let i = 0; i < total; i += 1) {
    await page.evaluate((t) => window.dessiner(t), i / FPS);
    const image = await page.screenshot({ type: "jpeg", quality: 88 });
    if (!ffmpeg.stdin.write(image)) await new Promise((r) => ffmpeg.stdin.once("drain", r));
  }
  ffmpeg.stdin.end();
  await new Promise((r, j) => ffmpeg.on("close", (code) => (code === 0 ? r() : j(new Error(`ffmpeg ${code}`)))));
  return duree;
}

mkdirSync(dossierSortie, { recursive: true });
const pistes = musiques();
const fiches = [];
let page;
let navigateur;
if (!seulementMeta) {
  const { chromium } = require("playwright");
  navigateur = await chromium.launch();
  page = await navigateur.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
}

for (const [index, brute] of semaine.videos.entries()) {
  if (seulement && String(index + 1) !== seulement) continue;
  const video = preparer(brute);
  const fichier = `${video.fichier}.mp4`;
  const piste = pistes.length ? pistes[index % pistes.length] : null;
  const fiche = {
    fichier,
    date: video.date,
    publierA: `${video.date}T${String(HEURE_PUBLICATION).padStart(2, "0")}:00:00${decalage(video.date)}`,
    titre: titre(video),
    description: description(video),
    tags: tags(video),
    promotionPayee: Boolean(video.produitsAffilies),
    pourEnfants: false,
    contenuModifieRealiste: false,
    musique: piste ? basename(piste) : null,
    ambianceMusique: video.ambianceMusique || "",
  };
  if (!seulementMeta) {
    const duree = await rendre(page, video, join(dossierSortie, fichier), piste);
    fiche.duree = Number(duree.toFixed(1));
    console.log(`✔ ${fichier} (${duree.toFixed(1)} s${piste ? `, musique ${basename(piste)}` : ", sans musique"})`);
  }
  fiches.push(fiche);
}
if (navigateur) await navigateur.close();

writeFileSync(join(dossierSortie, "shorts.json"), `${JSON.stringify({ semaine: semaine.semaine, shorts: fiches }, null, 2)}\n`);

const jours = new Intl.DateTimeFormat("fr-CA", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
const md = [
  `# Shorts YouTube de la semaine du ${semaine.semaine}`,
  "",
  "Format : 1080x1920, 30 i/s. Programmer chaque Short à 19 h (heure de l'Est) dans YouTube Studio.",
  "Pour chaque Short : « Conçue pour les enfants » = **Non** ; contenu modifié ou synthétique = **Non** (visuels graphiques maison).",
  "Si « Promotion payée » est indiqué : coche « Mon contenu contient une promotion payée » dans Détails > Afficher plus.",
  "",
];
for (const [i, f] of fiches.entries()) {
  md.push("---", "", `## ${i + 1}. ${jours.format(new Date(`${f.date}T12:00:00Z`))} : ${f.fichier}`, "");
  md.push(`Publier à : ${f.publierA}${f.promotionPayee ? " · **Promotion payée : oui**" : ""}`);
  md.push(`Musique : ${f.musique || `aucune (ambiance voulue : ${f.ambianceMusique})`}`, "");
  md.push(`**Titre** : ${f.titre}`, "", "**Description** :", "", "```", f.description, "```", "");
  md.push(`**Tags** : ${f.tags.join(", ")}`, "");
}
writeFileSync(join(dossierSortie, "shorts.md"), md.join("\n"));
console.log(`✔ ${join(dossierSortie, "shorts.json")} et shorts.md (${fiches.length} Shorts)`);
