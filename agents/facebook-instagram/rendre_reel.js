// Rend le gabarit reel.html en vidéo MP4 1080 x 1920, 30 images/s, 15 s.
// Usage : node rendre_reel.js contenu.json sortie.mp4 [musique.mp3]
// La musique (facultative) doit être libre de droits ou sous licence pour Facebook/Instagram.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");

const IPS = 30;

async function rendre(contenu, sortie, musique) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "reel-"));
  const url = pathToFileURL(path.join(__dirname, "reel.html")).href +
    "#" + encodeURIComponent(JSON.stringify(contenu));
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(100);
  const duree = await page.evaluate(() => window.DUREE);
  const total = Math.round(duree * IPS);
  for (let i = 0; i < total; i++) {
    await page.evaluate(t => window.rendre(t), i / IPS);
    await page.screenshot({ path: path.join(dossier, `${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 90 });
  }
  await navigateur.close();

  const args = ["-y", "-loglevel", "error", "-framerate", String(IPS), "-i", path.join(dossier, "%04d.jpg")];
  if (musique) args.push("-i", musique);
  else args.push("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo");
  args.push("-t", String(duree), "-map", "0:v", "-map", "1:a",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-profile:v", "high", "-r", String(IPS),
    "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
    "-af", `afade=t=out:st=${duree - 1}:d=1`, "-movflags", "+faststart", "-shortest", sortie);
  execFileSync("ffmpeg", args);
  fs.rmSync(dossier, { recursive: true, force: true });
}

const [entree, sortie, musique] = process.argv.slice(2);
rendre(JSON.parse(fs.readFileSync(entree, "utf8")), sortie, musique).then(() => console.log(sortie));
