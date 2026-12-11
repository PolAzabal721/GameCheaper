# Driffle por Daisycon (con nuestro código de afiliado). Une su catálogo con el de CJ:
# las filas de Daisycon van tal cual; las que solo trae CJ se pasan a nuestro enlace de Daisycon (deeplink).
# Uso: python3 driffle_daisycon.py daisycon.json cj_limpio.json destino.json
import json, re, subprocess, sys, urllib.parse, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cuentas_comun import personal, plataforma as plat_cuenta, guardar as guardar_cuentas
origen, cj, destino = sys.argv[1], sys.argv[2], sys.argv[3]
prods = json.load(open(origen, encoding="utf-8"))["datafeed"]["programs"][0]["products"]
crudas, cuentas = [], []   # cuentas personales: van aparte, a feeds/driffle-cuentas.json
for x in prods:
    p = x["product_info"]
    if (x.get("update_info") or {}).get("status") not in (None, "active") or str(p.get("in_stock")).lower() == "false": continue
    try: pr = float(p["price"]); viejo = float(p.get("price_old") or 0)
    except (TypeError, ValueError): continue
    img = next((i["location"] for i in p.get("images") or [] if i.get("location")), "")
    mc = re.match(r"^(.*?)\s*\((?:Global|Europe|EU)\)\s*\(([^()]*)\)\s*-\s*(.+?)\s+Account$", p.get("title") or "")
    if mc:
        pl = plat_cuenta(mc.group(2) + " " + mc.group(3))
        if pl and personal(mc.group(1), mc.group(3)) and p.get("link"):
            cuentas.append({"n": mc.group(1).strip(), "pl": pl, "d": mc.group(3).strip().replace("Xbox Live", "Xbox"), "p": pr, "r": viejo if viejo > pr else 0, "u": p.get("link"), "img": img})
        continue
    crudas.append({"n": p.get("title") or "", "p": pr, "r": viejo if viejo > pr else 0, "l": p.get("link"), "img": img})
guardar_cuentas(cuentas, os.path.join(os.path.dirname(destino) or ".", "driffle-cuentas.json"))
tmp = destino + ".crudo"
json.dump(crudas, open(tmp, "w"), ensure_ascii=False)
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "driffle_feed.py"), tmp, destino + ".dc"], check=True)
os.remove(tmp)
dc = json.load(open(destino + ".dc")); os.remove(destino + ".dc")
if len(dc) < 10000: sys.exit(f"Daisycon solo trae {len(dc)} productos de Driffle: me quedo con CJ")
clave = lambda r: (r["n"].lower(), r["reg"], r["pl"], r["d"])
vistos = {clave(r) for r in dc}
solo_cj = 0
try: filas_cj = json.load(open(cj, encoding="utf-8"))
except (OSError, ValueError): filas_cj = []
for r in filas_cj:
    if clave(r) in vistos: continue
    m = re.match(r"https?://(www\.)?driffle\.com/(.*)", r["u"])
    if not m: continue
    r["u"] = "https://glp8.net/c/?si=19866&li=1850074&wi=448219&dl=" + urllib.parse.quote("es/" + re.sub(r"^(es|en|fr|de)/", "", m.group(2)), safe="") + "&ws="
    r.pop("cu", None); dc.append(r); vistos.add(clave(r)); solo_cj += 1
json.dump(dc, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"Driffle: {len(dc) - solo_cj} de Daisycon + {solo_cj} que solo tenía CJ (con nuestro enlace) → {destino}")
