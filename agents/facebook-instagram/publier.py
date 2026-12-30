"""Publie une même image + texte sur la Page Facebook et le compte Instagram pro.

Usage :
  python publier.py image.png legende.txt            # publication image (Page + Instagram)
  python publier.py --reel video.mp4 legende.txt URL # Reel (Page + Instagram ; URL = copie publique de la vidéo)
  python publier.py --story fichier URL               # story Instagram (image .png/.jpg ou vidéo .mp4 ; URL publique)
  python publier.py --essai                          # vérifie l'accès, ne publie rien

Configuration (variables d'environnement) :
  META_PAGE_ID     Page Facebook « Idée Smart » (par défaut 1532976396563031)
  META_IG_USER_ID  compte Instagram pro @ideesmart_ (sinon lu sur la Page)
  META_PAGE_TOKEN  jeton de l'utilisateur système « agent-publication » du
                   portefeuille Idée Smart (n'expire jamais). Enregistré comme
                   « secret réseau » de l'environnement, le proxy l'ajoute lui-même :
                   la valeur locale peut rester factice. Le script en tire le jeton
                   de Page (GET /{page}?fields=access_token) pour les appels Page.
  META_GRAPH_VERSION  par défaut v26.0
  Reels : la vidéo est d'abord poussée sur la branche claude/medias-reels (medias-reels/AAAA-MM-JJ.mp4),
  URL = https://raw.githubusercontent.com/abyane/generateur-cadeaux/claude/medias-reels/medias-reels/AAAA-MM-JJ.mp4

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
PAGE_ID = os.environ.get("META_PAGE_ID", "1532976396563031")
IG_ID = os.environ.get("META_IG_USER_ID", "")
JETON = os.environ.get("META_PAGE_TOKEN", "jeton-factice-remplace-par-le-proxy")
ENTETES = {"Authorization": f"Bearer {JETON}"}


def appel(methode: str, chemin: str, **kwargs) -> dict:
    r = requests.request(methode, f"{API}/{chemin}", headers=ENTETES, timeout=60, **kwargs)
    donnees = r.json() if r.content else {}
    if r.status_code >= 400 or "error" in donnees:
        raise SystemExit(f"Erreur Meta sur {chemin} ({r.status_code}) : {json.dumps(donnees, ensure_ascii=False)}")
    return donnees


_JETON_PAGE: dict = {}


def jeton_page() -> dict:
    """Paramètre access_token avec le jeton de Page, tiré du jeton système."""
    if "v" not in _JETON_PAGE:
        _JETON_PAGE["v"] = appel("GET", PAGE_ID, params={"fields": "access_token"})["access_token"]
    return {"access_token": _JETON_PAGE["v"]}


def compte_instagram() -> str:
    global IG_ID
    if not IG_ID:
        IG_ID = appel("GET", PAGE_ID, params={"fields": "instagram_business_account"}
                      )["instagram_business_account"]["id"]
    return IG_ID


def essai() -> dict:
    page = appel("GET", PAGE_ID, params={"fields": "name,link,instagram_business_account"})
    ig = appel("GET", compte_instagram(), params={"fields": "username"})
    jeton_page()  # vérifie qu'on obtient bien le jeton de Page
    return {"page": page, "instagram": ig}


def publier_facebook(image: str, legende: str) -> dict:
    with open(image, "rb") as f:
        photo = appel("POST", f"{PAGE_ID}/photos",
                      data={"caption": legende, "published": "true", **jeton_page()},
                      files={"source": (os.path.basename(image), f, "image/png")})
    infos = appel("GET", photo["id"], params={"fields": "images,link", **jeton_page()})
    plus_grande = max(infos["images"], key=lambda i: i["width"])
    return {"photo_id": photo["id"], "post_id": photo.get("post_id"),
            "lien": infos.get("link"), "url_image": plus_grande["source"]}


def publier_instagram(url_image: str, legende: str) -> dict:
    compte_instagram()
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


def reel_facebook(video: str, legende: str) -> dict:
    """Envoi direct du fichier sur graph.facebook.com (Meta en fait un Reel s'il est vertical et court).
    rupload.facebook.com n'est pas utilisé : le proxy y met le jeton système, refusé pour la Page."""
    with open(video, "rb") as f:
        v = appel("POST", f"{PAGE_ID}/videos", data={"description": legende, "published": "true", **jeton_page()},
                  files={"source": (os.path.basename(video), f, "video/mp4")})
    # La vidéo est déjà publiée ici : une lecture du lien refusée (vidéo trop récente) n'est pas un échec.
    try: lien = appel("GET", v["id"], params={"fields": "permalink_url", **jeton_page()}).get("permalink_url", "")
    except (SystemExit, requests.RequestException): lien = f"/reel/{v['id']}/"
    return {"video_id": v["id"], "lien": "https://www.facebook.com" + lien if lien.startswith("/") else lien}


def reel_instagram(url_publique: str, legende: str) -> dict:
    """Instagram télécharge la vidéo depuis une adresse publique (raw.githubusercontent.com,
    branche claude/medias-reels). Les adresses fbcdn sont refusées (erreur 2207076)."""
    compte_instagram()
    conteneur = appel("POST", f"{IG_ID}/media", data={
        "media_type": "REELS", "video_url": url_publique, "caption": legende, "share_to_feed": "true"})
    for _ in range(60):  # le traitement vidéo peut prendre une minute ou deux
        etat = appel("GET", conteneur["id"], params={"fields": "status_code,status"})
        if etat.get("status_code") == "FINISHED":
            break
        if etat.get("status_code") == "ERROR":
            raise SystemExit(f"Instagram a refusé la vidéo : {etat}")
        time.sleep(5)
    media = appel("POST", f"{IG_ID}/media_publish", data={"creation_id": conteneur["id"]})
    lien = appel("GET", media["id"], params={"fields": "permalink"}).get("permalink")
    return {"media_id": media["id"], "lien": lien}


def story_instagram(url_publique: str, video: bool) -> dict:
    """Story Instagram (API : media_type STORIES). L'API ne permet pas l'autocollant lien :
    la story renvoie au site écrit à l'image (« trouveuncadeau.com · lien en bio »).
    Elle reste ensuite dans l'archive des stories du compte (réglage « Enregistrer dans l'archive »)."""
    compte_instagram()
    donnees = {"media_type": "STORIES", ("video_url" if video else "image_url"): url_publique}
    conteneur = appel("POST", f"{IG_ID}/media", data=donnees)
    for _ in range(60):
        etat = appel("GET", conteneur["id"], params={"fields": "status_code,status"})
        if etat.get("status_code") == "FINISHED":
            break
        if etat.get("status_code") == "ERROR":
            raise SystemExit(f"Instagram a refusé la story : {etat}")
        time.sleep(4)
    media = appel("POST", f"{IG_ID}/media_publish", data={"creation_id": conteneur["id"]})
    return {"media_id": media["id"]}


def main() -> None:
    if not PAGE_ID:
        raise SystemExit("META_PAGE_ID manquant.")
    if "--essai" in sys.argv:
        print(json.dumps(essai(), ensure_ascii=False, indent=2))
        return
    if sys.argv[1] == "--story":
        fichier, url_publique = sys.argv[2], sys.argv[3]
        print(json.dumps({"instagram_story": story_instagram(url_publique, fichier.lower().endswith(".mp4"))},
                         ensure_ascii=False, indent=2))
        return
    if sys.argv[1] == "--reel":
        video, fichier_legende, url_publique = sys.argv[2], sys.argv[3], sys.argv[4]
        legende = open(fichier_legende, encoding="utf-8").read().strip()
        resultat = {"facebook": reel_facebook(video, legende)}
        resultat["instagram"] = reel_instagram(url_publique, legende)
        print(json.dumps(resultat, ensure_ascii=False, indent=2))
        return
    image, fichier_legende = sys.argv[1], sys.argv[2]
    legende = open(fichier_legende, encoding="utf-8").read().strip()
    resultat = {"facebook": publier_facebook(image, legende)}
    if compte_instagram():
        resultat["instagram"] = publier_instagram(resultat["facebook"]["url_image"], legende)
    print(json.dumps(resultat, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
