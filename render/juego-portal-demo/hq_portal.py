# Escenas hechas a mano para la demo de Portal (alta calidad). Se cargan dentro de escena3d_lib.py.
# Cada función devuelve (claves de cámara, distancia de enfoque, apertura, lente).
# Sin temblor de cámara: movimientos suaves y continuos.

NAR = (1.0, 0.42, 0.05)
AZU = (0.05, 0.45, 1.0)

def _m(nombre, color, rough=.5, metal=0., emit=0.):
    return mat_emision(nombre, color, emit) if emit else mat_brillante(nombre, color, rough, metal)

def _caja(loc, dim, mat, padre=None, bisel=0, rot=(0, 0, 0)):
    o = caja("Pieza", loc, dim, mat)
    if bisel:
        b = o.modifiers.new("bisel", "BEVEL"); b.width = bisel; b.segments = 3
    o.rotation_euler = rot
    if padre is not None:
        mw = o.matrix_world.copy(); o.parent = padre; o.matrix_world = mw
    return o

def mat_portal(nombre, color):
    """Interior del portal: remolino que gira, oscuro en el centro y brillante en el borde."""
    m, n, L = mat_nodos(nombre)
    tc = n.new("ShaderNodeTexCoord")
    mp = n.new("ShaderNodeMapping"); L.new(tc.outputs["Generated"], mp.inputs[0]); mp.inputs["Location"].default_value = (-.5, -.5, 0)
    vm = n.new("ShaderNodeVectorMath"); vm.operation = "LENGTH"; L.new(mp.outputs[0], vm.inputs[0])
    nz = n.new("ShaderNodeTexNoise"); nz.noise_dimensions = "4D"; nz.inputs["Scale"].default_value = 6; nz.inputs["Distortion"].default_value = 3
    L.new(mp.outputs[0], nz.inputs["Vector"])
    nz.inputs["W"].default_value = 0; nz.inputs["W"].keyframe_insert("default_value", frame=1)
    nz.inputs["W"].default_value = 40; nz.inputs["W"].keyframe_insert("default_value", frame=3000)
    for fc in m.node_tree.animation_data.action.fcurves if m.node_tree.animation_data and getattr(m.node_tree.animation_data.action, "fcurves", None) else []:
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
    mezcla = n.new("ShaderNodeMath"); mezcla.operation = "MULTIPLY"; L.new(vm.outputs["Value"], mezcla.inputs[0]); mezcla.inputs[1].default_value = 2.2
    suma = n.new("ShaderNodeMath"); suma.operation = "ADD"; L.new(mezcla.outputs[0], suma.inputs[0]); L.new(nz.outputs["Fac"], suma.inputs[1])
    rp = n.new("ShaderNodeValToRGB"); L.new(suma.outputs[0], rp.inputs[0])
    e = rp.color_ramp.elements; e[0].position = .55; e[0].color = (*[c * .05 for c in color], 1); e[1].position = 1.4 / 1.6; e[1].color = (*color, 1)
    e.new(1.0).color = (*[min(1, c * 1.3 + .25) for c in color], 1)
    em = n.new("ShaderNodeEmission"); L.new(rp.outputs[0], em.inputs[0]); em.inputs[1].default_value = 2.2
    o = n.new("ShaderNodeOutputMaterial"); L.new(em.outputs[0], o.inputs[0]); return m

def portal(loc, color, f_abre, rot=(math.radians(90), 0, 0), tam=1.0, luz=True, nombre="Portal"):
    """Portal ovalado con borde brillante. Se abre con un pequeño rebote en f_abre."""
    r = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(r); r.location = loc; r.rotation_euler = rot
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=1, fill_type="NGON"); d = bpy.context.object; d.data.materials.append(mat_portal(nombre + " int", color))
    d.parent = r; d.location = (0, 0, 0); d.scale = (.62 * tam, 1.0 * tam, 1)
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=.045, major_segments=96, minor_segments=12); b = bpy.context.object
    b.data.materials.append(mat_emision(nombre + " borde", color, 4.5)); b.parent = r; b.location = (0, 0, 0); b.scale = (.62 * tam, 1.0 * tam, 1)
    if luz:
        bpy.ops.object.light_add(type="POINT", location=(0, 0, 0)); l = bpy.context.object; l.parent = r; l.location = (0, 0, .6)
        l.data.color = color; l.data.shadow_soft_size = 1.2; clave(l.data, "energy", [(1, 0), (f_abre, 0), (f_abre + 6, 900 * tam), (f_abre + 14, 500 * tam)])
    clave(r, "scale", [(1, (.001, .001, .001)), (max(1, f_abre - 1), (.001, .001, .001)), (f_abre + 10, (1.08, 1.08, 1.08)), (f_abre + 16, (1, 1, 1))], "SINE")
    return r

