#!/bin/bash
# Mide la RAM durante una actualización: «medir_ram.sh empezar» (en segundo plano) y «medir_ram.sh resumen» al final.
# Cada 5 s apunta la memoria usada (MB) y el programa que más gasta, para saber qué servidor hace falta.
LOG=/tmp/ram.log
if [ "$1" = "empezar" ]; then
  nohup bash -c 'while true; do u=$(free -m | awk "/Mem:/{print \$3}"); p=$(ps -eo rss=,args= --sort=-rss | head -1 | awk "{printf \"%d %s %s\", \$1/1024, \$2, \$3}"); echo "$(date +%H:%M:%S) $u $p"; sleep 5; done' > "$LOG" 2>&1 &
  exit 0
fi
[ -s "$LOG" ] || { echo "Sin medidas"; exit 0; }
echo "PICO DE MEMORIA USADA EN TOTAL: $(sort -k2 -n "$LOG" | tail -1 | awk '{print $2" MB a las "$1}')"
echo "Pico de cada programa:"
awk '{k=$4" "$5; if ($3>m[k]) m[k]=$3} END {for (k in m) printf "%6d MB  %s\n", m[k], k}' "$LOG" | sort -rn | head -12
