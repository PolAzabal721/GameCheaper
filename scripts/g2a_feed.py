# Catálogo de G2A (Admitad) → JSON. Uso: python3 scripts/g2a_feed.py <feed.csv> <destino.json> [latam]
# Feed de Alemania (en euros) para España: claves GLOBAL, EUROPE y EU. Feed de México (en pesos) para Latinoamérica:
# GLOBAL, LATAM y MEXICO. El nombre trae plataforma, tienda de la clave y región: «Juego (PC) - Steam Key - GLOBAL».
# Fuera: cuentas, «gifts», cajas sorpresa «Try to Get…», cripto, apuestas, monederos y tarjetas que no son de videojuegos.
import csv, json, re, sys, html, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cuentas_comun import personal, plataforma as plat_cuenta, guardar as guardar_cuentas
import re as _re
# El feed trae las fichas de G2A en alemán (g2a.com/de/…): sin el idioma, G2A abre cada ficha en el del visitante
def sin_idioma(u):
    return _re.sub(r"(g2a\.com(?:%2F|/))(?:de|en|pl|fr|es|it)(%2F|/)", r"\1", u, count=1, flags=_re.I)
origen, destino = sys.argv[1], sys.argv[2]
MODO = sys.argv[3] if len(sys.argv) > 3 else ""
LATAM = MODO == "latam"
REG_OK = {"GLOBAL", "LATAM", "LATIN AMERICA", "MEXICO"} if LATAM else {"GLOBAL", "EUROPE", "EU", "GERMANY", "DACH"} if MODO == "de" else {"GLOBAL", "EUROPE", "EU", "SPAIN"}
FUERA = re.compile(r"\b(account|gift\b(?! card)|try to get|random|mystery|casino|bet|betting|poker|skin\.?club|case|cases)\b", re.I)
TARJETAS = re.compile(r"\b(psn|playstation|xbox|nintendo|steam|ea play|ubisoft|battle\.?net|blizzard|roblox|v-?bucks|fortnite|riot|valorant|league of legends|game pass|ps plus|playstation plus|nintendo switch online)\b", re.I)
CAT_FUERA = set()
filas, cuentas = [], []   # cuentas personales: van aparte, a <destino>-cuentas.json
for x in csv.DictReader(open(origen, encoding="utf-8", errors="replace"), delimiter=";"):
    n = html.unescape(x.get("name", "")).strip()
    if not n or x.get("categoryId") in CAT_FUERA: continue
    mc = re.match(r"^(.*)\s-\s(.+?)\s+Account\s-\s([A-Z][A-Z &/]+)$", n)
    if mc and mc.group(3).strip() in REG_OK and personal(n):
        try: pc = float(x.get("price") or 0); oc = float(x.get("oldprice") or 0)
        except ValueError: pc = 0
        pm = re.search(r"\(([^()]*)\)\s*$", mc.group(1)); pl = plat_cuenta((pm.group(1) if pm else "") + " " + mc.group(2))
        if pc > 0 and pl and x.get("url"):
            cuentas.append({"n": re.sub(r"\s*\([^()]*\)\s*$", "", mc.group(1)).strip(), "pl": pl, "d": mc.group(2).strip(), "p": pc, "r": oc if oc > pc else 0, "u": sin_idioma(x["url"]), "img": x.get("picture", "")})
        continue
    if FUERA.search(n): continue
    m = re.match(r"^(.*)\s-\s(.+?)\s-\s([A-Z][A-Z &/]+)$", n)
    if not m: continue
    nombre, llave, region = m.group(1).strip(), m.group(2).strip(), m.group(3).strip()
    if region not in REG_OK: continue
    try: pr = float(x.get("price") or 0); op = float(x.get("oldprice") or 0)
    except ValueError: continue
    if pr <= 0 or not x.get("url"): continue
    tarjeta = x.get("categoryId") in ("Cash gift cards", "Gift Me Crypto", "Crypto Voucher", "Rewarble", "Other") or re.search(r"\b(gift card|card|points|credits?|wallet|voucher|top ?up)\b", nombre, re.I)
    # Plataforma: lo que va entre paréntesis en el nombre, o la tienda de la clave
    pm = re.search(r"\((PC|Xbox Series X/S|Xbox One|Xbox One / Series X/S|PS5|PS4|Nintendo Switch|Nintendo Switch 2|Mac)\)\s*$", nombre)
    plat_txt = pm.group(1) if pm else llave
    nombre = re.sub(r"\s*\([^)]*\)\s*$", "", nombre).strip()
    if tarjeta: plat = "Tarjeta regalo"
    elif re.search(r"xbox", plat_txt, re.I): plat = "Xbox Series"
    elif re.search(r"switch 2", plat_txt, re.I): plat = "Switch 2"
    elif re.search(r"nintendo|switch|eshop", plat_txt, re.I): plat = "Switch"
    elif re.search(r"ps5|psn|playstation", plat_txt, re.I): plat = "PS5" if "PS4" not in plat_txt else "PS4"
    elif re.search(r"\bmac\b", plat_txt, re.I): continue
    else: plat = "PC"
    drm = re.sub(r"\s*(Key|Code|Gift)\s*$", "", llave, flags=re.I).strip()
    t = "tarjeta" if tarjeta else ("dlc" if re.search(r"\b(dlc|add-on|season pass|expansion|soundtrack)\b", nombre, re.I) else "")
    filas.append({"n": nombre, "t": t, "pl": plat, "p": pr, "r": op, "u": sin_idioma(x["url"]), "d": drm, "reg": region, "img": x.get("picture", "")})
json.dump(filas, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"G2A: {len(filas)} productos válidos ({MODO or 'España'})")
guardar_cuentas(cuentas, re.sub(r"\.json$", "", destino) + "-cuentas.json")
