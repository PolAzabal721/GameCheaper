# Catálogo de CJS CD Keys (feed XML público con nuestro utm_source=pillao) → JSON.
# Uso: python3 scripts/cjs_feed.py <feed.xml> <españa.json> <latam.json>
# Ojo: el feed da los precios en LIBRAS (una tarjeta PSN de 10 GBP vale 10; una de 50 EUR, unos 43). Aquí se pasan a euros,
# que es lo que esperan todos los lectores (Reino Unido los vuelve a pasar a libras). Solo lo que está en stock o en reserva (lo agotado viene a 200 € de relleno).
# España: claves Global, Europe y Spain. Latinoamérica: Global, Latin America y de cada país (Argentina, México, Brasil…).
# Fuera: cuentas y accesos, «Altergift», películas, Meta Quest, Xbox 360/3DS, skins al azar y DVD en caja.
import xml.etree.ElementTree as ET, json, re, sys
origen, es_dest, la_dest = sys.argv[1:4]
us_dest = sys.argv[4] if len(sys.argv) > 4 else None   # opcional: Estados Unidos (Global, USA, North America)
de_dest = sys.argv[5] if len(sys.argv) > 5 else None   # opcional: Alemania (Global, Europe, Germany)
fr_dest = sys.argv[6] if len(sys.argv) > 6 else None   # opcional: Francia (Global, Europe, France)
REG_US = re.compile(r"^(global|usa?|united states( of america)?|north america|americas|us ?& ?canada)$", re.I)
PAISES_LA = {"Argentina": "AR", "Mexico": "MX", "Brazil": "BR", "Chile": "CL", "Colombia": "CO", "Peru": "PE", "Paraguay": "PY", "Venezuela": "VE"}
CAT_FUERA = {"Movie Digital Downloads", "Meta Quest Keys", "Xbox Accounts", "Steam Accounts", "Counter Strike Global Offensive Skins", "Boxed PC Games", "Nintendo 3DS Games"}
FUERA = re.compile(r"\b(accounts?|access|altergift|shared|offline|xbox 360|3ds|casino|bet|betting|poker|prime gaming|bespoke|wholesale)\b", re.I)
TARJETA = re.compile(r"\b(gift ?card|giftcard|top-?up|wallet|voucher|subscription|membership|v-?bucks|robux|coins|points|credits?|plex|uc\b|game ?time|game pass|ps plus|playstation plus|nintendo switch online|ea play|ubisoft\+|netflix|spotify|itunes|app store|google play|eur\b|usd\b|gbp\b|€|\$)", re.I)
SOFT = {"Software CD keys", "Windows and Office Keys"}
def limpia(n):
    n = re.sub(r"\s+", " ", n).strip()
    # «(without RU/BY)», «(excl. ...)» y «EN ES PT Languages Only» fuera enteros (antes quedaba «(without )»)
    n = re.sub(r"\s*\((?:without|excl\.?|excluding|except|not for)\b[^)]*\)", " ", n, flags=re.I)
    n = re.sub(r"(?:\b[A-Z]{2}(?:\(\s*\))?\s*)+Languages Only\b", " ", n)
    for _ in range(4):
        n = re.sub(r"\s*\((?:GLOBAL|Europe|EU|Global|United Kingdom|USA|NA|Latin America|Argentina|Mexico|Brazil|Spain|[A-Za-z ]+)\)\s*$", "", n)
        n = re.sub(r"\s*:\s*[A-Za-z ]+$", "", n)
    n = re.sub(r"\((?:Digital Download|Digital|Playstation|PS5|PS4|Xbox Series X\|S|Xbox One|Nintendo Switch 2?|EA App|Windows 10|PC|Apple Store|Android, IOS)\)", " ", n, flags=re.I)
    n = re.sub(r"\b(?:PSN )?Digital Download (?:Key|Code)\b|\bDownload Key\b|\bCD Key\b|\b(?:Steam|GOG|Epic Games|Ubisoft Connect|EA App|Origin|Battle\.net|Rockstar|Microsoft Store|PSN|Xbox Live) (?:Key|Code)\b|\bKey\b|\bCode\b|\bfor Windows 10\b|\bDigital Copy\b", " ", n, flags=re.I)
    n = re.sub(r"\b(?:EU|EUROPE|GLOBAL|UNITED KINGDOM|XBOX One / Xbox Series X\|S|Xbox One / Series X\|S|Xbox Series X\|S|PS4 & PS5|PS5|PS4)\b", " ", n)
    n = re.sub(r"\(\s*(?:without\s*)?\)|\s-\s*$|\s*-\s*(?=\s|$)", " ", n)
    n = re.sub(r"\s+\)", ")", re.sub(r"\(\s+", "(", re.sub(r"\(\s+\)", " ", n)))   # «( Import)» → «(Import)»; «( )» fuera
    return re.sub(r"\s+", " ", n).strip(" -:")
