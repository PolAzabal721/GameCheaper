# Bitácora de Pillao Juegos

Cada chat de Claude que trabaje en el proyecto apunta aquí lo que ha hecho, lo que ha dejado a medias y lo que espera el OK de Pol.
Así el siguiente chat sabe por dónde va todo sin preguntar. Lo más nuevo arriba. Fechas en hora de España.

## 12-dic, 00:20 — chat de afiliados (Claude): claves debajo de las cuentas (OK de Pol)
- En cada cuenta, debajo, las 5 claves más baratas del mismo juego (scripts/cuentas.mjs → campo «k»: tienda, precio, enlace), con etiqueta azul CLAVE, «Código para activar en tu cuenta» y «+X € que la cuenta»; a la vista la primera y el resto con «Ver más claves». Ordenador: separador «CON CLAVE · el juego va a tu cuenta de siempre»; móvil: título «Con clave» centrado con línea a los dos lados (opción 1 que eligió Pol). Hasta que «Actualizar precios» rehaga data/cuentas-*.json sale el recuadro antiguo «Clave desde».
- Modo Cuentas: se ocultan los filtros de formato, estado y tipo y el desplegable del móvil; solo quedan las plataformas.

## 12-dic, 00:05 — chat de afiliados (Claude): panel sin robots de EE. UU. (petición de Pol)
- buscador/contador.js (/panel): SOLO el 25 y el 26-nov-2026, por cada clic desde EE. UU. se cuentan 2 visitas de EE. UU.; el resto se quita del total del día y de «visitas por país». Los demás días NO se toca nada (los picos del 21, 25 y 26-nov eran robots: 1.703 visitas de EE. UU. y 1 clic el 26-nov).

