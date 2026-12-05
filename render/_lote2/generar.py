#!/usr/bin/env python3
"""Lote 2: vídeos con historia y fondo 3D (Blender). Lee render/_lote2/guiones/*.json y escribe render/<slug>/
(index.html para la capa de subtítulos, escena.json para Blender, tramos.mjs y capa.mjs) con el precio del día.
Uso: python3 render/_lote2/generar.py [slug ...]   → además escribe render/_lote2/descripciones.md"""
import json, os, sys, glob, shutil

AQUI = os.path.dirname(os.path.abspath(__file__)); RENDER = os.path.dirname(AQUI); RAIZ = os.path.dirname(RENDER)
HOME = os.path.dirname(RAIZ)
JUEGOS = {j["id"]: j for j in json.load(open(os.path.join(RAIZ, "precios.json")))["juegos"]}
TIENDAS_J = {t["id"]: t["nombre"] for t in json.load(open(os.path.join(RAIZ, "precios.json"))).get("tiendas", [])}
CARTAS = {p["id"]: p for p in json.load(open(os.path.join(HOME, "pillaocartas/datos/productos.json")))["productos"]}
LEGOS = {p["set"]: p for p in json.load(open(os.path.join(HOME, "pillaolegos/datos/productos.json")))["productos"]}
SETS = json.load(open(os.path.join(HOME, "pillaolegos/datos/sets.json")))
TIENDAS = {"todoconsolas": "Todo Consolas", "game": "GAME", "juguetilandia": "Juguetilandia", "toysrus": "Toys\"R\"Us", "lego": "la tienda oficial de LEGO",
           "miravia": "Miravia", "cardzone": "Cardzone", "pokemillon": "Pokemillon", "zacatrus": "Zacatrus", "tcgacademy": "TCG Academy",
           "dracotienda": "Dracotienda", "ebay": "eBay", "amazon": "Amazon", "elcorteingles": "El Corte Inglés", "fnac": "Fnac", "gatetogames": "Gate to the Games",
           "ultrajeux": "UltraJeux", "mediamarkt": "MediaMarkt", "carrefour": "Carrefour", "xtralife": "xtralife", "kidinn": "Kidinn", "jugueteria": "Juguetería"}
PAL = {
 "neon": dict(cielo="linear-gradient(180deg,#0a0618,#2a0f4a 50%,#d92a8a 90%)", shader=["#0a0618", "#2a0f4a", "#5a1f8a", "#d92a8a", "#1f0a3a"], acento="#fcee0a", suelo="rgba(0,0,0,0)"),
}
eur = lambda v: f"{v:.2f}".replace(".", ",")
PLAT = {"PC": "PC", "PS5": "PS5", "PS4": "PS4", "Xbox Series": "Xbox Series", "Xbox One": "Xbox One", "Switch": "Switch"}

def mejor_juego(j, plat=None, excluir=("ebay", "wallapop", "cex", "gameseminuevos", "amazonsegunda")):
    o = [x for x in j["ofertas"] if x.get("precio") and x.get("stock", True) is not False and x["tienda"] not in excluir and (not plat or x.get("plataforma") == plat)]
    o.sort(key=lambda x: x["precio"])
    # si la más barata es sospechosa (menos del 40 % de la siguiente tienda), probablemente sea otro producto: se salta
    while len(o) > 1 and o[0]["precio"] < .4 * next((x["precio"] for x in o[1:] if x["tienda"] != o[0]["tienda"]), o[0]["precio"]): o.pop(0)
    return o[0] if o else None

def mejor(p, excluir=("ebay",)):
    o = [x for x in p["ofertas"] if x.get("total") and x.get("stock", True) and x["tienda"] not in excluir]
    if not o: o = [x for x in p["ofertas"] if x.get("total") and x.get("stock", True)]
    return min(o, key=lambda x: x["total"])

