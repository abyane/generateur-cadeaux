#!/usr/bin/env python3
"""Publication hebdomadaire des guides Saint-Valentin (validés par Aby le 2026-12-24).

Usage : python3 outils/guides/publier_semaine.py [AAAA-MM-JJ]
(date par défaut : aujourd'hui, heure de Toronto)

1. Reconstruit occasions/ avec seulement les guides dont la date est passée
   (aucun lien vers un guide pas encore en ligne).
2. Ajoute ces guides à sitemap.xml.
3. Met à jour la liste « Saint-Valentin » de pages/guides-cadeaux.html.
"""
import datetime
import html
import subprocess
import sys
from pathlib import Path
from zoneinfo import ZoneInfo

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[1]
sys.path.insert(0, str(ICI))
from construire_guides import typo  # noqa: E402
from contenu_saint_valentin import GUIDES  # noqa: E402

DEBUT, FIN = "<!-- saint-valentin:debut -->", "<!-- saint-valentin:fin -->"


def main():
    jour = sys.argv[1] if len(sys.argv) > 1 else datetime.datetime.now(ZoneInfo("America/Toronto")).date().isoformat()
    publies = [g for g in GUIDES if g["date"] <= jour]
    if not publies:
        raise SystemExit("Aucun guide à publier à cette date.")

    dossier = RACINE / "occasions"
    for f in dossier.glob("*.html"):
        if f.name not in {g["fichier"] for g in publies}:
            f.unlink()
    subprocess.run([sys.executable, str(ICI / "construire_guides.py"), "--jusqua", jour], check=True)

    plan = RACINE / "sitemap.xml"
    s = plan.read_text("utf-8")
    for g in publies:
        loc = f"https://trouveuncadeau.com/occasions/{g['fichier']}"
        if loc not in s:
            s = s.replace("</urlset>", f"  <url>\n    <loc>{loc}</loc>\n  </url>\n</urlset>")
    plan.write_text(s, "utf-8")

    hub = RACINE / "pages/guides-cadeaux.html"
    h = hub.read_text("utf-8")
    items = "\n".join(
        f'          <li><a class="text-link" href="../occasions/{g["fichier"]}">{html.escape(typo(g["titre"]), quote=False)}</a></li>'
        for g in publies
    )
    bloc = f"{DEBUT}\n        <h2>Saint-Valentin</h2>\n        <ul>\n{items}\n        </ul>\n        {FIN}"
    if DEBUT in h:
        h = h[: h.index(DEBUT)] + bloc + h[h.index(FIN) + len(FIN):]
    else:
        liste = '        <ul>\n          <li><a class="text-link" href="cadeaux-noel-derniere-minute.html">'
        h = h.replace(liste, f"        {bloc}\n\n        <h2>Tous les guides</h2>\n{liste}", 1)
        if DEBUT not in h:
            raise SystemExit("Liste de pages/guides-cadeaux.html introuvable.")
    hub.write_text(h, "utf-8")
    print("Publiés :", ", ".join(f"{g['code']} {g['fichier']}" for g in publies))


if __name__ == "__main__":
    main()
