"""Téléverse et programme les Shorts d'une semaine sur la chaîne YouTube IdéeSmart (API YouTube Data v3).

À utiliser seulement quand le projet Google Cloud a passé l'audit de conformité de
YouTube : avant l'audit, toute vidéo envoyée par l'API reste privée pour toujours.
D'ici là, les Shorts sont programmés à la main (ou par Claude) dans YouTube Studio.

Usage :
  python publier.py dossier-shorts            # téléverse chaque Short de shorts.json, programmé à 19 h
  python publier.py dossier-shorts --numero 3 # un seul Short
  python publier.py --essai                   # vérifie l'accès à la chaîne, ne publie rien

Configuration (variables d'environnement) :
  YT_CLIENT_ID, YT_CLIENT_SECRET  client OAuth « Application de bureau » du projet Google Cloud
  YT_REFRESH_TOKEN                jeton d'actualisation de la chaîne IdéeSmart
                                  (portée https://www.googleapis.com/auth/youtube.upload
                                   et https://www.googleapis.com/auth/youtube.readonly)
Le projet OAuth doit être « En production » : en mode Test, le jeton expire après 7 jours.
"""
import json
import os
import sys
from datetime import datetime, timezone

import requests

API = "https://www.googleapis.com/youtube/v3"
TELEVERSEMENT = "https://www.googleapis.com/upload/youtube/v3/videos"
CATEGORIE_CONSEILS = "26"  # Howto & Style


def jeton() -> str:
    r = requests.post("https://oauth2.googleapis.com/token", timeout=30, data={
        "client_id": os.environ["YT_CLIENT_ID"],
        "client_secret": os.environ["YT_CLIENT_SECRET"],
        "refresh_token": os.environ["YT_REFRESH_TOKEN"],
        "grant_type": "refresh_token",
    })
    if r.status_code >= 400:
        raise SystemExit(f"Jeton Google refusé ({r.status_code}) : {r.text}")
    return r.json()["access_token"]


def essai(entetes: dict) -> dict:
    r = requests.get(f"{API}/channels", headers=entetes, timeout=30,
                     params={"part": "snippet,statistics", "mine": "true"})
    if r.status_code >= 400:
        raise SystemExit(f"Erreur YouTube ({r.status_code}) : {r.text}")
    chaine = r.json()["items"][0]
    return {"chaine": chaine["snippet"]["title"], "id": chaine["id"], "statistiques": chaine["statistics"]}


def televerser(entetes: dict, dossier: str, fiche: dict) -> dict:
    chemin = os.path.join(dossier, fiche["fichier"])
    publier_a = datetime.fromisoformat(fiche["publierA"])
    statut = {
        "selfDeclaredMadeForKids": fiche.get("pourEnfants", False),
        "containsSyntheticMedia": fiche.get("contenuModifieRealiste", False),
        "embeddable": True,
        "license": "youtube",
    }
    if publier_a > datetime.now(timezone.utc):
        statut.update(privacyStatus="private", publishAt=publier_a.astimezone(timezone.utc).isoformat().replace("+00:00", "Z"))
    else:
        statut["privacyStatus"] = "public"
    corps = {
        "snippet": {
            "title": fiche["titre"][:100],
            "description": fiche["description"][:5000],
            "tags": fiche["tags"],
            "categoryId": CATEGORIE_CONSEILS,
            "defaultLanguage": "fr-CA",
            "defaultAudioLanguage": "zxx",
        },
        "status": statut,
    }
    if fiche.get("promotionPayee"):
        corps["paidProductPlacementDetails"] = {"hasPaidProductPlacement": True}
    parts = ",".join(corps.keys())
    taille = os.path.getsize(chemin)
    debut = requests.post(TELEVERSEMENT, timeout=60, params={"uploadType": "resumable", "part": parts},
                          headers={**entetes, "Content-Type": "application/json; charset=UTF-8",
                                   "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(taille)},
                          data=json.dumps(corps))
    if debut.status_code >= 400:
        raise SystemExit(f"YouTube refuse {fiche['fichier']} ({debut.status_code}) : {debut.text}")
    with open(chemin, "rb") as f:
        envoi = requests.put(debut.headers["Location"], timeout=600, data=f,
                             headers={**entetes, "Content-Type": "video/mp4", "Content-Length": str(taille)})
    if envoi.status_code >= 400:
        raise SystemExit(f"Envoi de {fiche['fichier']} échoué ({envoi.status_code}) : {envoi.text}")
    video = envoi.json()
    return {"fichier": fiche["fichier"], "id": video["id"], "lien": f"https://youtube.com/shorts/{video['id']}",
            "statut": video["status"].get("privacyStatus"), "publierA": video["status"].get("publishAt")}


def main(args: list[str]) -> None:
    entetes = {"Authorization": f"Bearer {jeton()}"}
    if args[:1] == ["--essai"]:
        print(json.dumps(essai(entetes), ensure_ascii=False, indent=2))
        return
    if not args:
        raise SystemExit(__doc__)
    dossier = args[0]
    numero = args[args.index("--numero") + 1] if "--numero" in args else None
    with open(os.path.join(dossier, "shorts.json"), encoding="utf-8") as f:
        shorts = json.load(f)["shorts"]
    resultats = []
    for i, fiche in enumerate(shorts, start=1):
        if numero and str(i) != numero:
            continue
        resultats.append(televerser(entetes, dossier, fiche))
        print(json.dumps(resultats[-1], ensure_ascii=False))
    with open(os.path.join(dossier, "publies.json"), "w", encoding="utf-8") as f:
        json.dump(resultats, f, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main(sys.argv[1:])
