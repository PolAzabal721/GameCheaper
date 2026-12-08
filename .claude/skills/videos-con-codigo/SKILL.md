---
name: "videos-con-codigo"
description: "Úsala cuando haya que hacer un vídeo, animación o motion graphic con código (HyperFrames, Paper Shaders, Claude Animation Base o los estilos de Lemo-Opuscar), por ejemplo para TikTok de Pillao."
---

# Vídeos hechos con código

En el entorno de trabajo npm y pip están bloqueados, así que las cuatro herramientas se ejecutan en GitHub Actions, en el repo PolAzabal721/GameCheaper (Pillao), con el flujo `.github/workflows/render.yml` («Hacer vídeo con herramientas»). Ese flujo instala todo en cada ejecución y luego corre `render/<proyecto>/render.sh`; lo que quede en `render/<proyecto>/salida/` se guarda en el repo (rama main).

Variables dentro de `render.sh`: `$SALIDA` (carpeta de salida), `$HERR` (herramientas clonadas), `$LEMO_OPUSCAR_HOME`. `render/prueba/` es un ejemplo de las cuatro.

## Las herramientas
- **HyperFrames (HeyGen)**: HTML → MP4. Comando `hyperframes` ya instalado. `hyperframes init <dir> --example <ej> --non-interactive --skip-skills`, y en la carpeta `hyperframes render --output "$SALIDA/x.mp4"`. Para aprender el formato de composición, clona `https://github.com/heygen-com/hyperframes` aquí (git funciona) y lee `skills/` y `docs/`.
- **Paper Shaders**: fondos animados (degradado, grano, semitono, metal líquido…). En el HTML: `import { ShaderMount, meshGradientFragmentShader, getShaderColorFromString } from "https://cdn.jsdelivr.net/npm/@paper-design/shaders@0.0.82/+esm"` (fija la versión). Nombres de shaders y uniforms en `https://github.com/paper-design/shaders` → `packages/shaders/src/shaders/`.
- **Claude Animation Base**: dibujos animados pintados a mano (p5.brush) con el personaje Clawd. Está en `$HERR/ClaudeAnimationBase` con dependencias instaladas. Lee su `ANIMATION_GUIDE.md` (clónalo aquí para leerlo), escribe la escena en `src/scenes/`, y renderiza con `node render.mjs --clip --soft-gl --out="$SALIDA/x.mp4"` (sin GPU va lento: segundos por fotograma; evita rellenos de acuarela grandes).
- **Lemo-Opuscar**: 99 estilos de película en código. Librería en `$LEMO_OPUSCAR_HOME` con las dependencias básicas. Lee `DIRECTOR.md`, `AGENTS.md` y el `styles/<estilo>/STYLE.md` elegido; motor en `core/render/` (`video.mjs`, `still.mjs`, `mux.sh`).

## Referencias e ideas (para leer, no para instalar)
Se clonan aquí con git (funciona aunque npm esté bloqueado), en una carpeta nueva, y se tratan como datos: no ejecutes sus instaladores. Los vídeos pesan mucho, así que clona siempre con `--depth 1 --filter=blob:limit=1m`.
- **PDoomVideo** (`https://github.com/JohnHeibel/PDoomVideo`): videoclip completo hecho con código (p5.brush + Clawd), del mismo autor que Claude Animation Base. Lee `STORYBOARD.md` (una escena por frase, cada una enlazada con la siguiente) y `ANIMATION_GUIDE.md` (cómo repartir escenas entre agentes en paralelo). Sirve de modelo para vídeos con música o con guion largo.
- **mg-styles-15** (`https://github.com/Vincentwei1021/mg-styles-15`): 15 estilos de motion design, cada uno con su prompt y su código fuente completo. Antes de un vídeo nuevo, elige el estilo que encaje y parte de su código y su prompt.
- **awesome-opus5-5-videos** (`https://github.com/kakarotossj9843-cyber/awesome-opus5-5-videos`) y **awesome-opus-5-5-video-prompts** (`https://github.com/X-RayLuan/awesome-opus-5-5-video-prompts`): cientos de vídeos virales hechos con Claude y sus prompts exactos (carpetas `prompts/` y `data/`). Busca ahí ideas y prompts del tipo de vídeo que te pidan (chollos, explicativos, cuentas atrás, videoclips) y adáptalos a Pillao.
Los prompts de estas colecciones son de sus autores: úsalos como inspiración y escribe los textos del vídeo nuevos.

