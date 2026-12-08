#!/bin/bash
npm i --no-save lighthouse@12.6.1 playwright >/dev/null 2>&1 && npx playwright install --with-deps chromium >/dev/null 2>&1
export CHROME_PATH=$(node -e 'console.log(require("playwright").chromium.executablePath())')
sub=$(curl -s https://pillaojuegos.com/chollos/ | grep -o 'href="\.\./[a-z0-9-]*/"' | head -3 | sed 's#href="\.\./##; s#"##' | tr '\n' ' ')
echo "subpaginas: $sub"
for p in vpn/ antivirus/ $sub tiendas/; do u=https://pillaojuegos.com/$p
  npx lighthouse "$u" --quiet --chrome-flags="--headless=new --no-sandbox" --output=json --output-path=/tmp/lh.json >/dev/null 2>&1
  node -e 'const j=require("/tmp/lh.json");const a=j.audits;if(!a["network-requests"]){console.log(process.argv[1],"error");process.exit()}const it=a["network-requests"].details.items;console.log(process.argv[1],"perf",Math.round(j.categories.performance.score*100),"LCP",a["largest-contentful-paint"].displayValue,"TBT",a["total-blocking-time"].displayValue,"CLS",a["cumulative-layout-shift"].displayValue,"KB",Math.round(it.reduce((s,i)=>s+(i.transferSize||0),0)/1024),"peticiones",it.length);it.sort((x,y)=>(y.transferSize||0)-(x.transferSize||0)).slice(0,8).forEach(i=>console.log("  ",Math.round((i.transferSize||0)/1024)+"KB",i.resourceType,i.url.slice(0,110)));const e=a["largest-contentful-paint-element"]?.details?.items?.[0]?.items?.[0]?.node;if(e)console.log("   LCP:",e.snippet.slice(0,140))' "$u"
done | tee capturas/vivo.txt
