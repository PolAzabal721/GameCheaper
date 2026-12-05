#!/usr/bin/env python3
"""Pasos locales del lote 2 para un proyecto (render/<slug>):
  voz <slug> <carpeta_voces>  → copia las voces aceleradas (x1.15), calcula tramos.json y sonido.json
  capa <slug>                 → graba la capa de subtítulos (capa/c*.png)
  montar <slug> <fondo3d.mp4> → vídeo final en render/<slug>/salida/<slug>.mp4 (voz, efectos y música con la música bajando cuando habla)"""
import json, os, sys, glob, subprocess, shutil, time

AQUI = os.path.dirname(os.path.abspath(__file__)); RENDER = os.path.dirname(AQUI); COMUN = os.path.join(RENDER, "_comun")
SFX = os.path.join(COMUN, "sfx2")
F = 24

def servidor(d):
    subprocess.run("pkill -f 'http.server 8744' || true", shell=True)
    p = subprocess.Popen(["python3", "-m", "http.server", "8744"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); return p

def preparar(d):
    for f in ("kit.js", "historia.js", "piezas2.js"): shutil.copy(os.path.join(COMUN, f), d)
    if not os.path.exists(os.path.join(d, "fuentes")): shutil.copytree(os.path.join(COMUN, "fuentes"), os.path.join(d, "fuentes"))
    nm = os.path.join(d, "node_modules")
    if not os.path.exists(nm): os.symlink("/tmp/node_modules", nm)

EFECTO = {"tienda": ("encender", "quita", 1.5, .35), "fallo": ("fallo", None, .1, .3), "monedas": ("monedas", None, .2, .4), "lapida": ("encender", "vuelve", 1.7, .4),
          "progreso": ("reloj", None, .1, .3), "pantalla": ("encender", None, .1, .35), "record": ("rotura", "rompe", 2.3, .5), "contador": ("golpe", None, .15, .45),
          "anio": ("reloj", None, .1, .3), "cartas": ("cartas", None, .1, .45), "sobre": ("sobre", "abre", None, .45), "ladrillos": ("piezas", None, .2, .45),
          "cohete": ("cohete", "despega", None, .45), "globo": ("brillo", None, .2, .35), "coche": ("motor", None, .1, .35), "consola": ("encendido", None, .4, .45),
          "trofeo": ("aplausos", None, .3, .35), "barras": ("subida", None, .1, .35), "titulo": ("encender", None, .1, .35)}

def sonidos(d, T, dur, g):
    S = []
    def pon(k, t, v):
        if os.path.exists(os.path.join(SFX, k + ".mp3")) and 0 <= t < dur: S.append({"f": os.path.join(SFX, k + ".mp3"), "t": round(t, 3), "v": v})
    esc = json.load(open(os.path.join(d, "escena.json")))
    for n, pl in enumerate(esc["planos"]):
        i = pl["frase"]; t0 = T[min(i, len(T) - 1)] + pl.get("d", 0); q = pl.get("p", {})
        if n: pon("whoosh" if n % 2 else "whoosh2", t0 - .12, .3)
        if pl["tipo"] in EFECTO:
            k, clave, dfl, v = EFECTO[pl["tipo"]]
            if pl["tipo"] == "sobre": dt = q.get("abre", (T[min(i + 1, len(T) - 1)] - T[i]) * .45)
            elif pl["tipo"] == "cohete": dt = q.get("despega", (T[min(i + 1, len(T) - 1)] - T[i]) * .35) - .4
            else: dt = q.get(clave, dfl) if clave else dfl
            pon(k, T[i] + dt, v)
            if pl["tipo"] == "sobre": pon("brillo", T[i] + dt + .1, .3)
            if pl["tipo"] == "record": pon("subida", T[i], .3)
    for i, x in enumerate(g["frases"]):
        for e in x.get("o", []):
            if e[0] == "fallo": pon("fallo", T[i] + e[1], .3 if (len(e) < 4 or e[3] < 1.4) else .38)
    n = len(g["frases"])
    pon("subida", T[n] - 2.2, .25); pon("golpe", T[n] + .55, .5); pon("ding", T[n] + 1.5, .3)
    musica = g.get("musica") or {"juegos": "m-synth", "cartas": "m-fantasia", "bloques": "m-juguete"}[g["marca"]]
    json.dump({"musica": os.path.join(SFX, musica + ".mp3"), "vol": .2, "efectos": S}, open(os.path.join(d, "sonido.json"), "w"), indent=1)
    return len(S)

def guion(slug):
    for f in glob.glob(os.path.join(AQUI, "guiones", "*.json")):
        g = json.load(open(f, encoding="utf-8"))
        if g["slug"] == slug: return g
    raise SystemExit("sin guion " + slug)

def voz(slug, origen):
    d = os.path.join(RENDER, slug); g = guion(slug); preparar(d)
    os.makedirs(os.path.join(d, "voz"), exist_ok=True)
    for f in sorted(glob.glob(os.path.join(origen, "voz", "*.mp3"))):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-af", "atempo=1.15", "-b:a", "192k", os.path.join(d, "voz", os.path.basename(f))], check=True)
    dd = [round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode()), 2) for f in sorted(glob.glob(os.path.join(d, "voz", "*.mp3")))]
    json.dump({"d": dd}, open(os.path.join(d, "voz.json"), "w"))
    s = servidor(d)
    try: subprocess.run(["node", "tramos.mjs"], cwd=d, check=True, stdout=subprocess.DEVNULL)
    finally: s.terminate()
    tr = json.load(open(os.path.join(d, "tramos.json")))
    print(slug, "dur", tr["dur"], "efectos", sonidos(d, tr["t0"], tr["dur"], g))

