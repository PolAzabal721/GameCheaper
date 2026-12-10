# Catálogos XML de Gamesplanet (afiliado directo, ?ref=pillao ya viene en cada enlace) → feeds/gamesplanet-<tienda>.json
# Gamesplanet tiene 4 tiendas: de y fr (euros), uk (libras), us (dólares). Distribuidor oficial: claves de PC directas de las editoras.
# Cada producto dice en qué países se puede activar: country_whitelist (solo en estos) o country_blacklist (en todos menos estos).
# Uso: python3 scripts/gamesplanet_feed.py feeds/gp-de.xml feeds/gamesplanet-de.json  (y así con fr, uk y us)
import html, json, re, sys, xml.etree.ElementTree as ET

origen, destino = sys.argv[1], sys.argv[2]
DRM = {"steam": "Steam", "uplay": "Ubisoft Connect", "ubisoft": "Ubisoft Connect", "ubisoft_connect": "Ubisoft Connect", "origin": "EA app",
       "ea": "EA app", "ea_app": "EA app", "epic": "Epic Games", "epic_games": "Epic Games", "gog": "GOG", "battlenet": "Battle.net",
       "battle.net": "Battle.net", "rockstar": "Rockstar", "rockstarsocial": "Rockstar", "msstore": "Microsoft Store", "arenanet": "ArenaNet", "download": "Sin DRM", "battlenet_eu": "Battle.net", "microsoft": "Microsoft Store", "xbox": "Microsoft Store", "drmfree": "Sin DRM"}
DLC = re.compile(r"\b(dlc|season pass|expansion pass|soundtrack|ost|upgrade|pack|bundle)\b", re.I)
codigos = lambda s: sorted({c for c in re.split(r"[,\s]+", (s or "").upper()) if re.fullmatch(r"[A-Z]{2}", c)})

filas, drms = [], {}
for it in ET.parse(origen).getroot().iter("product"):
    g = lambda k: (it.findtext(k) or "").strip()
    try:
        p, r = float(g("price") or 0), float(g("price_base") or 0)
    except ValueError:
        continue
    n = html.unescape(g("name")).replace("™", "").replace("®", "").strip()
    if p <= 0 or not n or not g("link") or re.search(r"\baccount\b", n, re.I):
        continue
    dt = g("delivery_type").lower()
    d = DRM.get(dt, dt.capitalize() if dt else "")
    drms[d] = drms.get(d, 0) + 1
    fila = {"n": n, "t": "dlc" if DLC.search(n) and " - " in n else "", "pl": "PC", "p": p, "r": r if r > p else 0, "u": g("link"), "d": d,
            "img": g("teaser620") or g("packshot")}
    wl, bl = codigos(g("country_whitelist")), codigos(g("country_blacklist"))
    if wl: fila["wl"] = wl
    if bl: fila["bl"] = bl
    sid = re.search(r"app/(\d+)", g("steam_id"))
    if sid: fila["steam"] = int(sid.group(1))
    filas.append(fila)

json.dump(filas, open(destino, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"Gamesplanet {destino}: {len(filas)} productos · DRM: {dict(sorted(drms.items(), key=lambda x: -x[1])[:10])}")
