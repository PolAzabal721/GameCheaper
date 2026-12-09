#!/bin/bash
# Sube a R2 lo que ha preparado «cf_subir.mjs preparar» (carpeta _r2) por la vía de almacenamiento (S3), que no tiene el límite
# de peticiones de la API de Cloudflare. Solo se suben los paquetes nuevos (su nombre es su contenido); al final entra el manifiesto
# nuevo de golpe, se guarda el anterior y se borran los paquetes que ya no usa ninguno de los dos.
# Necesita CLOUDFLARE_API_TOKEN (token de cuenta con permiso de R2) y CLOUDFLARE_ACCOUNT_ID.
set -eo pipefail
command -v aws >/dev/null || pip install -q awscli
echo "Espacios sobrantes en el token: $(( ${#CLOUDFLARE_API_TOKEN} - $(printf %s "$CLOUDFLARE_API_TOKEN" | tr -d "[:space:]" | wc -c) ))"
ID=$(TK=$(printf %s "$CLOUDFLARE_API_TOKEN" | tr -d "[:space:]"); curl -sS -H "Authorization: Bearer $TK" "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/tokens/verify" | jq -r .result.id)
[ -n "$ID" ] && [ "$ID" != "null" ] || { echo "No se pudo leer el id del token"; exit 1; }
export AWS_ACCESS_KEY_ID="$ID" AWS_SECRET_ACCESS_KEY="$(printf %s "$CLOUDFLARE_API_TOKEN" | tr -d "[:space:]" | sha256sum | cut -d' ' -f1)" AWS_DEFAULT_REGION=auto AWS_REQUEST_CHECKSUM_CALCULATION=when_required AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
E="--endpoint-url https://$CLOUDFLARE_ACCOUNT_ID.r2.cloudflarestorage.com"; B=pillao-web
antes=$(date +%s)
aws $E s3 sync _r2/p s3://$B/p --size-only --no-progress --only-show-errors
aws $E s3 sync _r2/f s3://$B/f --size-only --no-progress --only-show-errors
aws $E s3 sync _r2/i s3://$B/i --size-only --no-progress --only-show-errors
aws $E s3 sync _r2/g s3://$B/g --size-only --no-progress --only-show-errors
# Fotos comprimidas (scripts/fotos.mjs): solo se suben las nuevas; nunca se borran (la limpieza solo mira p/, f/, i/ y g/)
# Fotos comprimidas: al almacenamiento público «pillao-fotos» (img.pillaojuegos.com, caché de Cloudflare; NO pasan por el Worker)
[ -d .fotos/img ] && aws $E s3 sync .fotos/img s3://pillao-fotos --size-only --no-progress --only-show-errors --content-type image/webp --cache-control "public, max-age=31536000, immutable"
echo "Subido en $(( $(date +%s) - antes )) s"
rm -f manifest-prev.json; aws $E s3 cp s3://$B/manifest.json manifest-prev.json --only-show-errors 2>/dev/null || true
[ -s manifest-prev.json ] && aws $E s3 cp manifest-prev.json s3://$B/manifest-prev.json --content-type application/json --only-show-errors
aws $E s3 cp _r2/manifest.json s3://$B/manifest.json --content-type application/json --only-show-errors
echo "Versión nueva en línea: $(jq -r .v _r2/manifest.json)"
aws $E s3api list-objects-v2 --bucket $B --query 'Contents[].Key' --output text | tr '\t' '\n' > lista.txt
rm -f borrar-*.json; node scripts/cf_subir.mjs limpiar _r2/manifest.json manifest-prev.json lista.txt
for f in borrar-*.json; do [ -e "$f" ] && aws $E s3api delete-objects --bucket $B --delete "file://$f" >/dev/null; done
echo "Limpieza hecha"