def capa(slug):
    d = os.path.join(RENDER, slug); preparar(d); shutil.rmtree(os.path.join(d, "capa"), ignore_errors=True)
    s = servidor(d)
    try: subprocess.run(["node", "capa.mjs"], cwd=d, check=True, stdout=subprocess.DEVNULL)
    finally: s.terminate()
    print(slug, "capa", len(os.listdir(os.path.join(d, "capa"))))

def montar(slug, fondo):
    d = os.path.join(RENDER, slug); tr = json.load(open(os.path.join(d, "tramos.json"))); t0, dur = tr["t0"], tr["dur"]
    voces = sorted(glob.glob(os.path.join(d, "voz", "*.mp3"))); son = json.load(open(os.path.join(d, "sonido.json")))
    a = ["ffmpeg", "-v", "error", "-y", "-i", fondo, "-framerate", "30", "-i", os.path.join(d, "capa", "c%05d.png")]
    f = ["[0]scale=1080:1920:flags=lanczos,fps=30,format=yuv420p[b]", "[b][1]overlay=format=auto,format=yuv420p[v]"]
    n = 2
    for i, v in enumerate(voces):
        a += ["-i", v]; f.append(f"[{n}]adelay={int(t0[i]*1000)}:all=1[v{i}]"); n += 1
    f.append("".join(f"[v{i}]" for i in range(len(voces))) + f"amix=inputs={len(voces)}:normalize=0,asplit=2[voz][llave]")
    k = 0
    for e in son["efectos"]:
        a += ["-i", e["f"]]; f.append(f"[{n}]volume={e['v']},adelay={int(e['t']*1000)}:all=1[e{k}]"); n += 1; k += 1
    if son.get("musica") and os.path.exists(son["musica"]):
        a += ["-stream_loop", "-1", "-i", son["musica"]]
        f.append(f"[{n}]atrim=0:{dur},asetpts=N/SR/TB,volume={son['vol']},afade=t=in:d=0.4,afade=t=out:st={max(0, dur - 1.5)}:d=1.5[e{k}]"); n += 1; k += 1
    f.append("".join(f"[e{i}]" for i in range(k)) + f"amix=inputs={k}:normalize=0[fx]")
    f.append("[fx][llave]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=350:makeup=1[fxd]")   # música y efectos bajan cuando habla
    f.append("[voz][fxd]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.95[a]")
    os.makedirs(os.path.join(d, "salida"), exist_ok=True); out = os.path.join(d, "salida", slug + ".mp4")
    subprocess.run(a + ["-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]", "-t", str(dur), "-c:v", "libx264", "-preset", "slow", "-crf", "18",
                        "-profile:v", "high", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], check=True)
    print("hecho", out)

if __name__ == "__main__":
    c = sys.argv[1]
    if c == "voz": voz(sys.argv[2], sys.argv[3])
    elif c == "capa": capa(sys.argv[2])
    elif c == "montar": montar(sys.argv[2], sys.argv[3])
