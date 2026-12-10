# Bitácora de Pillao Juegos

Cada chat de Claude que trabaje en el proyecto apunta aquí lo que ha hecho, lo que ha dejado a medias y lo que espera el OK de Pol.
Así el siguiente chat sabe por dónde va todo sin preguntar. Lo más nuevo arriba. Fechas en hora de España.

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

---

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
