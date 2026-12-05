# ================================================================ variantes (v3): menos escenas repetidas, cartas y sobres mejores
import bmesh

def _ruido_semilla():
    s = os.path.basename(os.path.dirname(os.path.abspath(_ruta)))
    return sum(ord(ch) * (i + 1) for i, ch in enumerate(s))

SEMILLA = _ruido_semilla()
_CUENTA = {}

def variante(tipo, n):
    """Elige la variante de una pieza: cambia según el vídeo y, dentro del vídeo, no repite la misma seguida."""
    k = _CUENTA.get(tipo, 0); _CUENTA[tipo] = k + 1
    return (SEMILLA // 7 + k) % n

def orbita(cx, cy, z, r, a0, a1, f0, f1, zt=None, pasos=4, zc=None):
    """Claves de cámara girando alrededor de un punto."""
    zt = z if zt is None else zt; zc = zc or (z, z)
    out = []
    for i in range(pasos + 1):
        t = i / pasos; a = math.radians(a0 + (a1 - a0) * t)
        out.append((int(f0 + (f1 - f0) * t), (cx + math.sin(a) * r, cy - math.cos(a) * r, zc[0] + (zc[1] - zc[0]) * t), (cx, cy, zt)))
    return out

def mat_nodos(nombre):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); return m, n, m.node_tree.links

def _mate(n, L, op, a, b=None, v=None):
    x = n.new("ShaderNodeMath"); x.operation = op
    (L.new(a, x.inputs[0]) if not isinstance(a, (int, float)) else x.inputs[0].__setattr__("default_value", a))
    if b is not None: (L.new(b, x.inputs[1]) if not isinstance(b, (int, float)) else x.inputs[1].__setattr__("default_value", b))
    return x.outputs[0]

def _mezcla(n, L, fac, a, b):
    x = n.new("ShaderNodeMix"); x.data_type = "RGBA"
    L.new(fac, x.inputs["Factor"])
    for s, v in ((x.inputs[6], a), (x.inputs[7], b)):
        if isinstance(v, tuple): s.default_value = (*v[:3], 1)
        else: L.new(v, s)
    return x.outputs[2]

def mat_holo(nombre, color, borde=(0.95, 0.8, 0.35), patron=0, holo=True):
    """Cara de carta: borde metálico, ventana de dibujo con degradado y brillo, franja de texto y lámina holográfica."""
    m, n, L = mat_nodos(nombre)
    uv = n.new("ShaderNodeTexCoord").outputs["UV"]
    sp = n.new("ShaderNodeSeparateXYZ"); L.new(uv, sp.inputs[0]); x, y = sp.outputs[0], sp.outputs[1]
    d = _mate(n, L, "MINIMUM", _mate(n, L, "MINIMUM", x, _mate(n, L, "SUBTRACT", 1.0, x)), _mate(n, L, "MINIMUM", y, _mate(n, L, "SUBTRACT", 1.0, y)))
    es_borde = _mate(n, L, "LESS_THAN", d, .045)
    ventana = _mate(n, L, "MULTIPLY", _mate(n, L, "GREATER_THAN", y, .42), _mate(n, L, "MULTIPLY", _mate(n, L, "LESS_THAN", y, .9), _mate(n, L, "GREATER_THAN", d, .07)))
    franja = _mate(n, L, "MULTIPLY", _mate(n, L, "GREATER_THAN", y, .91), _mate(n, L, "LESS_THAN", y, .955))
    # dibujo de la ventana
    tx = n.new(["ShaderNodeTexMagic", "ShaderNodeTexWave", "ShaderNodeTexVoronoi", "ShaderNodeTexNoise"][patron % 4]); L.new(uv, tx.inputs["Vector"])
    try: tx.inputs["Scale"].default_value = (3, 4, 6, 5)[patron % 4]
    except Exception: pass
    rp = n.new("ShaderNodeValToRGB"); L.new(tx.outputs[1] if patron % 4 == 2 else tx.outputs[0] if patron % 4 == 3 else tx.outputs["Fac"] if "Fac" in tx.outputs else tx.outputs[0], rp.inputs[0])
    e = rp.color_ramp.elements; e[0].color = (*[c * .08 for c in color], 1); e[1].color = (*[min(1, c * 1.2 + .15) for c in color], 1)
    e.new(.55).color = (*color, 1)
    # rayo central (resplandor radial en la ventana)
    cen = n.new("ShaderNodeVectorMath"); cen.operation = "DISTANCE"; L.new(uv, cen.inputs[0]); cen.inputs[1].default_value = (.5, .66, 0)
    rad = _mate(n, L, "POWER", _mate(n, L, "MAXIMUM", _mate(n, L, "SUBTRACT", 1.0, _mate(n, L, "MULTIPLY", cen.outputs["Value"], 3.2)), 0.0), 2.0)
    arte = _mezcla(n, L, rad, rp.outputs[0], (1, .97, .9))
    cuerpo = _mezcla(n, L, franja, (0.92, 0.9, 0.85), (0.15, 0.13, 0.12))
    cuerpo = _mezcla(n, L, _mate(n, L, "GREATER_THAN", y, .955), cuerpo, (0.92, 0.9, 0.85))
    base = _mezcla(n, L, ventana, cuerpo, arte)
    base = _mezcla(n, L, es_borde, base, borde)
    bs = n.new("ShaderNodeBsdfPrincipled"); L.new(base, bs.inputs["Base Color"])
    L.new(_mate(n, L, "MAXIMUM", es_borde, _mate(n, L, "MULTIPLY", ventana, .35)), bs.inputs["Metallic"])
    bs.inputs["Roughness"].default_value = .18
    for k, v in (("Coat Weight", .8), ("Coat Roughness", .05)):
        try: bs.inputs[k].default_value = v
        except Exception: pass
    if holo:
        nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 3.5; L.new(uv, nz.inputs["Vector"])
        try: L.new(_mate(n, L, "MULTIPLY_ADD", nz.outputs[0], 900.0, 250.0), bs.inputs["Thin Film Thickness"]); bs.inputs["Thin Film IOR"].default_value = 1.6
        except Exception as ex: print("thin film:", ex)
    em = n.new("ShaderNodeEmission"); L.new(arte, em.inputs[0]); L.new(_mate(n, L, "MULTIPLY", ventana, 1.4), em.inputs[1])
    ad = n.new("ShaderNodeAddShader"); L.new(bs.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1])
    o = n.new("ShaderNodeOutputMaterial"); L.new(ad.outputs[0], o.inputs[0]); return m

