// Rend le gabarit visuel.html en PNG 1080 x 1350.
// Usage : node rendre_visuel.js contenu.json sortie.png
// contenu.json : {"etiquette", "titre", "sous_titre", "idees": [...], "theme"}
// ou, pour le produit en vedette : {"gabarit": "vedette.html", ...} (voir vedette.html)
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");

async function rendre(contenu, sortie) {
  const url = pathToFileURL(path.join(__dirname, contenu.gabarit || "visuel.html")).href +
    "#" + encodeURIComponent(JSON.stringify(contenu));
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: 1080, height: 1350 } });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.pret || null);  // mise en page finale (vedette.html)
  await page.screenshot({ path: sortie });
  await navigateur.close();
}

const [entree, sortie] = process.argv.slice(2);
rendre(JSON.parse(fs.readFileSync(entree, "utf8")), sortie).then(() => console.log(sortie));
