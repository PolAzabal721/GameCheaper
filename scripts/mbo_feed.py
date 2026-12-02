# Feed JSON de Tradedoubler de MBO Tech (zip con {"products": [...]}) → JSON con solo su software y licencias.
# Uso: python3 scripts/mbo_feed.py <feed.zip|json> <destino.json>
import io, json, re, sys, zipfile
origen, destino = sys.argv[1], sys.argv[2]
b = open(origen, "rb").read()
if b[:2] == b"PK":
    z = zipfile.ZipFile(io.BytesIO(b)); b = z.read(z.namelist()[0])
ps = json.loads(b).get("products", [])
SW = re.compile(r"\b(software|licen[cs]e?s?)\b", re.I)
CAJA = re.compile(r"\b(box|pkc|dvd|flash drive|mini-box|box-pack|scratch card)\b", re.I)
filas = []
for p in ps:
    cat = " ".join(c.get("tdCategoryName", "") for c in (p.get("categories") or []))
    if not SW.search(cat): continue
    o = (p.get("offers") or [{}])[0]
    if str(o.get("availability") or o.get("inStock") or "").lower() in ("out of stock", "false", "outofstock", "0"): continue
    pr = ((o.get("priceHistory") or [{}])[0].get("price") or {})
    try: precio = round(float(pr.get("value") or 0), 2)
    except ValueError: continue
    url = o.get("productUrl") or next((v for k, v in o.items() if "url" in k.lower() and "logo" not in k.lower() and isinstance(v, str)), "")
    if precio <= 0 or not url: continue
    # Chrome de iPhone no abre los enlaces con paréntesis (pdt…/click?a(…)p(…)url(…)): mismo seguimiento en el formato clásico
    m = re.search(r"a\((\d+)\)p\((\d+)\).*?url\((.+)\)$", url)
    if m: url = f"https://clk.tradedoubler.com/click?p={m.group(2)}&a={m.group(1)}&url={m.group(3)}"
    n = re.sub(r"\s+", " ", p.get("name") or "").strip()
    filas.append({"n": n, "p": precio, "r": 0, "m": pr.get("currency") or "", "u": url, "img": (p.get("productImage") or {}).get("url", ""), "caja": bool(CAJA.search(n))})
json.dump(filas, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"MBO Tech: {len(filas)} productos de software en {destino}")