def mat_dorso(nombre, color=(0.05, 0.12, 0.5)):
    """Dorso de carta: remolino azul con óvalo central y borde."""
    m, n, L = mat_nodos(nombre)
    uv = n.new("ShaderNodeTexCoord").outputs["UV"]
    tw = n.new("ShaderNodeTexWave"); tw.wave_type = "RINGS"; tw.inputs["Scale"].default_value = 2.2; tw.inputs["Distortion"].default_value = 6; L.new(uv, tw.inputs["Vector"])
    rp = n.new("ShaderNodeValToRGB"); L.new(tw.outputs["Fac"], rp.inputs[0])
    rp.color_ramp.elements[0].color = (*[c * .4 for c in color], 1); rp.color_ramp.elements[1].color = (*[min(1, c * 2.2) for c in color], 1)
    cen = n.new("ShaderNodeVectorMath"); cen.operation = "DISTANCE"; L.new(uv, cen.inputs[0]); cen.inputs[1].default_value = (.5, .5, 0)
    ov = _mate(n, L, "LESS_THAN", cen.outputs["Value"], .17)
    col = _mezcla(n, L, ov, rp.outputs[0], (0.95, 0.55, 0.05))
    bs = n.new("ShaderNodeBsdfPrincipled"); L.new(col, bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = .3
    o = n.new("ShaderNodeOutputMaterial"); L.new(bs.outputs[0], o.inputs[0]); return m

def _rect_redondo(nombre, w, h, r=.07, seg=6):
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.name = nombre
    o.scale = (w, h, 1); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.bevel(bm, geom=list(bm.verts), offset=r, segments=seg, affect="VERTICES")
    bm.to_mesh(o.data); bm.free(); return o

_DORSO = {}
def carta3(loc, color, patron=0, holo=True, nombre="Carta"):
    """Carta con esquinas redondeadas, grosor, cara holográfica y dorso. Devuelve el objeto que se anima."""
    piv = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(piv); piv.location = loc
    cara = _rect_redondo("Cara", 1.26, 1.76); cara.rotation_euler.x = math.radians(90); cara.parent = piv; cara.location = (0, -.012, 0)
    cara.data.materials.append(mat_holo(f"{nombre} cara", color, patron=patron, holo=holo))
    canto = _rect_redondo("Canto", 1.27, 1.77); canto.rotation_euler.x = math.radians(90); canto.parent = piv
    so = canto.modifiers.new("grosor", "SOLIDIFY"); so.thickness = .02; so.offset = 0
    canto.data.materials.append(mat_brillante("canto", (0.9, 0.88, 0.82), .4, 0))
    dor = _rect_redondo("Dorso", 1.26, 1.76); dor.rotation_euler = (math.radians(90), 0, math.radians(180)); dor.parent = piv; dor.location = (0, .012, 0)
    if "m" not in _DORSO: _DORSO["m"] = mat_dorso("dorso")
    dor.data.materials.append(_DORSO["m"])
    for o in (cara, canto, dor):
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth()
    return piv

def chispas(c, f0, f1, n=60, col="amarillo", radio=3, alto=(0, 6)):
    """Destellos pequeños que aparecen y se apagan (brillo de carta rara)."""
    cx, cy, cz = c
    for i in range(n):
        bpy.ops.mesh.primitive_ico_sphere_add(radius=random.uniform(.03, .07), subdivisions=1,
            location=(cx + random.uniform(-radio, radio), cy + random.uniform(-radio * .6, radio * .6), cz + random.uniform(*alto)))
        s = bpy.context.object; m = mat_emision("chispa", NEON[col] if isinstance(col, str) else col, 0); s.data.materials.append(m)
        fa = random.randint(f0, max(f0 + 1, f1 - 10)); parpadeo(m, [(1, 0), (fa, 0), (fa + 2, 40), (fa + 6, 6), (fa + 10, 0)])

def suelo_espejo(c, tam=120, color=(0.004, 0.004, 0.008)):
    caja("Suelo espejo", (c[0], c[1], c[2] - .05), (tam, tam, .1), mat_brillante("espejo", color, .03, .6))

# ---------------------------------------------------------------- sobre (nuevo)
def _cierre_dentado(nombre, w, h, dientes, mat):
    """Tira de cierre con borde en zigzag (como el sellado de un sobre)."""
    bm = bmesh.new(); vs_ab = []; vs_ar = []
    for i in range(dientes * 2 + 1):
        x = -w / 2 + w * i / (dientes * 2)
        vs_ab.append(bm.verts.new((x, 0, 0))); vs_ar.append(bm.verts.new((x, 0, h + (.06 if i % 2 else 0))))
    for i in range(dientes * 2): bm.faces.new((vs_ab[i], vs_ab[i + 1], vs_ar[i + 1], vs_ar[i]))
    me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    so = o.modifiers.new("grosor", "SOLIDIFY"); so.thickness = .05; so.offset = 0
    o.data.materials.append(mat); return o

def mat_lamina(nombre, color):
    """Plástico metalizado del sobre: reflejos que cambian de color con el ángulo."""
    m, n, L = mat_nodos(nombre)
    lw = n.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .35
    nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 2.5
    mx = _mate(n, L, "ADD", lw.outputs["Facing"], _mate(n, L, "MULTIPLY", nz.outputs[0], .5))
    rp = n.new("ShaderNodeValToRGB"); L.new(mx, rp.inputs[0])
    e = rp.color_ramp.elements; e[0].color = (*color, 1); e[1].color = (*[min(1, c * .4 + .5) for c in color], 1); e.new(.6).color = (*[c * .5 for c in color], 1)
    bs = n.new("ShaderNodeBsdfPrincipled"); L.new(rp.outputs[0], bs.inputs["Base Color"]); bs.inputs["Metallic"].default_value = .9; bs.inputs["Roughness"].default_value = .14
    bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .12; L.new(nz.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], bs.inputs["Normal"])
    o = n.new("ShaderNodeOutputMaterial"); L.new(bs.outputs[0], o.inputs[0]); return m

def mat_arte_sobre(nombre, color, patron=0):
    """Dibujo del frontal del sobre: estallido de rayos y remolino de color (genérico)."""
    m, n, L = mat_nodos(nombre)
    uv = n.new("ShaderNodeTexCoord").outputs["UV"]
    gr = n.new("ShaderNodeTexGradient"); gr.gradient_type = "RADIAL"
    mp = n.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (-.5, -.55, 0); L.new(uv, mp.inputs[0]); L.new(mp.outputs[0], gr.inputs[0])
    rayos = _mate(n, L, "GREATER_THAN", _mate(n, L, "SINE", _mate(n, L, "MULTIPLY", gr.outputs[0], 6.283 * (10 + patron * 2))), .2)
    cen = n.new("ShaderNodeVectorMath"); cen.operation = "DISTANCE"; L.new(uv, cen.inputs[0]); cen.inputs[1].default_value = (.5, .55, 0)
    halo = _mate(n, L, "POWER", _mate(n, L, "MAXIMUM", _mate(n, L, "SUBTRACT", 1.0, _mate(n, L, "MULTIPLY", cen.outputs["Value"], 2.2)), 0.0), 1.6)
    tw = n.new("ShaderNodeTexMagic" if patron % 2 else "ShaderNodeTexWave"); tw.inputs["Scale"].default_value = 3.0; L.new(uv, tw.inputs["Vector"])
    rp = n.new("ShaderNodeValToRGB"); L.new(tw.outputs["Fac"] if "Fac" in tw.outputs else tw.outputs[0], rp.inputs[0])
    rp.color_ramp.elements[0].color = (*[c * .15 for c in color], 1); rp.color_ramp.elements[1].color = (*color, 1)
    col = _mezcla(n, L, _mate(n, L, "MULTIPLY", rayos, .35), rp.outputs[0], (1, 1, 1))
    col = _mezcla(n, L, halo, col, (1, .95, .7))
    em = n.new("ShaderNodeEmission"); L.new(col, em.inputs[0]); em.inputs[1].default_value = 1.6
    bs = n.new("ShaderNodeBsdfPrincipled"); L.new(col, bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = .1
    try: bs.inputs["Coat Weight"].default_value = 1
    except Exception: pass
    ad = n.new("ShaderNodeAddShader"); L.new(bs.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1])
    o = n.new("ShaderNodeOutputMaterial"); L.new(ad.outputs[0], o.inputs[0]); return m

