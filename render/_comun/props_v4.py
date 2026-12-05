# ================================================================ v4: escenas compuestas (ambiente + objeto + movimiento + cámara)
# Cada plano «escena» monta un decorado propio con su cielo, un objeto protagonista hecho a mano y un movimiento.
_MC = {}
def M(color, rough=.4, metal=0., emit=0., nombre=None):
    """Material con caché (color, rugosidad, metal, emisión)."""
    k = (tuple(round(x, 3) for x in color), rough, metal, emit)
    if k in _MC: return _MC[k]
    if emit: m = mat_emision(nombre or "em", color, emit)
    else: m = mat_brillante(nombre or "mat", color, rough, metal)
    _MC[k] = m; return m

def raiz(nombre, loc=(0, 0, 0)):
    o = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(o); o.location = loc; return o

def P(tipo, dim, loc, mat, padre=None, rot=(0, 0, 0), bisel=0, suave=False, **k):
    """Primitiva: box, cyl, sph, cone, tor, ico. dim = tamaño (box: x,y,z; cyl/cone: r,h; sph: r; tor: R,r)."""
    if tipo == "box":
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = dim
    elif tipo == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(radius=dim[0], depth=dim[1], vertices=k.get("v", 32)); o = bpy.context.object
    elif tipo == "cone":
        bpy.ops.mesh.primitive_cone_add(radius1=dim[0], radius2=k.get("r2", 0), depth=dim[1], vertices=k.get("v", 32)); o = bpy.context.object
    elif tipo == "sph":
        bpy.ops.mesh.primitive_uv_sphere_add(radius=dim[0], segments=k.get("v", 32), ring_count=k.get("anillos", 16)); o = bpy.context.object
        if len(dim) == 3: o.scale = (dim[0] / dim[0], dim[1] / dim[0], dim[2] / dim[0])
    elif tipo == "ico":
        bpy.ops.mesh.primitive_ico_sphere_add(radius=dim[0], subdivisions=k.get("sub", 1)); o = bpy.context.object
    elif tipo == "tor":
        bpy.ops.mesh.primitive_torus_add(major_radius=dim[0], minor_radius=dim[1], major_segments=k.get("v", 48), minor_segments=12); o = bpy.context.object
    if tipo == "box" or (tipo == "sph" and len(dim) == 3):
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler = rot
    if bisel: b = o.modifiers.new("bisel", "BEVEL"); b.width = bisel; b.segments = 3
    if suave: bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    if padre is not None: o.parent = padre
    o.location = loc; return o

def T(txt, loc, tam, mat, padre=None, rot=(math.radians(90), 0, 0), ext=.05):
    o = texto3d(txt, (0, 0, 0), tam, mat, rot=rot, ext=ext)
    if padre is not None: o.parent = padre
    o.location = loc; return o

# ---------------------------------------------------------------- ambientes (cielo propio + suelo)
AMB = {
    "noche":     dict(cielo=((0.02, 0.01, 0.05), (0.002, 0.002, 0.01)), suelo=(0.01, 0.01, 0.015), espejo=True, sol=None),
    "atardecer": dict(cielo=((1.0, 0.35, 0.1), (0.15, 0.05, 0.25)), suelo=(0.25, 0.12, 0.06), espejo=False, sol=(1, .6, .3)),
    "desierto":  dict(cielo=((0.95, 0.65, 0.35), (0.25, 0.45, 0.8)), suelo=(0.75, 0.5, 0.28), espejo=False, sol=(1, .85, .6), dunas=True),
    "espacio":   dict(cielo=((0.0, 0.0, 0.01), (0.0, 0.0, 0.0)), suelo=None, espejo=False, sol=(1, 1, 1), estrellas=True),
    "luna":      dict(cielo=((0.0, 0.0, 0.01), (0.0, 0.0, 0.0)), suelo=(0.35, 0.35, 0.37), espejo=False, sol=(1, 1, 1), estrellas=True, crater=True),
    "dia":       dict(cielo=((0.75, 0.88, 1.0), (0.2, 0.45, 0.95)), suelo=(0.2, 0.5, 0.15), espejo=False, sol=(1, .97, .9)),
    "oceano":    dict(cielo=((0.6, 0.8, 1.0), (0.1, 0.3, 0.75)), suelo=(0.0, 0.08, 0.15), espejo=True, sol=(1, .95, .85), agua=True),
    "bosque":    dict(cielo=((0.12, 0.2, 0.15), (0.01, 0.03, 0.02)), suelo=(0.04, 0.1, 0.04), espejo=False, sol=None, arboles=True, niebla_v=True),
    "nieve":     dict(cielo=((0.8, 0.85, 0.95), (0.4, 0.5, 0.7)), suelo=(0.9, 0.92, 0.95), espejo=False, sol=(1, 1, 1), copos=True),
    "estudio":   dict(cielo=((0.0, 0.0, 0.0), (0.0, 0.0, 0.0)), suelo=(0.02, 0.02, 0.02), espejo=True, sol=None, foco=True),
    "cueva":     dict(cielo=((0.03, 0.0, 0.05), (0.0, 0.0, 0.0)), suelo=(0.05, 0.04, 0.06), espejo=False, sol=None, cristales=True),
    "laboratorio": dict(cielo=((0.85, 0.9, 0.95), (0.6, 0.7, 0.8)), suelo=(0.8, 0.82, 0.85), espejo=True, sol=(1, 1, 1)),
    "neon":      dict(cielo=((0.15, 0.0, 0.2), (0.0, 0.0, 0.03)), suelo=(0.01, 0.0, 0.02), espejo=True, sol=None, rejilla=True),
    "ciudad":    dict(cielo=((0.1, 0.05, 0.2), (0.01, 0.01, 0.04)), suelo=(0.02, 0.02, 0.025), espejo=True, sol=None, edificios=True),
    "tormenta":  dict(cielo=((0.12, 0.13, 0.16), (0.02, 0.02, 0.03)), suelo=(0.03, 0.03, 0.035), espejo=True, sol=None, lluvia=True, rayos=True),
    "papel":     dict(cielo=((0.95, 0.9, 0.78), (0.9, 0.85, 0.7)), suelo=(0.93, 0.88, 0.75), espejo=False, sol=(1, .98, .9)),
}

def mat_cielo(nombre, abajo, arriba):
    m, n, L = mat_nodos(nombre)
    tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Generated"], sp.inputs[0])
    rp = n.new("ShaderNodeValToRGB"); L.new(sp.outputs["Z"], rp.inputs[0])
    rp.color_ramp.elements[0].position = .45; rp.color_ramp.elements[0].color = (*abajo, 1)
    rp.color_ramp.elements[1].position = .8; rp.color_ramp.elements[1].color = (*arriba, 1)
    em = n.new("ShaderNodeEmission"); L.new(rp.outputs[0], em.inputs[0]); em.inputs[1].default_value = 1
    o = n.new("ShaderNodeOutputMaterial"); L.new(em.outputs[0], o.inputs[0]); return m

