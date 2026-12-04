# Catálogo de Driffle por CJ (lo baja scripts/cj_catalogo.py) → filas limpias con región, plataforma y DRM
# Uso: python3 driffle_feed.py origen.json destino.json
# Sus nombres: «A Detective's Novel (Global) (PC) - Steam - Digital Key», «Umbrella Corps - Upgrade Pack DLC (Global) (PC) - Steam - Digital Key»
# Fuera: cuentas, regalos («Gift»), cajas al azar («Random»), recargas raras. Cada fila: n, t (dlc/tarjeta/""), pl, d, reg, p, r, u, cu
import json, re, sys

origen, destino = sys.argv[1], sys.argv[2]
filas = json.load(open(origen, encoding="utf-8"))
PLAT = [(r"\bPS5\b|PlayStation 5", "PS5"), (r"\bPS4\b|PlayStation 4", "PS4"), (r"Xbox Series|Xbox One|\bXbox\b", "Xbox Series"),
        (r"Nintendo Switch 2|Switch 2", "Switch 2"), (r"Nintendo Switch|\bSwitch\b", "Switch"), (r"\bPC\b|Mac|Linux", "PC")]
fuera = re.compile(r"\b(account|cuenta|gift(?! ?card)|altergift|random|mystery|steam wallet|bundle of random)\b", re.I)
out = []
for f in filas:
    n = f.get("n") or ""
    if fuera.search(n):
        continue
    partes = [x.strip() for x in n.split(" - ")]
    # «Título (Región) (Plataforma) - DRM - Digital Key»
    if len(partes) < 3 or not re.search(r"digital (key|code)", partes[-1], re.I):
        continue
    drm = partes[-2]
    cabeza = " - ".join(partes[:-2])
    grupos = re.findall(r"\(([^()]*)\)", cabeza)
    if len(grupos) < 2:
        continue
    reg, plat_txt = grupos[-2].strip(), grupos[-1].strip()
    titulo = re.sub(r"\s*\([^()]*\)\s*\([^()]*\)\s*$", "", cabeza).strip()
    pl = next((p for r, p in PLAT if re.search(r, plat_txt, re.I)), None)
    t = "tarjeta" if re.search(r"gift card|giftcard|voucher|wallet|points|credits|v-bucks|coins|top.?up|subscription|membership|game pass", titulo, re.I) else \
        "dlc" if re.search(r"\bDLC\b|season pass|expansion|soundtrack|upgrade pack", titulo, re.I) else ""
    if not pl and t == "tarjeta": pl = "PC"   # tarjetas regalo de tiendas (Zalando, H&M…): todas, aunque no sean de una consola
    if not pl or not titulo:
        continue
    out.append({"n": titulo, "t": t, "pl": pl, "d": drm, "reg": reg, "p": f["p"], "r": f.get("r") or 0, "u": f["l"], "img": f.get("img") or "", **({"cu": f["cu"]} if f.get("cu") else {})})
json.dump(out, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
from collections import Counter
print(f"Driffle: {len(out)} de {len(filas)} productos válidos → {destino}")
print("Regiones:", Counter(x["reg"] for x in out).most_common(20))