def persona(loc, color, alto=1.75, padre=None, nombre="Persona", pelo=None):
    """Figura estilizada (cuerpo de cápsula, cabeza y brazos), sin rasgos de nadie real."""
    r = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(r); r.location = loc
    piel = _m("piel", (0.85, 0.65, 0.5), .6); ropa = _m("ropa", color, .55)
    bpy.ops.mesh.primitive_cylinder_add(radius=.2 * alto / 1.75, depth=.78 * alto / 1.75, vertices=24); t = bpy.context.object; t.data.materials.append(ropa); t.parent = r; t.location = (0, 0, 1.08 * alto / 1.75)
    bv = t.modifiers.new("b", "BEVEL"); bv.width = .08; bv.segments = 4
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.13 * alto / 1.75, segments=24, ring_count=16); h = bpy.context.object; h.data.materials.append(piel); h.parent = r; h.location = (0, 0, 1.62 * alto / 1.75)
    bpy.ops.object.shade_smooth()
    for x in (-.045, .045):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.018 * alto / 1.75, segments=12, ring_count=8); ey = bpy.context.object; ey.data.materials.append(_m("ojo", (0.02, 0.02, 0.02), .3)); ey.parent = r
        ey.location = (x * alto / 1.75, -.12 * alto / 1.75, 1.64 * alto / 1.75)
    if pelo:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.138 * alto / 1.75, segments=24, ring_count=16); p = bpy.context.object; p.data.materials.append(_m("pelo", pelo, .7)); p.parent = r
        p.location = (0, .02, 1.66 * alto / 1.75); p.scale = (1, 1, .8); bpy.ops.object.shade_smooth()
    for x in (-.09, .09):
        bpy.ops.mesh.primitive_cylinder_add(radius=.075 * alto / 1.75, depth=.7 * alto / 1.75, vertices=16); g = bpy.context.object; g.data.materials.append(_m("pantalón", (0.08, 0.09, 0.12), .7)); g.parent = r; g.location = (x * alto / 1.75, 0, .35 * alto / 1.75)
    for x in (-.25, .25):
        bpy.ops.mesh.primitive_cylinder_add(radius=.055 * alto / 1.75, depth=.62 * alto / 1.75, vertices=16); a = bpy.context.object; a.data.materials.append(ropa); a.parent = r; a.location = (x * alto / 1.75, 0, 1.12 * alto / 1.75)
        a.rotation_euler.y = math.radians(8 if x > 0 else -8)
    if padre is not None: r.parent = padre
    return r

def pantalla_codigo(loc, ancho, alto, color, padre=None, rot=(math.radians(90), 0, 0)):
    """Pantalla encendida con líneas de «código» de colores."""
    s = _caja(loc, (ancho, .02, alto), _m("pantalla", (0.02, 0.03, 0.05), emit=.6), padre)
    for i in range(int(alto / .09)):
        w = random.uniform(.15, .8) * ancho
        _caja((loc[0] - ancho / 2 + .05 * ancho + w / 2 + random.choice((0, .08, .16)) * ancho, loc[1] - .015, loc[2] + alto / 2 - .07 - i * .09), (w, .005, .03),
              _m("línea", random.choice([color, (0.6, 0.8, 1.0), (0.9, 0.9, 0.9)]), emit=2.2), padre)
    return s

def cubo_pruebas(loc, padre=None, nombre="Cubo"):
    """Cubo gris con cantos y círculo central de luz (genérico)."""
    r = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(r); r.location = loc
    c = _caja((0, 0, 0), (.7, .7, .7), _m("cubo", (0.55, 0.56, 0.58), .35, .4), None, .06); c.parent = r; c.location = (0, 0, 0)
    for ax in range(3):
        for sgn in (-1, 1):
            rot = [(0, 0, 0), (math.radians(90), 0, 0), (0, math.radians(90), 0)][ax]
            pos = [0, 0, 0]; pos[[2, 1, 0][ax]] = sgn * .352
            bpy.ops.mesh.primitive_torus_add(major_radius=.17, minor_radius=.025, major_segments=32, minor_segments=8, location=(0, 0, 0)); t = bpy.context.object
            t.data.materials.append(mat_emision("aro cubo", (0.9, 0.95, 1.0), 4)); t.parent = r; t.location = tuple(pos); t.rotation_euler = rot
    if padre is not None: r.parent = padre
    return r

