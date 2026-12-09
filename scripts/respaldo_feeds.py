# Respaldo de los catálogos de las tiendas (feeds/*.json), para todas las tiendas y las que se añadan.
# Uso: python3 scripts/respaldo_feeds.py feeds .respaldo
#  - Si el catálogo nuevo de una tienda falla (no está, está vacío o no se puede leer), se usa el anterior.
#  - Si llega pero con menos productos, se actualizan los que trae y los demás se quedan con sus datos anteriores
#    (como mucho DIAS días: lo que la tienda lleve más tiempo sin traer se da por quitado).
#  - Después guarda en el respaldo lo que queda, para la próxima ejecución (el flujo lo sube con actions/cache/save).
import json, os, shutil, sys, time

feeds, resp = sys.argv[1], sys.argv[2]
DIAS = 3
CLAVES = ("id", "sku", "ean", "gtin", "u", "url", "l", "link", "productUrl", "n", "nombre", "name", "title")
os.makedirs(feeds, exist_ok=True); os.makedirs(resp, exist_ok=True)
hoy = time.time()
PAIS = os.environ.get("PAIS", "").lower()   # el país de este trabajo (Europa: it, de, uk, pt, be, nl)

def leer(p):
    try:
        with open(p, encoding="utf-8") as f: return json.load(f)
    except Exception: return None

def lista(d):
    """La lista de productos y cómo volver a montar el archivo con otra lista."""
    if isinstance(d, list): return d, (lambda l: l)
    if isinstance(d, dict):
        ks = [k for k, v in d.items() if isinstance(v, list)]
        if len(ks) == 1: k = ks[0]; return d[k], (lambda l, d=d, k=k: {**d, k: l})
    return None, None

def clave(x):
    if not isinstance(x, dict): return json.dumps(x, sort_keys=True, ensure_ascii=False)
    for k in CLAVES:
        if x.get(k) not in (None, ""): return k + ":" + str(x[k])
    return None

def vacio(d):
    l, _ = lista(d)
    return d is None or (l is not None and len(l) == 0) or d in ({}, [])

nombres = sorted(set(os.listdir(feeds)) | set(os.listdir(resp)))
for n in nombres:
    if not n.endswith(".json") or n.endswith(".visto.json"): continue
    nuevo, viejo = leer(os.path.join(feeds, n)), leer(os.path.join(resp, n))
    visto = leer(os.path.join(resp, n[:-5] + ".visto.json")) or {}
    if vacio(nuevo):
        # El respaldo es común a todos los países: el catálogo de otro país (p. ej. mrkeyshop-pt.json en el trabajo de Italia) no ha fallado, no toca aquí
        suf = n[:-5].rsplit("-", 1)[-1]
        if PAIS and len(suf) == 2 and suf.isalpha() and suf != PAIS and nuevo is None: continue
        if not vacio(viejo):
            shutil.copy(os.path.join(resp, n), os.path.join(feeds, n))
            print(f"{n}: el catálogo nuevo ha fallado, uso el anterior")
        continue
    ln, montar = lista(nuevo)
    lv, _ = lista(viejo) if viejo is not None else (None, None)
    if ln is not None and lv:
        ks = {clave(x) for x in ln}
        if None not in ks:
            for k in ks: visto[k] = hoy
            extra = [x for x in lv if clave(x) not in ks and clave(x) is not None and hoy - visto.get(clave(x), hoy) < DIAS * 86400]
            for x in extra: visto.setdefault(clave(x), hoy)
            if extra:
                nuevo = montar(ln + extra)
                with open(os.path.join(feeds, n), "w", encoding="utf-8") as f: json.dump(nuevo, f, ensure_ascii=False, separators=(",", ":"))
                print(f"{n}: {len(ln)} productos nuevos + {len(extra)} que esta vez no han llegado (se quedan con sus datos anteriores)")
            visto = {k: t for k, t in visto.items() if hoy - t < DIAS * 86400}
            with open(os.path.join(resp, n[:-5] + ".visto.json"), "w") as f: json.dump(visto, f)
    shutil.copy(os.path.join(feeds, n), os.path.join(resp, n))
