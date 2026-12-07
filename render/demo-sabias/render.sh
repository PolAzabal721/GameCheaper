#!/bin/bash
# Demo «¿Sabías que…?» con el acabado nuevo: 60 fps fundidos de dos en dos (desenfoque de movimiento) → 30 fps
set -eu
python3 -m http.server 8746 >/dev/null 2>&1 & SRV=$!
sleep 1
cat > grabar.mjs <<'JS'
import { chromium } from "playwright";
import { mkdirSync } from "fs";
const DUR=10.2, FPS=60; mkdirSync("fr",{recursive:true});
const b=await chromium.launch({ args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"] });
const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto("http://localhost:8746/index.html?grabar=1");
await p.waitForFunction(()=>window.render&&document.fonts.status=="loaded",null,{timeout:60000}); await p.waitForTimeout(4000);
console.log("shader:", await p.evaluate(()=>!!window.shaderFrame));
for(let i=0;i<Math.round(DUR*FPS);i++){
  await p.evaluate(t=>{window.render(t); return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}, i/FPS);
  await p.screenshot({path:"fr/f"+String(i).padStart(5,"0")+".jpg",type:"jpeg",quality:94});
}
await b.close();
JS
NODE_PATH="$GITHUB_WORKSPACE/node_modules" node grabar.mjs
kill $SRV || true
ffmpeg -v error -y -framerate 60 -i fr/f%05d.jpg -vf "tmix=frames=2:weights='1 1',fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 16 -profile:v high -movflags +faststart "$SALIDA/demo-sabias.mp4"
rm -r fr grabar.mjs
