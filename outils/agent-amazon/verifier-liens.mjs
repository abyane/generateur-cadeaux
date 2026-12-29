#!/usr/bin/env node
// Agent Amazon affilié : vérifie chaque lien Amazon du site.
//
// Pour chaque lien, il contrôle :
//   1. que le lien répond (le lien court link.amazon redirige bien) ;
//   2. qu'il mène à une fiche produit d'Amazon.ca encore disponible ;
//   3. qu'il porte le bon identifiant d'affiliation (js/config.js) ;
//   4. qu'il pointe toujours vers le même produit (ASIN) que la dernière fois,
//      et que le titre de la fiche ressemble à l'idée annoncée sur le site.
//
// Il ne corrige lui-même que ce qui est sûr : un identifiant d'affiliation
// manquant ou erroné. Un produit retiré ou changé n'est jamais remplacé
// automatiquement : il est signalé, avec une recherche Amazon.ca prête à
// l'emploi, pour qu'une personne choisisse le remplaçant.
//
// Utilisation :
//   node outils/agent-amazon/verifier-liens.mjs [--corriger] [--rapport chemin.md]
//     [--resume chemin.json] [--limite N]

import { readFile, writeFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FICHIER_REFERENCE = "data/liens-amazon-reference.json";
const NAVIGATEUR =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const PAUSE_MS = 1500; // rester discret envers Amazon

export const STATUTS = {
  ok: "OK",
  tag: "Identifiant d’affiliation manquant ou erroné",
  mort: "Lien mort ou produit introuvable",
  indisponible: "Produit actuellement indisponible",
  change: "Le lien mène maintenant à un autre produit",
  doute: "Titre de la fiche éloigné de l’idée annoncée",
  pasFiche: "Le lien ne mène pas à une fiche produit",
  bloque: "Non vérifiable (Amazon a bloqué la vérification)",
};

// ---------------------------------------------------------------------------
// Inventaire des liens
// ---------------------------------------------------------------------------

export async function lireIdentifiantAffiliation(racine = RACINE) {
  const config = await readFile(path.join(racine, "js/config.js"), "utf8");
  const trouve = config.match(/affiliateId:\s*["']([^"']+)["']/);
  if (!trouve) throw new Error("affiliateId introuvable dans js/config.js");
  return trouve[1];
}

function decoderEntites(texte) {
  return texte
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function nettoyerTexte(html) {
  return decoderEntites(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

export function estLienAmazon(url) {
  try {
    const { hostname, pathname } = new URL(url);
    if (hostname === "link.amazon" || hostname === "amzn.to") return true;
    // Fiches produit et recherches seulement : les pages d'aide d'Amazon
    // citées dans la politique de confidentialité ne sont pas des liens affiliés.
    return (
      /(^|\.)amazon\.(ca|com)$/.test(hostname) &&
      /^\/(?:s$|dp\/|gp\/product\/|gp\/aw\/d\/|[^/]+\/dp\/)/.test(pathname)
    );
  } catch {
    return false;
  }
}

/** Liens du catalogue data/cadeaux.json. */
export function liensDuCatalogue(idees) {
  return idees
    .filter((idee) => idee.lienAmazon)
    .map((idee) => {
      const produit = idee.description?.match(/produit retenu, « (.+?) »/);
      return {
        url: idee.lienAmazon,
        fichier: "data/cadeaux.json",
        lieu: idee.id,
        attendu: produit ? produit[1] : idee.nom,
      };
    });
}

/** Liens d'une page HTML, avec le titre (h3) de la carte qui les contient. */
export function liensDuneePage(html, fichier) {
  const liens = [];
  const motif = /<a\b[^>]*href="([^"]+)"[^>]*>/g;
  let trouve;
  while ((trouve = motif.exec(html))) {
    const url = decoderEntites(trouve[1]);
    if (!estLienAmazon(url)) continue;
    const avant = html.slice(Math.max(0, trouve.index - 1500), trouve.index);
    const titres = [...avant.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)];
    const titre = titres.length ? nettoyerTexte(titres.at(-1)[1]) : "";
    const ligne = html.slice(0, trouve.index).split("\n").length;
    liens.push({ url, fichier, lieu: `ligne ${ligne}`, attendu: titre });
  }
  return liens;
}

export async function inventorier(racine = RACINE) {
  const liens = [];
  const catalogue = JSON.parse(
    await readFile(path.join(racine, "data/cadeaux.json"), "utf8"),
  );
  liens.push(...liensDuCatalogue(catalogue));

  const pages = ["index.html"];
  for (const nom of (await readdir(path.join(racine, "pages"))).sort()) {
    if (nom.endsWith(".html")) pages.push(`pages/${nom}`);
  }
  for (const page of pages) {
    const html = await readFile(path.join(racine, page), "utf8");
    liens.push(...liensDuneePage(html, page));
  }
  return liens;
}

// ---------------------------------------------------------------------------
// Analyse d'une adresse Amazon
// ---------------------------------------------------------------------------

export function analyserAdresseAmazon(adresse) {
  const url = new URL(adresse);
  const asin =
    url.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:[/?]|$)/i)?.[1] ??
    null;
  return {
    hote: url.hostname,
    asin: asin ? asin.toUpperCase() : null,
    recherche: url.pathname === "/s" ? url.searchParams.get("k") : null,
    tag: url.searchParams.get("tag"),
  };
}

