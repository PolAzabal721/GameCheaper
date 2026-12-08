#!/bin/bash
A="https://api.cloudflare.com/client/v4"; TK=$(printf %s "$TK" | tr -d "[:space:]"); TK2=$(printf %s "$TK2" | tr -d "[:space:]")
H=(-H "Authorization: Bearer $TK" -H "Content-Type: application/json")
Z=$(curl -sS "${H[@]}" "$A/zones?name=pillaojuegos.com" | jq -r '.result[0].id')
echo "RUM antes: $(curl -sS "${H[@]}" "$A/zones/$Z/settings/rum" | jq -c '.result.value // .errors')"
echo "RUM desactivar: $(curl -sS -X PATCH "${H[@]}" "$A/zones/$Z/settings/rum" --data '{"value":"off"}' | jq -c '{success, valor: .result.value, errors: [.errors[]?.message]}')"
echo "RUM después: $(curl -sS "${H[@]}" "$A/zones/$Z/settings/rum" | jq -c '.result.value // .errors')"
desde=$(date -u +%Y-%m-01T00:00:00Z); hasta=$(date -u +%Y-%m-%dT%H:%M:%SZ); d1=$(date -u +%Y-%m-01); d2=$(date -u +%Y-%m-%d)
for T in "$TK2" "$TK"; do
q=$(jq -n --arg c "$CUENTA" --arg a "$desde" --arg b "$hasta" --arg d1 "$d1" --arg d2 "$d2" '{query:"query($c:String!,$a:Time!,$b:Time!,$d1:Date!,$d2:Date!){viewer{accounts(filter:{accountTag:$c}){w:workersInvocationsAdaptive(limit:100,filter:{datetime_geq:$a,datetime_leq:$b}){sum{requests subrequests errors} quantiles{cpuTimeP50 cpuTimeP99} dimensions{scriptName}} r2:r2OperationsAdaptiveGroups(limit:100,filter:{datetime_geq:$a,datetime_leq:$b}){sum{requests} dimensions{actionType}} st:r2StorageAdaptiveGroups(limit:5,filter:{datetime_geq:$a,datetime_leq:$b}){max{payloadSize metadataSize objectCount}} kv:kvOperationsAdaptiveGroups(limit:100,filter:{date_geq:$d1,date_leq:$d2}){sum{requests} dimensions{actionType}} z:httpRequests1dGroups(limit:40,filter:{date_geq:$d1,date_leq:$d2}){sum{requests cachedRequests bytes} uniq{uniques} dimensions{date}}}}}",variables:{c:$c,a:$a,b:$b,d1:$d1,d2:$d2}}')
r=$(curl -sS -X POST "$A/graphql" -H "Authorization: Bearer $T" -H "Content-Type: application/json" --data "$q")
echo "$r" | jq -c '.errors // empty' | head -c 600; echo
echo "$r" | jq -e '.data.viewer.accounts[0]' >/dev/null && { echo "$r" | jq '.data.viewer.accounts[0] | {workers: [.w[] | {script: .dimensions.scriptName, peticiones: .sum.requests, subpeticiones: .sum.subrequests, errores: .sum.errors, cpu_p50_ms: .quantiles.cpuTimeP50, cpu_p99_ms: .quantiles.cpuTimeP99}], r2_operaciones: [.r2[] | {tipo: .dimensions.actionType, n: .sum.requests}], r2_almacen: .st, kv: [.kv[] | {tipo: .dimensions.actionType, n: .sum.requests}]}'; break; }
done
# Visitas de la zona (los últimos 30 días)
q=$(jq -n --arg z "$Z" --arg d1 "$(date -u -d '30 days ago' +%Y-%m-%d)" --arg d2 "$d2" '{query:"query($z:String!,$d1:Date!,$d2:Date!){viewer{zones(filter:{zoneTag:$z}){httpRequests1dGroups(limit:40,orderBy:[date_ASC],filter:{date_geq:$d1,date_leq:$d2}){sum{requests cachedRequests bytes pageViews} uniq{uniques} dimensions{date}}}}}",variables:{z:$z,d1:$d1,d2:$d2}}')
curl -sS -X POST "$A/graphql" "${H[@]}" --data "$q" | jq -c '.errors // (.data.viewer.zones[0].httpRequests1dGroups[] | {d: .dimensions.date, peticiones: .sum.requests, paginas: .sum.pageViews, visitantes: .uniq.uniques, MB: (.sum.bytes/1048576|floor)})'