def volumen(c, dens=.012, color=(0.75, 0.8, 1.0), tam=60):
    """Niebla suave para que se vean los haces de luz."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=c); v = bpy.context.object; v.scale = (tam, tam, tam / 3); v.name = "Volumen"
    m, n, L = mat_nodos("niebla vol"); pv = n.new("ShaderNodeVolumePrincipled"); pv.inputs["Density"].default_value = dens; pv.inputs["Color"].default_value = (*color, 1)
    o = n.new("ShaderNodeOutputMaterial"); L.new(pv.outputs[0], o.inputs["Volume"]); v.data.materials.append(m)

def foco_luz(loc, mira, energia, color=(1, 1, 1), angulo=40, blend=.4, tam=.3):
    bpy.ops.object.light_add(type="SPOT", location=loc); l = bpy.context.object; l.data.energy = energia; l.data.color = color
    l.data.spot_size = math.radians(angulo); l.data.spot_blend = blend; l.data.shadow_soft_size = tam
    d = Vector(mira) - Vector(loc); l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); return l

def area(loc, mira, energia, tam=4, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.object; l.data.energy = energia; l.data.size = tam; l.data.color = color
    d = Vector(mira) - Vector(loc); l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); return l

def suave(o):
    for fc in curvas_de(o):
        for kp in fc.keyframe_points: kp.interpolation = "BEZIER"; kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"

# ---------------------------------------------------------------- 0. Aula de noche: se abre un portal (el gancho)
def hq_aula(c, f0, f1, q, p):
    cx, cy, cz = c; d = f1 - f0
    madera = _m("suelo madera", (0.32, 0.2, 0.11), .45); pared = _m("pared aula", (0.55, 0.57, 0.6), .8)
    _caja((cx, cy + 4, cz - .05), (14, 18, .1), madera)
    _caja((cx, cy + 9, cz + 2.5), (14, .2, 5), pared); _caja((cx - 6, cy + 4, cz + 2.5), (.2, 18, 5), pared); _caja((cx + 6, cy + 4, cz + 2.5), (.2, 18, 5), pared)
    _caja((cx, cy + 4, cz + 5), (14, 18, .2), _m("techo", (0.4, 0.42, 0.45), .9))
    _caja((cx, cy + 8.88, cz + 2.4), (6, .05, 2), _m("pizarra", (0.06, 0.14, 0.1), .9))
    for i, t in enumerate(("CLASE DE", "VIDEOJUEGOS")): texto3d(t, (cx, cy + 8.84, cz + 2.9 - i * .5), .32, _m("tiza", (0.9, 0.9, 0.85), emit=.8), ext=.005)
    # ventana con luz de luna
    _caja((cx - 5.95, cy + 2, cz + 2.8), (.05, 3, 1.8), _m("ventana", (0.25, 0.35, 0.6), emit=1.2))
    foco_luz((cx - 9, cy + 2, cz + 4.5), (cx - 1, cy + 3, cz), 9000, (0.55, 0.65, 1.0), 35, .6, .5)
    # 7 mesas con monitores encendidos
    mesa = _m("mesa", (0.6, 0.6, 0.62), .4, .3); silla = _m("silla", (0.1, 0.12, 0.2), .6)
    for k in range(7):
        x = cx + (-3.6 if k % 2 == 0 else 1.2) + (0 if k % 2 == 0 else 0); y = cy + 1.2 + (k // 2) * 2.1
        if k == 6: x, y = cx + 3.6, cy + 1.2
        _caja((x, y, cz + .74), (1.6, .8, .05), mesa)
        for dx in (-.7, .7): _caja((x + dx, y, cz + .37), (.05, .7, .74), mesa)
        _caja((x, y + .15, cz + 1.05), (.75, .08, .5), _m("monitor", (0.05, 0.05, 0.06), .3), None, .02)
        pantalla_codigo((x, y + .1, cz + 1.05), .66, .42, NAR if k % 2 else AZU)
        _caja((x, y - .75, cz + .45), (.5, .5, .06), silla); _caja((x, y - 1.0, cz + .75), (.5, .06, .6), silla)
        bpy.ops.object.light_add(type="AREA", location=(x, y - .1, cz + 1.05)); l = bpy.context.object; l.data.energy = 25; l.data.size = .7
        l.data.color = (0.6, 0.75, 1.0); l.rotation_euler = (math.radians(-90), 0, 0)
    # los portales se abren en la pared del fondo y en la lateral; sale un cubo
    fa = f0 + 8; fb = f0 + int(d * .38)
    portal((cx + 2.2, cy + 8.85, cz + 2.0), NAR, fa, rot=(math.radians(90), 0, 0), tam=1.25, nombre="Portal naranja")
    portal((cx - 5.85, cy + 5.2, cz + 2.0), AZU, fb, rot=(math.radians(90), 0, math.radians(90)), tam=1.25, nombre="Portal azul")
    cu = cubo_pruebas((cx + 2.2, cy + 8.9, cz + 2.0))
    clave(cu, "location", [(1, (cx + 2.2, cy + 9.6, cz + 2)), (fa + 10, (cx + 2.2, cy + 9.6, cz + 2)), (fa + 22, (cx + 1.0, cy + 6.0, cz + 2.2)), (fa + 40, (cx - .2, cy + 4.6, cz + .36))])
    clave(cu, "rotation_euler", [(fa + 10, (0, 0, 0)), (fa + 40, (math.radians(200), math.radians(90), math.radians(40)))])
    volumen((cx, cy + 4, cz + 2), .02)
    claves = [(f0, (cx + .4, cy - 4.2, cz + 1.5), (cx + 1.4, cy + 8, cz + 1.9)), (f0 + int(d * .5), (cx + .1, cy - 2.6, cz + 1.6), (cx + .6, cy + 8, cz + 1.9)), (f1, (cx - .4, cy - 1.6, cz + 1.7), (cx - 1.5, cy + 7, cz + 1.9))]
    return claves, 9, 2.8, 26

# ---------------------------------------------------------------- 1. Narbacular Drop: princesa en una mazmorra con dos portales
def princesa(loc):
    r = bpy.data.objects.new("Princesa", None); bpy.context.collection.objects.link(r); r.location = loc
    bpy.ops.mesh.primitive_cone_add(radius1=.42, radius2=.12, depth=.95, vertices=32); v = bpy.context.object; v.data.materials.append(_m("vestido", (0.85, 0.3, 0.55), .5)); v.parent = r; v.location = (0, 0, .48)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.17, segments=24, ring_count=16); h = bpy.context.object; h.data.materials.append(_m("piel", (0.88, 0.68, 0.55), .6)); h.parent = r; h.location = (0, 0, 1.12); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.18, segments=24, ring_count=16); pe = bpy.context.object; pe.data.materials.append(_m("pelo", (0.55, 0.3, 0.1), .7)); pe.parent = r; pe.location = (0, .04, 1.16); pe.scale = (1, 1, .85); bpy.ops.object.shade_smooth()
    oro = _m("oro", (1, .78, .3), .2, 1)
    bpy.ops.mesh.primitive_cylinder_add(radius=.11, depth=.08, vertices=16); co = bpy.context.object; co.data.materials.append(oro); co.parent = r; co.location = (0, 0, 1.33)
    for a in range(5):
        bpy.ops.mesh.primitive_cone_add(radius1=.03, depth=.1, vertices=4); pk = bpy.context.object; pk.data.materials.append(oro); pk.parent = r; pk.location = (math.cos(a * 1.256) * .1, math.sin(a * 1.256) * .1, 1.41)
    return r

def hq_mazmorra(c, f0, f1, q, p):
    cx, cy, cz = c; d = f1 - f0
    piedra = _m("piedra", (0.32, 0.3, 0.28), .85); piedra2 = _m("piedra 2", (0.25, 0.23, 0.22), .9)
    _caja((cx, cy + 6, cz - .1), (8, 24, .2), _m("suelo losas", (0.2, 0.19, 0.18), .7))
    for x in (-3, 3):   # paredes de bloques
        for j in range(12):
            for k in range(5):
                _caja((cx + x, cy - 4 + j * 1.6 + (k % 2) * .8, cz + .3 + k * .62), (.6, 1.55, .58), piedra if (j + k) % 3 else piedra2, None, .04)
    for j in range(14): _caja((cx, cy - 4 + j * 1.6, cz + 3.4), (6.6, .5, .3), piedra2)   # vigas del techo
    # antorchas con fuego que parpadea suave
    for j, x in ((1, -2.65), (3, 2.65), (5, -2.65), (7, 2.65)):
        y = cy - 2 + j * 2.4
        _caja((cx + x, y, cz + 1.9), (.12, .12, .5), _m("antorcha", (0.25, 0.15, 0.07), .8))
        bpy.ops.mesh.primitive_cone_add(radius1=.12, depth=.35, vertices=12, location=(cx + x, y, cz + 2.3)); fl = bpy.context.object; fl.data.materials.append(mat_emision("fuego", (1, .5, .12), 20))
        bpy.ops.object.light_add(type="POINT", location=(cx + x * .85, y, cz + 2.4)); l = bpy.context.object; l.data.color = (1, .55, .2); l.data.shadow_soft_size = .3
        clave(l.data, "energy", [(f0 + i * 6, random.uniform(260, 360)) for i in range(d // 6 + 2)], "SINE")
    # portal naranja en el muro del fondo y azul en la pared lateral, más adelante
    fa = f0 + int(d * .3); fb = f0 + int(d * .45)
    portal((cx, cy + 10, cz + 1.3), NAR, fa, tam=1.1, nombre="Portal naranja")
    portal((cx + 2.68, cy + 3.5, cz + 1.3), AZU, fb, rot=(math.radians(90), 0, math.radians(90)), tam=1.1, nombre="Portal azul")
    pr = princesa((cx - .3, cy + 2, cz))
    fe = f0 + int(d * .72)
    clave(pr, "location", [(f0, (cx - .6, cy + 1.0, cz)), (fe, (cx, cy + 9.6, cz)), (fe + 1, (cx + 2.3, cy + 3.5, cz)), (f1, (cx + 1.2, cy + 2.6, cz))])
    clave(pr, "rotation_euler", [(f0, (0, 0, 0)), (fe, (0, 0, 0)), (fe + 1, (0, 0, math.radians(110))), (f1, (0, 0, math.radians(150)))])
    for fc in curvas_de(pr):
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
    # saltitos al andar
    volumen((cx, cy + 6, cz + 1.5), .03, (1, .8, .6))
    claves = [(f0, (cx - 1.6, cy - 3.6, cz + 1.4), (cx, cy + 6, cz + 1.0)), (fe, (cx - .8, cy + 1.0, cz + 1.6), (cx + .5, cy + 8, cz + 1.0)), (f1, (cx - 1.2, cy - .2, cz + 1.4), (cx + 2, cy + 3.5, cz + 1.0))]
    return claves, 6, 2.2, 28

# ---------------------------------------------------------------- 2. Feria de empleo: los de la empresa se paran en su stand
def hq_feria(c, f0, f1, q, p):
    cx, cy, cz = c; d = f1 - f0
    _caja((cx, cy + 8, cz - .05), (30, 40, .1), _m("moqueta", (0.12, 0.13, 0.2), .9))
    _caja((cx, cy + 22, cz + 5), (30, .2, 10), _m("pared pabellón", (0.15, 0.16, 0.2), .9))
    cols = [(0.85, 0.2, 0.25), (0.2, 0.6, 0.35), (0.85, 0.65, 0.1), (0.4, 0.3, 0.8), (0.15, 0.55, 0.85), (0.8, 0.4, 0.15)]
    for k in range(6):   # stands a los lados del pasillo
        lado = -1 if k % 2 == 0 else 1; y = cy + 3 + (k // 2) * 5
        x = cx + lado * 4.2
        _caja((x, y, cz + .45), (2.4, .9, .9), _m("mostrador", (0.9, 0.9, 0.92), .4))
        _caja((x + lado * 1.0, y, cz + 1.6), (.06, 2.6, 3.2), _m("lona", cols[k], .6))
        _caja((x, y + 1.3, cz + 2.6), (2.6, .06, .6), _m("rótulo", cols[k], emit=1.5))
        for j in range(random.randint(1, 3)): persona((x + random.uniform(-.8, .8), y - 1.4 - random.uniform(0, .8), cz), random.choice(cols), random.uniform(1.6, 1.85), nombre="Visitante")
    # nuestro stand, al fondo y en el centro, con la demo de los portales en pantalla
    sx, sy = cx, cy + 14
    _caja((sx, sy, cz + .45), (3.2, 1.0, .9), _m("mostrador 2", (0.95, 0.95, 0.97), .35))
    _caja((sx, sy + .8, cz + 2.2), (3.4, .08, 2.6), _m("lona 2", (0.12, 0.12, 0.14), .6))
    texto3d("NARBACULAR DROP", (sx, sy + .74, cz + 3.25), .3, _m("rótulo 2", (1, 1, 1), emit=3), ext=.01)
    pantalla_codigo((sx, sy + .7, cz + 1.95), 2.0, 1.1, NAR)
    portal((sx - .5, sy + .66, cz + 2.0), NAR, f0 + 4, tam=.4, luz=False, nombre="Mini naranja"); portal((sx + .5, sy + .66, cz + 2.0), AZU, f0 + 8, tam=.4, luz=False, nombre="Mini azul")
    for k in range(7): persona((sx - 1.5 + k * .5, sy + .2 + (k % 2) * .15, cz), (0.2, 0.25, 0.35), 1.7, nombre="Estudiante", pelo=(0.15, 0.1, 0.05))
    # dos visitantes con acreditación naranja se acercan y se quedan mirando
    for k, x in enumerate((-.6, .6)):
        v = persona((sx + x, sy - 6, cz), (0.08, 0.08, 0.1), 1.82, nombre="Reclutador", pelo=(0.1, 0.08, 0.05))
        _caja((0, 0, 0), (.16, .02, .22), _m("acreditación", NAR, emit=2), v).location = (0, -.22, 1.2)
        clave(v, "location", [(f0, (sx + x, sy - 6, cz)), (f0 + int(d * .55), (sx + x * .9, sy - 1.6, cz)), (f1, (sx + x * .9, sy - 1.5, cz))], "SINE")
    for x in (-8, 0, 8): area((cx + x, cy + 8, cz + 9), (cx + x, cy + 8, cz), 6000, 8, (1, .97, .9))
    foco_luz((sx, sy - 4, cz + 6), (sx, sy + .5, cz + 1.5), 4000, (1, .85, .6), 30, .5)
    volumen((cx, cy + 10, cz + 3), .008)
    claves = [(f0, (cx + .2, cy - 4, cz + 1.7), (cx, cy + 14, cz + 1.6)), (f1, (cx + .6, cy + 9.2, cz + 1.65), (sx, sy, cz + 1.7))]
    return claves, 5, 2.4, 30

# ---------------------------------------------------------------- 3. La sala de reuniones: alguien escucha al fondo, en sombra
def hq_sala(c, f0, f1, q, p):
    cx, cy, cz = c; d = f1 - f0
    _caja((cx, cy + 5, cz - .05), (12, 18, .1), _m("parquet", (0.35, 0.25, 0.16), .35))
    for x in (-5, 5): _caja((cx + x, cy + 5, cz + 2), (.2, 18, 4), _m("pared sala", (0.22, 0.23, 0.26), .8))
    _caja((cx, cy + 12, cz + 2), (12, .2, 4), _m("pared fondo", (0.18, 0.19, 0.22), .8))
    _caja((cx, cy + 5, cz + 4), (12, 18, .2), _m("techo sala", (0.3, 0.3, 0.32), .9))
    # cristalera con la ciudad de noche
    _caja((cx - 4.88, cy + 5, cz + 2.1), (.05, 9, 2.6), _m("cristal noche", (0.08, 0.12, 0.25), emit=.6))
    for k in range(40):
        _caja((cx - 4.86, cy + .8 + random.uniform(0, 8.5), cz + 1 + random.uniform(0, 2.2)), (.02, .08, .05), _m("ventanita", random.choice([(1, .8, .4), (.6, .8, 1)]), emit=4))
    # mesa larga
    _caja((cx, cy + 5, cz + .76), (2.2, 9, .08), _m("mesa sala", (0.15, 0.1, 0.07), .25), None, .02)
    for y in (1.2, 8.8):
        for x in (-.9, .9): _caja((cx + x, cy + y, cz + .37), (.08, .08, .74), _m("pata", (0.1, 0.1, 0.1), .4, .6))
    for k in range(6):
        for x in (-1.5, 1.5): _caja((cx + x, cy + 2 + k * 1.2, cz + .5), (.55, .55, .9), _m("silla sala", (0.08, 0.08, 0.09), .5), None, .05)
    # los 7 estudiantes, de pie en este extremo, con la demo proyectada en la pared del fondo
    for k in range(7): persona((cx - 1.8 + k * .6, cy + .1 + (k % 2) * .25, cz), [(0.2, 0.3, 0.5), (0.5, 0.2, 0.2), (0.25, 0.45, 0.3)][k % 3], random.uniform(1.65, 1.8), nombre="Estudiante", pelo=random.choice([(0.1, 0.07, 0.04), (0.35, 0.2, 0.08), (0.05, 0.05, 0.05)]))
    pr = _caja((cx, cy + 11.88, cz + 2.3), (3.6, .02, 2.0), _m("proyección", (0.9, 0.92, 0.95), emit=.9))
    portal((cx - .7, cy + 11.85, cz + 2.3), NAR, f0 + 2, tam=.55, luz=False, nombre="Proy naranja"); portal((cx + .7, cy + 11.85, cz + 2.3), AZU, f0 + 2, tam=.55, luz=False, nombre="Proy azul")
    # al fondo, en la cabecera, alguien sentado en sombra; una luz se enciende poco a poco sobre él
    sil = persona((cx, cy + 10.2, cz), (0.06, 0.06, 0.07), 1.8, nombre="El jefe", pelo=(0.08, 0.06, 0.04)); sil.location.z = cz - .45
    _caja((cx, cy + 10.5, cz + .9), (.75, .1, 1.3), _m("sillón", (0.05, 0.05, 0.05), .4), None, .06)
    l = foco_luz((cx, cy + 9.2, cz + 3.9), (cx, cy + 10.2, cz + 1.1), 0, (1, .85, .65), 28, .7, .2)
    clave(l.data, "energy", [(f0, 0), (f0 + int(d * .35), 0), (f0 + int(d * .8), 1400)], "SINE")
    area((cx, cy + 2, cz + 3.8), (cx, cy + 4, cz), 120, 3, (0.8, 0.85, 1))
    volumen((cx, cy + 5, cz + 2), .025)
    claves = [(f0, (cx + .9, cy - 2.2, cz + 1.8), (cx, cy + 8, cz + 1.4)), (f1, (cx + .3, cy + 4.5, cz + 1.4), (cx, cy + 10.2, cz + 1.0))]
    return claves, 5.5, 1.8, 35

# ---------------------------------------------------------------- 4. Contratados: caen siete acreditaciones sobre la mesa
def hq_contrato(c, f0, f1, q, p):
    cx, cy, cz = c; d = f1 - f0
    _caja((cx, cy, cz - .05), (8, 8, .1), _m("mesa de cerca", (0.16, 0.1, 0.06), .3))
    nombres = ["JEEP", "KIM", "GARRET", "DAVE", "SCOTT", "REALM", "PAUL"]
    for k in range(7):
        a = (k - 3) * .28; x = cx + math.sin(a) * 1.4 + (k - 3) * .05; y = cy + math.cos(a) * .3
        r = bpy.data.objects.new("Acreditación", None); bpy.context.collection.objects.link(r)
        cart = _caja((0, 0, 0), (.55, .8, .012), _m("tarjeta", (0.95, 0.95, 0.97), .35), None, .01); cart.parent = r; cart.location = (0, 0, 0)
        franja = _caja((0, 0, 0), (.55, .16, .014), _m("franja", NAR if k % 2 else AZU, emit=1.6)); franja.parent = r; franja.location = (0, .32, .002)
        foto = _caja((0, 0, 0), (.22, .26, .014), _m("foto", (0.3, 0.35, 0.45), .6)); foto.parent = r; foto.location = (-.13, .02, .002)
        t = texto3d(nombres[k], (0, 0, 0), .07, _m("nombre", (0.1, 0.1, 0.12), .5), rot=(0, 0, 0), ext=.003); t.parent = r; t.location = (.12, .02, .01)
        cinta = _caja((0, 0, 0), (.06, 1.4, .005), _m("cinta", NAR if k % 2 else AZU, .5)); cinta.parent = r; cinta.location = (0, 1.05, -.003)
        fa = f0 + 6 + k * int(d * .09)
        dest = (x, y + k * .02, cz + .01 + k * .016); rz = random.uniform(-.5, .5)
        clave(r, "location", [(1, (x, y, cz + 9)), (fa, (x, y, cz + 9)), (fa + 14, dest)], "BOUNCE")
        clave(r, "rotation_euler", [(fa, (random.uniform(-.6, .6), random.uniform(-.6, .6), rz + 1.2)), (fa + 14, (0, 0, rz))], "SINE")
        for fc in curvas_de(r):
            for kp in fc.keyframe_points: kp.easing = "EASE_OUT"
    area((cx, cy - 1, cz + 4), (cx, cy, cz), 600, 3, (1, .95, .9)); area((cx + 3, cy + 2, cz + 2), (cx, cy, cz), 250, 2, NAR); area((cx - 3, cy + 2, cz + 2), (cx, cy, cz), 250, 2, AZU)
    claves = [(f0, (cx, cy - .4, cz + 5.2), (cx, cy + .05, cz)), (f1, (cx + .2, cy - 2.4, cz + 2.4), (cx, cy + .2, cz + .1))]
    return claves, 3.2, 2.0, 32

# ---------------------------------------------------------------- 5. Portal: cámara de pruebas blanca, el cubo entra y sale en bucle
def hq_camara(c, f0, f1, q, p, final=False):
    cx, cy, cz = c; d = f1 - f0
    blanco = _m("panel blanco", (0.88, 0.89, 0.9), .35); gris = _m("panel gris", (0.25, 0.26, 0.28), .6)
    for i in range(-4, 5):
        for j in range(-2, 9):
            _caja((cx + i * 1.2, cy + j * 1.2, cz - .05), (1.17, 1.17, .1), gris, None, .02)
    for j in range(-2, 9):
        for k in range(5):
            for x in (-5.4, 5.4): _caja((cx + x, cy + j * 1.2, cz + .6 + k * 1.2), (.1, 1.17, 1.17), blanco, None, .02)
    for i in range(-4, 5):
        for k in range(5): _caja((cx + i * 1.2, cy + 10.2, cz + .6 + k * 1.2), (1.17, .1, 1.17), blanco, None, .02)
    for i in range(-4, 5): _caja((cx + i * 1.2, cy + 4, cz + 6.1), (.1, 16, .1), _m("luz techo", (1, 1, 1), emit=2.5))
    area((cx, cy + 4, cz + 5.8), (cx, cy + 4, cz), 2200, 8)
    po = portal((cx + 5.33, cy + 5, cz + 1.6), NAR, f0 + 4, rot=(math.radians(90), 0, math.radians(90)), tam=1.3, nombre="Portal naranja")
    pa = portal((cx - 5.33, cy + 5, cz + 1.6), AZU, f0 + 12, rot=(math.radians(90), 0, math.radians(-90)), tam=1.3, nombre="Portal azul")
    cu = cubo_pruebas((cx, cy + 5, cz + 4))
    # el cubo cruza la sala, entra por un portal y sale por el otro, una y otra vez
    k = []; f = f0 + 16; ida = True
    while f < f1 + 30:
        a, b = ((cx - 4.6, cy + 5, cz + 1.6), (cx + 4.6, cy + 5, cz + 1.6)) if ida else ((cx + 4.6, cy + 5, cz + 1.6), (cx - 4.6, cy + 5, cz + 1.6))
        k += [(f, a), (f + 22, b)]; f += 23; ida = not ida
    clave(cu, "location", [(f0, (cx - 4.6, cy + 5, cz + 1.6))] + k, "LINEAR")
    clave(cu, "rotation_euler", [(f0, (0, 0, 0)), (f1 + 30, (math.radians(720), math.radians(360), 0))], "LINEAR")
    if final:
        claves = [(f0, (cx, cy - 3.5, cz + 2.4), (cx, cy + 6, cz + 2.4)), (f1, (cx, cy - 1.5, cz + 2.0), (cx, cy + 6, cz + 2.2))]
    else:
        claves = [(f0, (cx - 2.5, cy - 1.8, cz + .9), (cx, cy + 5, cz + 1.8)), (f0 + int(d * .5), (cx, cy - 2.2, cz + 2.6), (cx, cy + 5, cz + 1.6)), (f1, (cx + 2.5, cy - 1.6, cz + 1.2), (cx, cy + 5, cz + 1.7))]
    return claves, 6.5, 2.8, 24

def hq_final(c, f0, f1, q, p):
    return hq_camara(c, f0, f1, q, p, final=True)

HQ.update({"hq_aula": hq_aula, "hq_mazmorra": hq_mazmorra, "hq_feria": hq_feria, "hq_sala": hq_sala, "hq_contrato": hq_contrato, "hq_camara": hq_camara, "hq_final": hq_final})
