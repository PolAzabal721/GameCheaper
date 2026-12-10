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

**Cada afiliado nuevo = una tienda más que comparamos, en cada país y completa.** Cuando Pol consigue un afiliado nuevo
(Admitad, CJ, Daisycon, Awin, Tradedoubler…), se hace todo esto (ejemplo completo: DreamGame, dic. 2026; `grep -rn dreamgame`):
1. **Catálogo:** su feed (secreto en GitHub) → script que lo lee (p. ej. scripts/dreamgame_feed.py) → se mete en los precios de España
   (scripts/actualizar.mjs y .github/workflows/actualizar-precios.yml).
2. **En qué países vale:** mirar en qué países funcionan sus claves y meterla en los de cada país (alemania.mjs, francia.mjs, europa.mjs,
   eeuu.mjs, latam.mjs), con los precios convertidos a la moneda de cada uno y el enlace a su web en el idioma/país correcto.
3. **Enlace de afiliado** en todas sus ofertas (y quitar las de IsThereAnyDeal de esa tienda, que no dan comisión: DIRECTAS en scripts/completar.mjs).
4. **Buscar en su web con afiliado** (config/tiendas.json) y **logo** (logos/<dominio>.png + config/logos.json).
5. **Ficha de la tienda** (lo que se dice de ella: TIENDAS_INFO y AFILIADAS en index.html) y **AFIL** en cloudflare/src/motor.js y nucleo.js.
6. **Su página de chollos** «Juegos baratos en <tienda>» en cada país (AFILIADAS_PAG y ORDEN_AF en scripts/paginas.mjs), con banner.
7. **Traducciones** de todos sus textos en idiomas.js (los 6 idiomas).
8. **Panel de ganancias** (buscador/ganancias.js) si la red lo permite, y cupones si los tiene (scripts/cupones_admitad.mjs).
9. **Comprobar** en local la portada, una ficha y su página de chollos en /, /de/, /us/, /mx/… (precios, moneda, enlace con afiliado, traducción).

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
