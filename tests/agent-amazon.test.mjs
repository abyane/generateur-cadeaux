// Tests de l'agent Amazon affilié, sans réseau : node --test tests/agent-amazon.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyserAdresseAmazon,
  correction,
  inventorier,
  liensDuneePage,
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

test("lien court valide", async () => {
  const fetchImpl = faux({
    "https://link.amazon/AAAAAAAAA": {
      status: 301,
      location: `https://www.amazon.ca/dp/B0ABCDEFGH?tag=${TAG}`,
    },
    [`https://www.amazon.ca/dp/B0ABCDEFGH?tag=${TAG}`]: { html: fiche("Peignoir doux en polaire") },
  });
  const r = await verifierLien(
    { url: "https://link.amazon/AAAAAAAAA", attendu: "Peignoir doux" },
    { fetchImpl, tagAttendu: TAG },
  );
  assert.equal(r.statut, "ok");
  assert.equal(r.asin, "B0ABCDEFGH");
});

test("mauvais tag : corrigé en gardant le produit", async () => {
  const fetchImpl = faux({
    "https://link.amazon/AAAAAAAAA": {
      status: 301,
      location: "https://www.amazon.ca/dp/B0ABCDEFGH?tag=autre-20",
    },
    "https://www.amazon.ca/dp/B0ABCDEFGH?tag=autre-20": { html: fiche("Peignoir") },
  });
  const r = await verifierLien(
    { url: "https://link.amazon/AAAAAAAAA", attendu: "Peignoir" },
    { fetchImpl, tagAttendu: TAG },
  );
  assert.equal(r.statut, "tag");
  assert.equal(correction(r, TAG), `https://www.amazon.ca/dp/B0ABCDEFGH?tag=${TAG}`);
});

test("lien court sans tag : signalé mais pas corrigé", () => {
  const r = { statut: "tag", url: "https://link.amazon/AAAAAAAAA", asin: "B0ABCDEFGH", tagTrouve: null };
  assert.equal(correction(r, TAG), null);
});

test("produit retiré", async () => {
  const url = `https://www.amazon.ca/dp/B0ABCDEFGH?tag=${TAG}`;
  const r = await verifierLien(
    { url, attendu: "Peignoir" },
    { fetchImpl: faux({ [url]: { status: 404 } }), tagAttendu: TAG },
  );
  assert.equal(r.statut, "mort");
  assert.equal(correction(r, TAG), null);
});

test("produit changé depuis la dernière vérification", async () => {
  const url = `https://www.amazon.ca/dp/B0ZZZZZZZZ?tag=${TAG}`;
  const r = await verifierLien(
    { url, attendu: "Peignoir" },
    {
      fetchImpl: faux({ [url]: { html: fiche("Peignoir") } }),
      tagAttendu: TAG,
      reference: { asin: "B0ABCDEFGH", titre: "Peignoir" },
    },
  );
  assert.equal(r.statut, "change");
});

test("indisponible et page anti-robot", async () => {
  const url = `https://www.amazon.ca/dp/B0ABCDEFGH?tag=${TAG}`;
  const indispo = await verifierLien(
    { url, attendu: "Peignoir" },
    { fetchImpl: faux({ [url]: { html: fiche("Peignoir", "Actuellement indisponible.") } }), tagAttendu: TAG },
  );
  assert.equal(indispo.statut, "indisponible");
  const bloque = await verifierLien(
    { url, attendu: "Peignoir" },
    { fetchImpl: faux({ [url]: { status: 503, html: "Enter the characters you see below captcha" } }), tagAttendu: TAG },
  );
  assert.equal(bloque.statut, "bloque");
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
