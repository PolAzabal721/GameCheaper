#!/usr/bin/env python3
"""GOG por Admitad: catálogo entero con el precio de cada país y nuestro enlace de afiliado.

El feed de Admitad (secreto ADMITAD_GOG_FEED) solo trae precios en dólares, así que de él se saca
nuestro enlace de afiliado, y los precios de cada país salen del catálogo público de GOG
(catalog.gog.com: juegos, DLC y packs, con sus rebajas).

Uso: ADMITAD_GOG_FEED=... python3 scripts/gog_catalogo.py ES DE US AR MX ...
  → feeds/gog-es.json, feeds/gog-de.json…  [{id, n, t (game|dlc|pack), p, r, img, u}]
Si un país falla o trae muy poco, no se escribe su archivo (se queda el catálogo anterior con respaldo_feeds.py).
"""
import csv, io, json, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

MONEDA = {"ES": "EUR", "DE": "EUR", "FR": "EUR", "IT": "EUR", "PT": "EUR", "BE": "EUR", "NL": "EUR", "GB": "GBP",
          "US": "USD", "AR": "USD", "MX": "USD", "BR": "BRL", "CL": "USD", "CO": "USD", "PE": "USD", "PY": "USD"}
IDIOMA_WEB = {"DE": "de", "FR": "fr", "BE": "fr"}   # el resto, la web de GOG en inglés (no tiene español)
CAT = "https://catalog.gog.com/v1/catalog"
UA = {"User-Agent": "Mozilla/5.0 (compatible; Pillao-comparador/2.0; +https://pillaojuegos.com)"}


def pedir(url, intentos=4):
    for i in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception as e:
            if i == intentos - 1: raise
            time.sleep(2 + i * 3)


def enlazador():
    """Devuelve una función url_gog → enlace con nuestro código de Admitad."""
    feed = os.environ.get("ADMITAD_GOG_FEED", "").strip()
    if not feed:
        print("GOG: falta ADMITAD_GOG_FEED (enlaces sin afiliado)"); return lambda u: u, 0
    t = pedir(feed).decode("utf-8", "replace")
    filas = list(csv.DictReader(io.StringIO(t), delimiter=csv.Sniffer().sniff(t[:5000]).delimiter))
    urls = [f.get("url", "") for f in filas if f.get("url")]
    if not urls: print("GOG: el feed no trae enlaces"); return lambda u: u, len(filas)
    p = urllib.parse.urlsplit(urls[0]); q = urllib.parse.parse_qsl(p.query, keep_blank_values=True)
    if any(k == "ulp" for k, _ in q):
        resto = urllib.parse.urlencode([(k, v) for k, v in q if k != "ulp"])
        base = urllib.parse.urlunsplit((p.scheme, p.netloc, p.path, resto, ""))
        sep = "&" if resto else "?"
        print(f"GOG: enlace de afiliado de Admitad ({p.netloc}{p.path[:4]}…, con ulp) para {len(filas)} productos del feed")
        return (lambda u: base + sep + "ulp=" + urllib.parse.quote(u, safe="")), len(filas)
    if "/g/" in p.path:
        base = urllib.parse.urlunsplit((p.scheme, p.netloc, p.path, "", ""))
        print(f"GOG: enlace de afiliado de Admitad ({p.netloc}/g/…) para {len(filas)} productos del feed")
        return (lambda u: base + "?ulp=" + urllib.parse.quote(u, safe="")), len(filas)
    print("GOG: formato de enlace del feed desconocido, ", p.netloc); return lambda u: u, len(filas)


def num(x):
    try: return round(float(x), 2)
    except Exception: return None


def tipo(pais, tp, mon):
    """Todas las páginas de un tipo (juegos, DLC o packs) en un país."""
    out, pagina, paginas = {}, 1, 1
    while pagina <= paginas:
        j = json.loads(pedir(f"{CAT}?limit=100&page={pagina}&countryCode={pais}&currencyCode={mon}&productType=in:{tp}&order=desc:trending"))
        paginas = j.get("pages") or 1
        for x in j.get("products", []):
            pr = x.get("price") or {}; p = num((pr.get("finalMoney") or {}).get("amount")); r = num((pr.get("baseMoney") or {}).get("amount"))
            if (pr.get("finalMoney") or {}).get("currency", mon) != mon: continue
            out[x["id"]] = {"id": x["id"], "n": x.get("title", ""), "t": x.get("productType", tp), "p": p, "r": r,
                            "img": x.get("coverHorizontal"), "s": x.get("slug"), "rk": len(out) + 1}
        pagina += 1
    return out


def main():
    paises = [p.upper() for p in sys.argv[1:]] or ["ES"]
    afiliado, nfeed = enlazador()
    os.makedirs("feeds", exist_ok=True)

    def uno(pais):
        mon = MONEDA[pais]; todo = {}
        for tp in ("game", "pack", "dlc"):
            todo.update(tipo(pais, tp, mon))
        loc = IDIOMA_WEB.get(pais, "en")
        filas = []
        for x in todo.values():
            if not x["p"] or not x["s"]: continue   # gratis o sin ficha: no se compra
            x["u"] = afiliado(f"https://www.gog.com/{loc}/game/{x.pop('s')}")
            filas.append(x)
        if len(filas) < 3000:
            print(f"GOG {pais}: solo {len(filas)} productos, no se guarda (se usa el catálogo anterior)"); return pais, 0
        with open(f"feeds/gog-{pais.lower()}.json", "w") as f: json.dump(filas, f, ensure_ascii=False, separators=(",", ":"))
        return pais, len(filas)

    with ThreadPoolExecutor(4) as ex:
        for pais, n in ex.map(lambda p: _seguro(uno, p), paises):
            print(f"GOG {pais} ({MONEDA[pais]}): {n} productos con precio")


def _seguro(f, pais):
    try: return f(pais)
    except Exception as e:
        print(f"GOG {pais}: falló ({e}); se usa el catálogo anterior"); return pais, 0


if __name__ == "__main__":
    main()
