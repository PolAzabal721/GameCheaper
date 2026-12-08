#!/bin/bash
npm i --no-save lighthouse@12.6.1 >/dev/null 2>&1; npm i --no-save playwright >/dev/null 2>&1 && npx playwright install --with-deps chromium >/dev/null 2>&1
export CHROME_PATH=$(node -e 'console.log(require("playwright").chromium.executablePath())')
for u in https://pillaojuegos.com/chollos/ https://pillaojuegos.com/; do n=$(echo $u | md5sum | cut -c1-6)
  npx lighthouse "$u" --quiet --chrome-flags="--headless=new --no-sandbox" --output=json --output-path=capturas/lh-$n.json >/dev/null 2>&1
  node -e 'const j=require(process.argv[1]);const it=j.audits["network-requests"].details.items;console.log(process.argv[2],"perf",Math.round(j.categories.performance.score*100),"LCP",j.audits["largest-contentful-paint"].displayValue,"total KB",Math.round(it.reduce((a,b)=>a+(b.transferSize||0),0)/1024));it.sort((a,b)=>(b.transferSize||0)-(a.transferSize||0)).slice(0,15).forEach(i=>console.log("  ",Math.round((i.transferSize||0)/1024)+"KB",i.resourceType,i.url.slice(0,130)))' "$PWD/capturas/lh-$n.json" "$u"
done | tee capturas/imgs.txt
for u in "https://static.kinguin.net/cdn-cgi/image/w=300,q=80,format=auto/media/images/products/_esethomesecessential2.jpg" "https://static.kinguin.net/media/images/products/_esethomesecessential2.jpg" "https://images.weserv.nl/?url=static.kinguin.net/media/images/products/_esethomesecessential2.jpg&w=300&output=webp"; do
  echo "$(curl -s -o /dev/null -w '%{http_code} %{size_download} %{content_type}' "$u") $u"; done | tee -a capturas/imgs.txt
