#!/bin/bash
# La web de Leo · Parte 1: graba index.html fotograma a fotograma, dobla la voz (ElevenLabs, voz de Marcos) y mezcla música y efectos.
set -eu
cp -r ../_comun/fuentes .
rm -rf voz voz.json fr
python3 -m http.server 8744 >/dev/null 2>&1 & SRV=$!
sleep 1
if [ -n "${ELEVENLABS_API_KEY:-}" ] && [ "${SIN_VOZ:-}" != "1" ]; then cp ../_comun/voz.mjs . && NODE_PATH="${GITHUB_WORKSPACE:-/opt/npm-tools}/node_modules" node voz.mjs; rm voz.mjs; fi
cat > grabar.mjs <<'JS'
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "fs";
const FPS = 30; mkdirSync("fr", { recursive: true });
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on("pageerror", (e) => { console.log("ERROR en la página:", e.message); process.exit(1); });
await p.goto("http://localhost:8744/index.html?grabar=1"); await p.waitForFunction(() => window.render && window.DUR && document.fonts.status == "loaded", null, { timeout: 60000 });
await p.evaluate(() => Promise.all(['90px "ID"', '40px "IB"', '40px "MONO"'].map((f) => document.fonts.load(f)))); await p.waitForTimeout(800);
const info = await p.evaluate(() => ({ DUR, t0: TRAMOS.map((e) => e.t0), SFX, MUSICA_FIN })); writeFileSync("info.json", JSON.stringify(info)); console.log("duración", info.DUR);
for (let i = 0; i < Math.round(info.DUR * FPS); i++) { await p.evaluate((t) => render(t), i / FPS); await p.screenshot({ path: "fr/f" + String(i).padStart(5, "0") + ".jpg", type: "jpeg", quality: 92 }); if (i % 300 == 0) console.log("fotograma", i); }
await b.close();
JS
NODE_PATH="${GITHUB_WORKSPACE:-/opt/npm-tools}/node_modules" node grabar.mjs
kill $SRV || true
ffmpeg -v error -y -framerate 30 -i fr/f%05d.jpg -c:v libx264 -preset slow -crf 17 -profile:v high -pix_fmt yuv420p -movflags +faststart imagen.mp4
python3 - <<'PY'
import json, subprocess, glob, os
I = json.load(open("info.json")); S = "../_comun/sfx2/"; DUR = I["DUR"]
ins, f, n = ["-i", "imagen.mp4"], [], 1
# música de misterio, baja, que se corta en seco al abrirse los ojos
ins += ["-stream_loop", "-1", "-i", S + "m-misterio.mp3"]; f.append(f"[{n}]atrim=0:{I['MUSICA_FIN']:.2f},volume=0.22,afade=t=in:d=0.6,afade=t=out:st={I['MUSICA_FIN']-0.25:.2f}:d=0.25[m]"); mix = ["[m]"]; n += 1
for i, (t, nom, vol) in enumerate(I["SFX"]):
    ins += ["-i", S + nom + ".mp3"]; f.append(f"[{n}]volume={vol},adelay={int(t*1000)}:all=1[s{i}]"); mix.append(f"[s{i}]"); n += 1
for i, a in enumerate(sorted(glob.glob("voz/*.mp3"))):
    ins += ["-i", a]; f.append(f"[{n}]volume=1.6,adelay={int(I['t0'][i]*1000)}:all=1[v{i}]"); mix.append(f"[v{i}]"); n += 1
f.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0,atrim=0:{DUR},loudnorm=I=-14:TP=-1.5:LRA=11[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(f), "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", os.environ["SALIDA"] + "/la-web-de-leo-1.mp4"], check=True)
PY
rm -rf fr imagen.mp4 grabar.mjs info.json fuentes
echo "Hecho: $SALIDA/la-web-de-leo-1.mp4"
