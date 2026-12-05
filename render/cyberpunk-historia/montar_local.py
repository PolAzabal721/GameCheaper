# Monta el vídeo final con el 3D renderizado en el PC (un .mp4) + capa de subtítulos + voces + efectos + música.
# Uso: python3 montar_local.py fondo3d.mp4 salida.mp4
import json, glob, subprocess, sys, os
fondo, salida = sys.argv[1], sys.argv[2]
tr = json.load(open("tramos.json")); t0 = tr["t0"]; dur = tr["dur"]; voces = sorted(glob.glob("voz/*.mp3"))
a = ["ffmpeg", "-v", "error", "-y", "-i", fondo, "-framerate", "30", "-i", "capa/c%05d.png"]
f = ["[0]scale=1080:1920:flags=lanczos,fps=30,format=yuv420p[b]", "[b][1]overlay=format=auto,format=yuv420p[v]"]
for i, v in enumerate(voces):
    a += ["-i", v]; f.append(f"[{i+2}]adelay={int(t0[i]*1000)}:all=1[a{i}]")
son = json.load(open("sonido.json")) if os.path.exists("sonido.json") else {"musica": None, "efectos": []}
k = len(voces); n = 2 + len(voces)
for e in son.get("efectos", []):
    if os.path.exists(e["f"]):
        a += ["-i", e["f"]]; f.append(f"[{n}]volume={e['v']},adelay={int(e['t']*1000)}:all=1[a{k}]"); n += 1; k += 1
if son.get("musica") and os.path.exists(son["musica"]):
    a += ["-stream_loop", "-1", "-i", son["musica"]]
    f.append(f"[{n}]atrim=0:{dur},asetpts=N/SR/TB,volume={son.get('vol', .22)},afade=t=in:d=0.3,afade=t=out:st={max(0, dur - 1.2)}:d=1.2[a{k}]"); n += 1; k += 1
f.append("".join(f"[a{i}]" for i in range(k)) + f"amix=inputs={k}:normalize=0,alimiter=limit=0.95[a]")
subprocess.run(a + ["-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]", "-t", str(dur), "-c:v", "libx264", "-preset", "slow", "-crf", "17",
                    "-profile:v", "high", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", salida], check=True)
print("hecho", salida)
