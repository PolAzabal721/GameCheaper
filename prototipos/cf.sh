#!/bin/bash
ok=0; mal=0
for r in "" de/ fr/ it/ pt/ be/ nl/ uk/ us/ latam/ mx/ ar/ br/ cl/ co/ pe/ ve/ py/; do
  for p in "" chollos/ quienes-somos/ tiendas/; do u="https://pillaojuegos.com/$r$p"
    c=$(curl -s -o /tmp/p -w '%{http_code}' "$u?v=$RANDOM"); t=$(grep -c '</html>' /tmp/p)
    if [ "$c" = 200 ] && [ "$t" -ge 1 ]; then ok=$((ok+1)); else mal=$((mal+1)); echo "MAL $c $u ($(wc -c </tmp/p) bytes)"; fi; done
  f=$(curl -s "https://pillaojuegos.com/${r}chollos/" | grep -o "href=\"[./]*${r}juego/[a-z0-9-]*/\"" | head -3 | sed 's/href="//; s/"$//; s#^\(\.\./\)*##; s#^/##')
  for j in $f; do u="https://pillaojuegos.com/$j"; [[ $j == $r* ]] || u="https://pillaojuegos.com/$r$j"
    c=$(curl -s -o /tmp/p -w '%{http_code}' "$u"); t=$(grep -c '</html>' /tmp/p)
    if [ "$c" = 200 ] && [ "$t" -ge 1 ]; then ok=$((ok+1)); else mal=$((mal+1)); echo "MAL $c $u"; fi; done
done
c=$(curl -s -o /dev/null -w '%{http_code}' https://pillaojuegos.com/no-existe-xyz/); echo "404 → $c"
echo "BIEN: $ok  MAL: $mal"
