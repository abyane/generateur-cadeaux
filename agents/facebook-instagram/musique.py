"""Compose des pistes originales de 15 s pour les Reels (droits : IdéeSmart, aucune licence tierce).

Usage : python musique.py dossier_sortie
Crée une piste par style (wav 44,1 kHz stéréo), calée sur le gabarit reel.html :
impact à 0 s (effet wow), montée jusqu'à 1,5 s, refrain rythmé, fin nette à 15 s.
128 BPM : 8 mesures = 15 s pile.
"""
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
BPM = 128
TEMPS = 60 / BPM          # une noire
DUREE = 15.0
N = int(SR * DUREE)
rng = np.random.default_rng(7)


def note(n: float) -> float:
    """Numéro MIDI vers fréquence."""
    return 440.0 * 2 ** ((n - 69) / 12)


def env(longueur: int, attaque: float = .005, chute: float = .2) -> np.ndarray:
    t = np.arange(longueur) / SR
    a = np.clip(t / attaque, 0, 1)
    return a * np.exp(-t / chute)


def passe_bas(x: np.ndarray, coupure: float) -> np.ndarray:
    """Filtre passe-bas à un pôle, appliqué deux fois (12 dB/oct)."""
    a = np.exp(-2 * np.pi * coupure / SR)
    for _ in range(2):
        y = np.empty_like(x)
        acc = 0.0
        for i in range(len(x)):  # boucle courte : seulement pour les basses
            acc = (1 - a) * x[i] + a * acc
            y[i] = acc
        x = y
    return x


def scie(f: float, longueur: int, desaccords=(0,)) -> np.ndarray:
    t = np.arange(longueur) / SR
    s = np.zeros(longueur)
    for d in desaccords:
        ff = f * 2 ** (d / 1200)
        s += 2 * ((t * ff + rng.random()) % 1) - 1
    return s / len(desaccords)


def carre(f: float, longueur: int) -> np.ndarray:
    t = np.arange(longueur) / SR
    return np.sign(np.sin(2 * np.pi * f * t))


def poser(piste: np.ndarray, son: np.ndarray, debut_s: float, gain: float = 1.0) -> None:
    i = int(debut_s * SR)
    if i >= len(piste):
        return
    j = min(len(piste), i + len(son))
    piste[i:j] += gain * son[: j - i]


# --- Percussions --------------------------------------------------------------

def grosse_caisse(dure: float = .45, grave: float = 48) -> np.ndarray:
    n = int(dure * SR)
    t = np.arange(n) / SR
    f = grave + 110 * np.exp(-t / .03)
    phase = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(phase) * np.exp(-t / .16) + .3 * np.sin(phase * .5) * np.exp(-t / .3)


def clap() -> np.ndarray:
    n = int(.25 * SR)
    bruit = rng.standard_normal(n)
    bruit = np.diff(bruit, prepend=0)  # plus brillant
    e = np.zeros(n)
    for k in range(3):  # trois claquements rapprochés
        i = int(k * .011 * SR)
        e[i:] += np.exp(-np.arange(n - i) / SR / (.012 if k < 2 else .09))
    return .5 * bruit * e


def charleston(ouvert: bool = False) -> np.ndarray:
    n = int((.18 if ouvert else .05) * SR)
    b = np.diff(np.diff(rng.standard_normal(n + 2)))
    return .25 * b * env(n, .001, .06 if ouvert else .012)


def impact() -> np.ndarray:
    """Coup d'ouverture : grosse caisse + bruit + sous-basse qui descend."""
    n = int(1.4 * SR)
    t = np.arange(n) / SR
    sous = np.sin(2 * np.pi * np.cumsum(30 + 60 * np.exp(-t / .2)) / SR) * np.exp(-t / .5)
    souffle = passe_bas(rng.standard_normal(n), 3000) * np.exp(-t / .35)
    s = 1.2 * sous + .6 * souffle
    s[: int(.45 * SR)] += grosse_caisse()
    return s


def montee(dure: float) -> np.ndarray:
    """Bruit blanc qui monte (riser) pour lancer le refrain."""
    n = int(dure * SR)
    t = np.linspace(0, 1, n)
    b = np.diff(rng.standard_normal(n + 1)) * t ** 2
    return .35 * b


# --- Styles -------------------------------------------------------------------

STYLES = {
    # nom : (tonique MIDI, accords en degrés, motif d'arpège, son du lead, clochettes)
    "pop-festive": (60, [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], [0, 1, 2, 1, 2, 1, 0, 2], "clochette", True),
    "electro-energie": (57, [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-2, 2, 5]], [0, 2, 1, 2, 0, 2, 1, 2], "carre", False),
    "phonk-douce": (53, [[0, 3, 7], [1, 5, 8], [-2, 1, 5], [-4, 0, 3]], [2, 1, 0, 1, 2, 1, 0, 1], "cloche-grave", False),
    "pop-ensoleillee": (62, [[0, 4, 7], [7, 11, 14], [-3, 0, 4], [5, 9, 12]], [0, 2, 1, 2, 0, 1, 2, 1], "pluck", False),
}


