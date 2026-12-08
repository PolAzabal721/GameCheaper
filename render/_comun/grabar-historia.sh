#!/bin/bash
# Graba una parte de las historias 2D (index.html + leo2d.js): voz de Marcos (ElevenLabs), fotogramas, música y efectos.
# Uso (desde la carpeta de la parte, con $SALIDA): bash ../_comun/grabar-historia.sh <nombre-del-mp4>
set -eu
NOMBRE="$1"
cp -r ../_comun/fuentes ../_comun/leo2d.js ../_comun/leo2d-pro.js ../_comun/bloques-comun.js ../_comun/pixelfx . && cp ../_comun/${PLANTILLA:-historia2d.html} index.html
rm -rf voz voz.json fr
python3 -m http.server 8744 >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 1
if [ -n "${ELEVENLABS_API_KEY:-}" ] && [ "${SIN_VOZ:-}" != "1" ]; then cp ../_comun/voz.mjs . && node voz.mjs; rm voz.mjs; fi
cat > grabar.mjs <<'JS'
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "fs";
const FPS = 30; mkdirSync("fr", { recursive: true });
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on("pageerror", (e) => { console.log("ERROR en la página:", e.message); process.exit(1); });
await p.goto("http://localhost:8744/index.html?grabar=1"); await p.waitForFunction(() => window.render && window.DUR && document.fonts.status == "loaded", null, { timeout: 60000 });
await p.evaluate(() => Promise.all(['90px "ID"', '40px "IB"', '40px "MONO"'].map((f) => document.fonts.load(f))));
const info = await p.evaluate(() => ({ DUR, t0: TRAMOS.map((e) => e.t0), SFX, MUSICA, MUSICA_FIN })); writeFileSync("info.json", JSON.stringify(info)); console.log("duración", info.DUR);
for (let i = 0; i < Math.round(info.DUR * FPS); i++) { await p.evaluate((t) => render(t), i / FPS); if (i < 3) await p.waitForTimeout(400); await p.screenshot({ path: "fr/f" + String(i).padStart(5, "0") + ".jpg", type: "jpeg", quality: 92 }); if (i % 300 == 0) console.log("fotograma", i); }
await b.close();
JS
node grabar.mjs
ffmpeg -v error -y -framerate 30 -i fr/f%05d.jpg -c:v libx264 -preset slow -crf 17 -profile:v high -pix_fmt yuv420p -movflags +faststart imagen.mp4
python3 - "$NOMBRE" <<'PY'
import json, subprocess, glob, os, sys
I = json.load(open("info.json")); S = "../_comun/sfx2/"; DUR = I["DUR"]
ins, f, n = ["-i", "imagen.mp4"], [], 1
fin = I["MUSICA_FIN"]
ins += ["-stream_loop", "-1", "-i", S + I["MUSICA"] + ".mp3"]; f.append(f"[{n}]atrim=0:{fin:.2f},volume=0.2,afade=t=in:d=0.6,afade=t=out:st={max(0, fin - 0.3):.2f}:d=0.3[m]"); mix = ["[m]"]; n += 1
for i, (t, nom, vol) in enumerate(I["SFX"]):
    if not os.path.exists(S + nom + ".mp3"): continue
    ins += ["-i", S + nom + ".mp3"]; f.append(f"[{n}]volume={vol},adelay={int(max(0, t) * 1000)}:all=1[s{i}]"); mix.append(f"[s{i}]"); n += 1
for i, a in enumerate(sorted(glob.glob("voz/*.mp3"))):
    ins += ["-i", a]; f.append(f"[{n}]volume=1.7,adelay={int(I['t0'][i] * 1000)}:all=1[v{i}]"); mix.append(f"[v{i}]"); n += 1
f.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0,atrim=0:{DUR},loudnorm=I=-14:TP=-1.5:LRA=11[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(f), "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", os.environ["SALIDA"] + "/" + sys.argv[1] + ".mp4"], check=True)
PY
cp voz.json "$SALIDA/voz.json" 2>/dev/null || true
rm -rf fr imagen.mp4 grabar.mjs info.json fuentes leo2d.js leo2d-pro.js bloques-comun.js pixelfx index.html
echo "Hecho: $SALIDA/$NOMBRE.mp4"
