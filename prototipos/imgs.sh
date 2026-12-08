#!/bin/bash
npm i --no-save lighthouse@12.6.1 playwright >/dev/null 2>&1 && npx playwright install --with-deps chromium >/dev/null 2>&1
export CHROME_PATH=$(node -e 'console.log(require("playwright").chromium.executablePath())')
for u in https://pillaojuegos.com/vpn/ https://pillaojuegos.com/ https://pillaojuegos.com/chollos/; do
npx lighthouse "$u" --only-categories=accessibility,best-practices --quiet --chrome-flags="--headless=new --no-sandbox" --output=json --output-path=/tmp/lh.json >/dev/null 2>&1
node -e 'const j=require("/tmp/lh.json");console.log(process.argv[1]);for(const [k,a] of Object.entries(j.audits)){if(a.score!==null&&a.score<1&&a.scoreDisplayMode!=="informative"&&a.scoreDisplayMode!=="notApplicable"){console.log("  ",k,a.title);(a.details?.items||[]).slice(0,4).forEach(i=>console.log("     ",(i.node?.snippet||i.url||JSON.stringify(i)).slice(0,160)))}}' "$u"; done | tee capturas/vivo.txt