def lead(type_: str, f: float, longueur: int) -> np.ndarray:
    if type_ == "carre":
        return .35 * carre(f, longueur) * env(longueur, .003, .12)
    if type_ == "pluck":
        return .5 * passe_bas_rapide(scie(f, longueur), 2500) * env(longueur, .002, .15)
    t = np.arange(longueur) / SR
    # cloche FM (clochette de Noël ou cloche grave façon phonk)
    rapport = 3.5 if type_ == "clochette" else 2.0
    mod = np.sin(2 * np.pi * f * rapport * t) * 2.5 * np.exp(-t / .3)
    return .45 * np.sin(2 * np.pi * f * t + mod) * env(longueur, .002, .35 if type_ == "clochette" else .5)


def passe_bas_rapide(x: np.ndarray, coupure: float) -> np.ndarray:
    """Passe-bas par moyenne glissante (assez bon pour adoucir un pluck)."""
    k = max(1, int(SR / coupure))
    return np.convolve(x, np.ones(k) / k, mode="same")


def composer(style: str) -> np.ndarray:
    tonique, accords, motif, type_lead, clochettes = STYLES[style]
    g = np.zeros(N)      # centre (batterie, basse)
    lg = np.zeros(N)     # nappes et lead (élargis en stéréo)
    mesure = 4 * TEMPS
    debut_refrain = mesure  # 1,875 s : le refrain part juste après le mot choc

    poser(g, impact(), 0, .9)
    poser(g, montee(debut_refrain - .5), .5, .45)

    for m in range(8):
        t0 = m * mesure
        acc = accords[m % 4]
        refrain = t0 >= debut_refrain
        # Nappe d'accords (toujours là, plus forte au refrain)
        nappe = sum(scie(note(tonique + d), int(mesure * SR), (-12, 0, 11)) for d in acc) / 3
        nappe = passe_bas_rapide(nappe, 1800 if refrain else 900)
        nappe *= np.minimum(1, np.arange(len(nappe)) / (.05 * SR))
        poser(lg, nappe, t0, .22 if refrain else .14)
        # Arpège en croches
        for k in range(8):
            d = acc[motif[k] % 3] + (12 if refrain and k % 4 == 3 else 0)
            poser(lg, lead(type_lead, note(tonique + 12 + d), int(.4 * SR)), t0 + k * TEMPS / 2,
                  .5 if refrain else .32)
        if clochettes and refrain:
            for k in range(0, 16, 3):
                poser(lg, lead("clochette", note(tonique + 36 + acc[k % 3]), int(.3 * SR)),
                      t0 + k * TEMPS / 4, .12)
        if not refrain:
            continue
        # Batterie : grosse caisse sur chaque temps, clap sur 2 et 4, charleston décalé
        for b in range(4):
            poser(g, grosse_caisse(), t0 + b * TEMPS, .85)
            if b % 2 == 1:
                poser(g, clap(), t0 + b * TEMPS, .7)
            poser(g, charleston(ouvert=True), t0 + b * TEMPS + TEMPS / 2, .5)
            poser(g, charleston(), t0 + b * TEMPS + TEMPS / 4, .35)
            poser(g, charleston(), t0 + b * TEMPS + 3 * TEMPS / 4, .35)
        # Basse en croches, coupée par la grosse caisse (effet « pompe »)
        for k in range(8):
            if k % 2 == 0:
                continue
            f = note(tonique - 24 + acc[0])
            poser(g, .55 * scie(f, int(TEMPS / 2 * SR)) * env(int(TEMPS / 2 * SR), .005, .18), t0 + k * TEMPS / 2)

    # Pompe sur la nappe (sidechain) pendant le refrain
    t = np.arange(N) / SR
    phase = (t % TEMPS) / TEMPS
    pompe = np.where(t >= debut_refrain, .35 + .65 * np.clip(phase * 3, 0, 1), 1)
    lg *= pompe
    # Fin nette : dernier temps en fondu court
    fin = np.clip((DUREE - t) / .25, 0, 1)
    gauche = (g + lg * .9 + np.roll(lg, int(.012 * SR)) * .3) * fin
    droite = (g + lg * .9 + np.roll(lg, int(.019 * SR)) * .3) * fin
    stereo = np.stack([gauche, droite], axis=1)
    stereo = np.tanh(1.4 * stereo / np.max(np.abs(stereo)))  # compression douce
    return stereo / np.max(np.abs(stereo)) * .89


def ecrire_wav(chemin: Path, stereo: np.ndarray) -> None:
    donnees = (stereo * 32767).astype("<i2").tobytes()
    with wave.open(str(chemin), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(donnees)


if __name__ == "__main__":
    sortie = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    sortie.mkdir(parents=True, exist_ok=True)
    for nom in STYLES:
        ecrire_wav(sortie / f"{nom}.wav", composer(nom))
        print(sortie / f"{nom}.wav")