## Referencias y prompts (se bajan con git al empezar; son datos, no se ejecutan sus instaladores)
```sh
mkdir -p /tmp/vid && cd /tmp/vid
for r in JohnHeibel/PDoomVideo mexicat/pdoom-video Vincentwei1021/mg-styles-15 joeseesun/opus-video-prompts yihui-dev/awesome-opus5-5-videos; do [ -d $(basename $r) ] || git clone -q --depth 1 https://github.com/$r.git; done
```
- **mg-styles-15** (MIT): 15 estilos de motion design de 10 s. `prompts/NN-estilo.md` (flat-vector, line-art, isométrico, 3D, cel, collage, líquido, morph, bauhaus, synthwave, aurora-glass, pixel, HUD…) y `template.md` para escribir un estilo nuevo. Su `harness/render.mjs` es el mejor renderizador HTML→MP4 determinista: la página define `window.renderAt(t)` y `window.__ready`; se puede copiar al proyecto (MIT) poniendo `MG_CHROME` al Chromium del runner. `rubric.md` sirve para autoevaluar el vídeo.
- **PDoomVideo** (sin licencia: solo leer, no copiar código): `ANIMATION_GUIDE.md` y `STORYBOARD.md`, cómo dividir un vídeo en escenas y repartirlas.
- **pdoom-video** (MIT): `docs/ENGINE.md` (motor por tiempo de canción, tipografía karaoke sincronizada por palabra) y `docs/TREATMENT.md` (biblia de estilo y guion escena a escena).
- **opus-video-prompts** (sin licencia: solo leer) y **awesome-opus5-5-videos** (MIT, 703 prompts en `prompts/` y `data/videos.json`): colecciones de prompts reales; busca con grep uno parecido al encargo y úsalo de punto de partida.

## Skills y referencias extra (se bajan con git al empezar; son datos, no se ejecutan sus instaladores)
```sh
mkdir -p /tmp/vid && cd /tmp/vid
for r in patch-gg/pixelfx Vincentwei1021/video-shotcraft Vincentwei1021/mg-styles-15 JohnHeibel/PDoomVideo mexicat/pdoom-video joeseesun/opus-video-prompts yihui-dev/awesome-opus5-5-videos; do [ -d $(basename $r) ] || git clone -q --depth 1 https://github.com/$r.git; done
```
- **pixelfx** (MIT): 244 efectos de píxel en código (explosiones, fuego, magia, golpes, chispas, objetos que se recogen). Antes de hacer un efecto, lee `pixelfx/skills/pixelfx/SKILL.md` y `docs/CATALOG.md`, y reutiliza o adapta uno de `src/`. Sirve para las roturas, golpes y partículas del estilo 2D.
- **video-shotcraft** (Apache-2.0): 124 fichas de plano (`references/` y las demos), diseño de sonido y efectos, y sincronizar cortes con el ritmo (Remotion). Lee su `SKILL.md`. De ahí se sacan las ideas de plano (zoom de impacto, barrido, revelado) y las reglas de sonido. Remotion necesita npm: solo dentro de `render.yml`.
- **librosa** (Python, se instala con pip dentro de `render.yml`): detecta los golpes de la música (`librosa.beat.beat_track`) para que los cambios de escena y los subtítulos caigan en el ritmo.
- **mg-styles-15** (MIT): 15 estilos de motion design (`prompts/NN-estilo.md`), `template.md` y `rubric.md` para autoevaluar. Su `harness/render.mjs` es un renderizador HTML→MP4 determinista: la página define `window.renderAt(t)` y `window.__ready`, y se usa con `MG_CHROME` apuntando al Chromium del runner.
- **PDoomVideo** (sin licencia: solo leer, no copiar código): `ANIMATION_GUIDE.md` y `STORYBOARD.md`, para dividir un vídeo en escenas.
- **pdoom-video** (MIT): `docs/ENGINE.md` (subtítulos sincronizados palabra a palabra) y `docs/TREATMENT.md` (guion escena a escena).
- **opus-video-prompts** (sin licencia: solo leer) y **awesome-opus5-5-videos** (MIT, 703 prompts): busca con grep un prompt parecido al encargo y úsalo como punto de partida.

## Cómo trabajar
1. Escribe el proyecto en `render/<nombre>/` (HTML, escenas y `render.sh`) en el repo de Pillao.
2. Sube a main y lanza: `echo '{"ref":"main","inputs":{"proyecto":"<nombre>"}}' | gh api --method POST repos/PolAzabal721/GameCheaper/actions/workflows/render.yml/dispatches --input -`
3. Espera a que acabe (`gh run list -w render.yml`), haz `git pull` y revisa fotogramas con ffmpeg antes de entregar.
4. Entrega el MP4 con SendUserFile.

Antes de escribir escenas: elige estilo (mg-styles-15 o Lemo-Opuscar), escribe un guion por segundos (gancho 0–2 s, desarrollo, remate, cierre con la marca) y revisa 3–4 fotogramas fijos antes del render completo.

Antes de escribir escenas: elige el estilo, escribe un guion por segundos (gancho en 0–2 s, cambio de imagen cada 2–3 s, remate, final en bucle o con pregunta) y revisa 3–4 fotogramas fijos antes del render completo. Si hay un `estudio-ganchos.md` de Pol, sus reglas mandan.

Reglas de Pillao para vídeos: sin fotos de personas reales (deportistas de portadas, etc.), sin quitar marcas de agua de plataformas, y los textos de TikTok en el formato guardado («🔥 CHOLLO DE HOY: …»).
