#!/usr/bin/env python3
"""Pone música de fondo a los vídeos del lote 3 (ya llevan la voz): la música baja sola cuando habla (sidechain),
entra y sale con fundido, y todo se normaliza a -14 LUFS como en TikTok.
Uso: python3 render/_lote3/musica.py <carpeta_con_los_mp4> <carpeta_salida>"""
import json, os, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); SFX = os.path.join(AQUI, "..", "_comun", "sfx2")
sys.path.insert(0, AQUI)
# Música según el ambiente de cada historia (biblioteca de ElevenLabs del lote 2)
POR_PALETA = {"terror": "m-misterio", "noche": "m-misterio", "mar": "m-misterio", "verde": "m-misterio", "fuego": "m-epica", "oro": "m-epica",
              "hielo": "m-epica", "espacio": "m-epica", "neon": "m-synth", "rosa": "m-juguete", "campo": "m-juguete", "cielo": "m-fantasia"}
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
import generar  # noqa: E402  (lee las paletas de cada vídeo)
for v in generar.VIDEOS:
    s = v["slug"]; f = os.path.join(src, s + ".mp4")
    if not os.path.exists(f) or os.path.getsize(f) < 10000: print("falta", s); continue
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)
    tiene_audio = "audio" in subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", f], capture_output=True, text=True).stdout
    m = os.path.join(SFX, POR_PALETA.get(v["pal"], "m-epica") + ".mp3")
    # cada pista tiene un volumen distinto: se igualan todas a -20 dB de media antes de bajarlas bajo la voz
    media = float(subprocess.run(["ffmpeg", "-t", "30", "-i", m, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr.split("mean_volume:")[1].split("dB")[0])
    g = round(0.16 * 10 ** ((-20 - media) / 20), 4)
    musica = f"[1]atrim=0:{dur},asetpts=N/SR/TB,volume={g},afade=t=in:d=0.6,afade=t=out:st={max(0, dur - 2)}:d=2[m]"
    if tiene_audio:
        fil = f"[0:a]asplit=2[voz][llave];{musica};[m][llave]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=400:makeup=1[md];[voz][md]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.95[a]"
    else:
        fil = f"{musica.replace(f"volume={g}", f"volume={g*3:.4f}")};[m]loudnorm=I=-16:TP=-1.5[a]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-stream_loop", "-1", "-i", m, "-filter_complex", fil, "-map", "0:v", "-map", "[a]",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", str(dur), "-movflags", "+faststart", os.path.join(out, s + ".mp4")], check=True)
    print("ok", s, os.path.basename(m), "voz" if tiene_audio else "SIN VOZ")
