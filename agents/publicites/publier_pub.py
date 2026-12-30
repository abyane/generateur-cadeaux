"""Publie les publicités IdéeSmart arrivées à échéance (Page Facebook, Reel Instagram, story Instagram).

  python publier_pub.py             # publie tout ce qui est dû et pas encore publié
  python publier_pub.py --a-blanc   # montre ce qui serait publié, vérifie fichiers et adresses

programme.json (dans /mnt/project-files/publicites/) : [{"slug", "quand" (heure de Toronto), "video", "url"}]
Textes : /mnt/project-files/publicites/legendes/<slug>.facebook.txt et .instagram.txt
Chaque étape réussie est notée tout de suite dans publie.json : relancer ne publie jamais deux fois.
Une étape commencée sans résultat (« en cours ») n'est pas relancée : vérifier d'abord le compte.
"""
import json, os, sys, urllib.request
sys.dont_write_bytecode = True
from datetime import datetime
from zoneinfo import ZoneInfo
D = "/mnt/project-files/publicites"
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), "../facebook-instagram")]
import publier as M

lire = lambda f, d: json.load(open(f, encoding="utf-8")) if os.path.exists(f) else d
def noter(j):
    with open(f"{D}/publie.json", "w", encoding="utf-8") as f: json.dump(j, f, ensure_ascii=False, indent=1)

blanc = "--a-blanc" in sys.argv
ici = datetime.now(ZoneInfo("America/Toronto")).replace(tzinfo=None)
fait = lire(f"{D}/publie.json", {})
assert M.compte_instagram(), "compte Instagram introuvable"
for p in lire(f"{D}/programme.json", []):
    s, quand = p["slug"], datetime.fromisoformat(p["quand"])
    if not blanc and quand > ici: continue
    j = fait.setdefault(s, {})
    fb, ig = (open(f"{D}/legendes/{s}.{x}.txt", encoding="utf-8").read().strip() for x in ("facebook", "instagram"))
    assert os.path.getsize(p["video"]) > 1e6
    r = urllib.request.urlopen(urllib.request.Request(p["url"], method="HEAD"), timeout=30)
    assert r.status == 200 and int(r.headers["Content-Length"]) > 1e6
    if blanc: print(s, p["quand"], "prêt", list(j)); continue
    for nom, action in (("facebook", lambda: M.reel_facebook(p["video"], fb)),
                        ("instagram", lambda: M.reel_instagram(p["url"], ig)),
                        ("story", lambda: M.story_instagram(p["url"], True))):
        if nom in j:
            if j[nom] == "en cours": print("À VÉRIFIER À LA MAIN :", s, nom)
            continue
        j[nom] = "en cours"; noter(fait)
        try: j[nom] = {**action(), "le": ici.isoformat(timespec="minutes")}
        except BaseException as e: print("ÉCHEC", s, nom, repr(e)); continue
        noter(fait); print(s, nom, j[nom])
