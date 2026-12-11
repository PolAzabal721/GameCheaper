# Cuentas de juego personales (una cuenta nueva solo para ti, con acceso completo) que traen los catálogos de las tiendas.
# Fuera lo que no es una cuenta personal: compartidas, offline, primarias/secundarias, alquiler, «family», cuentas con nivel,
# skins o rango (LoL, Valorant, Rocket League…), cuentas al azar y las «Access» de PlayStation (cuentas compartidas).
# Cada fila: n (juego), pl (PC, PS5, PS4, Xbox Series, Switch, Switch 2), d (Steam, Epic Games…), p (precio), r (antes), u (enlace), img
import re, json, os

NO_PERSONAL = re.compile(r"\b(shared|offline|primary|secondary|rent(al)?|family|lvl|rank(ed)?|smurf|"
                         r"league of legends|valorant|rocket league account|fortnite account|ranked|stacked|modded|recovery|unverified|"
                         r"compartida|alquiler|prepaid|gift)\b|\brandom\s+(steam\s+)?(keys?|accounts?|games?)\b|\bmystery\s+(box|accounts?|keys?)\b|\b\d+\s*\+?\s*(games|juegos)\b|(ps[45]|playstation\s*[45]?)\s+access\b|"
                         r"\blevel\s*\d+|\b\d+\s*\+?\s*level\b|\b\d+\s*(-\s*\d+\s*)?skins?\b", re.I)

def personal(*textos):
    return not any(NO_PERSONAL.search(t or "") for t in textos)

def plataforma(txt):
    t = txt or ""
    if re.search(r"switch\s*2", t, re.I): return "Switch 2"
    if re.search(r"nintendo|switch|eshop", t, re.I): return "Switch"
    if re.search(r"xbox", t, re.I): return "Xbox Series"
    if re.search(r"ps5|playstation\s*5", t, re.I): return "PS5"
    if re.search(r"ps4|playstation|psn", t, re.I): return "PS4"
    if re.search(r"\bmac\b", t, re.I) and not re.search(r"\bpc\b|windows|steam", t, re.I): return None
    return "PC"

DRMS = [("Steam", r"\bsteam\b"), ("Epic Games", r"\bepic\b"), ("EA App", r"\b(ea app|ea play|origin)\b"), ("Ubisoft Connect", r"\b(ubisoft|uplay)\b"),
        ("GOG", r"\bgog\b"), ("Battle.net", r"battle\.?net"), ("Rockstar", r"\brockstar\b"), ("Microsoft Store", r"ms store|microsoft store|windows"),
        ("Xbox", r"\bxbox\b"), ("PlayStation", r"\b(ps4|ps5|playstation|psn)\b"), ("Nintendo", r"\b(nintendo|switch)\b")]
def drm(txt):
    return next((d for d, r in DRMS if re.search(r, txt or "", re.I)), "")

def guardar(filas, destino):
    # Una fila por juego + plataforma + tienda de la cuenta: la más barata
    mejor = {}
    for f in filas:
        k = (f["n"].lower(), f["pl"], f["d"])
        if k not in mejor or f["p"] < mejor[k]["p"]: mejor[k] = f
    os.makedirs(os.path.dirname(destino) or ".", exist_ok=True)
    json.dump(list(mejor.values()), open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"Cuentas personales → {destino}: {len(mejor)}")
