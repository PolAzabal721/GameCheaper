# Comparador de antivirus: junta los antivirus de las tiendas de licencias (SoftZone y La Tienda de las Licencias, por Tradedoubler)
# en data/antivirus.json: un plan por producto (p. ej. «Panda Dome Complete») con sus precios por dispositivos y años en cada tienda.
# Uso: python3 scripts/antivirus_feed.py feeds/softzone.json feeds/licencias-es.json data/antivirus.json
# Los dos .json salen de scripts/td_feed.py ({n, p, u, img}). Si falta una tienda, se usa la otra; si no hay ninguna, no se toca el archivo.
# Un antivirus o una tienda nueva entran solos: la marca se reconoce por el nombre (MARCAS) y sus colores salen de COLORES o de su nombre.
import hashlib, json, re, sys, time

*origenes, destino = sys.argv[1:]
MARCAS = ["Bitdefender", "Norton", "Kaspersky", "ESET", "McAfee", "Panda", "Avast", "AVG", "Malwarebytes", "G DATA", "F-Secure",
          "Avira", "Trend Micro", "Watchdog", "Surfshark", "TotalAV", "Sophos", "Webroot", "Emsisoft", "Comodo"]
COLORES = {"Panda": ["#e6f1ff", "#0b5bd3"], "Norton": ["#fff6d6", "#8a6400"], "Bitdefender": ["#ffe5e8", "#c3001a"], "ESET": ["#e3f6f4", "#0a7466"],
           "Kaspersky": ["#e2f5ee", "#006d5b"], "McAfee": ["#ffe4e4", "#b1121b"], "Avast": ["#fff0e0", "#c55400"], "AVG": ["#e4ecff", "#1b47c2"],
           "Malwarebytes": ["#e5edff", "#0d3fb3"], "G DATA": ["#ffe9e3", "#b52d0b"], "Watchdog": ["#eee7ff", "#5b2bc2"]}
TIENDA = {"softzone": "SoftZone", "licencias": "La Tienda de las Licencias"}
# Lo que no es un antivirus de casa: utilidades sueltas, VPN sola, empresa, móvil, servidores…
NO = re.compile(r"tune ?up|clean ?up|driver|breachguard|antitrack|ccleaner|secure connection|freedome|\bhma\b|safe connect|server|backup|office|"
                r"business|endpoint|adaptive|safe kids|mobile|android|\bios\b|\bmac\b|perpetua|de por vida|small office|\bcal\b", re.I)
SOLO_VPN = re.compile(r"\bvpn\b", re.I)
TRAE = [("antivirus", r"antivirus|malware"), ("firewall", r"cortafuegos|firewall"), ("ransom", r"ransomware"), ("vpn", r"\bvpn\b"),
        ("pass", r"gestor de contraseñas|contraseñas|password manager"), ("parental", r"control parental|parental"),
        ("identidad", r"robo de identidad|protección de (la )?identidad|monitor(eo|ización) de identidad|dark web")]
ARREGLA = [(r"\s+Para Pc$", ""), (r"\s+Multi(-Device)?$", ""), (r"Essentials$", "Essential"), (r"\bEset\b", "ESET"), (r"\bNod(32)?\b", "NOD32"),
           (r"\bAvg\b", "AVG"), (r"\bG Data\b", "G DATA"), (r"\bMcafee\b", "McAfee"), (r"Livesafe", "LiveSafe"), (r"Secureanywhere", "SecureAnywhere")]

def leer(p):
    try:
        with open(p, encoding="utf-8") as f: return json.load(f)
    except Exception: return []

def color(m):
    if m in COLORES: return COLORES[m]
    h = int(hashlib.md5(m.encode()).hexdigest()[:2], 16) * 360 // 256   # un tono propio para cada marca nueva
    return [f"hsl({h} 80% 94%)", f"hsl({h} 70% 32%)"]

def disp_anos(n):
    s = n.lower().replace("sin limite", "99 dispositivos").replace("ilimitad", "99 dispositivos")
    d = re.search(r"(\d+)\s*(?:dispositivos?|pcs?|usuarios?|equipos?)\b", s) or re.search(r"-\s*(\d+)\s*·", s)
    a = re.search(r"(\d+)\s*(años?|meses)\b", s)
    anos = (int(a.group(1)) // 12 if a.group(2) == "meses" else int(a.group(1))) if a else 1
    return (int(d.group(1)) if d else 1), max(1, anos)

planes = {}
for ruta in origenes:
    t = "softzone" if "softzone" in ruta else "licencias" if "licencias" in ruta else re.sub(r"\W", "", ruta.split("/")[-1].split(".")[0])
    for x in leer(ruta):
        n = re.sub(r"\s+", " ", x.get("n") or "").strip()
        m = next((k for k in MARCAS if re.search(r"\b" + re.escape(k) + r"\b", n, re.I)), None)
        if not m or NO.search(n) or not (x.get("p") or 0) > 0: continue
        base = re.split(r"\s*-\s*|\s+\d+\s*(?:dispositivo|pc|usuario|año|mes)|\s+sin limite|\s+ESD|\s+\(", n, flags=re.I)[0].strip()
        base = re.sub(r"\s+\d+$", "", base).title()
        for a, b in ARREGLA: base = re.sub(a, b, base)
        con_vpn = False
        if re.search(r"\s+Vpn$", base):   # «ESET Home Security Essential VPN»: el mismo plan con VPN incluida
            if not re.search(r"security|dome|360|total|nod32|antivirus|protection", base, re.I): continue   # una VPN sola no es un antivirus
            base, con_vpn = re.sub(r"\s+Vpn$", "", base), True
        if base.lower() == m.lower() or SOLO_VPN.search(base): continue
        d, a = disp_anos(n)
        pl = planes.setdefault(base, {"id": re.sub(r"[^a-z0-9]+", "-", base.lower()).strip("-"), "marca": m, "plan": base, "colores": color(m), "trae": set(), "ofertas": []})
        pl["ofertas"].append({"t": t, "d": d, "a": a, "p": round(float(x["p"]), 2), "u": x["u"]})
        txt = (x.get("desc") or "") + " " + base
        pl["trae"].update(k for k, r in TRAE if re.search(r, txt, re.I))
        if con_vpn: pl["trae"].add("vpn")

if not planes:
    print("Antivirus: ninguna tienda ha dado antivirus, se queda el archivo anterior"); sys.exit(0)
salida = []
for p in planes.values():
    p["trae"] = ["antivirus"] + [k for k, _ in TRAE if k in p["trae"] and k != "antivirus"]
    # Por cada tienda y combinación de dispositivos y años, solo la más barata
    mej = {}
    for o in p["ofertas"]:
        k = (o["t"], o["d"], o["a"])
        if k not in mej or o["p"] < mej[k]["p"]: mej[k] = o
    p["ofertas"] = sorted(mej.values(), key=lambda o: (o["d"], o["a"], o["p"]))
    salida.append(p)
salida.sort(key=lambda p: p["plan"])
json.dump({"actualizado": time.strftime("%Y-%m-%d"), "tiendas": TIENDA, "planes": salida}, open(destino, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"Antivirus: {len(salida)} planes de {len({p['marca'] for p in salida})} marcas en {destino}")