# Cambio libra → euro del día (si falla, uno aproximado)
import urllib.request
try:
    GBP_EUR = float(json.load(urllib.request.urlopen("https://api.frankfurter.app/latest?from=GBP&to=EUR", timeout=20))["rates"]["EUR"])
except Exception:
    GBP_EUR = 1.17
print(f"CJS: precios en libras → euros a {GBP_EUR} (solo si falta el precio real en euros)")
# Su feed en euros (TSV, currency=eur): el precio de verdad que cobra CJS en euros y el enlace a su web en euros (/eur/).
# Se cruza por id con el XML (que trae la categoría); si un producto no está en el de euros, se pasa de libras con el cambio del día.
import os, csv
EUR = {}
ruta_eur = os.environ.get("CJS_EUR", "")
if ruta_eur and os.path.exists(ruta_eur):
    csv.field_size_limit(10**9)
    for x in csv.DictReader(open(ruta_eur, encoding="utf-8", errors="replace"), delimiter="\t"):
        try: EUR[x["merchant_product_id"]] = (float(x["price"]), x["merchantDeepLink"])
        except (ValueError, KeyError): pass
print(f"CJS: {len(EUR)} precios reales en euros")
es, la, us, de, fr = [], [], [], [], []
for ev, el in ET.iterparse(origen):
    if el.tag != "product": continue
    g = lambda k: (el.findtext(k) or "").strip()
    pid = g("id")
    n, cat, reg, plat, drm, st = g("name"), g("category"), g("region"), g("platform"), g("drm"), g("stock")
    precio_txt, link, img = g("price"), g("link"), g("image")
    el.clear()
    if st not in ("in stock", "preorder") or cat in CAT_FUERA or FUERA.search(n): continue
    if pid in EUR: pr, link = EUR[pid]
    else:
        try: pr = round(float(precio_txt or 0) * GBP_EUR, 2)
        except ValueError: continue
    if not (0 < pr < 1000): continue
    tarjeta = bool(TARJETA.search(n)) and not re.search(r"\b(edition|bundle|upgrade|dlc|season pass)\b", n, re.I)
    if cat in SOFT: t, pl = "software", "PC"
    elif tarjeta: t, pl = "tarjeta", "Tarjeta regalo"
    else:
        t = "dlc" if re.search(r"\b(dlc|add-on|season pass|expansion|upgrade|pack)\b", re.sub(r"pre-?order bonus( dlc)?", "", n, flags=re.I), re.I) else ""
        if "Xbox" in plat or "Xbox" in cat: pl = "Xbox Series"
        elif "PlayStation" in plat or "Playstation" in cat or "PSN" in cat: pl = "PS4" if re.search(r"\bPS4\b", n) and not re.search(r"\bPS5\b", n) else "PS5"
        elif "Nintendo" in plat or "Nintendo" in cat: pl = "Switch 2" if re.search(r"switch 2", n, re.I) else "Switch"
        elif drm or plat: pl = "PC"
        else: continue
    nombre = limpia(n)
    if len(nombre) < 2: continue
    d = re.sub(r"\s*\(DRM-free\)|\s*/\s*Origin|Xbox Live / ", "", drm).strip() or plat
    fila = {"n": nombre, "t": t, "pl": pl, "d": d, "p": pr, "u": link, "img": img, "pre": st == "preorder",
            "s": 1 if re.search(r"\brandom\b", n, re.I) else 0}
    fila["u"] = fila["u"].replace("//www.cjs-cdkeys.net", "//www.cjs-cdkeys.com").replace("//cjs-cdkeys.net", "//www.cjs-cdkeys.com")  # CJS volvió a .com el 10-dic-2026 (.net sigue valiendo): todo a .com
    fila["img"] = (fila["img"] or "").replace("//www.cjs-cdkeys.net", "//www.cjs-cdkeys.com")
    if not fila["u"]: continue
    if reg in ("Global", "Europe", "Spain"): es.append({**fila, "reg": reg})
    if reg in ("Global", "Latin America") or reg in PAISES_LA: la.append({**fila, "reg": PAISES_LA.get(reg, reg)})
    if REG_US.match(reg): us.append({**fila, "reg": reg})
    if reg in ("Global", "Europe", "Germany", "DACH"): de.append({**fila, "reg": reg})
    if reg in ("Global", "Europe", "France"): fr.append({**fila, "reg": reg})
json.dump(es, open(es_dest, "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(la, open(la_dest, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"CJS: {len(es)} productos válidos en España y {len(la)} en Latinoamérica")
if us_dest:
    json.dump(us, open(us_dest, "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"CJS: {len(us)} productos válidos en Estados Unidos")
if de_dest:
    json.dump(de, open(de_dest, "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"CJS: {len(de)} productos válidos en Alemania")
if fr_dest:
    json.dump(fr, open(fr_dest, "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"CJS: {len(fr)} productos válidos en Francia")
