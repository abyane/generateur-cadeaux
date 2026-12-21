// Publie les épingles dont la date est arrivée (heure de Montréal) dans les flux RSS
// que Pinterest lit chaque jour (un flux par tableau, dans /flux/).
// Lancé chaque matin par .github/workflows/agent-pinterest.yml. Aucune dépendance.
// Usage : node agents/pinterest/publier.mjs [AAAA-MM-JJ]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = "https://trouveuncadeau.com";
const ici = dirname(fileURLToPath(import.meta.url));
const racine = join(ici, "..", "..");
const epingles = JSON.parse(readFileSync(join(ici, "epingles.json"), "utf8"));
const tableaux = JSON.parse(readFileSync(join(ici, "tableaux.json"), "utf8"));
const aujourdhui =
  process.argv[2] || new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());

const xml = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function lienSuivi(e) {
  const u = new URL(e.lien);
  u.searchParams.set("utm_source", "pinterest");
  u.searchParams.set("utm_medium", "social");
  u.searchParams.set("utm_campaign", e.campagne || "evergreen");
  u.searchParams.set("utm_content", e.id);
  return u.toString();
}

const erreurs = [];
const publiees = epingles.filter((e) => e.date <= aujourdhui);
for (const e of publiees) {
  if (!tableaux[e.tableau]) erreurs.push(`${e.id} : tableau inconnu « ${e.tableau} »`);
  if (!existsSync(join(racine, "assets", "pinterest", "agent", `${e.id}.png`))) erreurs.push(`${e.id} : image manquante`);
  if (!e.lien.startsWith(SITE + "/")) erreurs.push(`${e.id} : le lien doit pointer vers ${SITE}`);
  if (e.titre.length > 100) erreurs.push(`${e.id} : titre de plus de 100 caractères`);
  if (e.description.length > 500) erreurs.push(`${e.id} : description de plus de 500 caractères`);
}
if (erreurs.length) {
  console.error("Publication annulée :\n- " + erreurs.join("\n- "));
  process.exit(1);
}

mkdirSync(join(racine, "flux"), { recursive: true });
for (const [cle, nom] of Object.entries(tableaux)) {
  const items = publiees
    .filter((e) => e.tableau === cle)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map((e) => {
      const image = `${SITE}/assets/pinterest/agent/${e.id}.png`;
      const date = new Date(`${e.date}T07:00:00-05:00`).toUTCString();
      return `    <item>
      <title>${xml(e.titre)}</title>
      <link>${xml(lienSuivi(e))}</link>
      <guid isPermaLink="false">${xml(e.id)}</guid>
      <pubDate>${date}</pubDate>
      <description>${xml(e.description)}</description>
      <enclosure url="${xml(image)}" type="image/png" length="0"/>
      <media:content url="${xml(image)}" medium="image" type="image/png" width="1000" height="1500">
        <media:description>${xml(e.alt)}</media:description>
      </media:content>
    </item>`;
    });
  const flux = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(nom)} | Trouve un cadeau</title>
    <link>${SITE}/</link>
    <atom:link href="${SITE}/flux/pinterest-${cle}.xml" rel="self" type="application/rss+xml"/>
    <description>${xml(nom)} : idées cadeaux pour le Canada, par trouveuncadeau.com</description>
    <language>fr-CA</language>
${items.join("\n")}
  </channel>
</rss>
`;
  writeFileSync(join(racine, "flux", `pinterest-${cle}.xml`), flux);
}
const dujour = epingles.filter((e) => e.date === aujourdhui).map((e) => e.id);
const restantes = epingles.filter((e) => e.date > aujourdhui).length;
console.log(`Date : ${aujourdhui}. Épingle(s) du jour : ${dujour.join(", ") || "aucune"}. En attente : ${restantes}.`);
if (restantes < 5) console.log("ATTENTION : moins de 5 épingles en réserve, l'agent doit en préparer d'autres.");
