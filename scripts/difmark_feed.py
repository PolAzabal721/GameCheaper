# Catálogo de Difmark (Daisycon, CSV ~120 MB, precios en euros) → feeds/difmark-eur.json y feeds/difmark-usd.json
# Mismo formato que K4G (lo lee scripts/k4g.mjs con k4gFilas): {n, t, reg, p, r, plat, drm, ed, u, img}
# Fuera las cuentas («... Accounts», «(Account)»), apuestas y regiones que no usamos (RU, CIS, China, ROW…). Tarjetas regalo: todas.
# Uso: python3 scripts/difmark_feed.py <feed.csv> <carpeta destino> [EUR→USD]
import csv, json, re, sys, urllib.request
csv.field_size_limit(10**9)
origen, destino = sys.argv[1], sys.argv[2]
try: USD = float(sys.argv[3])
except (IndexError, ValueError):
    try: USD = json.load(urllib.request.urlopen("https://open.er-api.com/v6/latest/EUR", timeout=20))["rates"]["USD"]
    except Exception: USD = 1.08
CATS = {"Steam - Games": "Steam", "Xbox 360/One - Keys": "Xbox", "Xbox Series X - keys": "Xbox", "DLC - Games": "", "Pre order - Games": "",
        "Ubisoft - Games": "Ubisoft Connect", "Electronic arts": "EA App", "Switch keys": "Nintendo", "Game Keys": "", "GOG - Games": "GOG", "Epic - Games": "Epic Games"}
PLAT = {"PC": "PC", "Xbox Series X/S": "Xbox Series", "Xbox One": "Xbox Series", "Nintendo Switch": "Switch", "Nintendo Switch 2": "Switch 2",
        "PlayStation 4": "PS4", "PlayStation 5": "PS5"}
REG = [(r"^(global|worldwide)\b(?!.*\b(china|turkey)\b)", "Global"), (r"^europe\b|^eu\b|^emea\b", "Europe"), (r"^north america\b", "North America"),
       (r"^united states\b|^usa?\b", "United States"), (r"^latam\b|^latin america\b", "LATAM"), (r"^united kingdom\b|^uk\b", "United Kingdom")]
PAISES = {"spain": "Spain", "germany": "Germany", "france": "France", "italy": "Italy", "portugal": "Portugal", "netherlands": "Netherlands",
          "belgium": "Belgium", "argentina": "Argentina", "mexico": "Mexico", "brazil": "Brazil", "chile": "Chile", "colombia": "Colombia", "peru": "Peru", "austria": "Austria", "ireland": "Ireland", "poland": "Poland"}
def region(cola):
    c = cola.strip().lower()
    for pat, r in REG:
        if re.search(pat, c): return r
    return PAISES.get(c)
txt = open(origen, encoding="utf-8", errors="replace", newline="")
delim = csv.Sniffer().sniff(open(origen, encoding="utf-8", errors="replace").read(5000)).delimiter
mejor = {}
APUESTAS = re.compile(r"\b(casino|bet|betting|poker|slots?|gambling)\b", re.I)
PROGRAMA = re.compile(r"microsoft windows|microsoft office|ashampoo|kaspersky|bitdefender|corel|vmware|avast|norton|eset|mcafee|avg|adobe|autodesk|parallels|nord ?vpn|surfshark|panda|malwarebytes|acronis|wondershare|office|windows", re.I)
def tarjeta(r, cat):
    t = (r.get("title") or "").strip(); act = (r.get("activation_platform") or "").strip(); gp = (r.get("gaming_platform") or "Standard").strip()
    marca = " Standard Edition " if gp == "Standard" else f" {gp} "
    i = t.find(marca)
    if i < 0: return None
    nombre = t[:i].strip(); resto = t[i + len(marca):]
    cola = resto[len(act):].strip() if act and resto.startswith(act) else resto.split(" ", 1)[-1]
    reg = region(cola.replace("Steam Gift", "").strip())
    try: p = round(float(r.get("price") or 0), 2)
    except ValueError: return None
    if not nombre or not reg or p <= 0 or not r.get("link"): return None
    prog = bool(PROGRAMA.search(cat + " " + nombre))
    return {"n": nombre + (" " + gp if prog and gp != "Standard" else ""), "t": "programa" if prog else "tarjeta", "reg": reg, "p": p, "r": 0, "plat": "PC", "drm": "", "ed": "",
            "u": r["link"], "img": r.get("image_large") or r.get("image_default") or ""}
for r in csv.DictReader(txt, delimiter=delim):
    cat = r.get("category") or ""
    if "account" in (cat + " " + (r.get("title") or "")).lower() or cat in ("Random Keys",) or APUESTAS.search(cat + " " + (r.get("title") or "")): continue
    if cat not in CATS:   # tarjetas regalo (todas: juegos, tiendas, ropa…) y programas
        fila = tarjeta(r, cat)
        if fila:
            k = (fila["n"].lower(), fila["plat"], fila["reg"], fila["t"], "")
            if k not in mejor or fila["p"] < mejor[k]["p"]: mejor[k] = fila
        continue
    if (r.get("currency") or "EUR") != "EUR": continue
    act = (r.get("activation_platform") or "").strip(); plat = PLAT.get(act)
    if not plat: continue
    t = (r.get("title") or "").strip(); gp = (r.get("gaming_platform") or "Standard").strip()
    marca = " Standard Edition " if gp == "Standard" else f" {gp} "
    i = t.find(marca); j = t.find(" " + act + " ", i if i >= 0 else 0)
    if i < 0 or j < 0: continue
    nombre = t[:i].strip(); cola = t[j + len(act) + 2:]
    regalo = cola.endswith("Steam Gift"); cola = cola.replace("Steam Gift", "").strip()
    reg = region(cola)
    if not nombre or not reg: continue
    try: p = round(float(r.get("price") or 0), 2); old = float(r.get("price_old") or 0)
    except ValueError: continue
    if p <= 0 or not r.get("link"): continue
    tipo = "regalo" if regalo else "dlc" if cat == "DLC - Games" or re.search(r"\b(dlc|season pass|expansion|soundtrack)\b", nombre, re.I) else "clave"
    drm = CATS[cat] or ("Steam" if plat == "PC" else "Xbox" if "Xbox" in plat else "Nintendo" if "Switch" in plat else "PSN")
    ed = "" if gp == "Standard" else gp.replace(" Edition", "")
    k = (nombre.lower(), plat, reg, tipo, ed.lower())
    if k in mejor and mejor[k]["p"] <= p: continue
    mejor[k] = {"n": nombre, "t": tipo, "reg": reg, "p": p, "r": round(old, 2) if old > p else 0, "plat": plat, "drm": drm, "ed": ed,
                "u": r["link"], "img": r.get("image_large") or r.get("image_default") or ""}
filas = list(mejor.values())
json.dump(filas, open(f"{destino}/difmark-eur.json", "w"), ensure_ascii=False, separators=(",", ":"))
usd = [{**f, "p": round(f["p"] * USD, 2), "r": round(f["r"] * USD, 2)} for f in filas]
json.dump(usd, open(f"{destino}/difmark-usd.json", "w"), ensure_ascii=False, separators=(",", ":"))
import collections
print(f"Difmark: {len(filas)} productos (1 € = {USD} $) · regiones: {dict(collections.Counter(f['reg'] for f in filas))} · plataformas: {dict(collections.Counter(f['plat'] for f in filas))}")