def ambiente(c, nombre, f0, f1, color="cian"):
    cx, cy, cz = c; a = AMB[nombre]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=150, segments=32, ring_count=16, location=(cx, cy, cz)); d = bpy.context.object; d.name = "Cielo"
    d.data.materials.append(mat_cielo("cielo " + nombre, *a["cielo"]))
    if a.get("suelo") is not None:
        if a.get("agua"):
            caja("Agua", (cx, cy, cz - .05), (300, 300, .1), mat_brillante("agua", a["suelo"], .03, .2))
        elif a.get("dunas"):
            bpy.ops.mesh.primitive_plane_add(size=300, location=(cx, cy, cz)); s = bpy.context.object
            sb = s.modifiers.new("sub", "SUBSURF"); sb.subdivision_type = "SIMPLE"; sb.levels = sb.render_levels = 6
            dp = s.modifiers.new("dunas", "DISPLACE"); tx = bpy.data.textures.new("dunas", "CLOUDS"); tx.noise_scale = 6; dp.texture = tx; dp.strength = 3; dp.mid_level = .6
            s.data.materials.append(M(a["suelo"], .9)); bpy.ops.object.shade_smooth()
        else:
            caja("Suelo", (cx, cy, cz - .05), (300, 300, .1), M(a["suelo"], .04 if a["espejo"] else .85, .5 if a["espejo"] else 0))
    if a.get("sol"):
        bpy.ops.object.light_add(type="SUN", location=(cx, cy, cz + 30)); s = bpy.context.object; s.data.energy = 4 if nombre not in ("espacio", "luna") else 6
        s.data.color = a["sol"]; s.rotation_euler = (math.radians(50), 0, math.radians(random.uniform(-40, 40)))
    if a.get("estrellas"):
        for i in range(160):
            th, ph = random.uniform(0, 6.28), random.uniform(.2, 1.5)
            caja("Estrella", (cx + 120 * math.cos(th) * math.sin(ph), cy + 120 * math.sin(th) * math.sin(ph), cz + 120 * math.cos(ph)), (.35,) * 3, M((1, 1, 1), emit=random.uniform(2, 8)))
    if a.get("crater"):
        for i in range(12):
            x, y = cx + random.uniform(-20, 20), cy + random.uniform(-4, 30)
            if abs(x - cx) < 4 and y < cy + 6: continue
            P("tor", (random.uniform(1, 3), .35), (x, y, cz), M((0.3, 0.3, 0.32), .9))
    if a.get("arboles"):
        for i in range(40):
            x, y = cx + random.uniform(-25, 25), cy + random.uniform(4, 40)
            h = random.uniform(5, 12); P("cone", (h * .28, h), (x, y, cz + h / 2), M((0.02, 0.08, 0.04), .9), v=8)
    if a.get("copos"):
        for i in range(150):
            x, y, z = cx + random.uniform(-12, 12), cy + random.uniform(-6, 12), cz + random.uniform(0, 14)
            o = P("ico", (.05,), (x, y, z), M((1, 1, 1), emit=2)); clave(o, "location", [(f0, (x, y, z + 6)), (f1, (x + 1, y, z - 6))], "LINEAR")
    if a.get("foco"):
        bpy.ops.object.light_add(type="SPOT", location=(cx, cy - 2, cz + 12)); l = bpy.context.object; l.data.energy = 5000; l.data.spot_size = math.radians(30); l.data.spot_blend = .4
    if a.get("cristales"):
        for i in range(25):
            x, y = cx + random.uniform(-14, 14), cy + random.uniform(2, 20)
            P("cone", (random.uniform(.3, .8), random.uniform(1.5, 4)), (x, y, cz + 1), M(NEON[random.choice(["morado", "cian", "magenta"])], emit=3), v=6, rot=(random.uniform(-.4, .4), random.uniform(-.4, .4), 0))
    if a.get("rejilla"):
        rej = M(NEON[color], emit=1.4)
        for i in range(-15, 16): caja("Rejilla", (cx + i * 3, cy + 30, cz + .01), (.04, 120, .02), rej)
        for j in range(0, 40): caja("Rejilla", (cx, cy - 20 + j * 3, cz + .01), (120, .04, .02), rej)
    if a.get("edificios"):
        for i in range(45):
            x, y = cx + random.uniform(-40, 40), cy + random.uniform(18, 60); h = random.uniform(8, 40)
            caja("Edificio", (x, y, cz + h / 2), (random.uniform(3, 7), random.uniform(3, 7), h), M((0.03, 0.03, 0.05), .6))
            for k in range(int(h // 3)):
                if random.random() < .5: caja("Ventana", (x, y - 3.6, cz + 2 + k * 3), (random.uniform(.5, 2), .05, .6), M(NEON[random.choice(["amarillo", "cian", "magenta"])], emit=2))
    if a.get("lluvia"): lluvia((cx, cy, cz), ancho=24, alto=14, n=500)
    if a.get("rayos"):
        rm = mat_emision("relámpago", (0.8, 0.85, 1), 0)
        for k in range(3):
            x = cx + random.uniform(-15, 15); z = cz + 25; pts = []
            for j in range(6): caja("Rayo", (x + random.uniform(-1.5, 1.5), cy + 40, z - j * 4), (.3, .3, 4.5), rm)
        parpadeo(rm, [(1, 0)] + [v for f in range(f0 + 10, f1, 35) for v in ((f, 40), (f + 2, 0), (f + 4, 25), (f + 6, 0))])
    if a.get("niebla_v"):
        bokeh(cx, cy, cz, 40, cols=["cian"], fuerza=1.5)
    bpy.ops.object.light_add(type="AREA", location=(cx, cy - 6, cz + 5)); l = bpy.context.object; l.data.energy = 500; l.data.size = 6; l.rotation_euler = (math.radians(70), 0, 0)
    for k, col in enumerate((color, "morado")):
        bpy.ops.object.light_add(type="AREA", location=(cx + (6 if k else -6), cy - 3, cz + 5)); l = bpy.context.object
        l.data.energy = 600; l.data.color = NEON[col]; l.data.size = 4
        d = Vector((cx, cy, cz + 2)) - l.location; l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

# ---------------------------------------------------------------- objetos protagonistas (todos genéricos, hechos con primitivas)
def _col(c): return NEON[c] if isinstance(c, str) else tuple(c)

def o_casa(r, col):
    P("box", (3, 2.6, 2.2), (0, 0, 1.1), M((0.9, 0.85, 0.75), .6), r)
    tejado = P("cone", (2.4, 1.6), (0, 0, 3.0), M(_col(col), .5), r, v=4); tejado.rotation_euler.z = math.radians(45); tejado.scale = (1.0, .85, 1)
    for x in (-.8, .8): P("box", (.6, .05, .6), (x, -1.31, 1.3), M((1, .8, .4), emit=4), r)
    P("box", (.7, .05, 1.2), (0, -1.31, .6), M((0.3, 0.15, 0.08), .6), r)
    P("box", (1.2, .05, .4), (0, -1.32, 2.0), M((1, .2, .2), emit=3), r)   # cartel «en venta»

def o_reloj_arena(r, col):
    oro = M((0.9, 0.7, 0.3), .25, 1)
    for z in (0, 3.4): P("cyl", (1.2, .25), (0, 0, z), oro, r)
    for a in range(4): P("cyl", (.07, 3.4), (math.cos(a * 1.57) * 1.05, math.sin(a * 1.57) * 1.05, 1.7), oro, r)
    vid = M((0.8, 0.9, 1), .02, 0)
    P("cone", (1, 1.6), (0, 0, 2.5), vid, r, rot=(math.pi, 0, 0)); P("cone", (1, 1.6), (0, 0, .9), vid, r)
    arena = M(_col(col), emit=2.5)
    a1 = P("cone", (.8, 1.2), (0, 0, 2.3), arena, r, rot=(math.pi, 0, 0)); a2 = P("cone", (.8, 1.2), (0, 0, .75), arena, r)
    return {"anim": [(a1, "scale", (1, 1, 1), (.1, .1, .1)), (a2, "scale", (.1, .1, .1), (1, 1, 1))]}

def o_calculadora(r, col):
    P("box", (2.4, .5, 3.8), (0, 0, 1.9), M((0.15, 0.15, 0.17), .5), r, bisel=.1)
    P("box", (2, .05, .8), (0, -.26, 3.2), M((0.55, 0.75, 0.2), emit=1.5), r)
    for i in range(4):
        for j in range(4): P("box", (.38, .1, .38), (-.75 + i * .5, -.27, .5 + j * .55), M(_col(col) if i == 3 else (0.6, 0.6, 0.62), .4), r, bisel=.04)
    return {"pantalla": (0, -.32, 3.2)}

def o_fantasma(r, col):
    m = M((0.85, 0.9, 1.0), emit=1.2)
    P("sph", (1.2,), (0, 0, 2.6), m, r, suave=True); P("cone", (1.25, 2.2), (0, 0, 1.4), m, r, r2=1.2)
    for x in (-.4, .4): P("sph", (.18,), (x, -1.05, 2.8), M((0, 0, 0), .5), r)
    P("sph", (.22,), (0, -1.1, 2.3), M((0, 0, 0), .5), r)

def o_micro(r, col):
    met = M((0.7, 0.7, 0.75), .2, 1)
    P("cyl", (.9, .1), (0, 0, .05), met, r); P("cyl", (.06, 3), (0, 0, 1.5), met, r)
    P("sph", (.45,), (0, 0, 3.3), M((0.3, 0.3, 0.32), .3, 1), r, suave=True); P("cyl", (.35, .7), (0, 0, 2.8), M(_col(col), .3), r)
    P("tor", (.5, .05), (0, 0, 3.3), M(_col(col), emit=4), r, rot=(math.radians(90), 0, 0))

def o_radio(r, col):
    P("box", (3.4, 1.2, 2), (0, 0, 1), M((0.35, 0.2, 0.1), .6), r, bisel=.15)
    P("cyl", (.7, .1), (-.8, -.62, 1), M((0.1, 0.1, 0.1), .7), r, rot=(math.radians(90), 0, 0))
    P("box", (1.2, .05, .4), (.8, -.62, 1.3), M(_col(col), emit=3), r)
    P("cyl", (.04, 2.5), (1.3, 0, 3.1), M((0.8, 0.8, 0.85), .2, 1), r, rot=(0, math.radians(-20), 0))
    for k in range(3): P("tor", (.6 + k * .5, .04), (1.75, 0, 4.4), M(_col(col), emit=3), r, rot=(math.radians(90), 0, 0))

def o_gafas_vr(r, col):
    P("box", (2.6, 1.3, 1.3), (0, 0, 2), M((0.9, 0.9, 0.92), .3), r, bisel=.3)
    P("box", (2.3, .1, 1.0), (0, -.66, 2), M((0.05, 0.05, 0.06), .1), r, bisel=.2)
    P("tor", (1.5, .12), (0, .7, 2), M((0.15, 0.15, 0.17), .6), r, rot=(0, 0, 0))
    for x in (-.6, .6): P("cyl", (.3, .05), (x, -.72, 2), M(_col(col), emit=3), r, rot=(math.radians(90), 0, 0))

def o_mando(r, col):
    c = M((0.12, 0.12, 0.14), .4)
    P("box", (3, 1, .5), (0, 0, 2), c, r, bisel=.2)
    for x in (-1.3, 1.3): P("sph", (.65,), (x, .2, 1.95), c, r, suave=True)
    P("box", (.6, .2, .18), (-.9, -.1, 2.3), M((0.3, 0.3, 0.3), .5), r); P("box", (.18, .2, .6), (-.9, -.1, 2.3), M((0.3, 0.3, 0.3), .5), r)
    for k, (x, y) in enumerate(((.8, .15), (1.1, -.15), (1.4, .15), (1.1, .45))): P("cyl", (.13, .15), (x, y - .1, 2.3), M(NEON[["rojo", "cian", "amarillo", "magenta"][k]], emit=3), r)
    r.rotation_euler.x = math.radians(-60)

def o_cartucho(r, col):
    P("box", (2.2, .5, 2.6), (0, 0, 1.3), M((0.55, 0.55, 0.58), .5), r, bisel=.08)
    P("box", (1.7, .05, 1.4), (0, -.26, 1.45), M(_col(col), emit=1.6), r)
    for i in range(7): P("box", (.15, .55, .2), (-.6 + i * .2, 0, .02), M((0.9, 0.75, 0.3), .2, 1), r)

def o_casete(r, col):
    P("box", (3.2, .5, 2), (0, 0, 1), M((0.1, 0.1, 0.12), .4), r, bisel=.08)
    P("box", (2.6, .05, 1.0), (0, -.26, 1.2), M(_col(col), emit=1.5), r)
    ruedas = [P("cyl", (.3, .1), (x, -.3, 1.2), M((1, 1, 1), .4), r, rot=(math.radians(90), 0, 0)) for x in (-.7, .7)]
    return {"giran": ruedas}

def o_corazon(r, col):
    m = M(_col(col), emit=4)
    for x in (-.55, .55): P("sph", (.8,), (x, 0, 2.4), m, r, suave=True)
    P("cone", (1.3, 1.9), (0, 0, 1.35), m, r, rot=(math.pi, 0, 0), v=24)

def o_espada(r, col):
    P("box", (.35, .08, 4.2), (0, 0, 3.0), M((0.85, 0.88, 0.95), .1, 1), r, bisel=.03)
    P("box", (1.6, .3, .25), (0, 0, .9), M((0.9, 0.7, 0.2), .2, 1), r)
    P("cyl", (.12, .9), (0, 0, .4), M((0.25, 0.12, 0.05), .6), r); P("sph", (.2,), (0, 0, -.1), M(_col(col), emit=4), r)

def o_escudo(r, col):
    P("cyl", (1.6, .25), (0, 0, 2), M((0.6, 0.6, 0.65), .3, 1), r, rot=(math.radians(90), 0, 0), v=48)
    P("cyl", (1.25, .27), (0, 0, 2), M(_col(col), .4), r, rot=(math.radians(90), 0, 0), v=48)
    P("sph", (.35,), (0, -.15, 2), M((0.9, 0.7, 0.2), .2, 1), r)

def o_corona(r, col):
    oro = M((1.0, 0.75, 0.2), .15, 1)
    P("cyl", (1.3, .7), (0, 0, 1.5), oro, r, v=48)
    for a in range(8):
        P("cone", (.3, 1), (math.cos(a * .785) * 1.2, math.sin(a * .785) * 1.2, 2.3), oro, r, v=4)
        P("sph", (.15,), (math.cos(a * .785) * 1.2, math.sin(a * .785) * 1.2, 2.85), M(_col(col), emit=4), r)

def o_anillo(r, col):
    P("tor", (1.5, .3), (0, 0, 2.5), M((1.0, 0.78, 0.3), .12, 1), r, rot=(math.radians(90), 0, 0), v=64)
    P("tor", (2.3, .03), (0, 0, 2.5), M(_col(col), emit=5), r, rot=(math.radians(90), 0, 0), v=64)

def o_arbol(r, col):
    P("cyl", (.7, 5), (0, 0, 2.5), M((0.6, 0.45, 0.2), emit=1.5), r, v=12)
    for k in range(5): P("cyl", (.15, 3), (math.cos(k * 1.25) * 1.2, math.sin(k * 1.25) * 1.2, 5.4), M((0.6, 0.45, 0.2), emit=1.5), r, rot=(math.cos(k * 1.25) * .7, math.sin(k * 1.25) * .7, 0))
    for k in range(9): P("ico", (random.uniform(1.2, 2.2),), (random.uniform(-2.5, 2.5), random.uniform(-1.5, 1.5), random.uniform(6, 8.5)), M(_col(col), emit=2.5), r, sub=2)

def o_castillo(r, col):
    pie = M((0.55, 0.5, 0.45), .8)
    P("box", (5, 3, 2.5), (0, 0, 1.25), pie, r)
    for x in (-2.5, 2.5):
        P("cyl", (.8, 4), (x, -1.5, 2), pie, r, v=16); P("cone", (1, 1.6), (x, -1.5, 4.8), M(_col(col), .5), r, v=16)
    P("cyl", (1, 5), (0, .5, 2.5), pie, r, v=16); P("cone", (1.2, 2), (0, .5, 6), M(_col(col), .5), r, v=16)
    P("box", (1, .1, 1.4), (0, -1.55, .7), M((0.1, 0.06, 0.03), .7), r)
    for x in (-1.2, 1.2): P("box", (.4, .05, .6), (x, -1.53, 1.8), M((1, .8, .4), emit=4), r)

def o_robot(r, col):
    gris = M((0.35, 0.37, 0.4), .4, .8)
    P("box", (2.4, 1.6, 2.2), (0, 0, 4.2), gris, r, bisel=.2)
    P("box", (1.2, 1, .8), (0, -.1, 5.8), gris, r, bisel=.15); P("cyl", (.25, .1), (0, -.62, 5.8), M(_col(col), emit=8), r, rot=(math.radians(90), 0, 0))
    for x in (-.7, .7): P("box", (.7, .8, 3), (x, 0, 1.6), gris, r, bisel=.1)
    for x in (-1.7, 1.7): P("box", (.6, .7, 2.6), (x, 0, 3.6), gris, r, bisel=.1)
    P("box", (1.6, .1, .3), (0, -.82, 4.4), M(_col(col), emit=4), r)

def o_luna(r, col):
    P("sph", (2.4,), (0, 0, 3), M((0.75, 0.75, 0.72), .9), r, suave=True, v=48, anillos=24)
    for k in range(10):
        th, ph = random.uniform(0, 6.28), random.uniform(.3, 2.8)
        P("sph", (random.uniform(.2, .5),), (2.35 * math.sin(ph) * math.cos(th), 2.35 * math.sin(ph) * math.sin(th), 3 + 2.35 * math.cos(ph)), M((0.45, 0.45, 0.43), .9), r)

def o_planeta(r, col):
    P("sph", (2,), (0, 0, 3), M(_col(col), .5), r, suave=True, v=48, anillos=24)
    P("tor", (3.2, .45), (0, 0, 3), M((0.9, 0.85, 0.7), .5), r, rot=(math.radians(70), math.radians(15), 0), v=64).scale.z = .12

def o_nave(r, col):
    P("sph", (2.4, 2.4, .6), (0, 0, 3), M((0.75, 0.77, 0.8), .2, 1), r, suave=True)
    P("sph", (.9,), (0, 0, 3.4), M((0.5, 0.8, 1), .05, 0), r, suave=True)
    for a in range(8): P("sph", (.15,), (math.cos(a * .785) * 2.1, math.sin(a * .785) * 2.1, 2.95), M(_col(col), emit=8), r)
    bpy.ops.object.light_add(type="SPOT", location=(0, 0, 0)); l = bpy.context.object; l.parent = r; l.location = (0, 0, 2.6); l.data.energy = 3000; l.data.color = _col(col); l.data.spot_size = math.radians(40)

def o_capsula(r, col):
    P("cone", (1.2, 3.2), (0, 0, 2.2), M((0.85, 0.85, 0.88), .4, .6), r, r2=.5, v=24)
    P("box", (.9, .05, .5), (0, -.98, 2.4), M(_col(col), emit=4), r)
    fuego = P("cone", (1, 2.5), (0, 0, -.2), M((1, .5, .1), emit=12), r, rot=(math.pi, 0, 0), v=16)
    return {"fuego": fuego}

def o_avion(r, col):
    c = M(_col(col), .4)
    P("cyl", (.5, 4), (0, 0, 2), c, r, rot=(math.radians(90), 0, 0), v=16)
    for z in (1.6, 2.6): P("box", (6, 1.1, .12), (0, -.3, z), c, r, bisel=.05)
    for x in (-1.5, 1.5): P("cyl", (.04, 1), (x, -.3, 2.1), M((0.3, 0.3, 0.3), .5), r)
    P("box", (2, .6, .1), (0, 1.8, 2), c, r); P("box", (.1, .6, .8), (0, 1.8, 2.4), c, r)
    helice = P("box", (2.2, .05, .2), (0, -2.05, 2), M((0.2, 0.2, 0.2), .5), r)
    return {"helice": helice}

def o_casco(r, col):
    P("sph", (1.7,), (0, 0, 2.2), M(_col(col), .15, .3), r, suave=True, v=48, anillos=24)
    P("box", (2.6, 1.0, .9), (0, -1.05, 2.0), M((0.02, 0.02, 0.03), .05, .5), r, bisel=.3)
    for k, cc in enumerate(((0.05, 0.5, 0.15), (0.1, 0.3, 0.8))): P("tor", (1.72, .07), (0, 0, 2.6 - k * .3), M(cc, .3), r, rot=(math.radians(90), 0, 0), v=64)

def o_bandera(r, col):
    P("cyl", (.08, 6), (-1.6, 0, 3), M((0.8, 0.8, 0.82), .2, 1), r)
    bpy.ops.mesh.primitive_plane_add(size=1); t = bpy.context.object; t.scale = (3, 1, 2); t.rotation_euler.x = math.radians(90)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    sb = t.modifiers.new("sub", "SUBSURF"); sb.subdivision_type = "SIMPLE"; sb.levels = sb.render_levels = 4
    w = t.modifiers.new("ola", "WAVE"); w.use_normal = False; w.height = .25; w.width = 1.2; w.speed = .15; w.use_y = False
    t.data.materials.append(M(_col(col), .6)); t.parent = r; t.location = (0, 0, 5)

def o_claqueta(r, col):
    P("box", (3, .3, 2), (0, 0, 1), M((0.05, 0.05, 0.05), .5), r)
    tapa = raiz("Tapa"); tapa.parent = r; tapa.location = (-1.5, 0, 2.05)
    for i in range(6): P("box", (.5, .32, .35), (.25 + i * .5, 0, .18), M((1, 1, 1) if i % 2 else (0.05, 0.05, 0.05), .5), tapa)
    return {"tapa": tapa}

def o_bobina(r, col):
    m = M((0.6, 0.6, 0.65), .3, 1)
    P("cyl", (2, .2), (0, 0, 2.3), m, r, rot=(math.radians(90), 0, 0), v=48)
    for a in range(5): P("cyl", (.45, .25), (math.cos(a * 1.256) * 1.1, 0, 2.3 + math.sin(a * 1.256) * 1.1), M((0.02, 0.02, 0.02), .5), r, rot=(math.radians(90), 0, 0))
    P("box", (4, .05, .3), (2, .1, .4), M((0.1, 0.08, 0.05), .3), r)

def o_palomitas(r, col):
    P("cone", (1.2, 2.6), (0, 0, 1.3), M((1, 1, 1), .5), r, r2=.8, v=16, rot=(math.pi, 0, 0))
    for k in range(8): P("box", (.25, 1.2, 2.62), (math.cos(k * .785) * 1.0, math.sin(k * .785) * 1.0, 1.3), M((0.85, 0.1, 0.1), .5), r, rot=(0, 0, k * .785))
    for k in range(40): P("ico", (.25,), (random.uniform(-1, 1), random.uniform(-1, 1), 2.7 + random.uniform(0, .8)), M((1, .95, .7), .7), r, sub=1)

def o_libro(r, col):
    P("box", (2, 2.8, .25), (-1, 0, .2), M(_col(col), .5), r, rot=(0, math.radians(-10), 0))
    P("box", (2, 2.8, .25), (1, 0, .2), M(_col(col), .5), r, rot=(0, math.radians(10), 0))
    for x in (-1, 1): P("box", (1.8, 2.6, .05), (x, 0, .4), M((0.95, 0.93, 0.85), .7), r, rot=(0, math.radians(-10 if x < 0 else 10), 0))
    for i in range(6): P("box", (.7, .5, .02), (-1.4 + (i % 2) * .8 + (1.9 if i > 3 else 0), -.8 + (i // 2 % 2) * .9, .45), M(NEON[["amarillo", "cian", "magenta"][i % 3]], emit=1.2), r)
    r.rotation_euler.x = math.radians(55)

def o_cactus(r, col):
    v = M((0.15, 0.45, 0.15), .7)
    P("cyl", (.5, 4.5), (0, 0, 2.25), v, r, v=12); P("sph", (.5,), (0, 0, 4.5), v, r)
    for s in (-1, 1):
        P("cyl", (.32, 1.2), (s * .9, 0, 2), v, r, rot=(0, math.radians(90), 0), v=12); P("cyl", (.32, 1.6), (s * 1.4, 0, 2.8), v, r, v=12); P("sph", (.32,), (s * 1.4, 0, 3.6), v, r)
    P("sph", (.25,), (0, -.45, 4.6), M(_col(col), .5), r)

def o_seta(r, col):
    P("cyl", (.6, 1.8), (0, 0, .9), M((0.95, 0.92, 0.85), .7), r, v=24)
    P("sph", (1.8, 1.8, 1.0), (0, 0, 2.0), M(_col(col), .4), r, suave=True)
    for k in range(6): P("sph", (.28, .28, .1), (math.cos(k) * 1.1, math.sin(k) * 1.1 - .3, 2.6), M((1, 1, 1), .5), r, rot=(math.radians(-30), 0, 0))

def o_cultivo(r, col):
    tierra = M((0.25, 0.14, 0.06), .9); plantas = []
    for i in range(-3, 4):
        P("box", (.8, 9, .3), (i * 1.3, 0, .15), tierra, r)
        for j in range(-4, 5):
            p = raiz("Planta"); p.parent = r; p.location = (i * 1.3, j * 1.0, .3)
            P("cyl", (.05, .8), (0, 0, .4), M((0.1, 0.5, 0.1), .6), p, v=6); P("ico", (.25,), (0, 0, .85), M(NEON[random.choice([col, "amarillo", "rojo"])] if isinstance(col, str) else col, .5), p)
            plantas.append(p)
    return {"crecen": plantas}

def o_cofre(r, col):
    madera = M((0.4, 0.2, 0.08), .7); oro = M((1, .78, .3), .2, 1)
    P("box", (3, 2, 1.6), (0, 0, .8), madera, r, bisel=.05); P("box", (3.05, 2.05, .2), (0, 0, 1.5), oro, r)
    tapa = raiz("Tapa"); tapa.parent = r; tapa.location = (0, 1, 1.6)
    P("cyl", (1, 3), (0, -1, 0), madera, tapa, rot=(0, math.radians(90), 0)).scale.y = 1
    for k in range(30): P("cyl", (.22, .06), (random.uniform(-1.2, 1.2), random.uniform(-.7, .7), 1.6 + random.uniform(0, .3)), oro, r, rot=(random.uniform(-.5, .5), random.uniform(-.5, .5), 0))
    bpy.ops.object.light_add(type="POINT", location=(0, 0, 0)); l = bpy.context.object; l.parent = r; l.location = (0, 0, 2.2); l.data.energy = 800; l.data.color = (1, .8, .3)
    return {"tapa_cofre": tapa}

def o_barco(r, col):
    madera = M((0.35, 0.18, 0.07), .7)
    P("box", (2, 6, 1.4), (0, 0, .9), madera, r, bisel=.3); P("cone", (1, 1.6), (0, -3.6, .9), madera, r, rot=(math.radians(-90), 0, 0), v=4)
    P("cyl", (.12, 6), (0, 0, 4.2), madera, r)
    for z, w in ((3.2, 3.2), (5.4, 2.4)): P("box", (w, .1, 1.8), (0, 0, z), M((0.95, 0.92, 0.85), .7), r)
    P("sph", (.4,), (0, -.1, 5.4), M((0.05, 0.05, 0.05), .5), r)   # escudo de la vela
    P("box", (.9, .05, .5), (0, .2, 7.4), M(_col(col), .5), r)

def o_puzle(r, col):
    piezas = []
    for i in range(4):
        for j in range(3):
            p = raiz("Pieza puzle"); p.parent = r; p.location = (-1.65 + i * 1.1, 0, .6 + j * 1.1)
            P("box", (1.05, .2, 1.05), (0, 0, 0), M(NEON[["cian", "amarillo", "magenta", "morado"][(i + j) % 4]], .4), p, bisel=.05)
            P("cyl", (.22, .2), (.55, 0, 0), M(NEON[["cian", "amarillo", "magenta", "morado"][(i + j) % 4]], .4), p, rot=(math.radians(90), 0, 0))
            piezas.append(p)
    return {"monta": piezas}

def o_dado(r, col):
    P("box", (2, 2, 2), (0, 0, 1.5), M((0.95, 0.95, 0.95), .3), r, bisel=.3)
    for (x, z) in ((-.5, 1), (.5, 2), (0, 1.5)): P("sph", (.18,), (x, -1.0, z), M((0.05, 0.05, 0.05), .5), r)
    for (x, y) in ((-.5, -.5), (.5, .5)): P("sph", (.18,), (x, y, 2.5), M(_col(col), .5), r)

def o_lampara(r, col):
    oro = M((1, .75, .25), .15, 1)
    P("sph", (1.2, 1.6, .7), (0, 0, 1.2), oro, r, suave=True); P("cone", (.4, 2), (0, -1.9, 1.4), oro, r, rot=(math.radians(-80), 0, 0), r2=.12)
    P("tor", (.5, .1), (0, 1.6, 1.3), oro, r, rot=(math.radians(90), 0, math.radians(90))); P("cyl", (.6, .2), (0, 0, 1.6), oro, r)
    humo = [P("sph", (.4 + k * .2,), (0, -2.8 - k * .2, 1.8 + k * .7), M(_col(col), emit=2), r) for k in range(6)]
    return {"humo": humo}

def o_movil(r, col):
    P("box", (1.8, .2, 3.6), (0, 0, 2), M((0.05, 0.05, 0.06), .2, .5), r, bisel=.2)
    P("box", (1.6, .05, 3.2), (0, -.11, 2), M(_col(col), emit=1.5), r)
    P("sph", (.4,), (0, -.15, 2.2), M((1, 1, 1), emit=3), r); P("box", (.8, .02, .06), (0, -.15, 2.2), M((0.05, 0.05, 0.05), .5), r)

def o_pin(r, col):
    P("sph", (1,), (0, 0, 3), M(_col(col), .3), r, suave=True); P("cone", (.95, 2.2), (0, 0, 1.6), M(_col(col), .3), r, rot=(math.pi, 0, 0))
    P("sph", (.4,), (0, -.8, 3.1), M((1, 1, 1), emit=2), r)

def o_rayo(r, col):
    m = M(_col(col), emit=6)
    for k, (x, z, a) in enumerate(((0, 4, -25), (.4, 2.5, 35), (-.1, 1, -25))): P("box", (.5, .3, 1.9), (x, 0, z), m, r, rot=(0, math.radians(a), 0))

def o_llama(r, col):
    llamas = []
    for k, (s, c2) in enumerate(((1.4, (1, .35, .05)), (1.0, (1, .7, .1)), (.6, (1, .95, .6)))):
        f = P("cone", (s, s * 3.2), (0, -k * .1, s * 1.6), M(c2, emit=6 + k * 3), r, v=16); llamas.append(f)
    return {"tiembla": llamas}

def o_shuriken(r, col):
    m = M((0.6, 0.65, 0.75), .2, 1)
    for k in range(4): P("cone", (.5, 2.2), (math.cos(k * 1.57) * 1.1, 0, 2.5 + math.sin(k * 1.57) * 1.1), m, r, rot=(0, -k * 1.57 + math.radians(90), 0), v=4)
    P("cyl", (.5, .2), (0, 0, 2.5), M(_col(col), emit=3), r, rot=(math.radians(90), 0, 0))

def o_orbe(r, col):
    P("sph", (1.4,), (0, 0, 2.6), M(_col(col), .05, 0), r, suave=True); P("ico", (.8,), (0, 0, 2.6), M((1, 1, 1), emit=5), r, sub=0)
    for k in range(3): P("tor", (1.9 + k * .3, .03), (0, 0, 2.6), M(_col(col), emit=4), r, rot=(random.uniform(0, 3), random.uniform(0, 3), 0))

def o_huevo(r, col):
    P("sph", (1.3, 1.3, 1.7), (0, 0, 1.8), M((0.95, 0.93, 0.88), .3), r, suave=True)
    for k in range(6): P("sph", (.3, .3, .1), (math.cos(k) * 1.2, math.sin(k) * 1.2 - .2, 1.6 + (k % 3) * .5), M(_col(col), .4), r)

def o_caseta(r, col):
    roja = M((0.75, 0.1, 0.08), .6)
    P("box", (2.6, 3, 2), (0, 0, 1), roja, r); P("cone", (2.2, 1.4), (0, 0, 2.7), roja, r, v=4).rotation_euler.z = math.radians(45)
    P("cyl", (.7, .1), (0, -1.51, .8), M((0.02, 0.02, 0.02), .8), r, rot=(math.radians(90), 0, 0)); P("box", (.7, .1, .7), (0, -1.51, .45), M((0.02, 0.02, 0.02), .8), r)
    P("box", (1.2, .05, .35), (0, -1.52, 1.8), M((1, 1, 1), .6), r)

def o_portal(r, col):
    rs = [P("tor", (2.2 + k * .4, .08), (0, 0, 3), M(NEON[[col, "cian", "magenta"][k % 3]] if isinstance(col, str) else col, emit=6), r, rot=(math.radians(90), 0, 0), v=64) for k in range(4)]
    P("cyl", (2.2, .02), (0, 0, 3), M((1, 1, 1), emit=3), r, rot=(math.radians(90), 0, 0), v=48)
    return {"giran_x": rs}

def o_servidores(r, col):
    luces = []
    for i in range(-2, 3):
        P("box", (1.4, 1.4, 5), (i * 1.6, 0, 2.5), M((0.08, 0.08, 0.1), .4, .5), r)
        for j in range(12):
            m = mat_emision("led", NEON[random.choice(["cian", "amarillo"])] , 4); luces.append(m)
            P("box", (.15, .05, .08), (i * 1.6 + random.uniform(-.5, .5), -.72, .5 + j * .38), m, r)
    return {"leds": luces}

def o_monitor(r, col):
    P("box", (3.2, 2.6, 2.6), (0, .3, 2.2), M((0.85, 0.83, 0.78), .6), r, bisel=.2)
    P("box", (2.5, .05, 1.9), (0, -1.0, 2.3), M(_col(col), emit=1.8), r)
    P("box", (1.6, 1.4, .3), (0, .3, .5), M((0.85, 0.83, 0.78), .6), r)

def o_arcade(r, col):
    P("box", (2.2, 1.8, 5), (0, 0, 2.5), M(_col(col), .5), r, bisel=.05)
    P("box", (1.8, .05, 1.4), (0, -.92, 3.6), M((0.4, 0.9, 0.5), emit=2), r)
    P("box", (2, .8, .3), (0, -1.1, 2.4), M((0.05, 0.05, 0.05), .4), r)
    P("cyl", (.05, .4), (-.5, -1.2, 2.7), M((0.2, 0.2, 0.2), .4), r); P("sph", (.15,), (-.5, -1.2, 2.95), M((1, .1, .1), .3), r)
    for x in (.2, .55): P("cyl", (.12, .1), (x, -1.2, 2.58), M(NEON["amarillo"], emit=3), r)

def o_mapa(r, col):
    bpy.ops.mesh.primitive_plane_add(size=1); t = bpy.context.object; t.scale = (5, 3.5, 1); bpy.ops.object.transform_apply(scale=True)
    t.data.materials.append(M((0.85, 0.75, 0.5), .8)); t.parent = r; t.location = (0, 0, .05)
    for k in range(5): P("ico", (random.uniform(.5, 1),), (random.uniform(-1.8, 1.8), random.uniform(-1.2, 1.2), .05), M((0.3, 0.55, 0.25), .8), r, sub=1).scale.z = .2
    for k in range(8): P("sph", (.08,), (-1.5 + k * .4, math.sin(k) * .8, .1), M((0.7, 0.1, 0.1), .5), r)
    P("box", (.5, .08, .08), (1.8, .8, .1), M((0.8, 0.1, 0.1), .5), r, rot=(0, 0, .78)); P("box", (.5, .08, .08), (1.8, .8, .1), M((0.8, 0.1, 0.1), .5), r, rot=(0, 0, -.78))

def o_gema(r, col):
    P("cone", (1.4, 1.2), (0, 0, 2.9), M(_col(col), .02, 0), r, v=8, r2=.9); P("cone", (1.4, 2), (0, 0, 1.3), M(_col(col), .02, 0), r, v=8, rot=(math.pi, 0, 0))
    bpy.ops.object.light_add(type="POINT", location=(0, 0, 0)); l = bpy.context.object; l.parent = r; l.location = (0, 0, 2.3); l.data.energy = 300; l.data.color = _col(col)

def o_regalo(r, col):
    P("box", (2.4, 2.4, 2), (0, 0, 1), M(_col(col), .4), r)
    for rot in (0, 1.57): P("box", (2.45, .35, 2.05), (0, 0, 1), M((1, .85, .3), .3, 1), r, rot=(0, 0, rot))
    tapa = raiz("Tapa regalo"); tapa.parent = r; tapa.location = (0, 0, 2.05)
    P("box", (2.6, 2.6, .4), (0, 0, .2), M(_col(col), .4), tapa); P("tor", (.5, .12), (-.4, 0, .6), M((1, .85, .3), .3, 1), tapa, rot=(math.radians(90), 0, .5)); P("tor", (.5, .12), (.4, 0, .6), M((1, .85, .3), .3, 1), tapa, rot=(math.radians(90), 0, -.5))
    return {"tapa_sube": tapa}

def o_billetes(r, col):
    fajos = []
    for i in range(12):
        f = P("box", (2.2, 1, .3), (random.uniform(-1.5, 1.5), random.uniform(-.8, .8), .15 + (i // 4) * .32), M((0.35, 0.6, 0.35), .6), r, rot=(0, 0, random.uniform(-.3, .3)))
        P("box", (.4, 1.02, .32), (0, 0, 0), M((0.9, 0.85, 0.7), .6), f); fajos.append(f)
    return {"caen": fajos}

def o_mazo(r, col):
    madera = M((0.45, 0.25, 0.1), .5)
    cab = raiz("Cabeza mazo"); cab.parent = r; cab.location = (0, 0, 3)
    P("cyl", (.6, 2.2), (0, 0, 0), madera, cab, rot=(0, math.radians(90), 0)); P("cyl", (.15, 3), (0, 0, -1.5), madera, cab)
    P("cyl", (1.6, .4), (0, .5, .2), madera, r, v=48)
    return {"golpe": cab}

def o_pulgar(r, col):
    m = M(_col(col), .4)
    P("box", (2, 1.4, 2.2), (0, 0, 2.2), m, r, bisel=.4)
    P("cyl", (.45, 1.8), (0, 0, .6), m, r, v=24)
    r.rotation_euler.y = math.pi

def o_vela(r, col):
    P("cyl", (.5, 2.4), (0, 0, 1.2), M((0.95, 0.92, 0.85), .6), r, v=24); P("cyl", (.03, .3), (0, 0, 2.5), M((0.05, 0.05, 0.05), .5), r)
    f = P("cone", (.18, .6), (0, 0, 2.9), M((1, .7, .2), emit=12), r, v=12)
    bpy.ops.object.light_add(type="POINT", location=(0, 0, 0)); l = bpy.context.object; l.parent = r; l.location = (0, 0, 3.1); l.data.energy = 120; l.data.color = (1, .7, .3)
    return {"tiembla": [f]}

def o_flores(r, col):
    for k in range(7):
        x, y = random.uniform(-1, 1), random.uniform(-.6, .6)
        P("cyl", (.04, 2), (x, y, 1), M((0.1, 0.4, 0.1), .6), r, v=6, rot=(random.uniform(-.2, .2), random.uniform(-.2, .2), 0))
        for p in range(5): P("sph", (.22, .22, .08), (x + math.cos(p * 1.25) * .22, y, 2 + math.sin(p * 1.25) * .22), M(_col(col) if k % 2 else (1, 1, 1), .5), r, rot=(math.radians(90), 0, 0))

def o_velocimetro(r, col):
    P("cyl", (2.2, .3), (0, 0, 2.5), M((0.05, 0.05, 0.06), .3), r, rot=(math.radians(90), 0, 0), v=48)
    P("tor", (2.2, .1), (0, 0, 2.5), M((0.7, 0.7, 0.75), .2, 1), r, rot=(math.radians(90), 0, 0), v=48)
    for k in range(11):
        a = math.radians(225 - k * 27); P("box", (.08, .05, .35), (math.cos(a) * 1.8, -.17, 2.5 + math.sin(a) * 1.8), M(_col(col) if k > 7 else (1, 1, 1), emit=3), r, rot=(0, -a + math.radians(90), 0))
    aguja = raiz("Aguja"); aguja.parent = r; aguja.location = (0, -.2, 2.5)
    P("box", (.08, .05, 1.6), (0, 0, .8), M((1, .2, .1), emit=6), aguja)
    return {"aguja": aguja}

def o_engranajes(r, col):
    gs = []
    for k, (x, z, rad, n) in enumerate(((-.9, 2.4, 1.3, 12), (1.25, 3.3, .9, 9), (1.0, 1.0, .7, 8))):
        g = raiz("Engranaje"); g.parent = r; g.location = (x, 0, z)
        P("cyl", (rad, .4), (0, 0, 0), M((0.7, 0.6, 0.3) if k else (0.6, 0.62, 0.66), .3, 1), g, rot=(math.radians(90), 0, 0), v=32)
        for t in range(n): P("box", (.3, .4, .35), (math.cos(t * 6.28 / n) * (rad + .12), 0, math.sin(t * 6.28 / n) * (rad + .12)), M((0.6, 0.62, 0.66), .3, 1), g, rot=(0, -t * 6.28 / n, 0))
        gs.append((g, 1 if k % 2 == 0 else -1.4))
    return {"engranajes": gs}

def o_llave(r, col):
    m = M((0.7, 0.72, 0.78), .2, 1)
    P("box", (.5, .25, 4), (0, 0, 2.5), m, r, bisel=.08)
    P("tor", (.7, .25), (0, 0, 4.7), m, r, rot=(math.radians(90), 0, 0), v=24); P("box", (.6, .4, .6), (0, 0, 5.2), M((0, 0, 0), .5), r)
    P("tor", (.5, .2), (0, 0, .3), m, r, rot=(math.radians(90), 0, 0), v=24)
    r.rotation_euler.y = math.radians(30)

def o_estatuilla(r, col):
    oro = M((1, .78, .3), .15, 1)
    P("cyl", (1, .8), (0, 0, .4), M((0.05, 0.05, 0.05), .3), r, v=32)
    P("cyl", (.35, 2.6), (0, 0, 2.1), oro, r, v=16); P("sph", (.4,), (0, 0, 3.6), oro, r)
    P("cone", (.9, 1.4), (0, 0, 4.4), oro, r, v=5, rot=(math.pi, 0, 0))   # estrella abstracta encima
    P("ico", (.5,), (0, 0, 5.3), M(_col(col), emit=5), r)

def o_mascara(r, col):
    P("sph", (1.5, .8, 1.8), (0, 0, 2.6), M(_col(col), .4), r, suave=True)
    for x in (-.55, .55): P("sph", (.32,), (x, -.62, 2.9), M((1, .9, .2), emit=6), r)
    for x in (-.8, .8): P("cone", (.3, 1.3), (x, 0, 4.2), M((0.9, 0.85, 0.7), .5), r, rot=(0, x * .4, 0))
    P("box", (1, .1, .15), (0, -.75, 2), M((0.05, 0.05, 0.05), .5), r)

def o_mochis(r, col):
    ms = []
    for k in range(5):
        m = P("sph", (.8, .8, .6), (math.cos(k * 1.25) * 1.6, math.sin(k * 1.25) * 1.6, .55), M((0.9, 0.5, 0.85) if k % 2 else (0.6, 0.2, 0.7), .3), r, suave=True); ms.append(m)
    return {"botan": ms}

def o_camara(r, col):
    P("box", (3, 1.4, 2), (0, 0, 2), M((0.06, 0.06, 0.07), .4), r, bisel=.15)
    P("cyl", (.75, 1.2), (0, -1.1, 2), M((0.15, 0.15, 0.17), .3, .8), r, rot=(math.radians(90), 0, 0)); P("cyl", (.55, .05), (0, -1.72, 2), M(_col(col), .02, 0), r, rot=(math.radians(90), 0, 0))
    P("box", (.6, .1, .3), (1, -.72, 2.8), M((1, 1, 1), emit=3), r)

def o_entradas(r, col):
    es = []
    for k in range(6):
        e = P("box", (2.4, .03, 1.1), (0, 0, 0), M(NEON[["amarillo", "magenta", "cian"][k % 3]], .5), r, rot=(math.radians(90 + random.uniform(-20, 20)), random.uniform(-.4, .4), random.uniform(-.6, .6)))
        e.location = (random.uniform(-2, 2), random.uniform(-1, 1), 1 + k * .6); es.append(e)
    return {"vuelan": es}

def o_auriculares(r, col):
    P("tor", (1.6, .18), (0, 0, 2.6), M((0.1, 0.1, 0.12), .4), r, rot=(math.radians(90), 0, 0), v=48)
    for x in (-1.6, 1.6): P("cyl", (.75, .5), (x, 0, 1.5), M((0.1, 0.1, 0.12), .4), r, rot=(0, math.radians(90), 0)); P("tor", (.6, .06), (x * 1.17, 0, 1.5), M(_col(col), emit=5), r, rot=(0, math.radians(90), 0))

def o_motor(r, col):
    P("box", (3, 2, 2), (0, 0, 1.5), M((0.3, 0.3, 0.33), .3, 1), r, bisel=.1)
    pist = []
    for k in range(6):
        p = P("cyl", (.3, 1.2), ((k % 3) * 1 - 1, -.5 + (k // 3), 3), M((0.75, 0.75, 0.8), .2, 1), r); pist.append(p)
    P("box", (3.2, .2, .3), (0, -1.1, 1.8), M(_col(col), emit=3), r)
    return {"pistones": pist}

def o_tetera_fuego(r, col): return o_llama(r, col)

OBJ = {k[2:]: v for k, v in globals().items() if k.startswith("o_") and callable(v)}

# ---------------------------------------------------------------- movimientos y cámaras
def mover(r, mov, f0, f1, extra):
    z0 = r.location.z; L = r.location.copy(); d = f1 - f0
    if mov == "giro": clave(r, "rotation_euler", [(f0, r.rotation_euler.z), (f1, r.rotation_euler.z + math.radians(200))], "LINEAR", 2)
    elif mov == "sube":
        clave(r, "location", [(f0, (L.x, L.y, z0 - 8)), (f0 + 18, (L.x, L.y, z0))], "BACK"); clave(r, "rotation_euler", [(f0, -1.2), (f0 + 22, .15), (f1, -.15)], "SINE", 2)
    elif mov == "cae":
        clave(r, "location", [(f0, (L.x, L.y, z0 + 14)), (f0 + 16, (L.x, L.y, z0))], "BOUNCE")
        for fc in curvas_de(r):
            for kp in fc.keyframe_points: kp.easing = "EASE_OUT"
        clave(r, "rotation_euler", [(f0 + 16, .3), (f1, -.3)], "SINE", 2)
    elif mov == "flota":
        clave(r, "location", [(f0 + i * 18, (L.x, L.y, z0 + (.4 if i % 2 else -.1))) for i in range(int(d // 18) + 2)], "SINE")
        clave(r, "rotation_euler", [(f0, r.rotation_euler.z - .5), (f1, r.rotation_euler.z + .5)], "SINE", 2)
    elif mov == "late":
        clave(r, "scale", [(f0 + i * 10, (1.12,) * 3 if i % 2 else (1,) * 3) for i in range(int(d // 10) + 2)], "SINE")
    elif mov == "aparece":
        clave(r, "scale", [(f0, (.01,) * 3), (f0 + 14, (1,) * 3)], "BACK"); clave(r, "rotation_euler", [(f0, -2), (f0 + 20, 0), (f1, .3)], "SINE", 2)
    elif mov == "avanza":
        clave(r, "location", [(f0, (L.x - 9, L.y, z0)), (f1, (L.x + 9, L.y, z0))], "LINEAR")
    elif mov == "tiembla":
        clave(r, "location", [(f0 + i * 2, (L.x + random.uniform(-.15, .15), L.y, z0 + random.uniform(-.1, .1))) for i in range(int(d // 2) + 1)])
    elif mov == "inclina":
        clave(r, "rotation_euler", [(f0, (0, 0, 0)), (f0 + int(d * .5), (0, math.radians(-25), 0)), (f1, (0, math.radians(-90), 0))], "SINE")
    elif mov == "multiplica":
        pass   # lo hace la escena (copias)
    # animaciones propias del objeto
    for o in extra.get("giran", []): clave(o, "rotation_euler", [(f0, 0), (f1, 12)], "LINEAR", 1)
    for o in extra.get("giran_x", []): clave(o, "rotation_euler", [(f0, o.rotation_euler.y), (f1, o.rotation_euler.y + random.choice((-6, 6)))], "LINEAR", 1)
    if "helice" in extra: clave(extra["helice"], "rotation_euler", [(f0, 0), (f1, 80)], "LINEAR", 1)
    for o, _, a, b in extra.get("anim", []): clave(o, "scale", [(f0, a), (f1, b)], "LINEAR")
    if "tapa" in extra: clave(extra["tapa"], "rotation_euler", [(f0, 0), (f0 + 10, math.radians(-35)), (f0 + 16, 0), (f0 + 26, math.radians(-35)), (f0 + 30, 0)], "LINEAR", 1)
    if "tapa_cofre" in extra: clave(extra["tapa_cofre"], "rotation_euler", [(f0 + 6, 0), (f0 + 24, math.radians(-110))], "BACK", 0)
    if "tapa_sube" in extra: clave(extra["tapa_sube"], "location", [(f0 + 8, (0, 0, 2.05)), (f0 + 20, (0, -.8, 5)), (f1, (0, -1.6, 7))], "SINE")
    for o in extra.get("crecen", []):
        fa = f0 + random.randint(0, max(1, d // 2)); clave(o, "scale", [(f0, (.01,) * 3), (fa, (.01,) * 3), (fa + 12, (1,) * 3)], "BACK")
    for k, o in enumerate(extra.get("monta", [])):
        dst = o.location.copy(); fa = f0 + k * 3
        clave(o, "location", [(fa, (dst.x + random.uniform(-6, 6), dst.y - random.uniform(2, 6), dst.z + random.uniform(3, 7))), (fa + 14, dst)], "BACK")
    for o in extra.get("humo", []): clave(o, "scale", [(f0, (.01,) * 3), (f0 + 10 + extra["humo"].index(o) * 4, (1,) * 3)], "BACK")
    for o in extra.get("tiembla", []): clave(o, "scale", [(f0 + i * 3, (1, 1, random.uniform(.85, 1.15))) for i in range(d // 3 + 1)], "SINE")
    for m in extra.get("leds", []): parpadeo(m, [(1, 4)] + [(f0 + random.randint(0, d), random.choice((0, 6))) for _ in range(6)])
    if "aguja" in extra: clave(extra["aguja"], "rotation_euler", [(f0, math.radians(135)), (f0 + int(d * .7), math.radians(-120)), (f1, math.radians(-110))], "SINE", 1)
    for g, s in extra.get("engranajes", []): clave(g, "rotation_euler", [(f0, 0), (f1, 4 * s)], "LINEAR", 1)
    for o in extra.get("caen", []):
        L2 = o.location.copy(); fa = f0 + random.randint(0, 20); clave(o, "location", [(fa, (L2.x, L2.y, L2.z + 10)), (fa + 12, L2)], "BOUNCE")
    if "golpe" in extra: clave(extra["golpe"], "rotation_euler", [(f0 + 6, math.radians(-50)), (f0 + 12, math.radians(0)), (f0 + 26, math.radians(-50)), (f0 + 30, 0)], "EXPO", 0)
    for o in extra.get("botan", []): clave(o, "location", [(f0 + i * 7 + extra["botan"].index(o) * 2, (o.location.x, o.location.y, .55 + (1.2 if i % 2 else 0))) for i in range(d // 7)], "SINE")
    for o in extra.get("vuelan", []): clave(o, "rotation_euler", [(f0, o.rotation_euler.z), (f1, o.rotation_euler.z + random.uniform(-2, 2))], "LINEAR", 2)
    for o in extra.get("pistones", []):
        clave(o, "location", [(f0 + i * 3, (o.location.x, o.location.y, 3 + (.35 if (i + extra["pistones"].index(o)) % 2 else 0))) for i in range(d // 3)], "LINEAR")
    if "fuego" in extra: clave(extra["fuego"], "scale", [(f0 + i * 2, (1, 1, random.uniform(.7, 1.3))) for i in range(d // 2)])

def camara_v4(estilo, cx, cy, z, f0, f1, dist=8):
    if estilo == "empuje": return [(f0, (cx, cy - dist * 1.35, z + .5), (cx, cy, z)), (f1, (cx, cy - dist * .8, z + .2), (cx, cy, z))]
    if estilo == "orbita": return orbita(cx, cy, z, dist, -50, 40, f0, f1, zc=(z + .5, z + 1.5))
    if estilo == "grua": return [(f0, (cx + 1, cy - dist, .6), (cx, cy, z - .5)), (f1, (cx - 1, cy - dist * 1.1, z + 6), (cx, cy, z))]
    if estilo == "lateral": return [(f0, (cx - dist * .7, cy - dist * .9, z), (cx - 1, cy, z)), (f1, (cx + dist * .7, cy - dist * .9, z), (cx + 1, cy, z))]
    if estilo == "picado": return [(f0, (cx, cy - 1, z + dist * 1.3), (cx, cy, 0)), (f1, (cx, cy - dist, z + 1), (cx, cy, z))]
    if estilo == "contra": return [(f0, (cx - 1.5, cy - dist * .8, .3), (cx, cy, z + 1.5)), (f1, (cx + 1.5, cy - dist * .7, .4), (cx, cy, z + 1))]
    if estilo == "vuelo": return [(f0, (cx - dist * 1.6, cy - dist * 2, z + 6), (cx, cy, z)), (f1, (cx + dist * .3, cy - dist * .9, z), (cx, cy, z))]
    if estilo == "alejar": return [(f0, (cx, cy - dist * .55, z), (cx, cy, z)), (f1, (cx + .5, cy - dist * 1.5, z + 1.5), (cx, cy, z))]
    return [(f0, (cx - 1, cy - dist, z), (cx, cy, z)), (f1, (cx + 1, cy - dist * .9, z + .5), (cx, cy, z))]

def escena_v4(c, f0, f1, q):
    """q: amb, obj, mov, cam, color, n (copias), disp (fila|anillo|lluvia|pila), texto."""
    cx, cy, cz = c; col = q.get("color", "cian")
    ambiente(c, q.get("amb", "noche"), f0, f1, col if isinstance(col, str) else "cian")
    n = q.get("n", 1); disp = q.get("disp", "fila"); raices = []
    for k in range(n):
        if n == 1: loc = (cx, cy, cz)
        elif disp == "anillo": a = k * 6.28 / n; loc = (cx + math.cos(a) * 4, cy + math.sin(a) * 4 + 3, cz)
        elif disp == "lluvia": loc = (cx + random.uniform(-6, 6), cy + random.uniform(-1, 8), cz)
        elif disp == "pila": loc = (cx + random.uniform(-.3, .3), cy, cz + k * 1.2)
        else: loc = (cx + (k - (n - 1) / 2) * 3.6, cy + abs(k - (n - 1) / 2) * 1.5, cz)
        r = raiz("Objeto " + q["obj"], loc); ex = OBJ[q["obj"]](r, col) or {}
        if q.get("esc"): r.scale = (q["esc"],) * 3
        mover(r, q.get("mov", "flota") if n == 1 else (q.get("mov", "aparece")), f0 + (k * 4 if n > 1 else 0), f1, ex)
        raices.append(r)
    if q.get("texto"): T(q["texto"], (cx, cy + 3, cz + 7.5), min(1.4, 12 / max(4, len(q["texto"]))), M(NEON[col] if isinstance(col, str) else col, emit=5), ext=.1)
    if q.get("chispas"): chispas((cx, cy, cz + 2.5), f0, f1, 50, col if isinstance(col, str) else "amarillo", 4, (.5, 6))
    z = q.get("z", 2.6) * (q.get("esc", 1)); dist = q.get("dist", 5.6) * (q.get("esc", 1)) * (1.7 if n > 2 else 1.3 if n == 2 else 1)
    return camara_v4(q.get("cam", "empuje"), cx, cy, z, f0, f1, dist)

def o_bocadillo(r, col):
    pan = M((0.85, 0.6, 0.3), .7)
    P("cyl", (.9, 5), (0, 0, 1.2), pan, r, rot=(0, math.radians(90), 0)).scale = (1, 1, .55)
    P("box", (4.6, 1.5, .25), (0, 0, 1.3), M((0.8, 0.2, 0.15), .6), r)
    P("box", (4.7, 1.6, .12), (0, 0, 1.5), M((0.3, 0.6, 0.2), .7), r)
    P("cyl", (.9, 5), (0, 0, 1.9), pan, r, rot=(0, math.radians(90), 0)).scale = (1, 1, .5)
OBJ["bocadillo"] = o_bocadillo

# ---------------------------------------------------------------- maquetas de piezas (el producto montado pieza a pieza)
def _forma(nombre, x, y, z):
    import math as m
    if nombre == "cohete":
        rr = m.hypot(x - 6, y - 6)
        if z < 12 and rr < 3.3: return "rojo" if ((z // 2) + (1 if (x - 6) * (y - 6) > 0 else 0)) % 2 else "blanco"
        if 12 <= z < 17 and rr < 3.3 * (17 - z) / 5: return "rojo"
        if z < 4 and rr < 5.6 and (abs(x - 6) < .6 or abs(y - 6) < .6): return "rojo"
        return None
    if nombre in ("coche", "coche_largo", "coche_alto"):
        L = 18 if nombre == "coche_largo" else 15; A = 3 if nombre == "coche_alto" else 2
        if z == 0: return "negro" if (x in (2, 3, L - 4, L - 3) and y in (0, 6)) else None
        if 1 <= z <= A and 0 <= x < L and 0 <= y < 7: return "luz" if (x == 0 and y in (1, 5) and z == A) else "c"
        if A < z <= A + 2 and 5 <= x < L - 5 and 1 <= y < 6: return "cristal" if z == A + 1 else "c"
        return None
    if nombre == "kart":
        if z == 0: return "negro" if (x in (0, 1, 8, 9) and y in (0, 1, 6, 7)) else None
        if z == 1 and 1 <= x < 9 and 1 <= y < 7: return "c"
        if 2 <= z <= 3 and 5 <= x < 7 and 2 <= y < 6: return "c"
        if z == 2 and x == 2 and 3 <= y < 5: return "negro"
        return None
    if nombre == "casco":
        if z < 1 or z > 10: return None
        if ((x - 6) / 5.5) ** 2 + ((y - 6) / 6) ** 2 + ((z - 4) / 6) ** 2 > 1: return None
        if ((x - 6) / 4.6) ** 2 + ((y - 6) / 5.1) ** 2 + ((z - 4) / 5.1) ** 2 < 1: return None
        if y < 4 and 3 <= z <= 5: return "cristal"
        return "verde" if z == 7 else "azul" if z == 8 else "amarillo"
    if nombre == "caseta":
        if 0 <= z < 5 and 0 <= x < 8 and 0 <= y < 9:
            if y == 0 and 3 <= x < 5 and z < 4: return None
            return "rojo"
        if 5 <= z < 9 and abs(x - 3.5) < (9 - z) and 0 <= y < 9: return "rojo_osc"
        return None
    if nombre == "avion":
        if abs(x - 7) < 1.6 and abs(z - 3) < 1.6 and 0 <= y < 14: return "c"
        if z in (2, 6) and 0 <= x < 15 and 4 <= y < 7: return "blanco"
        if 12 <= y < 14 and 3 <= z < 7 and abs(x - 7) < .6: return "c"
        if y == 0 and z == 3 and 4 <= x < 11: return "negro"
        return None
    if nombre == "robot":
        if z < 6 and (3 <= x < 5 or 6 <= x < 8) and 2 <= y < 4: return "c"
        if 6 <= z < 12 and 2 <= x < 9 and 1 <= y < 5: return "c"
        if 6 <= z < 11 and (0 <= x < 2 or 9 <= x < 11) and 2 <= y < 4: return "c"
        if 12 <= z < 15 and 4 <= x < 7 and 1 <= y < 5: return "luz" if (y == 1 and z == 13 and x in (4, 6)) else "c"
        return None
    if nombre == "consola":
        if 0 <= x < 8 and 0 <= y < 3 and 0 <= z < 13:
            if y == 0 and 2 <= x < 6 and 7 <= z < 11: return "pantalla"
            if y == 0 and z == 3 and x in (5, 6): return "rojo"
            if y == 0 and z in (3, 4) and x in (1, 2): return "negro"
            return "c"
        return None
    if nombre == "figura":
        if z < 6 and ((x - 5) / 3.2) ** 2 + ((y - 4) / 2.6) ** 2 + ((z - 3) / 3.2) ** 2 < 1: return "c"
        if 6 <= z < 13 and ((x - 5) / 4.2) ** 2 + ((y - 4) / 3.4) ** 2 + ((z - 9.5) / 3.6) ** 2 < 1:
            if y < 2 and z in (10, 11) and x in (3, 7): return "negro"
            return "c"
        if 9 <= z < 14 and (x in (0, 1, 9, 10)) and 3 <= y < 5: return "c"
        return None
    if nombre == "figuras":
        for k, (ox, cc) in enumerate(((0, "verde"), (8, "gris"), (15, "naranja"))):
            h = (12, 9, 6)[k]; w = (3.4, 2.6, 2)[k]
            if ((x - ox - 3) / w) ** 2 + ((y - 3) / 2.5) ** 2 + ((z - h / 2) / (h / 2)) ** 2 < 1: return cc
        return None
    return None

_PAL = {"rojo": (0.8, 0.05, 0.05), "rojo_osc": (0.5, 0.03, 0.03), "blanco": (0.92, 0.92, 0.92), "negro": (0.03, 0.03, 0.03), "cristal": (0.05, 0.1, 0.15),
        "luz": (1, 0.95, 0.7), "verde": (0.1, 0.55, 0.15), "azul": (0.05, 0.25, 0.75), "amarillo": (0.98, 0.78, 0.05), "gris": (0.5, 0.5, 0.52),
        "naranja": (1, 0.45, 0.05), "pantalla": (0.45, 0.6, 0.15)}

def ladrillos_forma(c, f0, f1, forma="coche", color="rojo"):
    """La maqueta se monta capa a capa con piezas de construcción que caen encajando."""
    cx, cy, cz = c; u = .42; h = .5
    ambiente(c, "estudio", f0, f1, "amarillo")
    P("box", (14, 14, .2), (cx, cy, cz + .1), M((0.12, 0.45, 0.18), .4), None)
    pal = dict(_PAL); pal["c"] = NEON.get(color, _PAL.get(color, (0.8, 0.05, 0.05))) if isinstance(color, str) else tuple(color)
    mats = {}
    vox = {}
    for z in range(20):
        for x in range(22):
            for y in range(12):
                k = _forma(forma, x, y, z)
                if k: vox[(x, y, z)] = k
    if not vox: return [(f0, (cx, cy - 10, 3), (cx, cy, 2)), (f1, (cx, cy - 9, 3), (cx, cy, 2))]
    xs = [p[0] for p in vox]; ys = [p[1] for p in vox]; zs = [p[2] for p in vox]
    ox, oy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2; nz = max(zs) + 1
    import bmesh as _bm
    step = max(2, int((f1 - f0) * .7 / nz))
    for z in range(nz):
        bm = _bm.new(); idx = {}
        me = bpy.data.meshes.new(f"capa{z}"); ob = bpy.data.objects.new(f"Capa {z}", me); bpy.context.collection.objects.link(ob)
        for (x, y, zz), k in vox.items():
            if zz != z: continue
            if k not in idx:
                if k not in mats: mats[k] = M(pal[k], .25 if k != "luz" else .2, 0, emit=4 if k == "luz" else 0)
                idx[k] = len(ob.data.materials); ob.data.materials.append(mats[k])
            mi = idx[k]
            g = _bm.ops.create_cube(bm, size=1)["verts"]
            for v in g: v.co = Vector(((v.co.x * .98 + x - ox) * u, (v.co.y * .98 + y - oy) * u, (v.co.z * .98 + .5) * h))
            for f in {f for v in g for f in v.link_faces}: f.material_index = mi
            if (x, y, z + 1) not in vox:
                cyl = _bm.ops.create_cone(bm, cap_ends=True, segments=10, radius1=u * .3, radius2=u * .3, depth=h * .35)["verts"]
                for v in cyl: v.co = Vector((v.co.x + (x - ox) * u, v.co.y + (y - oy) * u, v.co.z + h + h * .17))
                for f in {f for v in cyl for f in v.link_faces}: f.material_index = mi
        bm.to_mesh(me); bm.free()
        ob.location = (cx, cy, cz + .2 + z * h)
        fa = f0 + z * step
        clave(ob, "location", [(fa, (cx, cy, cz + .2 + z * h + 6)), (fa + 8, (cx, cy, cz + .2 + z * h))], "BOUNCE")
        clave(ob, "scale", [(max(1, fa - 1), (0, 0, 0)), (fa, (1, 1, 1))], "CONSTANT")
    alto = nz * h; ancho = max(max(xs) - min(xs), max(ys) - min(ys)) * u
    d = max(alto, ancho) * 1.5 + 3
    return orbita(cx, cy, alto * .5, d, -45, 35, f0, f1, zc=(alto * .45 + 1, alto * .8 + 1.5))
