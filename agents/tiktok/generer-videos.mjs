// Génère les vidéos TikTok (1080x1920, 30 i/s) d'un fichier de semaine.
// Usage : node agents/tiktok/generer-videos.mjs agents/tiktok/semaines/2026-12-22.json dossier-sortie [numero]
// Les visuels sont faits maison (aucune photo Amazon). La piste audio est silencieuse :
// la musique est ajoutée dans TikTok depuis la bibliothèque de musique commerciale.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ici = dirname(fileURLToPath(import.meta.url));
const racine = resolve(ici, "..", "..");
const [fichierSemaine, dossierSortie = "videos", seulement] = process.argv.slice(2);
if (!fichierSemaine) {
  console.error("Usage : node generer-videos.mjs semaine.json dossier-sortie [numero]");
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
const gabarit = readFileSync(join(ici, "gabarit.html"), "utf8");

function preparer(video) {
  const idees = (video.idees || []).map((entree) => {
    const idee = parId.get(entree.id);
    if (!idee) throw new Error(`Idée introuvable dans data/cadeaux.json : ${entree.id}`);
    return { nom: entree.nom || idee.nom, pourquoi: entree.pourquoi, budget: budgets[idee.budget], pour: entree.pour || "" };
  });
  // Format « produit vedette » : une étape peut porter l'id du produit (nom et budget tirés du catalogue)
  const etapes = (video.etapes || []).map((etape) => {
    if (!etape.id) return etape;
    const idee = parId.get(etape.id);
    if (!idee) throw new Error(`Idée introuvable dans data/cadeaux.json : ${etape.id}`);
    return { ...etape, nom: etape.nom || idee.nom, budget: budgets[idee.budget] };
  });
  return { ...video, idees, etapes };
}

mkdirSync(dossierSortie, { recursive: true });
const navigateur = await chromium.launch();
const page = await navigateur.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });

for (const [index, brute] of semaine.videos.entries()) {
  if (seulement && String(index + 1) !== seulement) continue;
  const video = preparer(brute);
  await page.setContent(gabarit);
  await page.evaluate((v) => window.monter(v), video);
  await page.evaluate(() => document.fonts.ready);
  const duree = await page.evaluate(() => window.duree);
  const sortie = join(dossierSortie, `${video.fichier}.mp4`);
  const ffmpeg = spawn("ffmpeg", [
    "-loglevel", "error", "-y",
    "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
    "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "20",
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", sortie,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  const total = Math.round(duree * FPS);
  for (let i = 0; i < total; i += 1) {
    await page.evaluate((t) => window.dessiner(t), i / FPS);
    const image = await page.screenshot({ type: "jpeg", quality: 88 });
    if (!ffmpeg.stdin.write(image)) await new Promise((r) => ffmpeg.stdin.once("drain", r));
  }
  ffmpeg.stdin.end();
  await new Promise((r, j) => ffmpeg.on("close", (code) => (code === 0 ? r() : j(new Error(`ffmpeg ${code}`)))));
  console.log(`✔ ${sortie} (${duree.toFixed(1)} s)`);
}
await navigateur.close();
