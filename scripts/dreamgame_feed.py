# Catálogo de DreamGame (Daisycon, CSV «;», ~3.000 productos, precios en euros) → feeds/dreamgame.json
# Cada fila: n (nombre), p (precio), r (precio normal), u (enlace de afiliado), img, pl (plataforma), d (DRM), t (tipo: "tarjeta" o "")
# Uso: python3 scripts/dreamgame_feed.py <feed.csv> <destino.json>
import csv, io, json, re, sys

origen, destino = sys.argv[1], sys.argv[2]
raw = open(origen, encoding="utf-8", errors="replace").read()
filas = list(csv.DictReader(io.StringIO(raw), delimiter=";"))
# Su columna «description_short» dice dónde se activa: «Steam», «XBOX Series X|S / XBOX One», «Nintendo Switch 2»…
def plataforma(s):
    s = (s or "").lower()
    if "switch 2" in s and "switch /" not in s: return "Switch 2", "Nintendo"
    if "switch" in s or "eshop" in s: return "Switch", "Nintendo"
    if "xbox" in s: return "Xbox Series", "Xbox"
    if "playstation" in s or "psn" in s: return "PS5", "PSN"
    if "steam" in s: return "PC", "Steam"
    if "windows" in s or "microsoft" in s: return "PC", "Microsoft Store"
    if "epic" in s: return "PC", "Epic Games"
    if "ubisoft" in s or "uplay" in s: return "PC", "Ubisoft Connect"
    if "ea app" in s or "origin" in s: return "PC", "EA App"
    if "gog" in s: return "PC", "GOG"
    return None, None
TARJETA = re.compile(r"\b(points|coins|v-?bucks|gift ?card|wallet|credits?|currency)\b", re.I)
out = []
for f in filas:
    if (f.get("currency") or "EUR") != "EUR" or str(f.get("in_stock")).lower() != "true": continue
    try: p = round(float(f.get("price") or 0), 2); r = round(float(f.get("price_old") or 0), 2)
    except ValueError: continue
    pl, d = plataforma(f.get("description_short"))
    n = (f.get("title") or "").strip()
    if not (p > 0 and pl and n and f.get("link")): continue
    t = "tarjeta" if TARJETA.search(n) else ""   # DLC y ediciones: lo decide actualizar.mjs como con el resto de tiendas
    out.append({"n": n, "p": p, "r": r if r > p else 0, "u": f["link"].strip(), "img": (f.get("image_default") or f.get("image_small") or "").strip(), "pl": pl, "d": d, "t": t})
json.dump(out, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"DreamGame: {len(out)} de {len(filas)} productos → {destino}")
