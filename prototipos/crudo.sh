#!/bin/bash
# HTML tal cual (sin JavaScript) de varias páginas, como lo ve un robot de IA
mkdir -p capturas/crudo
for u in / /chollos/ /de/ /latam/ /us/ /de/chollos/; do n=$(echo "$u" | tr / _); n=${n:-_}
  for ua in "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36"; do
    k=$([[ $ua == *GPTBot* ]] && echo bot || echo nav)
    curl -s -A "$ua" -D capturas/crudo/$k$n.h "https://pillaojuegos.com$u" -o capturas/crudo/$k$n.html
    w=$(python3 -c "import re,sys;t=open(sys.argv[1],errors='ignore').read();t=re.sub(r'<(script|style)[^>]*>.*?</\1>','',t,flags=re.S);t=re.sub(r'<[^>]+>',' ',t);print(len(t.split()))" capturas/crudo/$k$n.html)
    echo "$k $u palabras=$w bytes=$(wc -c < capturas/crudo/$k$n.html) $(grep -i '^content-type\|^cf-cache\|^x-' capturas/crudo/$k$n.h | tr -d '\r' | tr '\n' ' ')"
  done
done | tee capturas/crudo.txt
