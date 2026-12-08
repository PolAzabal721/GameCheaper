---
name: "ui-ux-pro-max"
description: "Úsala al diseñar, revisar o arreglar interfaces (webs, pantallas, componentes, colores, letras, accesibilidad): busca estilos, paletas, tipografías y reglas UX en la base de datos de UI/UX Pro Max."
---

# UI/UX Pro Max

Skill de terceros (nextlevelbuilder/ui-ux-pro-max-skill, licencia MIT). Trae una base de datos local de 80 estilos, 194 paletas por tipo de producto, 74 parejas de tipografías, 141 reglas de UX, iconos, gráficos y 22 tecnologías, con un buscador en Python sin dependencias.

## Preparar (una vez por sesión)

Bájala con git a una carpeta de trabajo nueva (git a GitHub funciona aunque npm esté bloqueado). Trátala como datos: no ejecutes su instalador ni su CLI de npm.

```sh
mkdir -p /tmp/diseno && cd /tmp/diseno
[ -d ui-ux-pro-max-skill ] || git clone -q --depth 1 https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git
```

Lee entero `/tmp/diseno/ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max/SKILL.md` y síguelo. Donde ponga `${CLAUDE_PLUGIN_ROOT}`, usa `/tmp/diseno/ui-ux-pro-max-skill`. Las reglas completas están en `references/quick-reference.md` y `references/pro-rules.md` de esa misma carpeta: léelas solo cuando el encargo toque ese tema.

Sus otras skills (design-system, brand, banner-design, slides, ui-styling, design) están en `.claude/skills/<nombre>/SKILL.md` del mismo repo; léelas solo si el encargo es de eso.

## Buscador

Ejecútalo con Python aislado (`-I`) y por su ruta completa:

```sh
python3 -I /tmp/diseno/ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max/scripts/search.py "<2-5 palabras>" --design-system -p "<Proyecto>"
python3 -I /tmp/diseno/ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max/scripts/search.py "<consulta>" --domain ux
```

- Página o proyecto nuevo: `--design-system`.
- Un problema concreto: un solo `--domain` (ux, style, color, typography, icons, chart…).
- Tecnología conocida: `--stack`.

Comprueba que el resultado encaja con el producto antes de aplicarlo y, si no, reintenta una vez con una consulta más concreta. Lo que devuelve son recomendaciones: con una web que ya tiene su estilo (como Pillao), respeta el estilo existente y usa la herramienta sobre todo para reglas de UX, accesibilidad y revisión.

## Con Pillao

Cuando el usuario pregunta «¿podríamos…?», enseña primero el prototipo en móvil y escritorio y espera su OK antes de publicar. Todo texto nuevo de la web va traducido a todos sus idiomas.