def js_overlay(lista):
    """Efectos de la capa para una frase: [["cifra", texto, t, color, y, tam], ["fallo", t, dur, fuerza], ["oscuro", t0, t1]]"""
    partes = ["corte(lt)"]
    for x in lista or []:
        k = x[0]
        if k == "cifra": partes.append(f"cifra({json.dumps(x[1], ensure_ascii=False)},lt,{x[2]},{json.dumps(x[3] if len(x) > 3 else '#fcee0a')},{x[4] if len(x) > 4 else 400},{x[5] if len(x) > 5 else 120})")
        elif k == "fallo": partes.append(f"fallo(lt,{x[1]},{x[2] if len(x) > 2 else .35},{x[3] if len(x) > 3 else 1.4})")
        elif k == "oscuro": partes.append(f"`<div style=\"position:absolute;inset:0;background:#000;opacity:${{.55*cl(1-(lt-{x[2]})*2)*cl((lt-{x[1]})*4)}}\"></div>`")
    return "(lt)=>" + "+".join(partes)

CAPA_JS = r'''
const CAPA = /capa=1/.test(location.search);
if (CAPA) document.write(`<style>html,body,#st{background:transparent!important}#cielo,#shader,#estrellas{display:none!important}</style>`);
document.write(`<style>#sub{top:1220px!important;left:60px!important;right:60px!important;font-size:74px!important;line-height:1.18!important;font-weight:800!important;text-shadow:0 4px 0 #000,0 0 18px rgba(0,0,0,.9)}
#sub span{color:rgba(255,255,255,.45)!important}#sub span.ya,#sub span.on{color:#fff!important}#sub span.k{color:#fcee0a!important;outline:none!important;background:none!important}</style>`);
const fallo = (lt, t0, dur = .35, fuerza = 1) => { const d = lt - t0; if (d < 0 || d > dur) return ""; let h = "";
  for (let i = 0; i < 7; i++) { const y = (rnd(i * 13 + Math.floor(d * 30)) * 1920) | 0, alto = 20 + rnd(i * 7 + Math.floor(d * 24)) * 120;
    const dx = (rnd(i * 3 + Math.floor(d * 40)) - .5) * 160 * fuerza, col = i % 2 ? "0,240,255" : "255,30,190";
    h += `<div style="position:absolute;left:0;right:0;top:${y}px;height:${alto}px;background:rgba(${col},.28);transform:translateX(${dx}px);mix-blend-mode:screen"></div>`; }
  return h + `<div style="position:absolute;inset:0;background:rgba(255,255,255,${.25 * (1 - d / dur)})"></div>`; };
const corte = (lt) => lt < .1 ? `<div style="position:absolute;inset:0;background:#fff;opacity:${.3 * (1 - lt / .1)}"></div>` : "";
const cifra = (txt, lt, t0, col, y, tam = 120) => { const d = lt - t0; if (d < 0) return "";
  return `<div style="position:absolute;left:40px;right:40px;top:${y + (1 - eo(cl(d * 4))) * 40}px;text-align:center;opacity:${cl(d * 5)};font:900 ${tam}px 'Inter Display';color:${col};letter-spacing:-.04em;line-height:1;text-shadow:0 0 40px ${col}88,0 6px 0 #000">${txt}</div>`; };
'''

