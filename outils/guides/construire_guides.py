#!/usr/bin/env python3
"""Construit les pages de guides à partir d'un fichier de contenu.

Usage :
  python3 outils/guides/construire_guides.py                 # toutes les pages, tous les liens
  python3 outils/guides/construire_guides.py --jusqua 2027-01-07
      # ne fait des liens que vers les guides publiés au plus tard à cette date
      # et ne construit que ces guides (à lancer chaque semaine avant la mise en ligne)

Le contenu est dans contenu_saint_valentin.py (liste GUIDES). Syntaxe des textes :
  [texte](adresse) pour un lien, **texte** pour du gras, ' devient ’.
  {guide:A3} est remplacé par un lien vers le guide A3 (ou par son titre seul
  s'il n'est pas encore publié).
"""
import argparse
import html
import json
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from contenu_saint_valentin import GUIDES  # noqa: E402

SITE = "https://trouveuncadeau.com"
INTERETS = {
    "cuisine": "Cuisine", "sport": "Sport", "plein-air": "Plein air", "lecture": "Lecture",
    "jeux-video": "Jeux vidéo", "jeux-de-societe": "Jeux de société", "musique": "Musique",
    "mode": "Mode", "beaute-bien-etre": "Beauté et bien-être", "deco": "Déco", "techno": "Techno",
    "voyage": "Voyage", "jardinage": "Jardinage", "art-bricolage": "Art et bricolage",
    "animaux": "Animaux", "cafe-the": "Café et thé",
}
BUDGETS = {
    "moins-25": "Moins de 25 $", "25-50": "25 à 50 $", "50-100": "50 à 100 $",
    "100-200": "100 à 200 $", "plus-200": "Plus de 200 $",
}

CADEAUX = {c["id"]: c for c in json.loads((RACINE / "data/cadeaux.json").read_text("utf-8"))}
PAR_CODE = {g["code"]: g for g in GUIDES}


def typo(t):
    """Apostrophes typographiques et espaces insécables du français."""
    t = t.replace("'", "’")
    t = re.sub(r" ([?!:;$])", "\u00a0\\1", t)
    t = t.replace("« ", "«\u00a0").replace(" »", "\u00a0»")
    return t


def publie(code, jusqua):
    return jusqua is None or PAR_CODE[code]["date"] <= jusqua


def adresse_guide(code, depuis):
    g = PAR_CODE[code]
    if depuis == "occasions":
        return g["fichier"]
    return "../occasions/" + g["fichier"]


def texte(t, jusqua):
    """Convertit la syntaxe légère en HTML."""
    def guide(m):
        code = m.group(1)
        g = PAR_CODE[code]
        if publie(code, jusqua):
            return f'[{g["court"]}]({g["fichier"]})'
        return g["court"]

    t = re.sub(r"\{guide:([A-Z]\d+)\}", guide, t)
    t = html.escape(t, quote=False)
    t = typo(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)

    def lien(m):
        libelle, url = m.group(1), m.group(2).replace("’", "'")
        if url.startswith("http") and "amazon" in url:
            return f'<a href="{html.escape(url)}" target="_blank" rel="sponsored noopener">{libelle}</a>'
        return f'<a class="text-link" href="{html.escape(url)}">{libelle}</a>'

    return re.sub(r"\[(.+?)\]\((.+?)\)", lien, t)


def brut(t):
    """Texte sans balises pour les métadonnées et le JSON-LD."""
    t = re.sub(r"\{guide:([A-Z]\d+)\}", lambda m: PAR_CODE[m.group(1)]["court"], t)
    t = re.sub(r"\[(.+?)\]\((.+?)\)", r"\1", t)
    return typo(t.replace("**", ""))


def carte(cid, description, jusqua):
    c = CADEAUX[cid]
    return f"""            <article class="gift-card">
              <div class="gift-card__meta">
                <span class="gift-card__category">{INTERETS[c["interets"][0]]}</span>
                <span class="gift-card__budget">{typo(BUDGETS[c["budget"]])}</span>
              </div>
              <h3>{typo(html.escape(c["nom"], quote=False))}</h3>
              <p class="gift-card__description">{texte(description, jusqua)}</p>
              <a class="gift-card__link" href="{c["lienAmazon"]}" target="_blank" rel="sponsored noopener">Voir sur Amazon.ca</a>
            </article>"""


def generateur(params):
    q = "&amp;".join(f"{k}={v}" for k, v in params.items())
    return f"../index.html?{q}#gift-form"


