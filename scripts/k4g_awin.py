# Catálogo de K4G (Key4Games) por Awin → feeds/k4g-eur.json, k4g-gbp.json y k4g-usd.json (los leen los actualizadores de cada país).
# Uso: python3 scripts/k4g_awin.py <feed.zip> feeds/
# El CSV pesa ~2 GB: se lee fila a fila, sin cargarlo entero en memoria.
# Fuera las cuentas («Game Accounts»), las tarjetas de apuestas y las regiones que no usamos. Tarjetas regalo: todas (juegos, tiendas, ropa…).
import csv, io, json, os, re, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cuentas_comun import personal, plataforma as plat_cuenta, drm as drm_cuenta, guardar as guardar_cuentas

csv.field_size_limit(10**9)
zipf, destino = sys.argv[1], sys.argv[2]
MONEDAS = {"EUR": "eur", "GBP": "gbp", "USD": "usd"}
TIPOS = {"Game Keys": "clave", "DLC & Add-ons": "dlc", "Game Gifts": "regalo", "Software": "programa",
         "Subscriptions": "suscripcion", "Gift Cards & Wallet": "tarjeta"}
REGIONES = {"Global", "Europe", "United Kingdom", "United States", "North America", "Americas", "LATAM", "Latin America",
            "Argentina", "Mexico", "Brazil", "Chile", "Colombia", "Peru", "Spain", "Germany", "France", "Italy", "Portugal",
            "Netherlands", "Belgium", "Austria", "Ireland", "Poland", "Sweden", "Denmark", "Finland", "Czech Republic", "Greece"}
TARJETA_JUEGO = re.compile(r"\b(steam|playstation|psn|xbox|nintendo|eshop|roblox|v-?bucks|fortnite|riot|valorant|league of legends|"
                           r"battle\.net|blizzard|ea play|ubisoft|gog|minecraft|apex|call of duty|cod points|fifa|fc points|genshin|pubg|razer gold)\b", re.I)
APUESTAS = re.compile(r"\b(casino|bet|betting|poker|slots?|gambling)\b", re.I)
CUENTA = re.compile(r"\b(accounts?|shared|offline activation|primary|secondary)\b", re.I)
DRM = re.compile(r"\b(Steam|GOG|Epic Games|EA App|Origin|Ubisoft Connect|Uplay|Battle\.net|Rockstar|Microsoft Store|Xbox Live|Xbox|PSN|PlayStation Network|Nintendo eShop|Nintendo)\b", re.I)
DRM_NOMBRE = {"uplay": "Ubisoft Connect", "origin": "EA App", "playstation network": "PSN", "xbox live": "Xbox", "nintendo eshop": "Nintendo", "gog": "GOG", "psn": "PSN", "ea app": "EA App", "steam": "Steam"}

def plataforma(c1, nombre, desc):
    t = nombre + " " + desc
    if c1 == "PC": return "PC"
    if c1 == "Xbox": return "Xbox Series"
    if c1 == "Nintendo": return "Switch 2" if re.search(r"switch\s*2", t, re.I) else "Switch"
    if c1 == "PlayStation": return "PS4" if re.search(r"\bps4\b", t, re.I) and not re.search(r"\bps5\b", t, re.I) else "PS5"
    return None

def limpiar(n):
    n = re.sub(r"\s*\((?:PC|Xbox[^)]*|PS[45][^)]*|PlayStation[^)]*|Nintendo[^)]*|Switch[^)]*|Mac|Linux|Steam|EU|Global)\)\s*", " ", n, flags=re.I)
    return re.sub(r"\s+", " ", n).strip()

salida = {v: {} for v in MONEDAS.values()}
cuentas = {v: [] for v in MONEDAS.values()}   # cuentas personales (van aparte: feeds/k4g-cuentas-<moneda>.json)
with zipfile.ZipFile(zipf) as z:
    nombre_csv = max(z.namelist(), key=lambda x: z.getinfo(x).file_size)
    with z.open(nombre_csv) as b:
        for r in csv.DictReader(io.TextIOWrapper(b, encoding="utf-8", errors="replace", newline="")):
            mon = MONEDAS.get(r.get("currency"))
            if mon and r.get("merchant_category") == "Game Accounts" and r.get("in_stock") != "0":
                nm, ds = r.get("product_name") or "", r.get("description") or ""
                m = re.search(r"\(([^()]*)\)\s*$", nm)
                pl = plat_cuenta((m.group(1) if m else "") + " " + (r.get("custom_1") or ""))
                try: pc = float(r.get("search_price") or 0); vc = float(r.get("product_price_old") or r.get("rrp_price") or 0)
                except ValueError: pc = 0
                if pl and pc > 0 and (r.get("custom_2") or "").startswith("Global") and personal(nm, ds[:300]) and r.get("custom_1") != "Other":
                    cuentas[mon].append({"n": re.sub(r"\s+", " ", re.sub(r"\s*\([^()]*\)\s*$", "", nm)).strip(), "pl": pl, "d": drm_cuenta(m.group(1) if m else "") or drm_cuenta(r.get("custom_1")),
                                         "p": pc, "r": vc if vc > pc else 0, "u": r.get("aw_deep_link") or "", "img": r.get("merchant_image_url") or ""})
                continue
            tipo = TIPOS.get(r.get("merchant_category"))
            reg = (r.get("custom_2") or "").strip()
            if not mon or not tipo or reg not in REGIONES or r.get("in_stock") == "0":
                continue
            nombre, desc = r.get("product_name") or "", r.get("description") or ""
            if CUENTA.search(nombre) or re.search(r"\baccount\b", desc[:200], re.I):
                continue
            if tipo == "tarjeta":
                if APUESTAS.search(nombre): continue   # todas las tarjetas (juegos, tiendas, ropa…), menos apuestas
                plat = plataforma(r.get("custom_1"), nombre, desc) or "PC"
            else:
                plat = plataforma(r.get("custom_1"), nombre, desc)
                if not plat: continue
            try:
                p = float(r.get("search_price") or 0); viejo = float(r.get("product_price_old") or r.get("rrp_price") or 0)
            except ValueError:
                continue
            if p <= 0: continue
            m = DRM.search(desc[:300]) or DRM.search(nombre); drm = m.group(1) if m else ""
            drm = DRM_NOMBRE.get(drm.lower(), drm)
            clave = r.get("merchant_product_id") or r.get("aw_product_id")
            ya = salida[mon].get(clave)
            if ya and ya["p"] <= p: continue
            salida[mon][clave] = {"n": limpiar(nombre), "p": p, "r": viejo if viejo > p else 0, "plat": plat, "drm": drm, "reg": reg,
                                  "t": tipo, "ed": r.get("custom_3") or "", "img": r.get("merchant_image_url") or "", "u": r.get("aw_deep_link") or ""}

os.makedirs(destino, exist_ok=True)
for mon, filas in salida.items():
    with open(os.path.join(destino, f"k4g-{mon}.json"), "w", encoding="utf-8") as f:
        json.dump(list(filas.values()), f, ensure_ascii=False, separators=(",", ":"))
    cuenta = {}
    for x in filas.values(): cuenta[x["t"]] = cuenta.get(x["t"], 0) + 1
    print(f"K4G Awin {mon.upper()}: {len(filas)} productos", cuenta)

for mon, filas in cuentas.items():
    guardar_cuentas(filas, os.path.join(destino, f"k4g-cuentas-{mon}.json"))