def proyecto(g):
    m = g["marca"]; J = {"titulo": g["titulo"], "tituloCaja": g.get("tituloCaja", g["titulo"].upper()), "titCaja": g.get("titCaja", .1)}
    if m == "juegos":
        j = JUEGOS[g["id"]]; o = mejor_juego(j, g.get("plat"))
        J.update(tiendaNombre=TIENDAS_J.get(o["tienda"], o["tienda"]), precio=o["precio"], pvp=g.get("pvp") or j.get("pvp") or o["precio"],
                 plat=o.get("plataforma") or "PC", clave=g.get("clave", "CLAVE " + {"PC": "PC", "PS5": "PS5", "PS4": "PS4", "Xbox Series": "XBOX", "Switch": "SWITCH"}.get(o.get("plataforma"), "")).strip())
        web, cierre_def = "pillaojuegos", "Compara todas las tiendas en *pillaojuegos.com*."
    elif m == "cartas":
        p = CARTAS[g["id"]]; o = mejor(p)
        J.update(tiendaNombre=TIENDAS.get(o["tienda"], o["tienda"]), precio=o["total"], pvp=g.get("pvp") or o["total"], plat="CARTAS",
                 platCorta=g.get("platCorta", g.get("tituloCaja", g["titulo"]).replace("<br>", " ").upper()), foto=p.get("img"))
        web, cierre_def = "pillaocartas", "Compara todas las tiendas en *pillaocartas.com*."
    else:
        p = LEGOS[g["id"]]; o = mejor(p); s = SETS.get(g["id"], {})
        pvp = (s.get("pvp") or {}).get("DE") or (s.get("pvp") or {}).get("ES") or g.get("pvp") or o["total"]
        piezas = f"{s['piezas']:,}".replace(",", ".") if s.get("piezas") else ""
        J.update(tiendaNombre=TIENDAS.get(o["tienda"], o["tienda"]), precio=o["total"], pvp=pvp, plat="LEGO",
                 platCorta=f"SET {g['id']}" + (f" · {piezas} PIEZAS" if piezas else ""), foto=p.get("img"))
        web, cierre_def = "pillaobloques", "Compara todas las tiendas en *pillaobloques.com*."
    dto = round((1 - J["precio"] / J["pvp"]) * 100) if J["pvp"] > J["precio"] else 0
    if dto < 10: J["pvp"] = J["precio"]
    J["web"] = web; J["telegram"] = "TELEGRAM: PILLAO CHOLLOS" if m == "juegos" else ""
    tienda = J["tiendaNombre"]
    J["frasePrecio"] = (g.get("frasePrecio") or ("¿Y hoy? Lo tienes a *{p}* euros en *{t}*." if m != "cartas" else "¿Y hoy? La tienes a *{p}* euros en *{t}*.")).format(p=eur(J["precio"]), t=tienda, pvp=eur(J["pvp"]))
    J["fraseDescuento"] = (g.get("fraseDescuento") or "Su precio normal es *{pvp}*: un *{d}* por ciento menos.").format(pvp=eur(J["pvp"]), d=dto) if dto >= 10 else None
    J["fraseCierre"] = g.get("fraseCierre") or cierre_def
    J = {k: v for k, v in J.items() if v is not None}
    frases = g["frases"]
    esc = ",\n".join("{f:%s, p:%s}" % (json.dumps(x["f"], ensure_ascii=False), js_overlay(x.get("o"))) for x in frases)
    golpes = [i for i, x in enumerate(frases) for e in x.get("o", []) if e[0] == "fallo"]
    html = f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{g['slug']}</title></head><body>
