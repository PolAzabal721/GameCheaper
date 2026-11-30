# Feed de productos de Tradedoubler (CSV en zip, «productsUnlimited») → JSON. Uso: python3 scripts/td_feed.py <feed.zip|csv> <destino.json>
# Lo usa La Tienda de las Licencias (licencias de software). Guarda nombre, precio, precio anterior, moneda, enlace de afiliado y foto.
import csv, io, json, sys, zipfile
origen, destino = sys.argv[1], sys.argv[2]
csv.field_size_limit(10**9)
if zipfile.is_zipfile(origen):
    z = zipfile.ZipFile(origen); datos = io.TextIOWrapper(z.open(z.namelist()[0]), encoding="utf-8", errors="replace")
else:
    datos = open(origen, encoding="utf-8", errors="replace")
texto = datos.read()
d = csv.Sniffer().sniff(texto[:5000]).delimiter
filas = []
for x in csv.DictReader(io.StringIO(texto), delimiter=d):
    try:
        p = float(x.get("(field)sale_price") or x.get("price") or 0); r = float(x.get("price") or 0)
    except ValueError: continue
    if p <= 0 or not x.get("productUrl") or "out" in (x.get("availability") or "").lower(): continue
    filas.append({"n": (x.get("name") or "").strip(), "p": p, "r": r if r > p else 0, "m": x.get("currency") or "", "u": x.get("productUrl"), "img": x.get("productImage") or x.get("imageUrl") or ""})
json.dump(filas, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"Tradedoubler: {len(filas)} productos en {destino}")
