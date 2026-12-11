# Catálogo de Mr Key Shop (Awin, Create-a-Feed, CSV en zip) → JSON. Uso: python3 scripts/mrkeyshop_feed.py <feed.zip|csv> <destino.json>
# Licencias de software (Windows, Office, antivirus…): van a Pillao como «software», PC. Precio en la moneda del feed (IT en euros, UK en libras).
import csv, io, json, re, sys, zipfile
# Nombres del feed italiano → español (el inglés del de Reino Unido se deja)
IT_ES = [(r"\bAggiornare e fare un Upgrade a\b", "Actualización a"), (r"\bLicenza originale\b", "Licencia original"), (r"\bLicenz[ae]\b", "Licencia"), (r"\ba [Vv]ita\b", "de por vida"),
         (r"\bper\b", "para"), (r"\be\b", "y"), (r"\banni\b", "años"), (r"\banno\b", "año"), (r"\bdispositivi\b", "dispositivos"), (r"\bdispositivo\b", "dispositivo"), (r"\butenti\b", "usuarios"), (r"\butente\b", "usuario")]
es = lambda n: n if not re.search(r"\b(licenza|per|aggiornare|anni|vita)\b", n, re.I) else __import__("functools").reduce(lambda a, x: re.sub(x[0], x[1], a), IT_ES, n)
origen, destino = sys.argv[1], sys.argv[2]
csv.field_size_limit(10**9)
if zipfile.is_zipfile(origen):
    z = zipfile.ZipFile(origen); datos = io.TextIOWrapper(z.open(z.namelist()[0]), encoding="utf-8", errors="replace")
else:
    datos = open(origen, encoding="utf-8", errors="replace")
# Un solo feed puede traer varias tiendas de Mr Key Shop (IT, DE, UK, US): se separan por merchant_name y se escribe
# un archivo por país junto al destino (mrkeyshop-it.json, -de, -uk, -us). El destino pedido recibe su país; si ese país
# no tiene tienda propia (FR, PT, BE, NL…), recibe el catálogo de Italia en euros, como hasta ahora.
MONEDA_PAIS = {"GBP": "uk", "USD": "us"}
def pais_de(x):
    m = re.search(r"\b(IT|DE|UK|GB|US|ES|FR)\s*$", (x.get("merchant_name") or "").strip(), re.I)
    if m: return {"gb": "uk"}.get(m.group(1).lower(), m.group(1).lower())
    return MONEDA_PAIS.get(x.get("currency") or "", "it")
por_pais = {}
for x in csv.DictReader(datos):
    try: p = float(x.get("search_price") or 0); r = float(x.get("rrp_price") or x.get("product_price_old") or 0)
    except ValueError: continue
    if p <= 0 or not x.get("aw_deep_link") or x.get("in_stock") == "0": continue
    pa = pais_de(x); nombre = (x.get("product_name") or "").strip()
    por_pais.setdefault(pa, []).append({"n": es(nombre) if pa == "it" else nombre, "p": p, "r": r, "m": x.get("currency") or "", "u": x.get("aw_deep_link"),
                                        "img": x.get("merchant_image_url") or x.get("aw_image_url") or ""})
import os
carpeta = os.path.dirname(destino) or "."
m = re.search(r"mrkeyshop-([a-z]+)\.json$", destino)
pedido = m.group(1) if m else "it"
for pa, filas in por_pais.items():
    if len(por_pais) > 1 or pa == pedido:
        json.dump(filas, open(os.path.join(carpeta, f"mrkeyshop-{pa}.json"), "w"), ensure_ascii=False, separators=(",", ":"))
filas = por_pais.get(pedido) or por_pais.get("it") or next(iter(por_pais.values()), [])
# Suscripciones que la tienda de Italia no vende pero la de Alemania sí (p. ej. TIDAL): van también al catálogo en euros
# (España, Francia, Portugal, Bélgica, Países Bajos). Solo de servicios que Italia no tiene, para no repetir.
SERV = r"tidal|spotify|crunchyroll|duolingo|canva|capcut|grammarly|microsoft 365|office 365|deezer|youtube premium|apple music|netflix|disney"
if pedido == "it" and por_pais.get("de"):
    en_it = {m.group(0).lower() for f in filas for m in [re.search(SERV, f["n"], re.I)] if m}
    extra = [f for f in por_pais["de"] if (m := re.search(SERV, f["n"], re.I)) and m.group(0).lower() not in en_it
             and re.search(r"abo|subscription|monat|jahr|month|year", f["n"], re.I)]
    if extra:
        filas = filas + extra
        json.dump(filas, open(os.path.join(carpeta, "mrkeyshop-it.json"), "w"), ensure_ascii=False, separators=(",", ":"))
        print("Mr Key Shop: suscripciones de la tienda alemana que Italia no tiene →", ", ".join(f["n"] for f in extra))
json.dump(filas, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print("Mr Key Shop:", ", ".join(f"{k.upper()} {len(v)}" for k, v in sorted(por_pais.items())), f"→ {os.path.basename(destino)}: {len(filas)} licencias")