def sobre3(c, f0, f1, color="magenta", texto="", f_abre=None):
    """Sobre de cartas metalizado con cierres dentados: gira, se rasga por arriba con un haz de luz y salen las cartas en abanico."""
    cx, cy, cz = c; suelo_espejo(c); f_abre = f_abre or f0 + int((f1 - f0) * .45)
    v = variante("sobre", 3); col = NEON[color]
    piv = bpy.data.objects.new("Sobre", None); bpy.context.collection.objects.link(piv); piv.location = (cx, cy, cz + 2.6)
    bpy.ops.mesh.primitive_cube_add(size=1); cu = bpy.context.object; cu.name = "Cuerpo sobre"
    cu.scale = (1.9, .32, 2.7); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = cu.modifiers.new("bisel", "BEVEL"); b.width = .14; b.segments = 6
    s = cu.modifiers.new("suave", "SUBSURF"); s.levels = 1; s.render_levels = 2
    cu.data.materials.append(mat_lamina("lámina", col)); cu.parent = piv; cu.location = (0, 0, 0)
    bpy.context.view_layer.objects.active = cu; bpy.ops.object.shade_smooth()
    arte = _rect_redondo("Arte sobre", 1.55, 2.0, .1); arte.rotation_euler.x = math.radians(90); arte.parent = piv; arte.location = (0, -.19, -.05)
    arte.data.materials.append(mat_arte_sobre("arte sobre", col, SEMILLA % 5))
    plata = mat_brillante("cierre", (0.85, 0.85, 0.9), .2, 1)
    tapa = _cierre_dentado("Cierre arriba", 1.95, .26, 22, plata); tapa.parent = piv; tapa.location = (0, 0, 1.33)
    abajo = _cierre_dentado("Cierre abajo", 1.95, .26, 22, plata); abajo.parent = piv; abajo.location = (0, 0, -1.33); abajo.rotation_euler.x = math.pi
    if texto:
        tx = texto3d(texto, (0, -.23, -.95), min(.32, 2.6 / max(4, len(texto))), mat_emision("texto sobre", (1, 1, 1), 5), ext=.015); tx.parent = piv; tx.location = (0, -.23, -.95)
    # movimiento del sobre según la variante
    if v == 0:   # gira sobre sí mismo y se para de frente
        clave(piv, "rotation_euler", [(f0, math.radians(-200)), (f_abre - 4, 0)], index=2)
    elif v == 1: # cae desde arriba y rebota
        piv.location.z = cz + 12; piv.keyframe_insert("location", frame=f0); piv.location.z = cz + 2.6; piv.keyframe_insert("location", frame=f0 + 14)
        for fc in curvas_de(piv):
            for kp in fc.keyframe_points: kp.interpolation = "BOUNCE"; kp.easing = "EASE_OUT"
        clave(piv, "rotation_euler", [(f0, math.radians(25)), (f_abre - 4, math.radians(-6))], index=1)
    else:        # flota y se inclina hacia la cámara
        clave(piv, "rotation_euler", [(f0, math.radians(-30)), (f_abre - 4, math.radians(8))], index=0)
        clave(piv, "rotation_euler", [(f0, math.radians(35)), (f_abre - 4, 0)], index=2)
    # se rasga: la tira de arriba sale volando
    tapa.keyframe_insert("location", frame=f_abre); tapa.keyframe_insert("rotation_euler", frame=f_abre)
    tapa.location = (2.4, -1.5, 3.2); tapa.rotation_euler = (math.radians(-60), math.radians(140), math.radians(40))
    tapa.keyframe_insert("location", frame=f_abre + 16); tapa.keyframe_insert("rotation_euler", frame=f_abre + 16)
    # haz de luz que sale del sobre
    bpy.ops.mesh.primitive_cone_add(radius1=.2, radius2=1.6, depth=6, vertices=32, location=(0, 0, 0)); haz = bpy.context.object; haz.parent = piv; haz.location = (0, 0, 4.4)
    hm = mat_nodos("haz")[0]; n, L = hm.node_tree.nodes, hm.node_tree.links
    lw = n.new("ShaderNodeLayerWeight"); em = n.new("ShaderNodeEmission"); em.inputs[0].default_value = (1, .95, .8, 1)
    tr = n.new("ShaderNodeBsdfTransparent"); mxs = n.new("ShaderNodeMixShader"); out = n.new("ShaderNodeOutputMaterial")
    L.new(lw.outputs["Facing"], mxs.inputs[0]); L.new(em.outputs[0], mxs.inputs[1]); L.new(tr.outputs[0], mxs.inputs[2]); L.new(mxs.outputs[0], out.inputs[0])
    try: hm.blend_method = "BLEND"; hm.surface_render_method = "BLENDED"
    except Exception: pass
    haz.data.materials.append(hm)
    for f, val in ((1, 0), (f_abre, 0), (f_abre + 3, 14), (f_abre + 20, 4), (f1, 2)): em.inputs[1].default_value = val; em.inputs[1].keyframe_insert("default_value", frame=f)
    # cartas que salen y se abren en abanico delante del sobre
    nC = 5; colores = [col, NEON["amarillo"], NEON["cian"], NEON["magenta"], NEON["morado"]]
    for i in range(nC):
        k = carta3((cx, cy, cz + 2.6), colores[i % 5], patron=i + SEMILLA, holo=(i == nC - 1), nombre=f"Sale{i}")
        fa = f_abre + 4 + i * 3
        k.scale = (.001,) * 3; k.keyframe_insert("scale", frame=fa - 1); k.scale = (.95,) * 3; k.keyframe_insert("scale", frame=fa)
        k.keyframe_insert("location", frame=fa)
        k.location = (cx, cy - .1, cz + 5.0); k.keyframe_insert("location", frame=fa + 7)
        ang = (i - (nC - 1) / 2) * 16
        k.location = (cx + math.sin(math.radians(ang)) * 2.6, cy - 1.4 - (2 - abs(i - 2)) * .25, cz + 4.2 + math.cos(math.radians(ang)) * .5)
        k.keyframe_insert("location", frame=fa + 20)
        k.rotation_euler = (0, 0, 0); k.keyframe_insert("rotation_euler", frame=fa + 7)
        k.rotation_euler = (math.radians(-8), math.radians(ang), 0); k.keyframe_insert("rotation_euler", frame=fa + 20)
        for fc in curvas_de(k):
            for kp in fc.keyframe_points: kp.interpolation = "BACK" if fc.data_path != "scale" else "CONSTANT"; kp.easing = "EASE_OUT"
    chispas((cx, cy - 1, cz + 3), f_abre, f1, 70, "amarillo", 3.5, (1, 7))
    bokeh(cx, cy, cz, 60); focos((cx, cy, cz + 2.6), colores=(color, "cian"), energia=1100, dist=6, alto=5)
    bpy.ops.object.light_add(type="AREA", location=(cx, cy - 6, cz + 3)); l = bpy.context.object; l.data.energy = 400; l.data.size = 6
    l.rotation_euler = (math.radians(90), 0, 0)
    if v == 0: return [(f0, (cx - 2.5, -5.5, 2.2), (cx, cy, 2.6)), (f_abre, (cx, -6.2, 2.9), (cx, cy, 3)), (f1, (cx + .5, -8.4, 4.4), (cx, cy, 4))]
    if v == 1: return [(f0, (cx, -9, 6), (cx, cy, 3)), (f_abre, (cx + 1.5, -6, 2.6), (cx, cy, 3)), (f1, (cx, -8.6, 3.8), (cx, cy, 4))]
    return orbita(cx, cy, 3.2, 7.2, -35, 15, f0, f_abre, zc=(1.6, 2.8))[:-1] + [(f1, (cx + .4, -8.5, 4.2), (cx, cy, 4))]

