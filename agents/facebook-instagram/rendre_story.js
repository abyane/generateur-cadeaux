// Rend une story Instagram 1080 x 1920 à partir du visuel du jour (gabarit story.html).
// Usage : node rendre_story.js visuel.png sortie.png [theme] ["texte du haut"]
const path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");

async function rendre(image, sortie, theme, haut) {
  const params = { image: pathToFileURL(path.resolve(image)).href, theme: theme || "nuit" };
  if (haut) params.haut = haut;
  const url = pathToFileURL(path.join(__dirname, "story.html")).href + "#" + encodeURIComponent(JSON.stringify(params));
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(url);
  await page.evaluate(() => window.pret);
  await page.screenshot({ path: sortie });
  await navigateur.close();
}

const [image, sortie, theme, haut] = process.argv.slice(2);
rendre(image, sortie, theme, haut).then(() => console.log(sortie));
