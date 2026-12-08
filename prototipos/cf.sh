#!/bin/bash
A="https://api.cloudflare.com/client/v4"; TK=$(printf %s "$TK" | tr -d "[:space:]")
Z=$(curl -sS -H "Authorization: Bearer $TK" "$A/zones?name=pillaojuegos.com" | jq -r '.result[0].id')
export Z TK A
python3 - <<'P'
import os, json, urllib.request, datetime
Z, TK, A = os.environ["Z"], os.environ["TK"], os.environ["A"]
b = datetime.datetime.utcnow(); a = b - datetime.timedelta(hours=24)
f = lambda t: t.strftime("%Y-%m-%dT%H:%M:%SZ")
for dim in ["userAgent", "clientCountryName", "clientRequestPath"]:
    q = "query($z:String!,$a:Time!,$b:Time!){viewer{zones(filter:{zoneTag:$z}){t:httpRequestsAdaptiveGroups(limit:1,filter:{datetime_geq:$a,datetime_leq:$b}){count} g:httpRequestsAdaptiveGroups(limit:25,orderBy:[count_DESC],filter:{datetime_geq:$a,datetime_leq:$b}){count dimensions{%s}}}}}" % dim
    req = urllib.request.Request(A + "/graphql", data=json.dumps({"query": q, "variables": {"z": Z, "a": f(a), "b": f(b)}}).encode(), headers={"Authorization": "Bearer " + TK, "Content-Type": "application/json"})
    r = json.load(urllib.request.urlopen(req))
    print("== por", dim, [e.get("message") for e in r.get("errors") or []])
    zz = ((r.get("data") or {}).get("viewer") or {}).get("zones") or []
    if zz:
        print("total", zz[0]["t"][0]["count"] if zz[0]["t"] else 0)
        for g in zz[0]["g"]: print(g["count"], str(list(g["dimensions"].values())[0])[:150])
P
