// Tests de l'agent Amazon affilié, sans réseau : node --test tests/agent-amazon.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  analyserAdresseAmazon,
  correction,
  inventorier,
  liensDuneePage,
  ouvrableSansClic,
  rediger,
  ressemblance,
  verifierLien,
} from "../outils/agent-amazon/verifier-liens.mjs";

const TAG = "ideescadeau0b-20";

function faux(routes) {
  return async (url) => {
    const r = routes[url];
    if (!r) throw new Error(`URL inattendue ${url}`);
    return new Response(r.html ?? "", {
      status: r.status ?? 200,
      headers: r.location ? { location: r.location } : {},
    });
  };
}

const fiche = (titre, dispo = "En stock") =>
  `<span id="productTitle"> ${titre} </span><div id="availability"><span>${dispo}</span></div>`;

test("lit l'ASIN et le tag d'une adresse Amazon", () => {
  const a = analyserAdresseAmazon("https://www.amazon.ca/dp/B0ABCDEFGH/ref=x?tag=t-20&th=1");
  assert.equal(a.asin, "B0ABCDEFGH");
  assert.equal(a.tag, "t-20");
});

test("inventorie le catalogue et les pages", async () => {
  const liens = await inventorier();
  assert.ok(liens.length >= 300);
  assert.ok(liens.every((l) => l.url && l.fichier));
  const guide = liens.find((l) => l.fichier === "pages/guide-cadeaux-humour.html");
  assert.equal(guide.attendu, "Jeu d’enquête à résoudre ensemble");
});

test("rattache un lien au titre de sa carte", () => {
  const html = `<h3>Peignoir doux</h3>\n<a href="https://link.amazon/B0hnyk9Ht">Voir</a>`;
  assert.deepEqual(liensDuneePage(html, "p.html")[0].attendu, "Peignoir doux");
});

const FICHE = "https://www.amazon.ca/dp/B0ABCDEFGH";
const COURT = "https://link.amazon/AAAAAAAAA";
const reference = { asin: "B0ABCDEFGH", titre: "Peignoir en polaire" };

test("refuse toute adresse qui créerait un clic affilié", () => {
  assert.equal(ouvrableSansClic(FICHE), true);
  assert.equal(ouvrableSansClic(`${FICHE}?tag=${TAG}`), false);
  assert.equal(ouvrableSansClic(COURT), false);
  assert.equal(ouvrableSansClic("https://amzn.to/abc"), false);
});

test("lien court : lit la fiche de référence, jamais le lien", async () => {
  // « faux » lève une erreur pour toute adresse autre que la fiche.
  const r = await verifierLien(
    { url: COURT, attendu: "Peignoir doux" },
    { fetchImpl: faux({ [FICHE]: { html: fiche("Peignoir doux en polaire") } }), tagAttendu: TAG, reference },
  );
  assert.equal(r.statut, "ok");
  assert.equal(r.asin, "B0ABCDEFGH");
});

test("aucun lien du site n'est ouvert pendant une vérification complète", async () => {
  const references = JSON.parse(
    await readFile(new URL("../data/liens-amazon-reference.json", import.meta.url), "utf8"),
  );
  const ouvertes = [];
  const fetchImpl = async (url) => {
    ouvertes.push(url);
    return new Response(fiche("Produit"));
  };
  for (const lien of await inventorier()) {
    await verifierLien(lien, { fetchImpl, tagAttendu: TAG, reference: references[lien.url] });
  }
  assert.ok(ouvertes.length >= 300);
  assert.ok(ouvertes.every((u) => /^https:\/\/www\.amazon\.ca\/dp\/[A-Z0-9]{10}$/.test(u)));
});

test("ne suit pas une redirection vers une adresse affiliée", async () => {
  const ouvertes = [];
  const fetchImpl = async (url) => {
    ouvertes.push(url);
    return new Response("", { status: 301, headers: { location: `${FICHE}?tag=${TAG}` } });
  };
  const r = await verifierLien({ url: COURT, attendu: "Peignoir" }, { fetchImpl, tagAttendu: TAG, reference });
  assert.equal(r.statut, "bloque");
  assert.deepEqual(ouvertes, [FICHE]);
});

test("lien court absent de la référence : signalé sans rien ouvrir", async () => {
  const r = await verifierLien(
    { url: COURT, attendu: "Peignoir" },
    { fetchImpl: faux({}), tagAttendu: TAG },
  );
  assert.equal(r.statut, "inconnu");
  assert.deepEqual(r.details, []);
});

test("mauvais tag d'une adresse directe : corrigé en gardant le produit", async () => {
  const r = await verifierLien(
    { url: `${FICHE}?tag=autre-20`, attendu: "Peignoir" },
    { fetchImpl: faux({ [FICHE]: { html: fiche("Peignoir") } }), tagAttendu: TAG },
  );
  assert.equal(r.statut, "tag");
  assert.equal(correction(r, TAG), `${FICHE}?tag=${TAG}`);
});

test("produit retiré", async () => {
  const r = await verifierLien(
    { url: COURT, attendu: "Peignoir" },
    { fetchImpl: faux({ [FICHE]: { status: 404 } }), tagAttendu: TAG, reference },
  );
  assert.equal(r.statut, "mort");
  assert.equal(correction(r, TAG), null);
});

test("indisponible, titre sans rapport et page anti-robot", async () => {
  const essai = (reponse) =>
    verifierLien(
      { url: COURT, attendu: "Peignoir" },
      { fetchImpl: faux({ [FICHE]: reponse }), tagAttendu: TAG, reference },
    );
  assert.equal((await essai({ html: fiche("Peignoir", "Actuellement indisponible.") })).statut, "indisponible");
  assert.equal((await essai({ html: fiche("Chargeur sans fil") })).statut, "doute");
  assert.equal((await essai({ status: 503, html: "captcha" })).statut, "bloque");
});

test("ressemblance ignore accents et pluriels", () => {
  assert.equal(ressemblance("Taies d’oreiller en soie", "Taie d'oreiller soie naturelle"), 1);
  assert.equal(ressemblance("Peignoir doux", "Silk pillowcase"), 0);
});

test("le rapport propose une recherche avec le bon tag", () => {
  const texte = rediger(
    [{ statut: "mort", attendu: "Peignoir doux", fichier: "f", lieu: "l", url: "u", details: [] }],
    { tagAttendu: TAG, corrections: [], date: "2026-12-25" },
  );
  assert.match(texte, /À remplacer/);
  assert.match(texte, new RegExp(`k=Peignoir%20doux&tag=${TAG}`));
});
