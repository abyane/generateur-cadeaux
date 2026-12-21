"""Publie une même image + texte sur la Page Facebook et le compte Instagram pro.

Usage :
  python publier.py image.png legende.txt            # publie pour de vrai
  python publier.py image.png legende.txt --essai    # vérifie l'accès, ne publie rien

Configuration (variables d'environnement) :
  META_PAGE_ID     identifiant de la Page Facebook « trouve un cadeau »
  META_IG_USER_ID  identifiant du compte Instagram professionnel lié à la Page
  META_PAGE_TOKEN  jeton de Page (pages_manage_posts, instagram_content_publish).
                   S'il est enregistré comme « secret réseau » de l'environnement,
                   le proxy l'ajoute lui-même : la valeur locale peut rester factice.
  META_GRAPH_VERSION  par défaut v26.0

Étapes : 1) photo publiée sur la Page (envoi direct du fichier) ;
2) on récupère l'adresse publique de cette photo chez Facebook ;
3) Instagram crée un conteneur à partir de cette adresse, puis le publie.
Affiche un JSON avec les identifiants et liens des deux publications.
"""
import json
import os
import sys
import time

import requests

VERSION = os.environ.get("META_GRAPH_VERSION", "v26.0")
API = f"https://graph.facebook.com/{VERSION}"
PAGE_ID = os.environ.get("META_PAGE_ID", "")
IG_ID = os.environ.get("META_IG_USER_ID", "")
JETON = os.environ.get("META_PAGE_TOKEN", "jeton-factice-remplace-par-le-proxy")
ENTETES = {"Authorization": f"Bearer {JETON}"}


def appel(methode: str, chemin: str, **kwargs) -> dict:
    r = requests.request(methode, f"{API}/{chemin}", headers=ENTETES, timeout=60, **kwargs)
    donnees = r.json() if r.content else {}
    if r.status_code >= 400 or "error" in donnees:
        raise SystemExit(f"Erreur Meta sur {chemin} ({r.status_code}) : {json.dumps(donnees, ensure_ascii=False)}")
    return donnees


def essai() -> dict:
    page = appel("GET", PAGE_ID, params={"fields": "name,link,instagram_business_account"})
    ig = appel("GET", IG_ID, params={"fields": "username"}) if IG_ID else {}
    return {"page": page, "instagram": ig}


def publier_facebook(image: str, legende: str) -> dict:
    with open(image, "rb") as f:
        photo = appel("POST", f"{PAGE_ID}/photos",
                      data={"caption": legende, "published": "true"},
                      files={"source": (os.path.basename(image), f, "image/png")})
    infos = appel("GET", photo["id"], params={"fields": "images,link"})
    plus_grande = max(infos["images"], key=lambda i: i["width"])
    return {"photo_id": photo["id"], "post_id": photo.get("post_id"),
            "lien": infos.get("link"), "url_image": plus_grande["source"]}


def publier_instagram(url_image: str, legende: str) -> dict:
    conteneur = appel("POST", f"{IG_ID}/media", data={"image_url": url_image, "caption": legende})
    for _ in range(20):  # attendre que Meta ait traité l'image
        etat = appel("GET", conteneur["id"], params={"fields": "status_code"})
        if etat.get("status_code") == "FINISHED":
            break
        if etat.get("status_code") == "ERROR":
            raise SystemExit(f"Instagram a refusé l'image : {etat}")
        time.sleep(3)
    media = appel("POST", f"{IG_ID}/media_publish", data={"creation_id": conteneur["id"]})
    lien = appel("GET", media["id"], params={"fields": "permalink"}).get("permalink")
    return {"media_id": media["id"], "lien": lien}


def main() -> None:
    if not PAGE_ID:
        raise SystemExit("META_PAGE_ID manquant.")
    if "--essai" in sys.argv:
        print(json.dumps(essai(), ensure_ascii=False, indent=2))
        return
    image, fichier_legende = sys.argv[1], sys.argv[2]
    legende = open(fichier_legende, encoding="utf-8").read().strip()
    resultat = {"facebook": publier_facebook(image, legende)}
    if IG_ID:
        resultat["instagram"] = publier_instagram(resultat["facebook"]["url_image"], legende)
    print(json.dumps(resultat, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
