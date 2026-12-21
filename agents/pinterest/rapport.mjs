// Rapport hebdomadaire de l'agent Pinterest (Markdown), envoyé le vendredi par courriel.
// Usage : node agents/pinterest/rapport.mjs [AAAA-MM-JJ] > rapport.md
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const epingles = JSON.parse(readFileSync(join(ici, "epingles.json"), "utf8"));
const tableaux = JSON.parse(readFileSync(join(ici, "tableaux.json"), "utf8"));
const jour = process.argv[2] || new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());
const decaler = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

const debut = decaler(jour, -6);
const fin = decaler(jour, 7);
const ligne = (e) => `- ${e.date} · **${e.titre}** · tableau « ${tableaux[e.tableau] || e.tableau} » · ${e.lien}`;
const passees = epingles.filter((e) => e.date >= debut && e.date <= jour);
const prevues = epingles.filter((e) => e.date > jour && e.date <= fin);
const reserve = epingles.filter((e) => e.date > jour);
const derniere = reserve.map((e) => e.date).sort().pop();

const alertes = [];
if (reserve.length < 7) alertes.push(`Réserve faible : ${reserve.length} épingle(s) prête(s) après aujourd'hui. Le lot du vendredi doit être fusionné.`);
for (let i = 0; i <= 6; i++) {
  const d = decaler(debut, i);
  if (!epingles.some((e) => e.date === d)) alertes.push(`Aucune épingle prévue le ${d}.`);
}

console.log(`# Agent Pinterest : rapport du ${jour}

## Publiées cette semaine (${debut} au ${jour}) : ${passees.length}
${passees.map(ligne).join("\n") || "- Aucune"}

## Prévues la semaine prochaine : ${prevues.length}
${prevues.map(ligne).join("\n") || "- Aucune"}

Réserve totale : ${reserve.length} épingle(s)${derniere ? `, jusqu'au ${derniere}` : ""}.

## Points d'attention
${alertes.map((a) => "- " + a).join("\n") || "- Rien à signaler."}

Les statistiques (impressions, clics) se consultent dans Pinterest > Statistiques et dans Google Analytics (source « pinterest »).
Règles suivies par l'agent : agents/pinterest/CONSIGNES.md.
`);
