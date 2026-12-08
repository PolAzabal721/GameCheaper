# Búsqueda y filtros en el Worker (opción 2): plan de trabajo

Objetivo: que la portada no descargue el catálogo entero (21 MB comprimidos, unos 160 MB al abrirlos). Ahora bloquea el móvil
unos 15 s y la nota de Google es 37/100. Con este cambio la portada se ve y funciona exactamente igual.

## Límite que manda
Un Worker tiene 128 MB de memoria. El catálogo como objetos JS no cabe, así que se guarda en columnas compactas
(típicamente menos de 40 MB) y se reconstruyen objetos ligeros juego a juego mientras se recorre.

## Garantía de «exactamente igual»
- Las funciones que deciden resultados se COPIAN TAL CUAL de index.html al construir el Worker (extracción automática por
  nombre). Así, si cambia la web, cambia el Worker. Son: total, porPrecio, AFILIADAS, calidadDe, ofertasFiltradas, fila,
  normBusq, indiceBusq, unaLetra, notaPalabra, notaBusq, distancia, pares, dice, parecidos, claseTj, claseSw, esServidor,
  esProximo, esReciente, premio y sus tablas, y norm.
- El bucle de pintar() que arma «filas» se porta línea a línea en una sola función (motorFilas).
- El comprobador (scripts/cf_comparar_busqueda.mjs) carga la portada actual en Chromium con los datos reales y lanza miles de
  combinaciones (búsquedas, tipos, plataformas, tiendas, orden, precio máximo, región y país). Compara ids en orden, el número
  de resultados y de ofertas, y los destacados con el motor del Worker. Hasta que coincida todo, no se enseña.

## Piezas
1. scripts/cf_indice.mjs: de precios*.json de cada región, aplica la misma preparación que validar() (copiada) y escribe
   índices compactos por región en R2 (i/<región>/<huella>.bin). También trozos de juegos completos (j/<región>/<n>.json.gz)
   para pintar las tarjetas.
2. cloudflare/src/motor.js: carga el índice (una vez por instancia), aplica filtros, búsqueda y orden con las funciones
   copiadas, y devuelve: ids de la página pedida, total de resultados y ofertas, destacados, «parecidos», y los juegos completos
   de lo que se ve.
3. API en el Worker: /api/lista (filtros → página) y /api/juegos?ids= (juegos completos para avisos, GTA VI, etc.).
4. index.html, modo servidor: pintar() pide /api/lista y pinta con el mismo tarjeta()/mini(). Los contadores y tablas
   fijas llegan precalculados en precios.json. Si la API falla, se carga el catálogo entero como ahora (nunca se rompe).
5. Comprobador y medición con Lighthouse (antes 37/100) y capturas en móvil y ordenador. Solo entonces se pide el «súbelo».
