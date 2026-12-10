# Pillao Juegos: notas para Claude

Pol habla en español de España. Quiere pasos claros y concretos; no inventes menús ni pasos. Aquí no se paga nada: busca siempre la opción gratis.

## Bitácora (para que todos los chats sepan qué hace cada uno)
Al empezar, lee `BITACORA.md`. Al acabar algo (o al dejarlo a medias), apunta arriba del todo una entrada corta: fecha, de qué se encarga
tu chat, qué has hecho, qué queda pendiente y qué espera el OK de Pol. Súbela con lo demás.

## Regla de oro: todo en todos los países
Cuando entra algo nuevo (una tienda, una VPN, un antivirus, una sección, una página), se revisa si se puede poner en TODOS los países que tenemos
(España, /de/ /fr/ /pt/ /it/ /be/ /nl/ /uk/ /us/ /latam/ y /mx/ /ar/ /br/ /cl/ /co/ /pe/ /ve/ /py/). Si se puede, se pone en todos, con:
- su página en cada país (scripts/paginas.mjs, bucle de REGIONES), con canonical propio;
- textos traducidos en `idiomas.js` (EN, PT, DE, FR, IT, NL; el español de América y el portugués de Portugal salen solos), también los que pinta el JavaScript;
- hreflang entre países y entrada en el sitemap;
- en la portada de cada país, enlaces a la versión de ese país (no a la de España).
Hay que comprobarlo construyendo la web (`node --max-old-space-size=12288 scripts/paginas.mjs`, con `*_FICHAS` bajos para ir rápido) y mirando /de/, /us/, /mx/….

## Cloudflare: cuidado con las solicitudes del Worker (lo paga Pol)
Todo lo que se sirva desde pillaojuegos.com pasa por el Worker y cuenta como solicitud (plan limitado). Antes de servir algo nuevo desde la web
(fotos, archivos, una API), piensa cuántas solicitudes va a generar. Las fotos NUNCA por el Worker: van a img.pillaojuegos.com (R2 público,
almacenamiento «pillao-fotos», con caché de Cloudflare). Para revisar, construir la web en local (`scripts/paginas.mjs`), no lanzar peticiones a la web real.
Después de un cambio así, mira en Cloudflare (o pregunta a Pol) que las solicitudes no se disparen.

## Añadir una VPN (o booster de juegos) al comparador

Cuando Pol consiga una VPN nueva (Admitad, CJ, Daisycon…), se hace TODO esto, igual que con las demás:

1. **Datos** en `data/vpn.json` (bloque nuevo dentro de `vpns`, con 2 espacios de sangría):
   - `id`, `nombre`, `ini` (2 letras), `colores` [claro, oscuro], `web`, `usos` (jugar / series / bloqueos / disp).
   - `planes`: todos los que vende, en dólares (meses y precio total; `anual: true` si es «1 año + meses gratis»; `confirmar: true` si el precio no está claro).
   - `datos` de cada fila (disp, servidores, juegos, streaming, bloqueos, wireguard, killswitch, prueba, devolucion); `v: null` = no lo dice.
   - `pros` (4-5) y `contra` (1).
   - Enlace de afiliado: `afiliado` con el enlace que manda la red (Admitad: el `…/g/…` del correo; CJ: el «Evergreen Link»), y si es de Admitad también `admitad` con el nombre del programa.
   - Precios: de la web oficial o de una fuente que los lea de su página de pago, con la fecha.
   - `precios_url`: la página de precios oficial. El workflow «Revisar precios de VPN» la abre cada lunes, comprueba los precios y avisa por email si cambian.
2. **Banner animado hecho a mano** en `banners.js` → objeto `HECHOS`, con la clave igual que el `id`. Mismo estilo que los demás: `abre()` + `fondo()` con su color oscuro, un dibujo SVG propio animado con las clases `vb-*` (solo transform y opacidad) y `textos(nombre, frase corta)`. El dibujo, a la derecha (x ≥ 300) y por encima de y = 110 para no tapar el nombre.
3. **Comprobar** que se ve bien: página /vpn/ (tarjeta, tabla, filtro de su uso) y el banner, en ordenador y en móvil. Enseñar capturas a Pol.
4. Las páginas /vpn/ de todos los países, la pestaña VPN de cada portada, el apartado VPN de Software, el hreflang, el sitemap y el SEO salen solos de `data/vpn.json` al publicar. Lo que hay que añadir a mano: la traducción de sus textos nuevos (pros, contra, datos, frase del banner) en `idiomas.js`, en los 6 idiomas.
5. Rama + PR. Fusionar a main solo si Pol lo dice.

## Afiliados directos (VPN, antivirus de marca…)
Los que mandan a pagar a la web de la marca (no las tiendas de licencias) llevan `precios_url` y entran en la revisión semanal automática (scripts/revisar_vpn.mjs). Si algún día hay un antivirus directo, se añade igual.

## Publicar vídeos en TikTok
Buffer (plan gratis, canal pillao_juegos, 8:30 / 12:30 / 20:30, máximo 10 programados a la vez). Ver la hoja «buffer-tiktok-pillao-para-otro-claude».
