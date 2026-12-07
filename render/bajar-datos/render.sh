#!/bin/bash
mkdir -p "$SALIDA"
for f in precios.json precios-resto.json idiomas.js banners.js aviso-ficha.js minimos.json; do curl -sS "https://pillaojuegos.com/$f" | gzip -9 > "$SALIDA/$f.gz"; done
ls -la "$SALIDA"
