---
name: "seo-geo-pillao"
description: "Úsala para revisar o mejorar el SEO de Pillao y su visibilidad en buscadores con IA (ChatGPT, Perplexity, Claude, Gemini): auditorías, robots.txt, bots en Cloudflare, schema y contenido."
---

# SEO y GEO de Pillao

GEO es lo mismo que el SEO pero para los buscadores con IA: que ChatGPT, Perplexity, Claude o los resúmenes de Google puedan leer la web y citarla.

## Herramientas (libres, se ejecutan en GitHub)
En el entorno de trabajo pip y npm están bloqueados, así que la auditoría va en el repo PolAzabal721/GameCheaper con el flujo `.github/workflows/seo-geo.yml` («Auditoría SEO y GEO»). Solo lee la web; no cambia nada.
- **geo-optimizer-skill** (Auriti Labs, `https://github.com/Auriti-Labs/geo-optimizer-skill`): `geo audit`, `geo access` y `geo fix` (este último solo propone).
- **seo-geo-optimizer** (alinaqi, `https://github.com/alinaqi/seo-geo-optimizer`): matriz de acceso por bot y página, y plan priorizado en `report.md`.

Lanzar: `echo '{"ref":"main","inputs":{"url":"https://pillaojuegos.com"}}' | gh api --method POST repos/PolAzabal721/GameCheaper/actions/workflows/seo-geo.yml/dispatches --input -`
Los informes quedan en la rama `seo-informes` (`informes/geo-audit.txt`, `informes/sgo/report.md`). Para interpretarlos, clona aquí los dos repos y lee sus `SKILL.md`, y en el de alinaqi `references/strategies.md`.

## Reglas de Pillao
- El SEO no se cambia sin permiso de Pol: lo que sea visible o cambie textos, títulos o schema va primero como propuesta, con capturas.
- Cloudflare no debe bloquear a los buscadores ni a los buscadores con IA. Se revisa con el flujo `cloudflare-dominio.yml` (acción `ver`) y se corrige con la acción `bots`. Los cambios de Cloudflare pueden tardar unos minutos en verse por la caché.
- Después de cualquier cambio de robots.txt, Cloudflare o schema, vuelve a lanzar la auditoría y compruébalo en vivo antes de decir que está hecho.
- Las sugerencias de autores, fechas o textos «answer-first» se proponen a Pol; nunca se inventan autores ni datos.

## Lo que necesitaría cuentas de Pol
- **Search Console** (Google): no hay conector directo. Se puede leer por la API de Google con una cuenta de servicio que Pol cree y añada como usuario en Search Console, guardando la clave como secreto de GitHub (nunca en el chat).
- **DataForSEO**: es de pago (por uso). Solo con cuenta de Pol y su clave en un secreto de GitHub.
