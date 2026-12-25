// Crée l'image PNG (1000 x 1500) de chaque épingle de epingles.json qui n'en a pas encore.
// Usage : node agents/pinterest/rendre-images.mjs [--tout]
// Nécessite Playwright (déjà installé dans l'environnement de Claude).
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ici = dirname(fileURLToPath(import.meta.url));
const racine = join(ici, "..", "..");
const dossierImages = join(racine, "assets", "pinterest", "agent");
const epingles = JSON.parse(readFileSync(join(ici, "epingles.json"), "utf8"));
const tout = process.argv.includes("--tout");

mkdirSync(dossierImages, { recursive: true });
const navigateur = await chromium.launch();
const page = await navigateur.newPage({ viewport: { width: 1000, height: 1500 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(ici, "gabarit.html")).href);
await page.evaluate(() =>
  Promise.all(["500 italic 100px Playfair", "600 100px Playfair", "700 50px Playfair"].map((f) => document.fonts.load(f))),
);
await page.evaluate(() => document.fonts.ready);

let cree = 0;
for (const e of epingles) {
  const fichier = join(dossierImages, `${e.id}.png`);
  if (existsSync(fichier) && !tout) continue;
  await page.evaluate((x) => dessiner(x), e);
  const trop = await page.evaluate(() => document.getElementById("points").getBoundingClientRect().bottom > document.querySelector(".cta").getBoundingClientRect().top - 50);
  if (trop) console.warn(`ATTENTION : texte trop long sur ${e.id}, raccourcir le titre ou les points.`);
  const large = await page.evaluate(() => [...document.querySelectorAll("h1, .sous, .carte li")].some((n) => n.scrollWidth > n.clientWidth));
  if (large) console.warn(`ATTENTION : texte trop long (largeur) sur ${e.id}, raccourcir la ligne.`);
  await page.screenshot({ path: fichier });
  cree++;
  console.log("Image créée :", fichier);
}
await navigateur.close();
console.log(`${cree} image(s) créée(s).`);
