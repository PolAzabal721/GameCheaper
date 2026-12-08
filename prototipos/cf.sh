#!/bin/bash
A="https://api.cloudflare.com/client/v4"; TK=$(printf %s "$TK" | tr -d "[:space:]")
H=(-H "Authorization: Bearer $TK" -H "Content-Type: application/json")
Z=$(curl -sS "${H[@]}" "$A/zones?name=pillaojuegos.com" | jq -r '.result[0].id')
a=$(date -u -d '24 hours ago' +%Y-%m-%dT%H:%M:%SZ); b=$(date -u +%Y-%m-%dT%H:%M:%SZ)
for dim in userAgent clientCountryName clientRequestPath; do
q=$(jq -n --arg z "$Z" --arg a "$a" --arg b "$b" --arg d "$dim" '{query:("query($z:String!,$a:Time!,$b:Time!){viewer{zones(filter:{zoneTag:$z}){t:httpRequestsAdaptiveGroups(limit:1,filter:{datetime_geq:$a,datetime_leq:$b}){count} g:httpRequestsAdaptiveGroups(limit:25,orderBy:[count_DESC],filter:{datetime_geq:$a,datetime_leq:$b}){count dimensions{"+$d+"}}}}}"),variables:{z:$z,a:$a,b:$b}}')
echo "== por $dim"; curl -sS -X POST "$A/graphql" "${H[@]}" --data "$q" | jq -r '.errors // empty | tostring, (.data.viewer.zones[0] | "total \(.t[0].count)", (.g[] | "\(.count)\t\(.dimensions[] | tostring | .[0:140])"))'
done
