# Catálogo de Mr Key Shop (Awin, Create-a-Feed, CSV en zip) → JSON. Uso: python3 scripts/mrkeyshop_feed.py <feed.zip|csv> <destino.json>
# Licencias de software (Windows, Office, antivirus…): van a Pillao como «software», PC. Precio en la moneda del feed (IT en euros, UK en libras).
import csv, io, json, sys, zipfile
origen, destino = sys.argv[1], sys.argv[2]
csv.field_size_limit(10**9)
if zipfile.is_zipfile(origen):
    z = zipfile.ZipFile(origen); datos = io.TextIOWrapper(z.open(z.namelist()[0]), encoding="utf-8", errors="replace")
else:
    datos = open(origen, encoding="utf-8", errors="replace")
filas = []
for x in csv.DictReader(datos):
    try: p = float(x.get("search_price") or 0); r = float(x.get("rrp_price") or x.get("product_price_old") or 0)
    except ValueError: continue
    if p <= 0 or not x.get("aw_deep_link") or x.get("in_stock") == "0": continue
    filas.append({"n": (x.get("product_name") or "").strip(), "p": p, "r": r, "m": x.get("currency") or "", "u": x.get("aw_deep_link"), "img": x.get("merchant_image_url") or x.get("aw_image_url") or ""})
json.dump(filas, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"Mr Key Shop: {len(filas)} licencias")
