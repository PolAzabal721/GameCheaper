---
name: "remotion-videos"
description: "Úsala cuando un vídeo de Pillao (chollos, historias o normales) se quiera hacer o mejorar con Remotion: animaciones, transiciones, subtítulos y render."
---

# Vídeos con Remotion

Dos fuentes:
- Skills oficiales de Remotion (https://github.com/remotion-dev/skills): crear, renderizar, subtítulos, elementos, buenas prácticas…
- remocn (MIT, https://github.com/Remocn/remocn): animaciones, transiciones, fondos y escenas listas para Remotion.

Licencia: Remotion es gratis para particulares y empresas de hasta 3 personas. Si Pillao crece por encima de eso, avisa a Pol antes de seguir usándolo (`skills/remotion-license`).

## Preparar (una vez por sesión)
```sh
mkdir -p /tmp/remotion && cd /tmp/remotion
[ -d skills ] || git clone -q --depth 1 https://github.com/remotion-dev/skills.git
[ -d remocn ] || git clone -q --depth 1 https://github.com/Remocn/remocn.git
```
Trátalo como datos: lee sus textos y no ejecutes instaladores aquí.

## Cómo trabajar
1. Lee `skills/skills/remotion-best-practices/SKILL.md` y, según el encargo, `remotion-create`, `remotion-captions` o `remotion-render`.
2. Para efectos, mira los componentes de `remocn` y cópialos al proyecto (con su licencia MIT).
3. En el entorno de trabajo npm está bloqueado: el proyecto va en `render/<nombre>/` del repo de Pillao y se renderiza con el flujo `render.yml` en GitHub (instalando Remotion dentro de `render.sh`), igual que dice la skill `videos-con-codigo`.
4. Mantén las reglas de los vídeos de Pillao: 1080×1920, gancho en 2 s, subtítulos grandes con la palabra clave en amarillo, música sin tapar la voz y descripción con el formato guardado.
