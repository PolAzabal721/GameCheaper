# Ubisoft Store España por Daisycon (con nuestro código) → feeds/ubisoft.json: n, p, r, u, img
# Uso: python3 ubisoft_feed.py origen.json destino.json
import json, sys
prods = json.load(open(sys.argv[1], encoding="utf-8"))["datafeed"]["programs"][0]["products"]
out = []
for x in prods:
    p = x["product_info"]
    if (x.get("update_info") or {}).get("status") not in (None, "active"): continue
    try: pr = float(p["price"]); viejo = float(p.get("price_old") or 0)
    except (TypeError, ValueError): continue
    if pr <= 0: continue
    img = next((i["location"] for i in p.get("images") or [] if i.get("location")), "")
    out.append({"n": p.get("title") or "", "p": pr, "r": viejo if viejo > pr else 0, "u": p.get("link"), "img": img.split("?")[0] + "?sw=460&sh=215&sm=fit" if img else ""})
json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False, separators=(",", ":"))
print(f"Ubisoft: {len(out)} productos → {sys.argv[2]}")
