#!/bin/bash
mkdir -p "$SALIDA"; O="$SALIDA/gog2.txt"; : > "$O"
B="https://catalog.gog.com/v1/catalog"
curl -sS "$B?limit=100&page=1&countryCode=ES&currencyCode=EUR&locale=es-ES" -o a.json
python3 - >> "$O" <<'PY'
import json
j=json.load(open('a.json')); p=j['products'][0]
print('limit100 ->',len(j['products']),'pages',j['pages'],'shown',j.get('currentlyShownProductCount'))
print('CLAVES',list(p.keys()))
for k in ('title','slug','productType','price','storeLink','coverHorizontal','coverVertical','productState','releaseDate'): print(k, json.dumps(p.get(k))[:300])
PY
for t in game dlc pack; do curl -sS "$B?limit=48&page=1&countryCode=ES&currencyCode=EUR&productType=in:$t" | python3 -c "import json,sys;j=json.load(sys.stdin);print('$t',j['productCount'],j.get('currentlyShownProductCount'))" >> "$O"; done
# SoftZone en vivo por región
for r in "" de/ fr/ it/ uk/ nl/ pt/ be/ us/ latam/ mx/; do
  n=0; for f in precios.json precios-resto.json; do c=$(curl -sS "https://pillaojuegos.com/${r}$f" | grep -o '"tienda":"softzone"' | wc -l); n=$((n+c)); done
  echo "vivo ${r:-es} softzone=$n" >> "$O"; done
cat "$O"
