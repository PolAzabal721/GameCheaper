#!/bin/bash
curl -s https://pillaojuegos.com/sitemap.xml -o /tmp/sm.xml; ok=0; mal=0
for sm in $(grep -o '<loc>[^<]*</loc>' /tmp/sm.xml | sed 's/<[^>]*>//g'); do
  curl -s "$sm" -o /tmp/s.xml; for u in $(grep -o '<loc>[^<]*</loc>' /tmp/s.xml | sed 's/<[^>]*>//g' | shuf -n 6 --random-source=/dev/urandom); do
    c=$(curl -s -o /tmp/p -w '%{http_code}' "$u"); t=$(grep -c '</html>' /tmp/p)
    if [ "$c" = 200 ] && [ "$t" -ge 1 ]; then ok=$((ok+1)); else mal=$((mal+1)); echo "MAL $c $u"; fi; done; done
echo "Mapas: $(grep -c '<loc>' /tmp/sm.xml) · páginas probadas BIEN: $ok  MAL: $mal"
