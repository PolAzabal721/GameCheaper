#!/bin/bash
A="https://api.cloudflare.com/client/v4"; TK=$(printf %s "$TK" | tr -d "[:space:]")
H=(-H "Authorization: Bearer $TK" -H "Content-Type: application/json")
Z=$(curl -sS "${H[@]}" "$A/zones?name=pillaojuegos.com" | jq -r '.result[0].id')
E="$A/zones/$Z/rulesets/phases/http_request_firewall_custom/entrypoint"
actual=$(curl -sS "${H[@]}" "$E"); echo "Reglas antes: $(echo "$actual" | jq -c '[.result.rules[]? | {description, action}]')"
EXP='(lower(http.user_agent) contains "ahrefs") or (lower(http.user_agent) contains "semrush") or (lower(http.user_agent) contains "siteauditbot") or (lower(http.user_agent) contains "mj12bot") or (lower(http.user_agent) contains "dotbot") or (lower(http.user_agent) contains "blexbot") or (lower(http.user_agent) contains "dataforseobot") or (lower(http.user_agent) contains "serpstatbot") or (lower(http.user_agent) contains "barkrowler") or (lower(http.user_agent) contains "megaindex") or (lower(http.user_agent) contains "seokicks") or (lower(http.user_agent) contains "linkpadbot") or (lower(http.user_agent) contains "screaming frog")'
cuerpo=$(echo "$actual" | jq -c --arg e "$EXP" '{rules: ([.result.rules[]? | select(.description != "Pillao: bloquear rastreadores de herramientas SEO") | {action, expression, description, enabled} + (if .action_parameters then {action_parameters} else {} end)] + [{action: "block", expression: $e, description: "Pillao: bloquear rastreadores de herramientas SEO", enabled: true}])}')
r=$(curl -sS -X PUT "${H[@]}" "$E" --data "$cuerpo"); echo "Guardar: $(echo "$r" | jq -c '{success, errors: [.errors[]?.message]}')"
echo "Reglas después: $(curl -sS "${H[@]}" "$E" | jq -c '[.result.rules[]? | {description, action, enabled}]')"
sleep 20
for ua in "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)" "Mozilla/5.0 (compatible; SemrushBot/7~bl; +http://www.semrush.com/bot.html)" "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"; do
  echo "$(curl -s -o /dev/null -w '%{http_code}' -A "$ua" https://pillaojuegos.com/juego/grand-theft-auto-vi/) ← ${ua:0:60}"; done