function sansAccents(texte) {
  return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

const MOTS_VIDES = new Set(
  "avec pour dans les des une sur aux par son ses leur plus tres sans with from your that this pack".split(
    " ",
  ),
);

function motsUtiles(texte) {
  return new Set(
    sansAccents(texte)
      .split(/[^a-z0-9]+/)
      .filter((mot) => mot.length >= 4 && !MOTS_VIDES.has(mot))
      .map((mot) => mot.replace(/s$/, "")),
  );
}

/** Part des mots de l'idée annoncée qu'on retrouve dans le titre Amazon (0 à 1). */
export function ressemblance(attendu, titre) {
  const motsAttendus = motsUtiles(attendu);
  if (!motsAttendus.size || !titre) return null;
  const motsTitre = motsUtiles(titre);
  let communs = 0;
  for (const mot of motsAttendus) if (motsTitre.has(mot)) communs += 1;
  return communs / motsAttendus.size;
}

export function lireFicheProduit(html) {
  const titre =
    html.match(/<span[^>]*id="productTitle"[^>]*>([\s\S]*?)<\/span>/)?.[1] ??
    html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ??
    "";
  const dispo =
    html.match(/<div[^>]*id="availability"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
  const texteDispo = sansAccents(nettoyerTexte(dispo));
  return {
    titre: nettoyerTexte(titre).replace(/\s*:\s*Amazon\.ca.*$/i, ""),
    indisponible:
      /actuellement indisponible|currently unavailable|pas disponible/.test(texteDispo),
    bloque:
      /captcha|api-services-support@amazon\.com|robot/i.test(html) &&
      !/id="productTitle"/.test(html),
    introuvable:
      /page introuvable|looking for something\?|nous sommes desoles/i.test(
        sansAccents(html.slice(0, 20000)),
      ) && !/id="productTitle"/.test(html),
  };
}

// ---------------------------------------------------------------------------
// Vérification réseau
// ---------------------------------------------------------------------------

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

async function requete(fetchImpl, url, essais = 3) {
  for (let essai = 1; ; essai += 1) {
    try {
      return await fetchImpl(url, {
        redirect: "manual",
        headers: {
          "User-Agent": NAVIGATEUR,
          "Accept-Language": "fr-CA,fr;q=0.9,en-CA;q=0.8",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(20000),
      });
    } catch (erreur) {
      if (essai >= essais) throw erreur;
      await attendre(2000 * essai);
    }
  }
}

/** Suit les redirections et renvoie la dernière réponse et son adresse. */
export async function suivre(fetchImpl, depart) {
  let url = depart;
  for (let saut = 0; saut < 8; saut += 1) {
    const reponse = await requete(fetchImpl, url);
    const suivante = reponse.headers.get("location");
    if (reponse.status >= 300 && reponse.status < 400 && suivante) {
      url = new URL(suivante, url).href;
      continue;
    }
    return { reponse, url };
  }
  throw new Error("Trop de redirections");
}

export async function verifierLien(lien, { fetchImpl = fetch, tagAttendu, reference }) {
  const resultat = { ...lien, statut: "ok", details: [] };
  let finale;
  try {
    finale = await suivre(fetchImpl, lien.url);
  } catch (erreur) {
    return { ...resultat, statut: "mort", details: [`Erreur réseau : ${erreur.message}`] };
  }

  const { reponse, url } = finale;
  resultat.urlFinale = url;
  let infos;
  try {
    infos = analyserAdresseAmazon(url);
  } catch {
    return { ...resultat, statut: "mort", details: ["Adresse finale illisible"] };
  }
  Object.assign(resultat, { asin: infos.asin, tagTrouve: infos.tag });

  if (!/(^|\.)amazon\.ca$/.test(infos.hote)) {
    resultat.details.push(`Le lien mène à ${infos.hote}, pas à Amazon.ca`);
  }

  // Le tag de la page d'arrivée fait foi. Pour un lien court, Amazon le garde
  // dans l'adresse de redirection.
  if (infos.tag !== tagAttendu) {
    resultat.statut = "tag";
    resultat.details.push(
      infos.tag ? `Tag trouvé : ${infos.tag} (attendu : ${tagAttendu})` : "Aucun tag d’affiliation",
    );
  }

  const html = await reponse.text().catch(() => "");
  const fiche = lireFicheProduit(html);

  if (reponse.status === 404 || reponse.status === 410 || fiche.introuvable) {
    return { ...resultat, statut: "mort", details: [...resultat.details, `HTTP ${reponse.status}`] };
  }
  if (reponse.status === 503 || fiche.bloque || reponse.status === 429) {
    // On garde un problème de tag s'il est déjà prouvé par l'adresse.
    if (resultat.statut === "ok") resultat.statut = "bloque";
    resultat.details.push(`HTTP ${reponse.status}, page anti-robot d’Amazon`);
    return resultat;
  }
  if (reponse.status >= 400) {
    return { ...resultat, statut: "mort", details: [...resultat.details, `HTTP ${reponse.status}`] };
  }

  if (infos.recherche !== null) {
    resultat.details.push(`Page de recherche « ${infos.recherche} »`);
    return resultat; // une recherche avec le bon tag est acceptable
  }
  if (!infos.asin) {
    if (resultat.statut === "ok") resultat.statut = "pasFiche";
    return resultat;
  }

  resultat.titre = fiche.titre;
  resultat.score = ressemblance(lien.attendu, fiche.titre);

  if (resultat.statut !== "ok") return resultat;

  if (reference?.asin && reference.asin !== infos.asin) {
    resultat.statut = "change";
    resultat.details.push(
      `Avant : ${reference.asin} « ${reference.titre ?? "?"} » ; maintenant : ${infos.asin}`,
    );
  } else if (fiche.indisponible) {
    resultat.statut = "indisponible";
  } else if (resultat.score === 0) {
    resultat.statut = "doute";
  }
  return resultat;
}

// ---------------------------------------------------------------------------
// Corrections sûres
// ---------------------------------------------------------------------------

/** Adresse corrigée, ou null si la correction demande un humain. */
export function correction(resultat, tagAttendu) {
  if (resultat.statut !== "tag") return null;
  const lienCourt = !/(^|\.)amazon\.(ca|com)$/.test(new URL(resultat.url).hostname);
  // Un lien court sans aucun tag à l'arrivée peut venir d'une lecture
  // incomplète de la redirection : on le signale sans y toucher.
  if (lienCourt && !resultat.tagTrouve) return null;
  if (resultat.asin) return `https://www.amazon.ca/dp/${resultat.asin}?tag=${tagAttendu}`;
  try {
    const url = new URL(resultat.url);
    if (!/(^|\.)amazon\.ca$/.test(url.hostname)) return null;
    url.searchParams.set("tag", tagAttendu);
    return url.href;
  } catch {
    return null;
  }
}

function echapperRegex(texte) {
  return texte.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function appliquerCorrections(corrections, racine = RACINE) {
  const parFichier = new Map();
  for (const c of corrections) {
    if (!parFichier.has(c.fichier)) parFichier.set(c.fichier, []);
    parFichier.get(c.fichier).push(c);
  }
  for (const [fichier, liste] of parFichier) {
    const chemin = path.join(racine, fichier);
    let contenu = await readFile(chemin, "utf8");
    for (const { avant, apres } of liste) {
      const variantes = fichier.endsWith(".html")
        ? [avant, avant.replace(/&/g, "&amp;")]
        : [avant];
      for (const v of variantes) {
        const sortie = fichier.endsWith(".html") ? apres.replace(/&/g, "&amp;") : apres;
        contenu = contenu.replace(
          new RegExp(`(["'])${echapperRegex(v)}\\1`, "g"),
          (_m, q) => `${q}${sortie}${q}`,
        );
      }
    }
    await writeFile(chemin, contenu);
  }
}

// ---------------------------------------------------------------------------
// Rapport
// ---------------------------------------------------------------------------

function rechercheAmazon(texte, tag) {
  return `https://www.amazon.ca/s?k=${encodeURIComponent(texte)}&tag=${tag}`;
}

export function rediger(resultats, { tagAttendu, corrections, date, suspendu = false }) {
  const compte = {};
  for (const r of resultats) compte[r.statut] = (compte[r.statut] ?? 0) + 1;
  const lignes = [
    `# Rapport de l’agent Amazon affilié, ${date}`,
    "",
    `${resultats.length} liens vérifiés (identifiant attendu : \`${tagAttendu}\`).`,
    "",
    "| Résultat | Nombre |",
    "| --- | --- |",
    ...Object.keys(STATUTS)
      .filter((s) => compte[s])
      .map((s) => `| ${STATUTS[s]} | ${compte[s]} |`),
    "",
  ];

  if (corrections.length) {
    lignes.push(
      "## Corrections proposées automatiquement",
      "",
      suspendu
        ? "**Non appliquées** : elles touchent trop de liens à la fois pour être sûres. À vérifier à la main."
        : "Ces liens gardent le même produit ; seul l’identifiant d’affiliation est remis en ordre.",
      "",
      ...corrections.map((c) => `- ${c.fichier} (${c.lieu}) : ${c.avant} → ${c.apres}`),
      "",
    );
  }

  const aRemplacer = resultats.filter((r) =>
    ["mort", "indisponible", "change", "pasFiche"].includes(r.statut),
  );
  if (aRemplacer.length) {
    lignes.push(
      "## À remplacer par une personne",
      "",
      "L’agent ne choisit pas de produit à ta place. Pour chaque ligne, la recherche",
      "proposée porte déjà ton identifiant d’affiliation.",
      "",
    );
    for (const r of aRemplacer) {
      lignes.push(
        `- **${r.attendu || r.lieu}** (${r.fichier}, ${r.lieu}) : ${STATUTS[r.statut]}. ` +
          `${r.details.join(" ; ")} Lien : ${r.url}. ` +
          `[Chercher un remplaçant](${rechercheAmazon(r.attendu || r.lieu, tagAttendu)})`,
      );
    }
    lignes.push("");
  }

  const doutes = resultats.filter((r) => r.statut === "doute");
  if (doutes.length) {
    lignes.push(
      "## À regarder (le titre Amazon ne reprend aucun mot de l’idée)",
      "",
      "Souvent une fiche en anglais ; parfois un mauvais produit.",
      "",
      ...doutes.map(
        (r) => `- **${r.attendu}** (${r.fichier}, ${r.lieu}) → « ${r.titre} » ${r.url}`,
      ),
      "",
    );
  }

  const bloques = resultats.filter((r) => r.statut === "bloque");
  if (bloques.length) {
    lignes.push(
      "## Non vérifiés cette fois",
      "",
      `Amazon a présenté une page anti-robot pour ${bloques.length} lien(s). ` +
        "Ils seront revérifiés à la prochaine vérification.",
      "",
    );
  }
  return lignes.join("\n");
}

// ---------------------------------------------------------------------------
// Programme principal
// ---------------------------------------------------------------------------

function option(nom) {
  const i = process.argv.indexOf(nom);
  return i === -1 ? null : process.argv[i + 1] ?? true;
}

async function principal() {
  const corriger = process.argv.includes("--corriger");
  const limite = Number(option("--limite")) || Infinity;
  const tagAttendu = await lireIdentifiantAffiliation();
  const date = new Date().toISOString().slice(0, 10);

  let references = {};
  try {
    references = JSON.parse(await readFile(path.join(RACINE, FICHIER_REFERENCE), "utf8"));
  } catch {
    // première exécution
  }

  // Un même lien peut apparaître sur plusieurs pages : on le vérifie une fois.
  const liens = (await inventorier()).slice(0, limite);
  const parUrl = new Map();
  for (const lien of liens) {
    if (!parUrl.has(lien.url)) {
      parUrl.set(
        lien.url,
        await verifierLien(lien, { tagAttendu, reference: references[lien.url] }),
      );
      await attendre(PAUSE_MS);
    }
  }
  const resultats = liens.map((lien) => ({ ...parUrl.get(lien.url), ...lien }));

  const corrections = [];
  for (const r of resultats) {
    const apres = correction(r, tagAttendu);
    if (apres && apres !== r.url) {
      corrections.push({ fichier: r.fichier, lieu: r.lieu, avant: r.url, apres });
    }
  }

  // La référence ne retient que les produits vus en bon état, et garde
  // l'ancien produit quand il a changé, pour que l'alerte se répète tant
  // que personne n'a tranché.
  for (const r of parUrl.values()) {
    const connue = references[r.url];
    if (r.asin && ["ok", "doute", "indisponible"].includes(r.statut) && connue?.asin !== r.asin) {
      references[r.url] = { asin: r.asin, titre: r.titre ?? null, vuLe: date };
    }
  }
  for (const c of corrections) {
    if (references[c.avant]) references[c.apres] = references[c.avant];
  }

  // Garde-fou : si une grosse part des liens « doit » être corrigée d'un coup,
  // c'est plus probablement Amazon qui a changé de format qu'une vraie erreur.
  const seuil = Math.max(5, Math.ceil(parUrl.size * 0.2));
  const suspendu = corrections.length > seuil;
  if (suspendu) {
    console.error(`${corrections.length} corrections : trop pour être appliquées sans relecture.`);
  }

  if (corriger) {
    if (!suspendu) await appliquerCorrections(corrections);
    const triees = Object.fromEntries(Object.entries(references).sort());
    await writeFile(
      path.join(RACINE, FICHIER_REFERENCE),
      `${JSON.stringify(triees, null, 2)}\n`,
    );
  }

  const rapport = rediger(resultats, { tagAttendu, corrections, date, suspendu });
  const cheminRapport = option("--rapport");
  if (cheminRapport) await writeFile(cheminRapport, rapport);
  else console.log(rapport);

  const problemes = resultats.filter((r) => !["ok", "bloque"].includes(r.statut)).length;
  const cheminResume = option("--resume");
  if (cheminResume) {
    await writeFile(
      cheminResume,
      JSON.stringify({
        date,
        total: resultats.length,
        problemes,
        corrections: suspendu ? 0 : corrections.length,
        bloques: resultats.filter((r) => r.statut === "bloque").length,
      }),
    );
  }
  console.error(`${resultats.length} liens, ${problemes} problème(s), ${corrections.length} correction(s).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  principal().catch((erreur) => {
    console.error(erreur);
    process.exit(1);
  });
}
