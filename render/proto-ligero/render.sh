#!/bin/bash
# Prototipo: portada con un primer archivo de precios pequeño. Compara la portada actual (A) con la ligera (B)
# con las mismas condiciones: un servidor local que sirve los precios (con gzip) y pasa todo lo demás a pillaojuegos.com.
set -e
mkdir -p "$SALIDA"
curl -sS https://pillaojuegos.com/precios.json -o a1.json
curl -sS https://pillaojuegos.com/precios-resto.json -o a2.json
node hacer_b.mjs
export CHROME_PATH=$(node -e "console.log(require('playwright').chromium.executablePath())")
node servidor.mjs A 8081 & node servidor.mjs B 8082 & sleep 2
for v in A B; do p=$([ $v = A ] && echo 8081 || echo 8082)
  for i in 1 2 3; do npx -y lighthouse@12 "http://127.0.0.1:$p/" --only-categories=performance --form-factor=mobile --screenEmulation.mobile --output=json --output-path="lh-$v-$i.json" --quiet --chrome-flags="--headless=new --no-sandbox" || true; done
done
node resumen_lh.mjs > "$SALIDA/lighthouse.txt"
node capturas.mjs
cat "$SALIDA/lighthouse.txt" "$SALIDA/contador.txt"
ls -la "$SALIDA"