def bloc(b, jusqua, g):
    kind = b[0]
    if kind == "h2":
        ident = f' id="{b[2]}"' if len(b) > 2 else ""
        return f"        <h2{ident}>{texte(b[1], jusqua)}</h2>"
    if kind == "p":
        return f"        <p>\n          {texte(b[1], jusqua)}\n        </p>"
    if kind in ("ul", "ol"):
        items = "\n".join(f"          <li>{texte(i, jusqua)}</li>" for i in b[1])
        return f"        <{kind}>\n{items}\n        </{kind}>"
    if kind == "note":
        return f'        <div class="content-note">\n          <p>{texte(b[1], jusqua)}</p>\n        </div>'
    if kind == "sommaire":
        sections = [x for x in g["blocs"] if x[0] == "choix"]
        items = "\n".join(
            f'          <li><a class="text-link" href="#{s[1]}">{typo(s[2])}</a></li>' for s in sections
        )
        return f"        <ul>\n{items}\n        </ul>"
    if kind == "affiliation":
        return """        <p class="guide-picks__note">
          Les liens ci-dessous sont des liens d’affiliation : si tu achètes par leur
          intermédiaire, IdéeSmart peut recevoir une commission, sans frais pour toi.
          Les prix, les stocks et les délais de livraison changent souvent; vérifie-les
          sur la fiche du produit avant de commander.
          <a href="../pages/mentions-affiliation.html">En savoir plus</a>
        </p>"""
    if kind == "choix":
        _, ident, titre, intro, cartes, params = b
        cartes_html = "\n".join(carte(cid, d, jusqua) for cid, d in cartes)
        return f"""        <section class="guide-picks" id="{ident}" aria-labelledby="{ident}-titre">
          <h2 id="{ident}-titre">{typo(titre)}</h2>
          <p>{texte(intro, jusqua)}</p>
          <div class="results-grid guide-picks__grid">
{cartes_html}
          </div>
          <p><a class="text-link" href="{generateur(params)}">Plus d’idées avec le générateur</a></p>
        </section>"""
    if kind == "faq":
        parts = ["        <h2>Questions fréquentes</h2>"]
        for q, r in b[1]:
            parts.append(f"        <h3>{typo(q)}</h3>\n        <p>{texte(r, jusqua)}</p>")
        return "\n".join(parts)
    if kind == "autres":
        codes = [c for c in b[1] if c != g["code"] and publie(c, jusqua)]
        if not codes:
            return ""
        items = "\n".join(
            f'          <li><a class="text-link" href="{PAR_CODE[c]["fichier"]}">{typo(PAR_CODE[c]["titre"])}</a></li>'
            for c in codes
        )
        return f"        <h2>{typo(b[2])}</h2>\n        <ul>\n{items}\n        </ul>"
    raise ValueError(kind)


def page(g, jusqua):
    url = f"{SITE}/occasions/{g['fichier']}"
    titre = typo(g["titre"])
    desc = typo(g["description"])
    corps = "\n\n".join(x for x in (bloc(b, jusqua, g) for b in g["blocs"]) if x)
    nb = sum(len(b[4]) for b in g["blocs"] if b[0] == "choix")
    faq = next((b[1] for b in g["blocs"] if b[0] == "faq"), [])
    ld = [{
        "@context": "https://schema.org", "@type": "Article", "headline": titre,
        "description": desc, "inLanguage": "fr-CA", "datePublished": g["date"],
        "mainEntityOfPage": url, "image": f"{SITE}/assets/cadeaux-og.png",
        "publisher": {"@type": "Organization", "name": "IdéeSmart", "url": SITE + "/"},
    }]
    if faq:
        ld.append({
            "@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [{"@type": "Question", "name": typo(q),
                            "acceptedAnswer": {"@type": "Answer", "text": brut(r)}} for q, r in faq],
        })
    ld_html = "\n".join(
        f'    <script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in ld
    )
    return f"""<!doctype html>
<html lang="fr-CA">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="{html.escape(desc)}">
    <meta property="og:title" content="{html.escape(titre)}">
    <meta property="og:description" content="{html.escape(desc)}">
    <meta property="og:type" content="article">
    <meta property="og:locale" content="fr_CA">
    <meta property="og:image" content="{SITE}/assets/cadeaux-og.png">
    <link rel="canonical" href="{url}">
    <meta property="og:url" content="{url}">
    <title>{html.escape(titre, quote=False)}</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="icon" type="image/png" sizes="512x512" href="/favicon.png">
    <link rel="apple-touch-icon" href="/favicon.png">
    <link rel="stylesheet" href="../css/styles.css">
    <script src="../js/statistiques.js"></script>
{ld_html}
  </head>
  <body>
    <main class="content-page">
      <header class="content-header">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="content-header__brand">IdéeSmart</span>
        <a href="../index.html">Retour au générateur</a>
      </header>
      <article>
        <p class="eyebrow">Saint-Valentin</p>
        <h1>{titre}</h1>
        <p class="content-lead">
          {texte(g["chapeau"], jusqua)}
        </p>

{corps}
      </article>
    </main>
    <footer class="site-footer content-footer">
      <nav aria-label="Pages du site">
        <a href="../pages/guides-cadeaux.html">Tous les guides</a>
        <a href="../pages/confidentialite.html">Confidentialité</a>
        <a href="../pages/mentions-affiliation.html">Mentions et affiliation</a>
      </nav>
    </footer>
  </body>
</html>
""", nb


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--jusqua", help="AAAA-MM-JJ : ne construire et ne relier que les guides publiés à cette date")
    ap.add_argument("--sortie", default=str(RACINE / "occasions"))
    a = ap.parse_args()
    sortie = Path(a.sortie)
    sortie.mkdir(parents=True, exist_ok=True)
    for g in GUIDES:
        if not publie(g["code"], a.jusqua):
            continue
        manquants = [cid for b in g["blocs"] if b[0] == "choix" for cid, _ in b[4] if cid not in CADEAUX]
        if manquants:
            raise SystemExit(f"{g['code']} : idées absentes du catalogue : {manquants}")
        contenu, nb = page(g, a.jusqua)
        (sortie / g["fichier"]).write_text(contenu, "utf-8")
        mots = len(re.sub(r"<[^>]+>", " ", contenu.split("<article>", 1)[1]).split())
        print(f"{g['code']} {g['date']} {g['fichier']} : {nb} idées, ~{mots} mots")


if __name__ == "__main__":
    main()