# ---------------------------------------------------------------- cartas (nuevas)
def cartas3(c, f0, f1, n=7, colores=("amarillo", "magenta", "cian", "morado", "rojo")):
    cx, cy, cz = c; v = variante("cartas", 4); cols = [NEON[x] for x in colores]
    suelo_espejo(c); bokeh(cx, cy, cz, 70)
    if v == 0:   # abanico que se abre y gira
        piv = bpy.data.objects.new("Abanico", None); bpy.context.collection.objects.link(piv); piv.location = (cx, cy, cz + 1.3)
        for i in range(n):
            k = carta3((0, 0, 0), cols[i % len(cols)], patron=i, holo=(i == n // 2), nombre=f"Abanico{i}"); k.parent = piv
            ang = (i - (n - 1) / 2) * 13
            k.location = (0, i * .012, 1.0); k.keyframe_insert("location", frame=f0); k.rotation_euler = (0, 0, 0); k.keyframe_insert("rotation_euler", frame=f0)
            k.location = (math.sin(math.radians(ang)) * 1.3, -abs(i - (n - 1) / 2) * .03 + i * .012, 1.0 + math.cos(math.radians(ang)) * .25 - .25)
            k.rotation_euler = (0, math.radians(ang), 0); k.keyframe_insert("location", frame=f0 + 16 + i * 2); k.keyframe_insert("rotation_euler", frame=f0 + 16 + i * 2)
            for fc in curvas_de(k):
                for kp in fc.keyframe_points: kp.interpolation = "BACK"; kp.easing = "EASE_OUT"
        clave(piv, "rotation_euler", [(f0, math.radians(-15)), (f1, math.radians(15))], "LINEAR", 2)
        claves = [(f0, (cx, -4.8, 2.0), (cx, cy, 2.3)), (f1, (cx + .9, -3.7, 2.7), (cx, cy, 2.4))]
    elif v == 1: # anillo de cartas girando alrededor de una carta estrella
        estrella = carta3((cx, cy, cz + 2.4), cols[0], patron=SEMILLA, holo=True, nombre="Estrella")
        clave(estrella, "rotation_euler", [(f0, math.radians(-25)), (f1, math.radians(25))], "SINE", 2)
        aro = bpy.data.objects.new("Aro", None); bpy.context.collection.objects.link(aro); aro.location = (cx, cy, cz + 2.4)
        for i in range(10):
            a = i * 2 * math.pi / 10
            k = carta3((0, 0, 0), cols[(i + 1) % len(cols)], patron=i, holo=False, nombre=f"Aro{i}"); k.parent = aro
            k.location = (math.cos(a) * 3.4, math.sin(a) * 3.4, math.sin(a * 2) * .3); k.rotation_euler.z = a + math.pi / 2; k.scale = (.7,) * 3
        clave(aro, "rotation_euler", [(f0, 0), (f1, math.radians(140))], "LINEAR", 2)
        aro.rotation_euler.x = math.radians(12)
        chispas((cx, cy, cz + 2.4), f0, f1, 50, "amarillo", 2.2, (0.5, 4.5))
        claves = [(f0, (cx - 1, -7.5, 3.6), (cx, cy, 2.4)), (f1, (cx + 1, -5.6, 2.9), (cx, cy, 2.4))]
    elif v == 2: # una carta gira de dorso a cara, con otras detrás desenfocadas
        k = carta3((cx, cy, cz + 2.4), cols[0], patron=SEMILLA + 1, holo=True, nombre="Giro")
        k.rotation_euler.z = math.radians(180); k.keyframe_insert("rotation_euler", index=2, frame=f0)
        k.rotation_euler.z = math.radians(360 + 15); k.keyframe_insert("rotation_euler", index=2, frame=f0 + int((f1 - f0) * .45))
        k.rotation_euler.z = math.radians(360 - 10); k.keyframe_insert("rotation_euler", index=2, frame=f1)
        clave(k, "location", [(f0, (cx, cy, cz + 2.2)), (f1, (cx, cy, cz + 2.6))], "SINE")
        for i in range(14):
            o = carta3((cx + random.uniform(-6, 6), cy + random.uniform(4, 14), cz + random.uniform(.5, 6)), cols[i % len(cols)], patron=i, holo=False, nombre=f"Lejos{i}")
            o.rotation_euler = (random.uniform(-.4, .4), random.uniform(-.6, .6), random.uniform(-.8, .8))
            clave(o, "rotation_euler", [(f0, o.rotation_euler.z), (f1, o.rotation_euler.z + random.uniform(-.6, .6))], "LINEAR", 2)
        chispas((cx, cy - .3, cz + 2.4), f0 + 10, f1, 40, "amarillo", 1.4, (1, 3.8))
        claves = [(f0, (cx, -4.2, 2.4), (cx, cy, 2.4)), (f1, (cx - .4, -3.3, 2.6), (cx, cy, 2.5))]
    else:        # lluvia de cartas que caen girando
        for i in range(24):
            x = cx + random.uniform(-4, 4); y = cy + random.uniform(-1, 6)
            o = carta3((x, y, cz + 14), cols[i % len(cols)], patron=i, holo=(i % 6 == 0), nombre=f"Lluvia{i}")
            fa = f0 + random.randint(0, max(1, (f1 - f0) // 2)); o.keyframe_insert("location", frame=fa)
            o.location = (x + random.uniform(-1, 1), y, cz + random.uniform(.05, .3)); o.keyframe_insert("location", frame=fa + random.randint(30, 50))
            o.rotation_euler = (0, 0, 0); o.keyframe_insert("rotation_euler", frame=fa)
            o.rotation_euler = (math.radians(90) + random.uniform(-.1, .1), 0, random.uniform(-3, 3)); o.keyframe_insert("rotation_euler", frame=fa + 40)
            for fc in curvas_de(o):
                for kp in fc.keyframe_points: kp.interpolation = "SINE"; kp.easing = "EASE_OUT"
        claves = [(f0, (cx - 2, -8, 6), (cx, cy + 2, 4)), (f1, (cx + 2, -7, 2.4), (cx, cy + 2, .8))]
    focos((cx, cy, cz + 2.2), colores=(colores[0], colores[1 % len(colores)]), energia=800, dist=6, alto=5)
    bpy.ops.object.light_add(type="AREA", location=(cx, cy - 5, cz + 3)); l = bpy.context.object; l.data.energy = 300; l.data.size = 5; l.rotation_euler = (math.radians(90), 0, 0)
    return claves

# ---------------------------------------------------------------- cifras
def contador3(c, f0, f1, texto, sub, color):
    v = variante("contador", 5); cx, cy, cz = c
    if v == 0: return contador(c, f0, f1, texto, sub, color), 11, 3.5
    tam = min(2.4, 10 / max(3, len(texto)))
    if v == 1:   # monolito oscuro con la cifra y una línea de luz que lo barre
        suelo_espejo(c)
        caja("Monolito", (cx, cy + .6, cz + 4.5), (8.5, 1, 9), mat_brillante("monolito", (0.012, 0.012, 0.018), .25, .6))
        t = texto3d(texto, (cx, cy + .05, cz + 4.8), tam, mat_emision("cifra", NEON[color], 7), ext=.2)
        clave(t, "location", [(f0, (cx, cy + .9, cz + 4.8)), (f0 + 12, (cx, cy + .05, cz + 4.8))], "EXPO")
        if sub: texto3d(sub, (cx, cy + .05, cz + 2.7), min(.5, 6 / max(8, len(sub))), mat_emision("sub", (1, 1, 1), 3), ext=.02)
        l = caja("Barrido", (cx, cy, cz + 9), (8.6, .2, .06), mat_emision("barrido", (1, 1, 1), 18))
        clave(l, "location", [(f0, (cx, cy, cz + 9)), (f1, (cx, cy, cz + .2))], "LINEAR")
        bokeh(cx, cy, cz, 40); focos((cx, cy, cz + 4), colores=(color, "morado"), energia=700, dist=7, alto=7)
        return [(f0, (cx, -7, 1.2), (cx, cy, 5)), (f1, (cx + 1, -12, 3.8), (cx, cy, 5))], 12, 4
    if v == 2:   # cifra flotando dentro de anillos de puntos que giran; la cámara la rodea
        suelo_negro(c)
        t = texto3d(texto, (cx, cy, cz + 3.4), tam, mat_emision("cifra", NEON[color], 7), ext=.3)
        clave(t, "scale", [(f0, (.01, .01, .01)), (f0 + 10, (1, 1, 1))], "BACK")
        for r, inc, col2, nn in ((4.2, 20, color, 40), (5.2, -35, "cian", 52), (6.3, 60, "morado", 64)):
            aro = bpy.data.objects.new("Aro puntos", None); bpy.context.collection.objects.link(aro); aro.location = (cx, cy, cz + 3.4); aro.rotation_euler.x = math.radians(inc)
            mm = mat_emision("punto", NEON[col2], 6)
            for i in range(nn):
                a = i * 2 * math.pi / nn
                bpy.ops.mesh.primitive_uv_sphere_add(radius=.07, segments=8, ring_count=6, location=(0, 0, 0)); p = bpy.context.object; p.data.materials.append(mm); p.parent = aro; p.location = (math.cos(a) * r, math.sin(a) * r, 0)
            clave(aro, "rotation_euler", [(f0, 0), (f1, math.radians(90 if inc > 0 else -90))], "LINEAR", 2)
        if sub: texto3d(sub, (cx, cy, cz + 1.6), min(.5, 6 / max(8, len(sub))), mat_emision("sub", (1, 1, 1), 3), ext=.02)
        bokeh(cx, cy, cz, 50)
        return orbita(cx, cy, 3.3, 9.5, -40, 30, f0, f1, zc=(2.6, 4.2)), 9.5, 4
    if v == 3:   # sobre agua oscura con reflejo y ondas
        m, n, L = mat_nodos("agua")
        wv = n.new("ShaderNodeTexWave"); wv.wave_type = "RINGS"; wv.inputs["Scale"].default_value = .25; wv.inputs["Distortion"].default_value = 1.5
        mp = n.new("ShaderNodeMapping"); tc = n.new("ShaderNodeTexCoord"); L.new(tc.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], wv.inputs["Vector"])
        wv.inputs["Phase Offset"].default_value = 0; wv.inputs["Phase Offset"].keyframe_insert("default_value", frame=f0)
        wv.inputs["Phase Offset"].default_value = -12; wv.inputs["Phase Offset"].keyframe_insert("default_value", frame=f1)
        bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .25; L.new(wv.outputs["Fac"], bp.inputs["Height"])
        bs = n.new("ShaderNodeBsdfPrincipled"); bs.inputs["Base Color"].default_value = (0.002, 0.004, 0.01, 1); bs.inputs["Roughness"].default_value = .02; bs.inputs["Metallic"].default_value = .4
        L.new(bp.outputs[0], bs.inputs["Normal"]); o = n.new("ShaderNodeOutputMaterial"); L.new(bs.outputs[0], o.inputs[0])
        caja("Agua", (cx, cy, cz - .05), (160, 160, .1), m)
        t = texto3d(texto, (cx, cy, cz + 2.4), tam, mat_emision("cifra", NEON[color], 8), ext=.3)
        clave(t, "location", [(f0, (cx, cy, cz - 2.5)), (f0 + 16, (cx, cy, cz + 2.4))], "BACK")
        if sub: texto3d(sub, (cx, cy - .4, cz + .9), min(.5, 6 / max(8, len(sub))), mat_emision("sub", (1, 1, 1), 3), ext=.02)
        bokeh(cx, cy, cz, 70, fondo=(15, 80), alto=(2, 25))
        return [(f0, (cx - 3, -10, .6), (cx, cy, 2)), (f1, (cx + 2, -7.5, .9), (cx, cy, 2.2))], 8, 2.4
    # v == 4: pared de pantallas que parpadean detrás de la cifra
    suelo_espejo(c)
    for i in range(-6, 7):
        for j in range(0, 7):
            mm = mat_emision("pantallita", NEON[random.choice([color, "morado", "cian"])], 0)
            caja("Pantallita", (cx + i * 1.25, cy + 4, cz + .7 + j * 1.0), (1.15, .1, .9), mm)
            fa = f0 + random.randint(0, 25); parpadeo(mm, [(1, 0), (fa, 0), (fa + 2, random.uniform(.6, 2.2))])
    t = texto3d(texto, (cx, cy, cz + 3.6), tam, mat_emision("cifra", (1, 1, 1), 9), ext=.35)
    clave(t, "scale", [(f0, (3, 3, 3)), (f0 + 8, (1, 1, 1))], "EXPO")
    if sub: texto3d(sub, (cx, cy - .3, cz + 1.9), min(.5, 6 / max(8, len(sub))), mat_emision("sub", NEON[color], 4), ext=.02)
    return [(f0, (cx + 2, -8, 3), (cx, cy, 3.6)), (f1, (cx - 2, -7, 3.8), (cx, cy, 3.6))], 9, 3.5

# ---------------------------------------------------------------- años
def anio3(c, f0, f1, desde, hasta, color):
    v = variante("anio", 2); cx, cy, cz = c
    if v == 0: return anio(c, f0, f1, desde, hasta, color), 11, 4
    # túnel: los años están en fila y la cámara vuela entre ellos hasta el último
    suelo_espejo(c, 400)
    anos = list(range(int(desde), int(hasta) + 1)); paso = max(1, len(anos) // 14); anos = anos[::paso]
    if anos[-1] != int(hasta): anos.append(int(hasta))
    m = mat_emision("año", NEON[color], 5); mf = mat_emision("año final", (1, 1, 1), 8)
    for i, a in enumerate(anos):
        y = cy + i * 8
        texto3d(str(a), (cx, y, cz + 3), 1.6 if i < len(anos) - 1 else 2.4, mf if i == len(anos) - 1 else m, ext=.2)
        bpy.ops.mesh.primitive_torus_add(major_radius=4.5, minor_radius=.06, location=(cx, y + 1.5, cz + 3), rotation=(math.radians(90), 0, 0))
        bpy.context.object.data.materials.append(mat_emision("puerta", NEON["morado" if i % 2 else color], 3))
    fin = cy + (len(anos) - 1) * 8
    return [(f0, (cx, cy - 10, 3), (cx, cy, 3)), (f0 + int((f1 - f0) * .75), (cx, fin - 9, 3.1), (cx, fin, 3)), (f1, (cx + .5, fin - 7.5, 3.2), (cx, fin, 3))], 8, 5

# ---------------------------------------------------------------- rótulos
def titulo3(c, f0, f1, texto, sub, color):
    v = variante("titulo", 2); cx, cy, cz = c
    if v == 0: return titulo(c, f0, f1, texto, sub, color), None, None
    # holograma sobre una plataforma redonda con un haz vertical
    suelo_espejo(c)
    bpy.ops.mesh.primitive_cylinder_add(radius=4, depth=.4, vertices=64, location=(cx, cy, cz + .2)); bpy.context.object.data.materials.append(mat_brillante("plataforma", (0.03, 0.03, 0.04), .2, .8))
    bpy.ops.mesh.primitive_torus_add(major_radius=4, minor_radius=.05, location=(cx, cy, cz + .42)); bpy.context.object.data.materials.append(mat_emision("aro holo", NEON[color], 8))
    lineas = texto.split("|")
    for k, l in enumerate(lineas):
        o = texto3d(l, (cx, cy, cz + 4.4 - k * 1.9 + (len(lineas) - 1) * .95), min(1.8, 11 / max(5, len(l))), mat_emision("holo", NEON[color], 0), ext=.06)
        parpadeo(o.data.materials[0], [(1, 0), (f0 + 2 + k * 3, 0), (f0 + 3 + k * 3, 12), (f0 + 5 + k * 3, 3), (f0 + 7 + k * 3, 9)])
        clave(o, "rotation_euler", [(f0, math.radians(-20)), (f1, math.radians(20))], "SINE", 2)
    if sub: texto3d(sub, (cx, cy - 4.2, cz + .5), min(.6, 7 / max(8, len(sub))), mat_emision("sub", (1, 1, 1), 3), ext=.03)
    for i in range(30):
        l = caja("Línea holo", (cx + random.uniform(-3, 3), cy + random.uniform(-1, 1), cz + random.uniform(.5, 8)), (random.uniform(.5, 2), .01, .015), mat_emision("línea", NEON[color], 3))
        clave(l, "location", [(f0, l.location.copy()), (f1, (l.location.x, l.location.y, l.location.z + 2))], "LINEAR")
    bokeh(cx, cy, cz, 60)
    return orbita(cx, cy, 4, 11, -30, 25, f0, f1, zc=(3, 4.5)), 11, 4

# ---------------------------------------------------------------- coches
def coche3(c, f0, f1, color, formula):
    v = variante("coche", 3); cx, cy, cz = c
    if v == 0:
        r = coche(c, f0, f1, color, formula); return r["claves"], r["objetivo"]
    # reusa la carrocería de coche() sin la pista: la construye y la recoloca
    antes = set(bpy.data.objects)
    r = coche((cx + 5000, cy, cz), f0, f1, color, formula); piv = r["objetivo"]
    for o in set(bpy.data.objects) - antes:   # borra pista, rayas y bokeh de la variante de carretera
        if o is piv or o.parent is piv: continue
        bpy.data.objects.remove(o, do_unlink=True)
    piv.animation_data_clear(); piv.location = (cx, cy, cz)
    if v == 1:   # sala de exposición: plataforma giratoria, suelo espejo y tiras de luz
        suelo_espejo(c)
        bpy.ops.mesh.primitive_cylinder_add(radius=3.6, depth=.25, vertices=64, location=(cx, cy, cz + .12)); disco = bpy.context.object; disco.data.materials.append(mat_brillante("disco", (0.05, 0.05, 0.06), .15, .9))
        bpy.ops.mesh.primitive_torus_add(major_radius=3.6, minor_radius=.04, location=(cx, cy, cz + .26)); bpy.context.object.data.materials.append(mat_emision("aro disco", NEON[color], 8))
        piv.location.z = cz + .25
        clave(piv, "rotation_euler", [(f0, math.radians(-60)), (f1, math.radians(60))], "LINEAR", 2)
        for x in range(-3, 4):
            caja("Tira techo", (cx + x * 2.2, cy, cz + 8), (.12, 12, .06), mat_emision("tira", (1, 1, 1), 10))
        for x in (-1, 1):
            caja("Pared", (cx + x * 12, cy + 4, cz + 4), (.3, 30, 8), mat_brillante("pared sala", (0.02, 0.02, 0.025), .5, 0))
        bokeh(cx, cy, cz, 40, fondo=(10, 40))
        return [(f0, (cx - 6.5, cy - 6.5, 1.4), (cx, cy, .8)), (f1, (cx + 6, cy - 6.8, 2.4), (cx, cy, .9))], None
    # túnel de luz: el coche quieto y los aros pasando a toda velocidad
    caja("Suelo túnel", (cx, cy, cz - .05), (14, 600, .1), mat_brillante("asfalto", (0.012, 0.012, 0.016), .15, .4))
    for i in range(30):
        bpy.ops.mesh.primitive_torus_add(major_radius=5, minor_radius=.07, location=(cx, cy + 200 - i * 14, cz + 2), rotation=(math.radians(90), 0, 0))
        t = bpy.context.object; t.scale.x = 1.4; t.data.materials.append(mat_emision("aro túnel", NEON[(color, "cian", "magenta")[i % 3]], 9))
        clave(t, "location", [(f0, t.location.copy()), (f1, (cx, t.location.y - 260, cz + 2))], "LINEAR")
    clave(piv, "location", [(f0, (cx, cy, cz)), (f1, (cx, cy + 1.2, cz))], "SINE")
    return [(f0, (cx - 3.2, cy + 5.5, .7), (cx, cy, .7)), (f1, (cx - 4, cy - 4.5, 1.1), (cx, cy, .7))], None

# ---------------------------------------------------------------- trofeo / fondo / piezas
def trofeo3(c, f0, f1, color, texto):
    v = variante("trofeo", 2); cx, cy, cz = c
    if v == 0: return trofeo(c, f0, f1, color, texto), 12, 3
    # medalla enorme que gira con rayos detrás
    suelo_negro(c); oro = mat_brillante("oro", (1.0, 0.75, 0.25), .15, 1)
    piv = bpy.data.objects.new("Medalla", None); bpy.context.collection.objects.link(piv); piv.location = (cx, cy, cz + 4)
    bpy.ops.mesh.primitive_cylinder_add(radius=2.2, depth=.35, vertices=64, rotation=(math.radians(90), 0, 0)); d = bpy.context.object; d.data.materials.append(oro); d.parent = piv; d.location = (0, 0, 0)
    bpy.ops.mesh.primitive_torus_add(major_radius=2.2, minor_radius=.14, rotation=(math.radians(90), 0, 0)); a = bpy.context.object; a.data.materials.append(oro); a.parent = piv; a.location = (0, 0, 0)
    for s in (-1, 1):
        t = texto3d(texto, (0, s * -.2, 0), min(1.8, 4 / max(1, len(texto))), mat_brillante("relieve", (1, .85, .4), .1, 1), ext=.08, rot=(math.radians(90), 0, 0 if s > 0 else math.pi)); t.parent = piv; t.location = (0, s * -.2, 0)
    for x in (-1, 1):
        cinta = caja("Cinta", (0, 0, 0), (.9, .05, 4), mat_brillante("cinta", NEON[color], .4, 0)); cinta.parent = piv; cinta.location = (x * .55, .3, 3.6); cinta.rotation_euler.y = x * .25
    clave(piv, "rotation_euler", [(f0, 0), (f1, math.radians(400))], "SINE", 2)
    for i in range(24):
        r = caja("Rayo", (cx, cy + 3, cz + 4), (.25, .02, 14), mat_emision("rayo", NEON[color], 1.4)); r.rotation_euler.y = i * math.pi / 12
        clave(r, "rotation_euler", [(f0, i * math.pi / 12), (f1, i * math.pi / 12 + .5)], "LINEAR", 1)
    chispas((cx, cy - .5, cz + 4), f0, f1, 50, color, 3, (1.5, 6.5))
    focos((cx, cy, cz + 4), colores=(color, "magenta"), energia=900, dist=6, alto=4)
    return [(f0, (cx, -8, 4), (cx, cy, 4)), (f1, (cx + 1, -6.5, 4.4), (cx, cy, 4.2))], 7.5, 3

def fondo3(c, f0, f1, color):
    v = variante("fondo", 3); cx, cy, cz = c
    if v == 0: return fondo(c, f0, f1, color)
    if v == 1:   # estrellas que vienen hacia la cámara
        for i in range(260):
            x, z = cx + random.uniform(-30, 30), cz + random.uniform(-10, 30)
            if abs(x - cx) < 3 and abs(z - 8) < 3: continue
            y = cy + random.uniform(10, 140)
            s = caja("Estrella", (x, y, z), (.05, random.uniform(.2, 2.5), .05), mat_emision("estrella", NEON[random.choice([color, "cian", "amarillo"])] if i % 3 == 0 else (1, 1, 1), 6))
            clave(s, "location", [(f0, (x, y, z)), (f1, (x, y - random.uniform(60, 120), z))], "LINEAR")
        return [(f0, (cx, cy - 6, 8), (cx, cy + 30, 8)), (f1, (cx, cy - 5.5, 8.2), (cx, cy + 30, 8.4))]
    # cortinas de luz ondulantes (aurora)
    suelo_espejo(c, 300)
    for k, col in enumerate((color, "cian", "magenta")):
        bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy + 25 + k * 6, cz + 10)); p = bpy.context.object
        p.scale = (70, 1, 14); p.rotation_euler.x = math.radians(90)
        sub = p.modifiers.new("sub", "SUBSURF"); sub.levels = 4; sub.render_levels = 4; sub.subdivision_type = "SIMPLE"
        dp = p.modifiers.new("ola", "DISPLACE"); tx = bpy.data.textures.new("ola", "CLOUDS"); tx.noise_scale = 1.2; dp.texture = tx; dp.strength = 4
        dp.texture_coords = "GLOBAL"
        m, n, L = mat_nodos("aurora")
        gr = n.new("ShaderNodeTexGradient"); tc = n.new("ShaderNodeTexCoord"); L.new(tc.outputs["UV"], gr.inputs[0])
        mpg = n.new("ShaderNodeMapping"); mpg.inputs["Rotation"].default_value = (0, 0, math.radians(90)); L.new(tc.outputs["UV"], mpg.inputs[0]); L.new(mpg.outputs[0], gr.inputs[0])
        em = n.new("ShaderNodeEmission"); em.inputs[0].default_value = (*NEON[col], 1); L.new(_mate(n, L, "MULTIPLY", gr.outputs[1], 3.0), em.inputs[1])
        tr = n.new("ShaderNodeBsdfTransparent"); ad = n.new("ShaderNodeAddShader"); L.new(em.outputs[0], ad.inputs[0]); L.new(tr.outputs[0], ad.inputs[1])
        o = n.new("ShaderNodeOutputMaterial"); L.new(ad.outputs[0], o.inputs[0]); p.data.materials.append(m)
        try: m.blend_method = "BLEND"; m.surface_render_method = "BLENDED"
        except Exception: pass
        p.keyframe_insert("location", frame=f0); p.location.x += (8 if k % 2 else -8); p.keyframe_insert("location", frame=f1); lineal(p)
    bokeh(cx, cy, cz, 60, ancho=45, fondo=(20, 80), alto=(1, 30))
    return [(f0, (cx, -12, 3), (cx, cy + 25, 9)), (f1, (cx, -7, 4), (cx, cy + 25, 10))]

def ladrillos3(c, f0, f1, colores, niveles):
    v = variante("ladrillos", 2); cx, cy, cz = c
    if v == 0: return ladrillos(c, f0, f1, colores, niveles)
    # piezas que vuelan desde todas partes y se encajan formando una escalera en espiral
    suelo_espejo(c)
    mats = [mat_plastico(f"pl{i}", col) for i, col in enumerate(colores)]
    total = 18; dur = max(total * 2, int((f1 - f0) * .75))
    for k in range(total):
        a = k * .5; r = 2.2
        dest = (cx + math.cos(a) * r, cy + math.sin(a) * r, cz + k * .48)
        b = ladrillo(dest, 2, 4, mats[k % len(mats)]); b.rotation_euler.z = a
        fa = f0 + int(k * dur / total)
        b.keyframe_insert("location", frame=fa + 10); b.keyframe_insert("rotation_euler", frame=fa + 10)
        b.location = (dest[0] + random.uniform(-14, 14), dest[1] + random.uniform(-8, 10), dest[2] + random.uniform(4, 12))
        b.rotation_euler = (random.uniform(-3, 3), random.uniform(-3, 3), random.uniform(-3, 3))
        b.keyframe_insert("location", frame=fa); b.keyframe_insert("rotation_euler", frame=fa)
        b.scale = (0, 0, 0); b.keyframe_insert("scale", frame=max(1, fa - 1)); b.scale = (1, 1, 1); b.keyframe_insert("scale", frame=fa)
        for fc in curvas_de(b):
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT" if fc.data_path == "scale" else "BACK"; kp.easing = "EASE_OUT"
    bokeh(cx, cy, cz, 50, fondo=(20, 60))
    bpy.ops.object.light_add(type="SUN", location=(cx, cy, cz + 20)); sol = bpy.context.object; sol.data.energy = 3; sol.rotation_euler = (math.radians(35), 0, math.radians(-40))
    focos((cx, cy, cz + 4), colores=("cian", "magenta"), energia=700, dist=8, alto=7)
    return orbita(cx, cy, 4, 13, -30, 40, f0, f1, zc=(3, 9), zt=None)

# ---------------------------------------------------------------- fallos (sin el coche flotando)
def fallo3(c, f0, f1):
    v = variante("fallo", 3); cx, cy, cz = c
    if v == 0:   # tele vieja con estática que revienta en pedazos
        suelo_espejo(c)
        caja("Tele", (cx, cy + .3, cz + 3), (5.2, 3, 4), mat_brillante("tele", (0.12, 0.08, 0.06), .5, 0))
        m, n, L = mat_nodos("estática")
        nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 400; nz.inputs["Detail"].default_value = 0
        w = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); L.new(w.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], nz.inputs["Vector"])
        mp.inputs["Location"].default_value = (0, 0, 0); mp.inputs["Location"].keyframe_insert("default_value", frame=f0)
        mp.inputs["Location"].default_value = (0, 0, 50); mp.inputs["Location"].keyframe_insert("default_value", frame=f1)
        try: mp.inputs["Location"].driver_add  # noqa
        except Exception: pass
        em = n.new("ShaderNodeEmission"); L.new(nz.outputs[0], em.inputs[0]); em.inputs[1].default_value = 3
        o = n.new("ShaderNodeOutputMaterial"); L.new(em.outputs[0], o.inputs[0])
        pant = caja("Pantalla", (cx, cy - 1.22, cz + 3.1), (4.2, .05, 3.0), m)
        fr = f0 + int((f1 - f0) * .45)
        pant.keyframe_insert("scale", frame=fr); pant.scale = (0, 0, 0); pant.keyframe_insert("scale", frame=fr + 1)
        for fc in curvas_de(pant):
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
        for i in range(60):   # trozos de cristal
            t = caja("Cristal", (cx + random.uniform(-2, 2), cy - 1.25, cz + 3.1 + random.uniform(-1.4, 1.4)), (random.uniform(.1, .4), .03, random.uniform(.1, .4)), mat_emision("trozo", NEON[random.choice(["cian", "magenta", "amarillo"])], 3))
            t.scale = (0, 0, 0); t.keyframe_insert("scale", frame=fr); t.scale = (1, 1, 1); t.keyframe_insert("scale", frame=fr + 1)
            t.keyframe_insert("location", frame=fr); t.keyframe_insert("rotation_euler", frame=fr)
            t.location = (t.location.x * 1 + random.uniform(-6, 6), cy - random.uniform(3, 9), cz + random.uniform(0, 7)); t.rotation_euler = (random.uniform(-6, 6),) * 3
            t.keyframe_insert("location", frame=fr + 24); t.keyframe_insert("rotation_euler", frame=fr + 24)
        bokeh(cx, cy, cz, 40); focos((cx, cy, cz + 3), colores=("rojo", "cian"), energia=600, dist=6, alto=5)
        return [(f0, (cx - 1, -7.5, 3), (cx, cy, 3)), (f1, (cx + 1.5, -10, 3.8), (cx, cy, 3))], 8.5, 3
    if v == 1:   # alarma roja: baliza girando, triángulo de aviso y humo
        suelo_negro(c)
        alarma = mat_emision("alarma", NEON["rojo"], 6)
        bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=2.6, depth=.3, location=(cx, cy, cz + 3.5), rotation=(math.radians(90), math.radians(90), 0))
        tri = bpy.context.object; tri.data.materials.append(alarma)
        texto3d("!", (cx, cy - .3, cz + 3.1), 2.2, mat_emision("exclama", (1, 1, 1), 8), ext=.05)
        parpadeo(alarma, [(f, 6 if (f // 8) % 2 else .8) for f in range(f0, f1, 4)])
        for x in (-4.5, 4.5):
            bpy.ops.object.light_add(type="SPOT", location=(cx + x, cy, cz + 6)); l = bpy.context.object; l.data.energy = 3000; l.data.color = NEON["rojo"]; l.data.spot_size = math.radians(25)
            clave(l, "rotation_euler", [(f0, (math.radians(70), 0, 0)), (f1, (math.radians(70), 0, math.radians(720 if x > 0 else -720)))], "LINEAR")
        humo = mat_brillante("humo", (0.3, 0.3, 0.32), 1, 0)
        for i in range(30):
            bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=2, location=(cx + random.uniform(-6, 6), cy + random.uniform(1, 6), cz + random.uniform(0, 1)))
            h = bpy.context.object; h.data.materials.append(humo); fa = f0 + random.randint(0, 20)
            h.scale = (0, 0, 0); h.keyframe_insert("scale", frame=fa); h.scale = (random.uniform(1, 2.2),) * 3; h.keyframe_insert("scale", frame=fa + 40)
        return [(f0, (cx, -9, 2), (cx, cy, 3.4)), (f1, (cx - 1.5, -7, 3), (cx, cy, 3.4))], 9, 3
    # el suelo se agrieta y las baldosas caen al vacío
    mats = [mat_brillante("baldosa", (0.03, 0.03, 0.04), .3, .5)]; borde = mat_emision("grieta", NEON["magenta"], 4)
    fr = f0 + int((f1 - f0) * .3)
    for i in range(-5, 6):
        for j in range(-3, 6):
            b = caja("Baldosa", (cx + i * 1.6, cy + j * 1.6, cz), (1.5, 1.5, .4), mats[0])
            caja("Junta", (cx + i * 1.6, cy + j * 1.6, cz + .21), (1.55, 1.55, .01), borde).parent = b
            d = math.hypot(i, j - 1)
            if d < 4.5:
                fa = fr + int(d * 5) + random.randint(0, 4)
                b.keyframe_insert("location", frame=fa); b.keyframe_insert("rotation_euler", frame=fa)
                b.location.z = cz - 30; b.rotation_euler = (random.uniform(-2, 2), random.uniform(-2, 2), 0)
                b.keyframe_insert("location", frame=fa + 40); b.keyframe_insert("rotation_euler", frame=fa + 40)
                for fc in curvas_de(b):
                    for kp in fc.keyframe_points: kp.interpolation = "QUAD"; kp.easing = "EASE_IN"
    bpy.ops.object.light_add(type="POINT", location=(cx, cy + 1.6, cz - 6)); l = bpy.context.object; l.data.color = NEON["magenta"]
    clave(l.data, "energy", [(f0, 0), (fr, 0), (fr + 20, 9000)])
    bokeh(cx, cy, cz, 50)
    return [(f0, (cx, -9, 5), (cx, cy + 1, 0)), (f1, (cx + 2, -7, 8), (cx, cy + 1, -1))], None, None

# ---------------------------------------------------------------- final / vuelta (alternativa a la lápida)
def lapida3(c, f_vuelve, t1, t2, f0, f1):
    v = variante("lapida", 2); cx, cy, cz = c
    if v == 0:
        lapida(c, f_vuelve, t1, t2)
        return [(f0, (cx - 1, -9, 2.2), (cx, 0, 2.2)), (f1, (cx + 1, -6.5, 2.6), (cx, 3, 3.2))], 6.5, 2.0
    # máquina recreativa genérica: la pantalla se apaga y vuelve con el segundo texto
    suelo_espejo(c)
    caja("Mueble", (cx, cy + .5, cz + 3), (3.4, 2.4, 6), mat_brillante("mueble", (0.05, 0.02, 0.08), .4, 0))
    caja("Marquesina", (cx, cy - .72, cz + 5.6), (3.2, .1, .7), mat_emision("marquesina", NEON["morado"], 5))
    caja("Mandos", (cx, cy - 1.1, cz + 2.3), (3.2, 1.2, .3), mat_brillante("mandos", (0.02, 0.02, 0.03), .4, 0))
    pa = mat_emision("pantalla a", (0.75, 0.8, 1.0), 2.5); pb = mat_emision("pantalla b", NEON["magenta"], 0)
    caja("Pantalla", (cx, cy - .72, cz + 4.0), (2.6, .05, 1.9), mat_emision("negro", (0, 0, 0), 0))
    if t1:
        a = texto3d(t1, (cx, cy - .76, cz + 4.0), min(.7, 2.2 / max(3, len(t1))), pa, ext=.01)
        parpadeo(pa, [(1, 2.5), (f_vuelve - 14, 2.5), (f_vuelve - 12, .3), (f_vuelve - 10, 2), (f_vuelve - 8, 0)])
    if t2:
        texto3d(t2, (cx, cy - .77, cz + 4.0), min(.9, 2.3 / max(2, len(t2))), pb, ext=.01)
        parpadeo(pb, [(1, 0), (f_vuelve, 0), (f_vuelve + 2, 12), (f_vuelve + 4, 2), (f_vuelve + 6, 10)])
    lluvia((cx, cy, cz), ancho=24, alto=14, n=400)
    bpy.ops.object.light_add(type="SPOT", location=(cx + 3, cy - 6, cz + 9)); l = bpy.context.object; l.data.energy = 2500; l.data.spot_size = math.radians(35)
    l.data.color = (0.6, 0.7, 1.0); d = Vector((cx, cy, cz + 3)) - l.location; l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return [(f0, (cx - 2, -8, 2.5), (cx, cy, 3.8)), (f1, (cx + .5, -5.5, 4), (cx, cy, 4))], 5.5, 2.4

# ---------------------------------------------------------------- mapa (alternativa al globo)
def globo3(c, f0, f1, color, marcas):
    v = variante("globo", 2); cx, cy, cz = c
    if v == 0: return globo(c, f0, f1, color, marcas)
    # mapa plano de puntos con chinchetas de luz que caen
    caja("Mesa", (cx, cy, cz - .05), (40, 30, .1), mat_brillante("mesa", (0.01, 0.012, 0.02), .3, .3))
    pm = mat_emision("punto mapa", NEON[color], 1.5)
    for i in range(-18, 19):
        for j in range(-10, 11):
            if random.random() < .45: continue
            bpy.ops.mesh.primitive_cylinder_add(radius=.12, depth=.05, vertices=8, location=(cx + i * .8, cy + j * .8, cz + .02)); bpy.context.object.data.materials.append(pm)
    for k in range(max(4, marcas)):
        x, y = cx + random.uniform(-12, 12), cy + random.uniform(-6, 7)
        mm = mat_emision("chincheta", NEON[random.choice(["amarillo", "magenta"])], 10)
        bpy.ops.mesh.primitive_cone_add(radius1=.35, depth=1, location=(x, y, cz + .5), rotation=(math.pi, 0, 0)); p = bpy.context.object; p.data.materials.append(mm)
        fa = f0 + 6 + k * 5; p.keyframe_insert("location", frame=fa + 8); p.location.z = cz + 12; p.keyframe_insert("location", frame=fa)
        for fc in curvas_de(p):
            for kp in fc.keyframe_points: kp.interpolation = "BOUNCE"; kp.easing = "EASE_OUT"
        bpy.ops.mesh.primitive_torus_add(major_radius=.5, minor_radius=.03, location=(x, y, cz + .03)); o = bpy.context.object; o.data.materials.append(mm)
        o.scale = (0, 0, 0); o.keyframe_insert("scale", frame=fa + 8); o.scale = (3, 3, 3); o.keyframe_insert("scale", frame=fa + 30)
    bokeh(cx, cy, cz, 40, fondo=(20, 50))
    return [(f0, (cx - 6, -16, 12), (cx, cy, 0)), (f1, (cx + 5, -12, 8), (cx, cy + 1, 0))]

# ---------------------------------------------------------------- gráfica de línea (alternativa a las barras)
def barras3(c, f0, f1, valores, colores, etiquetas):
    v = variante("barras", 2); cx, cy, cz = c
    if v == 0: return barras(c, f0, f1, valores, colores, etiquetas), 16, 2.8, 40
    suelo_espejo(c)
    n = len(valores); mx = max(valores); pts = [(cx - 6 + 12 * i / max(1, n - 1), cy, cz + .5 + 7 * val / mx) for i, val in enumerate(valores)]
    cu = bpy.data.curves.new("línea", "CURVE"); cu.dimensions = "3D"; sp = cu.splines.new("BEZIER"); sp.bezier_points.add(n - 1)
    for bp, p in zip(sp.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    cu.bevel_depth = .09; cu.bevel_resolution = 4
    cu.bevel_factor_end = 0; cu.keyframe_insert("bevel_factor_end", frame=f0); cu.bevel_factor_end = 1; cu.keyframe_insert("bevel_factor_end", frame=f0 + int((f1 - f0) * .6))
    o = bpy.data.objects.new("Línea", cu); bpy.context.collection.objects.link(o); o.data.materials.append(mat_emision("línea", NEON[colores[-1] if colores else "amarillo"], 6))
    for i, p in enumerate(pts):
        fa = f0 + int((f1 - f0) * .6 * i / max(1, n - 1))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.28, location=p); s = bpy.context.object; s.data.materials.append(mat_emision("nodo", (1, 1, 1), 8))
        s.scale = (0, 0, 0); s.keyframe_insert("scale", frame=fa); s.scale = (1, 1, 1); s.keyframe_insert("scale", frame=fa + 5)
        caja("Guía", (p[0], cy + .2, (cz + p[2]) / 2), (.03, .03, p[2] - cz), mat_emision("guía", (1, 1, 1), .6))
        if i < len(etiquetas) and etiquetas[i]: texto3d(str(etiquetas[i]), (p[0], cy - .5, cz + .35), .4, mat_emision("etq", (1, 1, 1), 3), ext=.02)
    for z in range(1, 8): caja("Rejilla", (cx, cy + .5, cz + z), (13, .02, .02), mat_emision("rej", NEON["morado"], .8))
    bokeh(cx, cy, cz, 50)
    return [(f0, (cx - 5, -12, 2.5), (cx - 3, cy, 3)), (f1, (cx + 3, -13, 6.5), (cx + 2, cy, 5))], 13, 3, 32
