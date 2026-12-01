# Catálogo de Toys"R"Us España (Tradedoubler, CSV en zip) → JSON. Uso: python3 scripts/toysrus_feed.py <feed.zip|csv> <destino.json>
# Solo videojuegos en disco (PS5, PS4, Switch, Switch 2, Xbox); fuera consolas, mandos y accesorios. Solo envían a España.
import collections, csv, io, json, re, sys, zipfile
origen, destino = sys.argv[1], sys.argv[2]
csv.field_size_limit(10**9)
if zipfile.is_zipfile(origen):
    z = zipfile.ZipFile(origen); texto = z.read(z.namelist()[0]).decode("utf-8", "replace")
else:
    texto = open(origen, encoding="utf-8", errors="replace").read()
PLAT = [("Switch 2", r"switch ?2"), ("Switch", r"switch"), ("PS5", r"ps5|playstation ?5"), ("PS4", r"ps4|playstation ?4"), ("Xbox Series", r"xbox series|xbox one|xbox")]
NO = re.compile(r"consola|mando|controller|auricular|headset|cargador|cable|funda|estuche|bolsa|volante|soporte|base de carga|bater[ií]a|tarjeta|memoria|amiibo|figura|peluche|"
                r"thrustmaster|pedal|servo|hotas|yoke|sidestick|quadrant|joystick|camiseta|mochila|l[aá]mpara|reloj|altavoz|gafas|protector|grip|kit|pack de accesorios|joy-?con|dock|alfombrilla|silla|lego|libro|puzzle|taza|juego de mesa", re.I)
CAT = re.compile(r"videojueg|games? consol|consolas? y videojuegos|gaming", re.I)
d = csv.Sniffer().sniff(texto[:5000]).delimiter
filas, cats = [], collections.Counter()
for x in csv.DictReader(io.StringIO(texto), delimiter=d):
    n, cat = (x.get("name") or "").strip(), (x.get("MerchantCategoryName") or "") + " " + (x.get("categories") or "")
    pl = next((p for p, r in PLAT if re.search(r"\b(" + r + r")\b", n, re.I)), None)
    if pl: cats[(x.get("MerchantCategoryName") or "")[:90]] += 1
    if not CAT.search(x.get("MerchantCategoryName") or ""): continue
    if not pl or NO.search(n): continue
    try: p = float(x.get("price") or 0); env = float(re.sub(r"[^\d.]", "", (x.get("shippingCost") or "").replace(",", ".")) or 0)
    except ValueError: continue
    if p <= 0 or not x.get("productUrl"): continue
    # «PS5 - Juego» / «Juego PS5» / «Juego (PS5)» → «Juego»
    limpio = re.sub(r"\s*[-–(]?\s*\b(nintendo )?(switch ?2|switch|ps5|ps4|playstation ?[45]|xbox series x\|?s?|xbox series|xbox one|xbox)\b\s*\)?\s*[-–:]?\s*", " ", n, flags=re.I).strip(" -–:")
    filas.append({"n": re.sub(r"\s+", " ", limpio), "pl": pl, "p": p, "env": env, "stock": "in stock" in (x.get("availability") or "").lower(),
                  "u": x["productUrl"], "img": x.get("productImage") or ""})
json.dump(filas, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print(f'Toys"R"Us: {len(filas)} juegos en disco')
print("Categorías de los productos con plataforma en el nombre:", cats.most_common(25))
