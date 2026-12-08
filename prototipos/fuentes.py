# Recorta las letras variables a lo que usa la web (pesos y anchura), sin cambiar cómo se ven
import sys, os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
for nom, wght in [("a97232426709", (700, 800)), ("a4fe79f7ca03", (700, 800)), ("dab710cf25a2", (400, 700)), ("c15953e563fb", (400, 700))]:
    f = TTFont(f"prototipos/{nom}.woff2")
    ax = {a.axisTag: (a.minValue, a.defaultValue, a.maxValue) for a in f["fvar"].axes} if "fvar" in f else {}
    print(nom, os.path.getsize(f"prototipos/{nom}.woff2"), ax, len(f.getGlyphOrder()))
    if not ax: continue
    lim = {}
    if "wght" in ax: lim["wght"] = (max(wght[0], ax["wght"][0]), min(wght[1], ax["wght"][2]))
    if "wdth" in ax: lim["wdth"] = 100 if ax["wdth"][0] <= 100 <= ax["wdth"][2] else None
    lim = {k: v for k, v in lim.items() if v is not None}
    g = instancer.instantiateVariableFont(f, lim)
    g.flavor = "woff2"; os.makedirs("capturas/fuentes", exist_ok=True); g.save(f"capturas/fuentes/{nom}.woff2")
    print("  ->", lim, os.path.getsize(f"capturas/fuentes/{nom}.woff2"))
