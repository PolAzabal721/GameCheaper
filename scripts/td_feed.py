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
if texto.lstrip().startswith("{"):
    # Si el catálogo completo dice «Request Quota exceeded» (Tradedoubler solo deja bajarlo cuando la tienda lo cambia),
    # el flujo pide los productos por la API normal (products.json con el token): mismo resultado, otro formato
    filas = []
    for x in json.loads(texto).get("products", []):
        o = (x.get("offers") or [{}])[0]; ph = (o.get("priceHistory") or [{}])[0].get("price") or {}
        try: p = float(ph.get("value") or 0)
        except ValueError: continue
        if p <= 0 or not o.get("productUrl") or "out" in str(o.get("availability") or "").lower(): continue
        filas.append({"n": (x.get("name") or "").strip(), "p": p, "r": 0, "m": ph.get("currency") or "EUR", "u": o["productUrl"], "img": (x.get("productImage") or {}).get("url") or "", "desc": (x.get("description") or "")[:1500]})
    json.dump(filas, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"Tradedoubler (API): {len(filas)} productos en {destino}")
    sys.exit(0)
d = csv.Sniffer().sniff(texto[:5000]).delimiter
filas = []
for x in csv.DictReader(io.StringIO(texto), delimiter=d):
    try:
        p = float(x.get("(field)sale_price") or x.get("price") or 0); r = float(x.get("price") or 0)
    except ValueError: continue
    if p <= 0 or not x.get("productUrl") or "out" in (x.get("availability") or "").lower(): continue
    filas.append({"n": (x.get("name") or "").strip(), "p": p, "r": r if r > p else 0, "m": x.get("currency") or "", "u": x.get("productUrl"), "img": x.get("productImage") or x.get("imageUrl") or "", "desc": (x.get("description") or "")[:1500]})
json.dump(filas, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"Tradedoubler: {len(filas)} productos en {destino}")