<script src="kit.js"></script>
<script src="historia.js"></script>
<script src="piezas2.js"></script>
<script>{CAPA_JS}
const PALETA={json.dumps(dict(PAL["neon"], acento=g.get("acento", "#fcee0a")), ensure_ascii=False)};
const JUEGO={json.dumps(J, ensure_ascii=False)};
const ESC0=0;
const ESCENAS=[
{esc}
];
window.SACUDIDAS = [];
montar();
{"".join(f"SACUDIDAS.push(TRAMOS[{i}].t0 + {x[1]});" for i, f in enumerate(frases) for x in f.get("o", []) if x[0] == "fallo" and (len(x) < 4 or x[3] >= 1.4))}
TRAMOS.slice(ESCENAS.length).forEach((e, i) => {{ const p = e.p; e.p = (lt, k) => `<div style="position:absolute;inset:0;background:rgba(5,3,13,${{.6 * (i ? 1 : cl(lt / .6))}})"></div>` + (i ? "" : corte(lt)) + p(lt, k); }});
iniciar();
</script></body></html>
"""
    planos = []
    for i, x in enumerate(frases):
        for pl in ([x["plano"]] if "plano" in x else []) + x.get("planos", []):
            planos.append(dict(pl, frase=i))
    planos.append({"tipo": "fondo", "frase": len(frases), "p": {"color": g.get("fondo", "morado")}})
    escena = {"colores": g.get("colores", {}), "planos": planos}
    if g.get("cielo"): escena["cielo"] = g["cielo"]
    if g.get("niebla"): escena["niebla"] = g["niebla"]
    d = os.path.join(RENDER, g["slug"]); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "index.html"), "w").write(html)
    json.dump(escena, open(os.path.join(d, "escena.json"), "w"), ensure_ascii=False, indent=1)
    for f in ("tramos.mjs", "capa.mjs"): shutil.copy(os.path.join(RENDER, "cyberpunk-historia", f), os.path.join(d, f))
    return J

def descripcion(g, J):
    t = J["titulo"]; pr = eur(J["precio"]) + " €"
    if g["marca"] == "juegos":
        linea = f"🔥 CHOLLO DE HOY: {t} para {PLAT.get(J['plat'], J['plat'])} a solo {pr} en {J['tiendaNombre']}. 🎮"
        return "\n\n".join([g.get("gancho", t), linea, g["desc"], "⏳ La oferta puede acabarse pronto, así que no lo dejes pasar.",
            "💸 ¿Quieres saber dónde está más barato cualquier juego? Compáralos en Pillao, el comparador de precios de videojuegos.",
            "📲 Y en mi Telegram te aviso de las ofertas en cuanto salen.", "Los dos enlaces están en mi bio 👆",
            "¿Lo conocías? Cuéntamelo en los comentarios 👇\n#videojuegos #historiasgaming #chollo #ofertas #gaming #juegosbaratos #gamer #fyp #parati"])
    if g["marca"] == "bloques":
        return "\n\n".join([g.get("gancho", t), f"🧱 CHOLLO LEGO DE HOY: {t} ({J['platCorta'].split(' · ')[0].lower()}) a solo {pr} en {J['tiendaNombre']}.", g["desc"],
            "⏳ La oferta puede acabarse pronto, así que no lo dejes pasar.",
            "💸 ¿Quieres saber dónde está más barato cualquier set de LEGO? Compáralos en Pillao Bloques.", "El enlace está en mi bio 👆",
            "¿Lo conocías? Cuéntamelo en los comentarios 👇\n#lego #legochollos #historias #chollo #ofertas #afol #legocollector #fyp #parati"])
    return "\n\n".join([g.get("gancho", t), f"🃏 CHOLLO DE CARTAS DE HOY: {t} a solo {pr} en {J['tiendaNombre']}.", g["desc"],
        "⏳ La oferta puede acabarse pronto, así que no lo dejes pasar.",
        "💸 ¿Quieres saber dónde están más baratos los sobres y las cajas? Compáralos en Pillao Cartas.", "El enlace está en mi bio 👆",
        "¿Lo conocías? Cuéntamelo en los comentarios 👇\n#tcg #cartascoleccionables #chollo #ofertas #coleccionables #cartas #sobres #fyp #parati"])

if __name__ == "__main__":
    solo = sys.argv[1:]
    out = {}
    for f in sorted(glob.glob(os.path.join(AQUI, "guiones", "*.json"))):
        g = json.load(open(f, encoding="utf-8"))
        if solo and g["slug"] not in solo: continue
        J = proyecto(g); out[g["slug"]] = dict(g=g, J=J)
        print(g["slug"], eur(J["precio"]), J["tiendaNombre"])
    md = []
    for m, nombre in (("juegos", "Pillao Juegos"), ("bloques", "Pillao Bloques"), ("cartas", "Pillao Cartas")):
        vs = [v for v in out.values() if v["g"]["marca"] == m]
        if not vs: continue
        md.append(f"\n## {nombre}\n")
        for v in vs:
            g, J = v["g"], v["J"]
            guion = "\n".join(f"- {x['f'].replace('*', '')}" for x in g["frases"]) + "\n- " + "\n- ".join(x.replace("*", "") for x in (J["frasePrecio"], J.get("fraseDescuento"), J["fraseCierre"]) if x)
            md.append(f"\n### {g['slug']}.mp4\n\n**Guion**\n\n{guion}\n\n**Texto para TikTok**\n\n```\n{descripcion(g, J)}\n```\n")
    open(os.path.join(AQUI, "descripciones.md" if not solo else "descripciones-parcial.md"), "w").write("# Lote 2: guiones y textos\n" + "".join(md))
