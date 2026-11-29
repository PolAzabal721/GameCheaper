# Catálogo de Aussui (Awin, Create-a-Feed, CSV en zip) → feeds/aussui.json (euros) y feeds/aussui-usd.json (dólares)
# Uso: python3 aussui_feed.py feed.zip carpeta_destino
# Sus nombres: «Don't Starve (Steam, Global) – Instant Key | Aussui», «Sonic Frontiers (Xbox One / Series X|S, Australia) | Aussui»,
# «King Arthur II (Steam) | Aussui» (sin región = Global u «Other», una lista de ~40 países que incluye España).
# Fuera: Steam Gift / Altergift (el enlace no lleva al juego), cuentas. Cada fila: n, t, pl, d, reg, p, r, u
import csv, io, json, re, sys, zipfile
from collections import Counter

origen, carpeta = sys.argv[1], sys.argv[2].rstrip("/")
csv.field_size_limit(10**9)
try:
    z = zipfile.ZipFile(origen); texto = z.read(z.namelist()[0]).decode("utf-8", "replace")
except zipfile.BadZipFile:
    texto = open(origen, encoding="utf-8", errors="replace").read()
filas = list(csv.DictReader(io.StringIO(texto)))

DRM = [(r"\bSteam\b", "Steam"), (r"EA App|Origin", "EA App"), (r"Ubisoft|Uplay", "Ubisoft Connect"), (r"\bGOG\b", "GOG"), (r"Epic", "Epic Games"),
       (r"Battle\.?net", "Battle.net"), (r"Rockstar", "Rockstar"), (r"Xbox", "Xbox"), (r"PSN|PlayStation|PS5|PS4", "PlayStation"), (r"Nintendo|Switch", "Nintendo")]
PLAT = [(r"PS5|PlayStation 5", "PS5"), (r"PS4|PlayStation 4|PSN|PlayStation", "PS4"), (r"Xbox", "Xbox Series"), (r"Switch 2", "Switch 2"), (r"Nintendo|Switch", "Switch")]
PLATAFORMAS = re.compile(r"steam|ea app|origin|ubisoft|uplay|gog|epic|battle\.?net|rockstar|xbox|psn|playstation|ps[45]|nintendo|switch|microsoft|windows|pc|mac", re.I)
TARJETA = re.compile(r"gift card|giftcard|top.?up|v-bucks|\bpoints\b|credits|coins|gems|wallet|psn card|xbox live|eshop card|subscription|game pass|membership|diamonds|robux|\bUC\b", re.I)
eur, usd = [], []
for x in filas:
    nombre = re.sub(r"\s*\|\s*Aussui\s*$", "", x.get("product_name") or "").strip()
    if re.search(r"steam gift|altergift|\baccount\b", nombre, re.I) or "altergift" in (x.get("merchant_deep_link") or ""):
        continue
    m = re.match(r"^(.*?)\s*\(([^()]*)\)\s*(?:[–-].*)?$", nombre)
    if not m:
        continue
    titulo, dentro = m.group(1).strip(" –-"), [s.strip() for s in m.group(2).split(",")]
    if not PLATAFORMAS.search(dentro[0]):
        continue
    plat_txt, reg = dentro[0], (dentro[1] if len(dentro) > 1 else "Global")
    drm = next((d for r, d in DRM if re.search(r, plat_txt, re.I)), "PC")
    pl = next((p for r, p in PLAT if re.search(r, plat_txt, re.I)), "PC")
    try:
        p = float(x.get("search_price") or 0); r = float(x.get("rrp_price") or x.get("product_price_old") or 0)
    except ValueError:
        continue
    if p <= 0 or not titulo:
        continue
    t = "tarjeta" if TARJETA.search(titulo) else "dlc" if re.search(r"\bDLC\b|season pass|expansion|soundtrack", titulo, re.I) else ""
    fila = {"n": titulo, "t": t, "pl": pl, "d": drm, "reg": reg, "p": round(p, 2), "r": round(r, 2) if r > p else 0, "u": x["aw_deep_link"], "img": x.get("merchant_image_url") or x.get("aw_image_url") or ""}
    (eur if x.get("currency") == "EUR" else usd if x.get("currency") == "USD" else []).append(fila)
json.dump(eur, open(carpeta + "/aussui.json", "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(usd, open(carpeta + "/aussui-usd.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(f"Aussui: {len(eur)} en euros y {len(usd)} en dólares, de {len(filas)} filas del feed")
print("Regiones (euros):", Counter(f["reg"] for f in eur).most_common(15))
