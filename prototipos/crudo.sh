#!/bin/bash
# Cabeceras de caché y tamaños de lo que descarga la web
for u in / /idiomas.js /banners.js /fonts/a97232426709.woff2 /logos/kinguin.com.png /icono-192.png /precios.json /de/precios-de.json /chollos/ /juego/grand-theft-auto-vi/; do
  h=$(curl -s -o /dev/null -D - -H "Accept-Encoding: br, gzip" -w "TAM=%{size_download} T=%{time_total}" "https://pillaojuegos.com$u")
  echo "$u $(echo "$h" | grep -iE '^(cache-control|content-encoding|cf-cache-status|content-type|age):' | tr -d '\r' | tr '\n' ' ') $(echo "$h" | grep -o 'TAM=.*')"
done | tee capturas/cabeceras.txt
curl -s https://pillaojuegos.com/juego/grand-theft-auto-vi/ -o capturas/ficha.html