## 11-dic, 23:50 — chat de afiliados (Claude): PIE NUEVO (OK de Pol)
- Pie de todas las páginas y países (index.html + pieDe/mapa en paginas.mjs): sin el bloque «Pillao — Comparamos…»; 7 enlaces por columna y «Ver más» blanco debajo de cada una (checkbox + CSS, sin JS; lo escondido está en el HTML para Google). Telegram y TikTok pequeños al final de los enlaces legales.
- Juegos baratos → Ver más: páginas «Juegos de X por menos de 10/20/30 €» (£ en /uk/, $ en /us/, no en Latinoamérica). Tarjetas: + Crunchyroll (página nueva tarjetas-regalo-crunchyroll, en TJ_PAG e idiomas TJ_MARCA). Pillao: Tiendas que comparamos (en subpáginas va a /#tiendas y abre la lista), …, Quiénes somos; RSS en Ver más.
- Para añadir más enlaces al pie: basta con meterlos en su lista de mapa(); a partir del 8.º van tras «Ver más».

## 11-dic, 23:20 — chat de afiliados (Claude): SUSCRIPCIONES unificadas (OK de Pol)
- scripts/unificar.mjs → unificarSuscripciones (lo llama guardarPartes en completar.mjs para TODOS los países): una ficha por servicio + plan + duración (Spotify, TIDAL, Crunchyroll, Deezer, Canva, Duolingo, CapCut, Grammarly, YouTube Premium, Apple Music, Microsoft 365, Game Pass, PS Plus, Switch Online, EA Play, Ubisoft+), cada tienda una vez (la más barata), tipo «tarjeta» (Tarjetas regalo → Suscripciones) y nombre en el idioma del país («– 12 meses / Monate / mois / mesi / maanden / months»). No se juntan: las de otro país, pruebas, «solo cuentas nuevas», bundles.
- Mr Key Shop: las suscripciones que solo tiene la tienda alemana (TIDAL) entran en el catálogo en euros (mrkeyshop_feed.py).
- **Pasos a seguir siempre con suscripciones/licencias nuevas:** sin repetidas, todas en Suscripciones, nombre traducido por país, que valgan en el país, y SEO + indexación (fichas, sitemap, hreflang salen solos de los datos al publicar; comprobar).

## 11-dic, 22:45 — chat de afiliados (Claude): CUENTAS subidas (OK de Pol)
- **Botón «Todo | Cuentas»** al lado de «N resultados · N ofertas» en la portada de todos los países (nunca baja de línea; si no cabe el texto, solo dibujos llave/persona). «Todo» = lo de siempre SIN cuentas; «Cuentas» = solo cuentas.
- **Datos:** k4g_awin.py, kinguin_feed.py, g2a_feed.py y driffle_daisycon.py guardan aparte las cuentas personales (feeds/*-cuentas*.json; filtro en scripts/cuentas_comun.py: fuera compartidas, offline, primaria/secundaria, family, alquiler, con nivel/skins/rango, «Access» de PS…). scripts/cuentas.mjs las une con el catálogo y deja data/cuentas-eur/gbp/usd.json (las 3.000 más populares, solo si la cuenta sale más barata que la clave). Lo lanza «Actualizar precios» al final.
- Primera prueba real: EUR 25.126 juegos con cuenta (K4G, Kinguin, G2A, Driffle); GBP y USD solo K4G.
- **Pendiente:** filtrar vendedores de G2A con malas reseñas (el feed no dice el vendedor; hace falta la API de G2A). Mirar GamsGo (¿afiliados?).

## 11-dic, 18:45 — chat de afiliados (Claude)
- **Prototipo «Cuentas»** (NO subido, espera el OK de Pol): interruptor «Claves y tarjetas | Cuentas» encima de los resultados (por defecto se ve todo); en modo Cuentas, aviso de qué es una cuenta, etiqueta verde CUENTA en juego y oferta y, debajo, «Clave desde X €». Solo cuentas personales con acceso completo (nunca compartidas/offline/primarias/secundarias). Tiendas: K4G, Kinguin, G2A, Gamivo (Instant Gaming no vende cuentas). El script del prototipo no está en el repo.
- **Daisycon:** falta que Pol añada el secreto DAISYCON_TX_URL y lance el flujo del buscador.
- Skills de diseño web apuntadas abajo (norma: usarlas todas siempre).

## 11-dic, 18:30 — chat de afiliados (Claude)
- **Panel: ventas por tienda, lo más vendido y ventas por país** (OK de Pol, subido). Tiendas: cada tarjeta enseña Clics · Ventas · Ganado; al pulsarla se abre la lista de lo vendido (fecha, producto, tipo, país, ganado, estado). Arriba, «Lo más vendido» (juegos y tarjetas / juegos / tarjetas / tiendas) y «Resumen de ventas». Países y páginas: «Ventas por país» (visitas, ventas, ganado, € por venta, ventas por 100 visitas).
- **De dónde sale el dato:** buscador/ganancias.js saca producto y país de cada red cuando lo da (función info) y lee nuestra marca **pj_<id juego>_<país de la página>**, que ahora se añade al enlace de afiliado al pulsar (pjMarca en index.html y en las páginas de scripts/paginas.mjs): Admitad «subid», Awin «clickref», CJ «sid», Impact «subId1», Tradedoubler «epi», eBay «customid». Las ventas antiguas solo tienen producto/país si la red lo daba; las nuevas, todas. Daisycon (exportación por días) no trae producto ni país.
- **Pendiente:** comprobar con las primeras ventas nuevas que las redes devuelven la marca; Rakuten sigue con HTTP 400.

## 11-dic, 18:00 — chat de afiliados (Claude)
- **Sin anuncios publicado y comprobado en vivo** (/sin-anuncios/, /de/, /us/, pestaña en la portada a 1920 px con las 6 pestañas).
- **Ganancias de Daisycon arregladas** (buscador/ganancias.js, desplegado): el secreto DAISYCON_EXPORT_URL es una exportación de estadísticas por día (transaction_open_amount / transaction_approved_amount), no de transacciones; ahora se lee bien (salen 2,89 € pendientes del 11-dic). Sin desglose por tienda: cuenta como «daisycon» → Daisycon en el panel (RED_DE). Si se quiere por tienda, hace falta la exportación de transacciones o la API OAuth (ruta /publisher/{id}/transactions ya corregida).
- **Rakuten** da HTTP 400 en el panel: pendiente de revisar.
- **K4G:** no suben comisión ahora (margen); ofrecen código exclusivo del 15 % en cuentas de juego, pidiendo nombre. Ojo: no enseñamos cuentas de K4G en la web. Respuesta propuesta a Pol: cupón, banners, campañas, revisar comisión en marzo o a 50 pedidos/mes.
- **Ideas de Pol apuntadas:** TikTok de Bloques con un vídeo por semana con estética distinta; saber qué juegos compra la gente y de qué país.

## 11-dic, tarde — chat de afiliados y Salón 3D (Claude)
- **AdGuard (Admitad):** Pol ya ha pasado el enlace de afiliado: `https://dhwnh.com/g/xc497owldvd007a92f8da9584d7a68/`. Siguiente paso: AdGuard VPN en el comparador de VPN (en todos los países, con su SEO e indexación) y el bloqueador en Software; enseñar capturas a Pol antes de subir. Sustituye al «espera captura» de la entrada de mediodía.
- **K4G (Awin):** datos vistos en Awin (anunciante 131686): cookie 30 días, validación automática 21 días, feed de 1,36 M productos (10 feeds), «Nivel de exposición 2» (el anunciante va justo de crédito: riesgo de cobro). 9 pedidos del 5 al 11-dic. Correo final entregado a Pol (inglés + traducción): 6 % ya, 7 % a 50 pedidos/mes y 8 % a 100, cupón exclusivo, campañas de temporada, banners. Mercados: todos por igual, sin poner España delante; prioritarios Reino Unido, Italia, Alemania y Estados Unidos (Awin UK compra mucho). Correo completo reenviado a Pol para que lo revise. **Espera** que Pol lo envíe y lo que contesten.
- **Códigos de descuento en Admitad:** rellenadas las solicitudes de Kinguin WW y Gamivo WW (espacio Pillao, 16 regiones: todas las nuestras; Venezuela no existe en Admitad), 15 % con código PILLAO (sus códigos públicos: Kinguin hasta 10 % en seleccionados, Gamivo 7 %; pedimos mínimo 12 %). **Enviadas** el 11-dic 16:44 (solicitudes 16539 Gamivo y 16540 Kinguin), pendientes de respuesta.
- **Bloqueador AdGuard:** **HECHO y subido con OK de Pol (11-dic tarde).** Página /sin-anuncios/ en todos los países (scripts/sinanuncios.mjs + data/adguard.json, precios en dólares de adguard.com/license.html: Personal 3 disp. $29,88/año o $79,99 para siempre; Familia 9 disp. $65,88/año o $169,99), con SEO (títulos y descripciones por país, FAQPage, hreflang, sitemap, llms.txt, ai/service.json, pie «Pillao»), textos en idiomas.js (6 idiomas). Portada: pestaña «🚫 Sin anuncios» junto a Antivirus y VPN; si la tira no cabe en una fila (móvil, ventana estrecha), Antivirus, VPN y Sin anuncios se juntan en «🛡️ Protección» con 3 botones debajo (index.html, función ajustar). Banner animado propio en banners.js (tipo «anuncios»). AdGuard VPN añadida a data/vpn.json ($11,99/mes, $47,88/año, $71,76/2 años; 10 disp.). Enlaces: afiliado de Admitad con ?ulp= a la página de precios (adguard.com y adguard-vpn.com). Pendiente: comprobar en vivo tras publicar. El v1 no le gustó. **Espera** OK de Pol; luego los pasos completos (todos los países, traducción, moneda, SEO, sitemap, indexación) y AdGuard VPN en /vpn/.
- **Mr Key Shop (Awin):** ofrecen TIDAL 12 meses con código TIDAL15 (15 % extra, hasta 10-ene-2027). Regla de Pol: entran TODAS las licencias y suscripciones (como las tarjetas regalo), menos casinos/apuestas. Nuestro código no descarta TIDAL (scripts/mrkeyshop_feed.py coge todo); no sale porque no viene en el feed de Awin que bajamos → **pendiente** revisar qué categorías tiene el feed y meter streaming/suscripciones, con el código TIDAL15.
- **Malphilian (Instagram):** respuesta traducida y redactada; la manda Pol.
- **Tradedoubler (correo en portugués de Julimar Palacios):** es un correo masivo pidiendo un «media kit» para 2027 (formatos, newsletter, audiencia, precios de patrocinios). No afecta a los programas aprobados: se puede ignorar.
- **Regla de Pol:** esta bitácora se va actualizando con lo que se hace y, si algo queda obsoleto, se corrige o se quita (no solo se añade). Al listar países, todos por igual, sin poner España primero.
- **Salón 3D (Nexora, rama subir-video):** programa automático (COLMAP + detección + Blender) con modelos de calidad, Poly Haven, Infinigen y fichas de revisión; cambios recientes en el PC aún sin commit. Se lleva en su repo, no aquí.

## 11-dic, mediodía — chat de promoción y web (Claude)
- **Pie con el mapa de la web publicado** en todas las páginas de todos los países (portada y páginas sueltas; publicaciones de las 01:58 y las 02:25, las dos bien).
- **Cupones arreglados** (`scripts/cupones_admitad.mjs`, commit e7a2397): los que solo valen en algunos productos («selected products from landing page», VICE12 de Gamivo solo para GTA VI, los de Mr Key Shop sobre precios ya rebajados) y los de importe fijo con pedido mínimo (Miravia, «7 € menos en pedidos de más de 59 €») ya no calculan un precio con cupón en todos los productos de la tienda: salen con su código y «En productos seleccionados» o «X € de descuento en pedidos de más de Y €». Lanzado el workflow de cupones a mano. Ojo: Admitad dice que Xmas3 de Kinguin es un 3 %, aunque el correo diga 10 %.
- **AdGuard Many GEOs (Admitad) aprobado.** Idea: AdGuard VPN en el comparador de VPN (los 5 pasos de CLAUDE.md, con capturas para Pol) y el bloqueador de anuncios en Software. Enlace ya recibido (ver entrada de la tarde).
- **K4G (Awin) pide opiniones**: hoy 5 % en claves, DLC y tarjetas y 13 % en cuentas (no enseñamos cuentas). Preparada la respuesta en inglés para que la mande Pol: cupón exclusivo para Pillao, más comisión en claves, catálogo actualizado varias veces al día y avisos de rebajas. Versión final y mercados: ver entrada de la tarde.
- Outreach a youtubers: 14 canales con correos encontrados (TopGamingTotal, Zona Tycoon, Arlan360, VictorDevelops, eneplay, GaboDeals) y mensajes personalizados; los manda Pol (3-4 al día).
- Pendiente: seguir pidiendo indexación en Search Console (~10 al día), Product Hunt cuando Pol diga, recordatorios de Reddit el 13 y el 16-dic, mirar Lighthouse del móvil.

## 11-dic, madrugada — chat de promoción y web (Claude)
- **Pie nuevo con el mapa de la web** (OK de Pol): columnas de juegos baratos, tarjetas regalo, sagas, guías, chollos por tienda y Pillao, más Telegram y TikTok. En la portada de todos los países (commit dbd96ba, publicado) y en todas las páginas sueltas (c8e5b7c, publicándose). Se rellena al final de `scripts/paginas.mjs` (solo enlaza páginas que existen en cada país; marcas `<!--PIE-MAPA-->`, `<!--PIE2-->`). Quitados los 3 desplegables de la portada (tarjetas, ranking, guías). Textos en `idiomas.js`.
- Search Console: pedida la indexación de tiendas-mas-baratas (ES y US), guía GTA VI, guía EA FC 27, tarjetas PlayStation y Steam. Seguir con ~10 al día.
- Directorios: AlternativeTo y SaaSHub hechos (gratis). Outreach: 14 canales de YouTube con correos y mensajes personalizados que envía Pol.
- Pendiente: Product Hunt (Pol lo dirá), recordatorios de Reddit el 13 y el 16-dic, mirar Lighthouse del móvil tras los cambios de rapidez. Para más adelante (Pol lo dirá): informe en Zenodo con datos de Pillao (cuentas vs claves) y artículos cortos de LinkedIn con enlace a fichas.

Formato de cada entrada: fecha · chat (de qué se encarga) · qué se hizo · pendiente / avisos.

## Cómo trabajamos (léelo antes de tocar nada)

**Todo en todos los países, y completo.** Cuando se añade algo (una tienda, una VPN, un antivirus, una sección, una página, una función,
una imagen…), no basta con España: se pone en TODOS los países que tenemos, si se puede:
España, /de/ /fr/ /pt/ /it/ /be/ /nl/ /uk/ /us/ /latam/ y /mx/ /ar/ /br/ /cl/ /co/ /pe/ /ve/ /py/. Y en cada uno, con todas sus cosas:
- **Su página propia** en cada país (scripts/paginas.mjs, bucle de REGIONES), con su canonical.
- **Traducida** en idiomas.js (EN, PT, DE, FR, IT, NL; el español de América y el portugués de Portugal salen solos), también lo que pinta el JavaScript.
- **Su moneda** (euros, libras, dólares, la de cada país de Latinoamérica) y enlaces a la tienda en el idioma/país correcto.
- **SEO completo:** título y descripción propios, datos estructurados (JSON-LD), imagen para compartir (og:image), hreflang entre países
  y entrada en el sitemap.
- **Enlaces de cada país a su versión** (la portada de /de/ enlaza a /de/…, no a la de España).
- **Afiliado** en todos los enlaces donde lo tengamos.

**Cada afiliado nuevo = una tienda más que comparamos, en cada país, completa y automática.** Cuando Pol consigue un afiliado
(Admitad, CJ, Daisycon, Awin, Tradedoubler, eBay…), se hace TODO esto. Ejemplos completos para copiar: DreamGame (dic. 2026) y Driffle
(`grep -rln dreamgame .` enseña todos los sitios que se tocan).

*A. Conseguir los datos (automático cada vez que se actualizan los precios)*
1. **Feed del catálogo:** Pol pone la dirección del feed como secreto en GitHub (si es Admitad, la clave ya está). Nunca escribir claves en el código.
2. **Script que lo lee** (scripts/<tienda>_feed.py o .mjs): título limpio, precio, moneda, plataforma, región/condición de activación
   («Clave X · Europa», «Solo …»), foto, tipo (juego, DLC, tarjeta regalo, software) y enlace YA con nuestro código de afiliado.
3. **Descarga en el flujo** .github/workflows/actualizar-precios.yml: paso que baja el feed (con caché si la red limita las descargas al día)
   y llama al script. Si el catálogo es muy grande, flujo propio (como .github/workflows/driffle.yml) y se recoge por caché.
4. **Respaldo:** scripts/respaldo_feeds.py ya guarda el último feed bueno de cualquier tienda (si un día falla, se usa el anterior).
5. **Meterlo en los precios de España:** scripts/actualizar.mjs (tienda(id, nombre, tipo) y sus ofertas en cada juego).

*B. Todos los países*
6. **Comprobar en qué países valen sus claves** (región de la clave, ficha de la tienda) y no enseñar lo que no se puede activar allí
   (ej.: DreamGame no entra en EE. UU. porque sus claves no se activan allí).
7. **Copiarla a cada país donde vale:** scripts/alemania.mjs, francia.mjs, europa.mjs (PT, IT, BE, NL, UK), eeuu.mjs y latam.mjs, con
   el precio convertido a la moneda del país y el enlace a la web de la tienda en el idioma/país correcto (/de/, /fr/…), sin perder el afiliado.

*C. En la web*
8. **Afiliado en todos los enlaces:** sus ofertas, y el enlace «buscar en su web» (config/tiendas.json). Si IsThereAnyDeal también trae esa
   tienda (sin comisión), quitar la de ITAD cuando esté la nuestra (DIRECTAS en scripts/completar.mjs).
9. **Logo:** logos/<dominio>.png (pequeño) y config/logos.json.
10. **Ficha de la tienda:** qué es, ventajas, pegas y nota de Trustpilot en TIENDAS_INFO, y en AFILIADAS (index.html); AFIL en
    cloudflare/src/motor.js y nucleo.js (el Worker).
11. **Su página «Juegos baratos en <tienda>»** en cada país, con su banner: AFILIADAS_PAG y ORDEN_AF en scripts/paginas.mjs
    (SEO, sitemap y hreflang salen solos).
12. **Traducciones** de todos sus textos nuevos (ficha de la tienda, página de chollos, banner) en idiomas.js, en los 6 idiomas.

*D. Seguimiento*
13. **Ganancias en el panel:** su red en RED_DE (panel.html) y su nombre en TIENDA (buscador/ganancias.js) para que las ventas se apunten
    solas; si la red tiene API, conectarla (Daisycon: buscador/token.js).
14. **Cupones** de la tienda si los hay (scripts/cupones_admitad.mjs, TIENDA2).
15. **Vigilancia:** un juego testigo en scripts/salud.mjs (avisa si la tienda deja de traer precios). La auditoría diaria
    (scripts/auditoria.mjs) y Telegram (scripts/telegram.mjs) la cogen solas.

*E. Comprobar y avisar*
16. Construir en local y mirar la portada, una ficha con esa tienda y su página de chollos en /, /de/, /us/, /mx/…: precio y moneda bien,
    enlace con afiliado que abre la tienda en el idioma correcto, textos traducidos, logo.
17. Avisar a Pol de lo hecho y apuntarlo en esta bitácora.

**Rápida y ligera siempre, en móvil y en ordenador.** Cada cosa nueva (juego, tienda, sección, página, foto, banner, script) tiene que
mantener la web optimizada:
- **Fotos comprimidas siempre**, nunca la original de la tienda: van a WebP pequeño en img.pillaojuegos.com (scripts/fotos.mjs las hace
  solas en cada publicación: tiendas a 460 px, Steam vertical 360 px de alto y horizontal 460 px, tarjetas regalo dibujadas 800×800).
  Si una tienda nueva trae fotos de otra forma (otro servidor, códigos propios como los «s:» de Steam), enseñarle a fotos.mjs a comprimirlas.
  Las fotos nunca se sirven por el Worker. Siempre con width/height (o caja fija) para que la página no salte, y loading="lazy" fuera de la vista.
  Logos pequeños (PNG de pocos KB).
- **Código ligero:** JavaScript y CSS minificados (esbuild en la publicación; si se añade un archivo .js nuevo, que pase por el minificador
  y lleve huella «?v=» si se guarda mucho tiempo en caché). Nada de librerías pesadas para algo que se hace con pocas líneas.
- **Que no salte (CLS):** lo que llega tarde (fotos, precios, banners) con su hueco reservado. Nada que se repinte solo si no ha cambiado.
- **Pocas peticiones:** no añadir llamadas al Worker en cada visita; lo que no cambia, archivo fijo con caché.
- **Medirlo antes y después:** comprobación en vivo (.github/workflows/cloudflare-verificar.yml: nota de Google en móvil y ordenador, saltos
  y peso) y en local con Playwright en móvil (412×823) y ordenador. Referencia actual: móvil 92-94, ordenador 99, portada ~0,9 MB.
  Si la nota baja, se arregla o se quita el cambio (como pasó con el «defer», que bajó el móvil de 95 a 82).
- **Juegos nuevos:** salen solos en todos los países donde se venden, con su ficha, foto comprimida, título limpio (limpiarTitulo en
  scripts/completar.mjs), SEO (título, descripción, datos para Google con imagen) y entrada en el sitemap. Si un juego o tienda nueva
  trae títulos con basura nueva, añadirla a limpiarTitulo para que salga limpio en todos los países.

**Comprobarlo siempre antes de dar algo por hecho:** construir la web en local (`node --max-old-space-size=6000 scripts/paginas.mjs`,
con `*_FICHAS` bajos para ir rápido) y mirar /, /de/, /us/, /mx/… (que se vea, sin errores, traducido y con su moneda).

**Otras normas de Pol:**
- Todo gratis: si algo cuesta dinero, se busca la opción gratis.
- Cloudflare: cada cosa servida desde pillaojuegos.com gasta una solicitud del Worker. Fotos siempre por img.pillaojuegos.com.
  Revisar en local, no a base de peticiones a la web real.
- Cambios visuales: enseñarlos a Pol (capturas) y esperar su OK antes de publicarlos.
- Cambios de seguridad o de cuenta (Cloudflare, GitHub…): explicar qué cambia y esperar su OK.
- Rápido y con cabeza: la web tiene que ir fluida (nota alta en Google), sin errores, y con todos los enlaces de afiliado bien.
- Pasos claros y concretos, sin inventar menús ni pasos. Informar a Pol de lo que se va haciendo.
- Al acabar algo, apuntarlo en esta bitácora.


## Skills, plugins y conexiones que usamos (instálalas todas al empezar)

Si abres un Claude nuevo, que tenga todo esto. Si instalas algo nuevo, apúntalo aquí (nombre, para qué, de dónde sale y cómo se instala).

**Skills propias de Pillao** (en la cuenta de Pol y copiadas en `.claude/skills/` del proyecto: cualquier Claude Code que abra este
repositorio las tiene ya, sin hacer nada; en claude.ai salen como «anthropic-skills:<nombre>» si están en la cuenta):
| Skill | Para qué | Se apoya en (todo gratis) |
|---|---|---|
| ganchos-redes | Guiones, ganchos y textos de TikTok/Reels | github.com/Jakeschincariol/instagram-agent-skill (MIT) |
| marketing-pillao | SEO, SEO para IA, schema y textos de venta | github.com/coreyhaines31/marketingskills (MIT) |
| remotion-videos | Vídeos con Remotion (animaciones, subtítulos, render) | github.com/remotion-dev/skills y github.com/Remocn/remocn |
| videos-3d-web | Vídeos con 3D, física y luz (Three.js, Rapier) | three.js, react-three-fiber, react-three-rapier, postprocessing (MIT) |
Cada skill dice al principio qué repositorio clona (en /tmp, una vez por sesión) y qué leer de él.
Para tenerlas en otra cuenta de claude.ai: pedirle a Claude que las proponga como skills (herramienta de guardar skills) con el
contenido de cada `.claude/skills/<nombre>/SKILL.md`, y guardarlas desde la tarjeta que sale.

**Skills de diseño web (norma: usarlas TODAS siempre que se diseñe algo de la web).** Se clonan en /tmp y se copian a ~/.claude/skills:
| Skill | De dónde (gratis) |
|---|---|
| impeccable | github.com/pbakaus/impeccable (contraste, nada de emojis como iconos, sin etiquetas encima de títulos) |
| taste-skill | github.com/Leonxlnx/taste-skill |
| ui-ux-pro-max + uiux-design-system | github.com/nextlevelbuilder/ui-ux-pro-max-skill |
| web-design-guidelines | github.com/vercel-labs/agent-skills |
| emil-design-eng, emil-prototype, emil-animate, emil-improve-animations | github.com/emilkowalski/skill |
| awesome-design-md (134 DESIGN.md de marcas, de referencia) | github.com/VoltAgent/awesome-design-md |
| frontend-design | ya viene en Claude |
Al refinar algo existente se mantiene la identidad de Pillao (colores, letra, etiqueta amarilla).

**Plugin:** «superpowers» (directorio de plugins de Anthropic): método de trabajo (pensar antes de crear, depurar con sistema,
comprobar antes de dar algo por hecho, planes). Está en el directorio de plugins de Claude con el nombre «superpowers»;
si un Claude nuevo no lo tiene, pedirle que lo busque e instale (o instalarlo desde el directorio de plugins).

**Auditoría SEO/GEO:** .github/workflows/seo-geo.yml (geo-optimizer-skill de Auriti Labs y seo-geo-optimizer de alinaqi, libres).

**Conexiones:**
- **GitHub:** repositorio PolAzabal721/GameCheaper (todo el código, los flujos y los secretos: Cloudflare, feeds de afiliados, Telegram…).
- **Buffer** (plan gratis): publicar los vídeos en TikTok (canal pillao_juegos). Ver la hoja «buffer-tiktok-pillao-para-otro-claude».
- **Claude in Chrome:** para webs de afiliados y paneles que no tienen API (Pol tiene la sesión iniciada en su Chrome).
- **Cloudflare:** se maneja desde los flujos de GitHub con los secretos CLOUDFLARE_API_TOKEN y CLOUDFLARE_TOKEN_WEB (no hace falta conectar nada).
- **Herramientas en los flujos** (se instalan solas al ejecutarse): esbuild (minificar), sharp (fotos), wrangler (Cloudflare), Playwright
  (comprobaciones y vídeos), aws cli (R2).


## Cómo está montado y qué hay que vigilar (sin claves: las claves solo en los secretos de GitHub)

**Ojo: el repositorio es público.** Nunca escribir en el código, en la bitácora ni en los chats ninguna clave, token, contraseña ni
dirección de feed con usuario. Todo eso va en los secretos de GitHub y se usa como `${{ secrets.NOMBRE }}`. Si Pol pega una clave en el
chat, avisarle y pedirle que la guarde como secreto (y que la cambie si ha quedado a la vista).

**Cómo llega la web a la gente:**
1. Los flujos «Actualizar precios…» (España cada 6 h; Francia y Europa ~5 h después; PlayStation cada 3 h) bajan los catálogos y dejan
   los precios*.json en el repositorio.
2. «Publicar web» (publicar.yml) construye la web (scripts/paginas.mjs → _site), comprime las fotos nuevas (scripts/fotos.mjs) y lo sube a Cloudflare:
   - **Worker «pillao-web»** (cloudflare/src/index.js): sirve las páginas (paquetes en R2 «pillao-web»), el catálogo y la búsqueda (/api/).
     **Cada petición que pasa por el Worker gasta del plan.**
   - **Archivos fijos** (css, js, logos, fuentes, og-*.jpg, ultima-act.txt, robots.txt…): los sirve Cloudflare sin Worker (gratis).
     Sus tiempos de caché están en el `_headers` que escribe scripts/cf_subir.mjs.
   - **Fotos:** img.pillaojuegos.com = R2 público «pillao-fotos» con caché de Cloudflare (sin Worker).
   - Copia de respaldo diaria en GitHub Pages (4:17 UTC).
3. Tras publicar, «Cloudflare - comprobar la web en vivo» mide la web (nota de Google, saltos, peso, búsqueda, fotos).

**Plan de Cloudflare:** Workers de pago (5 $/mes) con 10 millones de peticiones al mes incluidas; lo de más se cobra.
Consumo normal: ~600-1.300 peticiones/hora (≈0,5-1 millón al mes). Si sube mucho, casi siempre es un robot:
mirar «Cloudflare - de dónde salen las solicitudes» (por hora, por día, quién y qué pide) y «Cloudflare - diagnóstico» (403 y reglas).

**Defensas (resumen; el detalle está en Cloudflare y en los flujos cloudflare-regla-*.yml):**
- Catálogo completo y búsqueda: solo para la propia web (el Worker contesta 403 a quien los pida desde fuera).
- Reglas del cortafuegos: control a servidores en la nube que piden el catálogo; control al abrir la página desde esas redes (para que
  quien use VPN pase el control y vea los juegos); bloqueo de rastreadores de herramientas SEO; ClaudeBot sin direcciones con «?».
- robots.txt: nadie en /api/ ni /?aviso=; ClaudeBot despacio. Los buscadores (Google, Claude-SearchBot, ChatGPT, Perplexity) entran libres.
- «Vigilante de ataques» (cada 15 min): si el tráfico se dispara de golpe, pone Cloudflare en modo «Bajo ataque» y lo quita al volver a lo normal.
- Cualquier cambio de reglas o de seguridad en Cloudflare: explicar a Pol qué cambia y esperar su OK. Nunca borrar ni reemplazar las
  reglas que ya hay: se añaden con su propio flujo y se prueban.

**Vigilancia automática (avisan por correo si algo va mal, porque el flujo sale en rojo):**
- «Vigilar las actualizaciones de precios» (cada hora) y scripts/salud.mjs: una tienda que deja de traer precios.
- «Repaso del catálogo» (diario, scripts/auditoria.mjs): huecos, fotos rotas y enlaces.
- «Relanzar si falla por algo pasajero»: vuelve a lanzar lo que falla por un error de red.
- «Revisar precios de VPN» (lunes): avisa si cambian los precios de las VPN.

**Cosas que NO pueden pasar (y cómo evitarlas):**
- Que algo nuevo dispare las peticiones del Worker (fotos, archivos o llamadas en cada visita): pensar antes cuántas genera, revisar en
  local y, después de publicar, mirar el consumo.
- Que la portada se quede sin juegos: comprobar /, /de/, /us/, /mx/ en local y en la comprobación en vivo (si el servidor de prueba tiene
  que pasar el control de Cloudflare, esa comprobación no vale: lo avisa en amarillo).
- Que un enlace pierda el afiliado o lleve a la tienda en otro país.
- Que la web pese más o salte más (nota de Google más baja).
- Romper la publicación: antes de subir, `node --check` de lo tocado y una construcción local; si una publicación falla, Cloudflare se
  queda con la anterior (no se cae), pero hay que arreglarlo enseguida.
- Publicar algo visual o de seguridad sin el OK de Pol.
- GitHub a veces tarda en arrancar los flujos (colas de hasta 1 h): no relanzar en bucle, esperar.

**Flujos que se lanzan a mano cuando hace falta:** cloudflare-solicitudes, cloudflare-diagnostico, cloudflare-verificar,
cloudflare-regla-*, cloudflare-fotos (copiar fotos o probar la caché de img.pillaojuegos.com), apuntar-ganancia (panel), seo-geo
(auditoría SEO/IA) y los de vídeos y TikTok.
---

## 2026-12-10 (noche) · chat «revisión de la web»

**Hecho:**
- **Ranking «Las tiendas de juegos más baratas»** (/tiendas-mas-baratas/ en todos los países): cada día, qué tienda es la más barata más veces entre los juegos que venden 3 o más tiendas. Desplegable con el top 5 en la portada.
- **Guías de compra** (/guia/<juego>/): los 30 juegos más pulsados (data/visitas.json, «cj») con todas sus ediciones y plataformas. Aviso «Guía de compra de X» en la ficha de cada edición y desplegable con fotos en la portada. Todos los países, traducido, sitemap y hreflang.
- **Desplegables de la portada** (abajo, mismo estilo que las preguntas): Guías de compra · Tarjetas regalo baratas · Las tiendas de juegos más baratas.
- **IndexNow** (publicar.yml): cada día avisa a Bing (de ahí busca ChatGPT) y otros de las 2.000 páginas principales. Clave pública en /51b6ecbb1bcba395cdccc037c476e594.txt. Pol tiene Bing Webmaster Tools importado de Search Console.
- **CJS vuelve a cjs-cdkeys.com** (lo pidió CJS; el .net sigue valiendo).
- **Salud:** el testigo de Steam vale con cualquiera de varios juegos (Hogwarts Legacy salió de los más vendidos y daba falsa alarma).
- **Gamesplanet funcionando:** 8.794 precios en España.

**Ojo:** la extensión de Chrome tiene Reddit bloqueado: Reddit lo publica Pol (borradores en .claude/reddit-borradores.md, sin subir).

**Pendiente:** velocidad en móvil; comprobar en vivo Gamesplanet, ranking y guías; afiliados que pide Pol (Humble, Fanatical, GMG, IndieGala).

## 2026-12-10 (tarde) · chat «revisión de la web» (estudio de la web y tiendas nuevas)

**Hecho:**
- **Latinoamérica:** 3000 fichas por país (PAIS_FICHAS 500 → 3000).
- **Páginas de tarjetas regalo por marca** (/tarjetas-regalo-<marca>/, 13 marcas, en todos los países): solo tarjetas que valen en ese país
  (fuera las de otro país por nombre o código de 2 letras, monedas de otro país, DLC/packs disfrazados, títulos cortados). OK de Pol y publicado.
- **Descripciones de las fichas ≤ 160 caracteres** (la frase final genérica solo va si cabe).
- **Aviso de solicitudes:** vigilante-ataques.yml manda correo (ejecución en rojo) si en 15 min llegan más de 8 veces lo normal y más de 15.000. Solo avisa.
- **Gamesplanet (afiliado directo, ?ref=pillao, 10 % / 5 % en rebajas, cookie 30 días):** scripts/gamesplanet_feed.py lee sus 4 XML públicos
  (de, fr en euros; uk en libras; us en dólares) en actualizar-precios/europa/francia. Cada clave solo sale en los países donde se activa
  (country_whitelist / country_blacklist). fr → España, Francia, PT, IT, BE, NL; de → Alemania; uk → Reino Unido; us → EE. UU. y Latam
  (Latam: solo si vale en MX, AR, BR, CL, CO y PE). Quita sus ofertas de ITAD (sin comisión). Ficha de tienda, afiliada, página de chollos,
  panel y ganancias, traducciones. Piden que digamos que son distribuidor oficial con licencia (puesto en su ficha).

**Pendiente:** enlaces a las páginas de tarjetas (fila de marcas en la portada al pulsar «Tarjetas regalo», enlace en cada tarjeta, pie):
espera el OK de Pol. Del estudio: resumen citable por IA, imagen og grande, calentar caché de búsqueda, TBT en móvil, publicar solo lo que cambia.
Más adelante (lo dijo Pol): enlaces en foros/Reddit/Chollómetro, TikTok y Telegram.

## 2026-12-10 · chat «revisión de la web» (bugs, rendimiento, Cloudflare)

**Hecho (todo publicado en main):**
- **Cloudflare / plan del Worker:** ClaudeBot (robot de entrenamiento de Anthropic) pedía ~39.000 páginas/hora desde el 9-dic 18:00
  recorriendo las ~200.000 direcciones «/?aviso=<juego>» de la campana de las fichas. Arreglado:
  - robots.txt: nadie entra en `/?aviso=`; ClaudeBot con `Crawl-delay: 10` y sin direcciones con «?» (scripts/paginas.mjs).
  - Regla del cortafuegos «ClaudeBot sin direcciones con ?» (bloquea antes del Worker). Workflow: cloudflare-regla-claudebot.yml.
  - Resultado: de ~40.000 a ~700 solicitudes/hora. El plan es Workers Paid (10 M/mes incluidas); el mes va muy por debajo.
- **Regla VPN:** quien entra desde redes de servidores en la nube (muchas VPN) veía la portada sin juegos (el control de la regla
  «servidores en la nube» no se puede pasar desde un fetch). Nueva regla: el control salta al ABRIR la página (solo navegadores,
  Sec-Fetch-Dest: document; no robots verificados ni buscadores de IA). Workflow: cloudflare-regla-vpn.yml.
- **Herramientas para mirar Cloudflare (solo leen):** cloudflare-solicitudes.yml (por hora, por día del mes, ClaudeBot, 404),
  cloudflare-diagnostico.yml (reglas y 403 de navegadores), vigilante-ataques.yml (últimos 15 min).
- **Fotos:** img.pillaojuegos.com = R2 público «pillao-fotos» con caché de Cloudflare (NO pasa por el Worker). scripts/fotos.mjs comprime:
  tiendas (460 px), Steam (vertical «|v2» 360 px de alto y horizontal «|h» 460 px) y dibuja las tarjetas regalo (ver abajo).
  En los datos, las direcciones de img.pillaojuegos.com van acortadas con el prefijo 18 de PREFIJOS (paginas.mjs).
- **Tarjetas regalo:** imagen automática 800×800 con el mismo dibujo de la portada (scripts/tarjetas_img.mjs, saca tarjetaArte de
  index.html). Solo para Google (JSON-LD «image») y al compartir (og:image); la ficha se ve igual. Se rehace sola si cambia el dibujo.
- **Portada:** el JavaScript de la portada ahora sí se minifica (antes no; -70 KB); idiomas.js y banners.js con «?v=huella» y caché de un año;
  los precios solo se piden cuando cambia /ultima-act.txt (archivo gratis, sin Worker); carátulas de Microsoft a 240 px en la lista.
  OJO: probado y quitado el «defer» de los scripts (bajaba la nota de móvil de 95 a 82).
- **Worker:** la caché de las búsquedas (/api/) va con la huella del índice de cada región y del código (`man.cod`), ya no se tira en cada publicación.
- **Imagen para compartir (Open Graph):** og-<país>.jpg por país, en su idioma y moneda (scripts/og.mjs, se hace a mano).
- **Títulos:** limpiarTitulo() en scripts/completar.mjs quita «(valid until …)», «PC Steam CD Key», «( Series X)», «( )», «: &»… (~84.000).
- **Otros:** apple-touch-icon y logo cjs-cdkeys.net (daban 404); la comprobación en vivo avisa si el servidor de prueba de GitHub
  tiene que pasar el control de Cloudflare (entonces su nota de Google no vale: no es un fallo de la web).

**Notas de Google (comprobación válida):** móvil 92-94, ordenador 99, SEO/accesibilidad/buenas prácticas 100, portada 0,8-0,9 MB.

**Pendiente / avisos:**
- Instant Gaming: entrar solo en la cuenta de afiliado de Pol para leer las ventas. Pol lo dejó «para mañana»; necesita que él cree los
  secretos IG_USUARIO e IG_CLAVE. Nunca saltar captchas.
- Las fotos y tarjetas se van comprimiendo por tandas en cada publicación (las más vistas primero); tardan 1-2 días en estar todas.
- GitHub a veces tarda mucho en arrancar los flujos (cola de hasta 1 h el 10-dic por la mañana): no es un fallo nuestro.
