---
name: "reel-pillao"
description: "Úsala cuando Pol pida un reel o TikTok a partir de una idea (/reel-pillao y la idea): guion, escenas y render en vertical 9:16 con código."
---

# Reel de Pillao desde una idea

Un comando, una idea, un MP4 vertical listo para subir. Se apoya en la skill `videos-con-codigo` (herramientas, referencias y el flujo `render.yml` en PolAzabal721/GameCheaper): léela primero.

## 1. Instrucciones (lo fijo)
- 1080×1920, 30 fps, 15–30 s, H.264 + AAC. Zona segura: nada importante en los 250 px de abajo ni en los 120 de arriba ni pegado al borde derecho (botones de TikTok/Instagram).
- Gancho en los 2 primeros segundos: un precio, una pregunta o un contraste («59,80 € en vez de 79,95 €»).
- Texto grande y corto (máximo 5–6 palabras por golpe), subtítulos palabra a palabra si hay voz.
- Cierre con la marca: «pillaojuegos.com».
- Datos reales: los precios salen de la web en vivo (pillaojuegos.com, misma fuente que las fichas), nunca inventados; si el precio puede cambiar, se dice «desde».
- Sin fotos de personas reales, sin quitar marcas de agua de plataformas, juegos solo con su portada oficial. Texto de publicación en el formato guardado («🔥 CHOLLO DE HOY: …»).

## 2. Escenas
Escribe `render/<reel>/ESCENAS.md` antes de programar: por cada escena, segundos, qué se ve, texto en pantalla, transición y sonido. De 4 a 7 escenas. Elige un estilo de `mg-styles-15/prompts/` o de Lemo-Opuscar y dilo arriba del archivo. Enséñale a Pol el guion y 2–3 fotogramas fijos antes del render completo.

## 3. Motor
- Página HTML con `window.renderAt(t)` (determinista por tiempo) y el renderizador `harness/render.mjs` de mg-styles-15 (MIT) o HyperFrames.
- `render/<reel>/render.sh` llama al renderizador y deja `$SALIDA/reel.mp4`.
- Lanza `render.yml`, espera, `git pull`, mira fotogramas con ffmpeg y entrega el MP4 con SendUserFile junto al texto de la publicación.
