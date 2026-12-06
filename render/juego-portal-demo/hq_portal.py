# Escenas hechas a mano para la demo de Portal (alta calidad). Se cargan dentro de escena3d_lib.py.
# Cada función devuelve (claves de cámara, distancia de enfoque, apertura, lente).
# Sin temblor de cámara: movimientos suaves y continuos.

NAR = (1.0, 0.28, 0.0)
AZU = (0.0, 0.32, 1.0)

# ---------------------------------------------------------------- Modelos y texturas reales (Poly Haven, CC0), con caché en el PC
import urllib.request, json
PH_H = {"User-Agent": "pillao-render"}
PH_CACHE = os.path.join(os.path.expanduser("~"), "Videos", "pillao-render", "ph_cache")

def _ph_bajar(url, dest):
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        dat = urllib.request.urlopen(urllib.request.Request(url, headers=PH_H), timeout=60).read()
        open(dest, "wb").write(dat)
    return dest

def _ph_files(aid):
    p = os.path.join(PH_CACHE, aid, "files.json")
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, "wb").write(urllib.request.urlopen(urllib.request.Request("https://api.polyhaven.com/files/" + aid, headers=PH_H), timeout=60).read())
    return json.load(open(p, encoding="utf-8"))

def ph_gltf(aid, res="1k"):
    d = os.path.join(PH_CACHE, aid, res); g = os.path.join(d, aid + ".gltf")
    if os.path.exists(g): return g
    e = _ph_files(aid)["gltf"][res]["gltf"]
    for rel, i in e["include"].items(): _ph_bajar(i["url"], os.path.join(d, rel))
    return _ph_bajar(e["url"], g)

_PH_COL = {}
def ph_modelo(aid, loc, rz=0.0, esc=1.0, padre=None):
    """Coloca un modelo real (instancia): su base queda en loc[2] y su centro en loc[0], loc[1]."""
    col = _PH_COL.get(aid)
    if col is None:
        antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ph_gltf(aid))
        nuevos = [o for o in bpy.data.objects if o not in antes]
        col = bpy.data.collections.new("PH " + aid)
        for o in nuevos:
            for cc in list(o.users_collection): cc.objects.unlink(o)
            col.objects.link(o)
        bpy.context.view_layer.update()
        pts = [o.matrix_world @ Vector(cn) for o in nuevos if o.type == "MESH" for cn in o.bound_box]
        mn = Vector([min(p_[i] for p_ in pts) for i in range(3)]); mx = Vector([max(p_[i] for p_ in pts) for i in range(3)])
        col.instance_offset = ((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z)
        _PH_COL[aid] = col
    e = bpy.data.objects.new(aid, None); e.instance_type = "COLLECTION"; e.instance_collection = col
    bpy.context.collection.objects.link(e); e.location = loc; e.rotation_euler = (0, 0, rz); e.scale = (esc, esc, esc)
    if padre is not None: e.parent = padre
    return e

_PH_MAT = {}
def mat_pbr(aid, tile=2.0, tinte=None, rough_mul=1.0, res="1k"):
    """Material PBR con proyección en caja (no necesita UV); tile = metros que ocupa una repetición."""
    k = (aid, tile, tinte, rough_mul)
    if k in _PH_MAT: return _PH_MAT[k]
    f = _ph_files(aid); d = os.path.join(PH_CACHE, aid, res)
    def img(clave_, color):
        u = f[clave_][res]["jpg"]["url"]; p_ = _ph_bajar(u, os.path.join(d, os.path.basename(u)))
        i = n.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(p_, check_existing=True)
        i.image.colorspace_settings.name = "sRGB" if color else "Non-Color"
        i.projection = "BOX"; i.projection_blend = .25; L.new(mp.outputs[0], i.inputs[0]); return i
    m, n, L = mat_nodos("pbr " + aid)
    tc = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); L.new(tc.outputs["Object"], mp.inputs[0])
    mp.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1 / tile)
    bs = n.new("ShaderNodeBsdfPrincipled"); out = n.new("ShaderNodeOutputMaterial"); L.new(bs.outputs[0], out.inputs[0])
    di = img("Diffuse", True)
    if tinte:
        mx_ = n.new("ShaderNodeMix"); mx_.data_type = "RGBA"; mx_.blend_type = "MULTIPLY"; mx_.inputs[0].default_value = 1
        L.new(di.outputs[0], mx_.inputs[6]); mx_.inputs[7].default_value = (*tinte, 1); L.new(mx_.outputs[2], bs.inputs["Base Color"])
    else:
        L.new(di.outputs[0], bs.inputs["Base Color"])
    ro = img("Rough", False)
    if rough_mul != 1.0:
        mm = n.new("ShaderNodeMath"); mm.operation = "MULTIPLY"; mm.inputs[1].default_value = rough_mul; L.new(ro.outputs[0], mm.inputs[0]); L.new(mm.outputs[0], bs.inputs["Roughness"])
    else:
        L.new(ro.outputs[0], bs.inputs["Roughness"])
    no = img("nor_gl", False); nm = n.new("ShaderNodeNormalMap"); L.new(no.outputs[0], nm.inputs["Color"]); L.new(nm.outputs[0], bs.inputs["Normal"])
    _PH_MAT[k] = m; return m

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
    e.new(1.0).color = (*[min(1, c * 1.15 + .04) for c in color], 1)
    em = n.new("ShaderNodeEmission"); L.new(rp.outputs[0], em.inputs[0]); em.inputs[1].default_value = 1.0
    o = n.new("ShaderNodeOutputMaterial"); L.new(em.outputs[0], o.inputs[0]); return m

def portal(loc, color, f_abre, rot=(math.radians(90), 0, 0), tam=1.0, luz=True, nombre="Portal"):
    """Portal ovalado con borde brillante. Se abre con un pequeño rebote en f_abre."""
    r = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(r); r.location = loc; r.rotation_euler = rot
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=1, fill_type="NGON"); d = bpy.context.object; d.data.materials.append(mat_portal(nombre + " int", color))
    d.parent = r; d.location = (0, 0, 0); d.scale = (.62 * tam, 1.0 * tam, 1)
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=.045, major_segments=96, minor_segments=12); b = bpy.context.object
    b.data.materials.append(mat_emision(nombre + " borde", color, 2.2)); b.parent = r; b.location = (0, 0, 0); b.scale = (.62 * tam, 1.0 * tam, 1)
    if luz:
        bpy.ops.object.light_add(type="POINT", location=(0, 0, 0)); l = bpy.context.object; l.parent = r; l.location = (0, 0, .6)
        l.data.color = color; l.data.shadow_soft_size = 1.2; clave(l.data, "energy", [(1, 0), (f_abre, 0), (f_abre + 6, 900 * tam), (f_abre + 14, 500 * tam)])
    clave(r, "scale", [(1, (.001, .001, .001)), (max(1, f_abre - 1), (.001, .001, .001)), (f_abre + 10, (1.08, 1.08, 1.08)), (f_abre + 16, (1, 1, 1))], "SINE")
    return r

def _pivote(nombre, padre, loc):
    e = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(e); e.parent = padre; e.location = loc; return e

def _pieza(prim, padre, loc, mat, **kw):
    getattr(bpy.ops.mesh, "primitive_" + prim + "_add")(**kw); o = bpy.context.object; o.data.materials.append(mat); o.parent = padre; o.location = loc
    bpy.ops.object.shade_smooth(); return o

def persona(loc, color, alto=1.75, padre=None, nombre="Persona", pelo=None):
    """Figura estilizada con articulaciones (hombros, caderas, cuello) para poder andar y moverse con soltura. Sin rasgos de nadie real."""
    k = alto / 1.75
    r = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(r); r.location = loc
    cuerpo = _pivote("cuerpo", r, (0, 0, 0))   # sube y baja al andar o respirar
    piel = _m("piel", (0.86, 0.66, 0.52), .55); ropa = _m("ropa " + nombre, color, .6); pant = _m("pantalón", (0.09, 0.1, 0.14), .7); zap = _m("zapato", (0.05, 0.05, 0.06), .4)
    t = _pieza("uv_sphere", cuerpo, (0, 0, 1.12 * k), ropa, radius=.21 * k, segments=32, ring_count=16); t.scale = (1, .72, 1.75)
    _pieza("cylinder", cuerpo, (0, 0, 1.47 * k), piel, radius=.05 * k, depth=.12 * k, vertices=16)
    cab = _pivote("cuello", cuerpo, (0, 0, 1.5 * k))
    h = _pieza("uv_sphere", cab, (0, 0, .13 * k), piel, radius=.125 * k, segments=32, ring_count=16); h.scale = (.95, 1, 1.08)
    for x in (-.045, .045): _pieza("uv_sphere", cab, (x * k, -.112 * k, .15 * k), _m("ojo", (0.02, 0.02, 0.025), .25), radius=.018 * k, segments=12, ring_count=8)
    if pelo:
        hp = _pieza("uv_sphere", cab, (0, .02 * k, .17 * k), _m("pelo " + nombre, pelo, .75), radius=.132 * k, segments=32, ring_count=16); hp.scale = (1, 1.02, .78)
    piernas, brazos = [], []
    for x in (-.09, .09):
        cad = _pivote("cadera", cuerpo, (x * k, 0, .82 * k)); piernas.append(cad)
        g = _pieza("cylinder", cad, (0, 0, -.38 * k), pant, radius=.075 * k, depth=.76 * k, vertices=20)
        _pieza("uv_sphere", cad, (0, -.05 * k, -.78 * k), zap, radius=.075 * k, segments=16, ring_count=8).scale = (1, 1.6, .6)
    for x in (-.25, .25):
        hom = _pivote("hombro", cuerpo, (x * k, 0, 1.38 * k)); brazos.append(hom)
        a = _pieza("cylinder", hom, (0, 0, -.29 * k), ropa, radius=.055 * k, depth=.58 * k, vertices=16)
        hom.rotation_euler.y = math.radians(7 if x > 0 else -7)
        _pieza("uv_sphere", hom, (0, 0, -.62 * k), piel, radius=.05 * k, segments=16, ring_count=8)
    if padre is not None: r.parent = padre
    return r

def _hijos(r, prefijo):
    out = []
    def rec(o):
        for c in o.children:
            if c.name.startswith(prefijo): out.append(c)
            rec(c)
    rec(r); return out

def _suave_todo(o):
    if not o.animation_data: return
    for fc in curvas_de(o):
        for kp in fc.keyframe_points: kp.interpolation = "BEZIER"; kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"

def reposo(r, f0, f1, semilla=0, mirar=None):
    """Quieto pero vivo: respira, cambia el peso de pierna, mira a los lados y mueve un poco los brazos. Todo con curvas suaves."""
    rnd = random.Random(semilla); cu = _hijos(r, "cuerpo")[0]; cab = _hijos(r, "cuello")[0]; br = _hijos(r, "hombro")
    f = f0 - rnd.randint(0, 20)
    while f < f1 + 40:
        cu.location.z = rnd.uniform(.0, .012); cu.rotation_euler.y = rnd.uniform(-.025, .025); cu.keyframe_insert("location", frame=f, index=2); cu.keyframe_insert("rotation_euler", frame=f, index=1)
        f += rnd.randint(28, 46)
    f = f0 + rnd.randint(0, 25)
    while f < f1 + 40:
        cab.rotation_euler = (rnd.uniform(-.08, .12), 0, (mirar if mirar is not None and rnd.random() < .6 else 0) + rnd.uniform(-.45, .45))
        cab.keyframe_insert("rotation_euler", frame=f); f += rnd.randint(35, 70)
    for i, b in enumerate(br):
        f = f0 + rnd.randint(0, 30); base = b.rotation_euler.y
        while f < f1 + 40:
            b.rotation_euler = (rnd.uniform(-.12, .12), base, 0); b.keyframe_insert("rotation_euler", frame=f); f += rnd.randint(30, 55)
    for o in (cu, cab, *br): _suave_todo(o)

def andar(r, puntos, paso=14, zancada=.42):
    """Anda por los puntos [(frame, (x, y, z)), …]: gira hacia donde va, balancea brazos y piernas y el cuerpo sube y baja a cada paso."""
    cu = _hijos(r, "cuerpo")[0]; pi = _hijos(r, "cadera"); br = _hijos(r, "hombro")
    for i, (f, p) in enumerate(puntos):
        r.location = p; r.keyframe_insert("location", frame=f)
        if i + 1 < len(puntos):
            d = Vector(puntos[i + 1][1]) - Vector(p)
            if d.length > .05: r.rotation_euler.z = math.atan2(d.x, -d.y); r.keyframe_insert("rotation_euler", frame=f, index=2); r.keyframe_insert("rotation_euler", frame=puntos[i + 1][0] - 4, index=2)
    for fc in curvas_de(r):
        for kp in fc.keyframe_points: kp.interpolation = "BEZIER"; kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
    fa, fb = puntos[0][0], puntos[-1][0]
    for f in range(fa, fb + 1, paso // 2):
        fase = ((f - fa) // (paso // 2)) % 2; amp = 1.0 if fb - f > paso else .35
        for j, lp in enumerate(pi): lp.rotation_euler.x = (zancada if (fase + j) % 2 else -zancada) * amp; lp.keyframe_insert("rotation_euler", frame=f, index=0)
        for j, b in enumerate(br): b.rotation_euler.x = (-zancada * .8 if (fase + j) % 2 else zancada * .8) * amp; b.keyframe_insert("rotation_euler", frame=f, index=0)
        cu.location.z = .0; cu.keyframe_insert("location", frame=f, index=2)
        cu.location.z = .035 * amp; cu.keyframe_insert("location", frame=f + paso // 4, index=2)
    for lp in pi + br: lp.rotation_euler.x = 0; lp.keyframe_insert("rotation_euler", frame=fb + 6, index=0)
    for o in (cu, *pi, *br): _suave_todo(o)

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
    pared = mat_pbr("painted_plaster_wall", 2.5, (0.75, 0.8, 0.85))
    _caja((cx, cy + 4, cz - .05), (14, 18, .1), mat_pbr("wood_floor_worn", 2.0))
    _caja((cx, cy + 9, cz + 2.5), (14, .2, 5), pared); _caja((cx - 6, cy + 4, cz + 2.5), (.2, 18, 5), pared); _caja((cx + 6, cy + 4, cz + 2.5), (.2, 18, 5), pared)
    _caja((cx, cy + 4, cz + 4.2), (14, 18, .2), mat_pbr("painted_plaster_wall", 3.0, (0.6, 0.62, 0.65)))
    for x in (-3, 0, 3):
        for y in (1, 4.5, 8): ph_modelo("mounted_fluorescent_lights", (cx + x, cy + y, cz + 4.06))
    _caja((cx - 1.6, cy + 8.88, cz + 2.3), (4.2, .05, 1.7), _m("pizarra", (0.04, 0.09, 0.06), .85))
    _caja((cx - 1.6, cy + 8.86, cz + 1.42), (4.3, .12, .06), _m("marco", (0.35, 0.22, 0.12), .5))
    for i, t in enumerate(("CLASE DE", "VIDEOJUEGOS")): texto3d(t, (cx - 1.6, cy + 8.84, cz + 2.75 - i * .5), .3, _m("tiza", (0.9, 0.9, 0.85), emit=.5), ext=.005)
    ph_modelo("wall_clock", (cx + 4.2, cy + 8.87, cz + 3.1), math.radians(180)).rotation_euler.x = 0
    ph_modelo("potted_plant_02", (cx + 5.2, cy + 7.9, cz))
    ph_modelo("Shelf_01", (cx + 5.7, cy + 4.5, cz), math.radians(-90))
    ph_modelo("standing_chalkboard_01", (cx - 4.8, cy + 7.6, cz), math.radians(-150))
    # ventana con luz de luna
    _caja((cx - 5.95, cy + 2, cz + 2.4), (.05, 3, 1.8), _m("ventana", (0.25, 0.4, 0.8), emit=2.0))
    foco_luz((cx - 9, cy + 2, cz + 4.5), (cx - 1, cy + 3, cz), 14000, (0.55, 0.65, 1.0), 40, .7, .5)
    area((cx, cy - 2, cz + 3.6), (cx, cy + 4, cz + .5), 900, 6, (0.75, 0.82, 1.0))
    # 7 pupitres con su portátil encendido
    sitios = [(-3.4, 1.2), (-1.2, 1.2), (1.2, 1.2), (3.4, 1.2), (-2.3, 3.4), (0, 3.4), (2.3, 3.4)]
    for k, (dx, dy) in enumerate(sitios):
        x = cx + dx; y = cy + dy
        ph_modelo("SchoolDesk_01", (x, y, cz), math.radians(180))
        ph_modelo("SchoolChair_01", (x, y - .62, cz), math.radians(180 + random.uniform(-12, 12)))
        ph_modelo("classic_laptop", (x, y + .05, cz + .76), math.radians(180), .55)
        bpy.ops.object.light_add(type="AREA", location=(x, y - .1, cz + 1.0)); l = bpy.context.object; l.data.energy = 18; l.data.size = .35
        l.data.color = AZU if k % 2 else NAR; l.rotation_euler = (math.radians(-80), 0, 0)
    # los portales se abren en la pared del fondo y en la lateral; sale un cubo
    fa = f0 + 8; fb = f0 + int(d * .38)
    portal((cx + 2.6, cy + 8.85, cz + 1.9), NAR, fa, rot=(math.radians(90), 0, 0), tam=1.2, nombre="Portal naranja")
    portal((cx - 5.85, cy + 5.6, cz + 1.9), AZU, fb, rot=(math.radians(90), 0, math.radians(90)), tam=1.2, nombre="Portal azul")
    cu = cubo_pruebas((cx + 2.6, cy + 8.9, cz + 2.0))
    clave(cu, "location", [(1, (cx + 2.6, cy + 9.6, cz + 1.9)), (fa + 10, (cx + 2.6, cy + 9.6, cz + 1.9)), (fa + 22, (cx + 1.4, cy + 6.6, cz + 2.0)), (fa + 40, (cx + .5, cy + 5.4, cz + .36))])
    clave(cu, "rotation_euler", [(fa + 10, (0, 0, 0)), (fa + 40, (math.radians(200), math.radians(90), math.radians(40)))])
    claves = [(f0, (cx + .6, cy - 3.6, cz + 1.5), (cx + 1.6, cy + 8, cz + 1.8)), (f0 + int(d * .5), (cx + .2, cy - 2.2, cz + 1.6), (cx + .8, cy + 8, cz + 1.7)), (f1, (cx - .4, cy - 1.4, cz + 1.7), (cx - 1.8, cy + 7, cz + 1.7))]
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
    muro = mat_pbr("castle_brick_07", 2.2); suelo = mat_pbr("cobblestone_floor_01", 2.0)
    _caja((cx, cy + 6, cz - .1), (8, 24, .2), suelo)
    for x in (-3.1, 3.1): _caja((cx + x, cy + 6, cz + 2), (.4, 24, 4.2), muro)
    _caja((cx, cy + 12.6, cz + 2), (8, .4, 4.2), muro)
    _caja((cx, cy + 6, cz + 4), (8, 24, .3), mat_pbr("castle_wall_slates", 2.5, (0.6, 0.55, 0.5)))
    for j in range(9): _caja((cx, cy - 3 + j * 1.8, cz + 3.7), (6.0, .35, .3), mat_pbr("dark_wooden_planks", 1.5))
    ph_modelo("large_castle_door", (cx, cy + 12.35, cz), math.radians(180))
    for (x, y, aid, r_) in ((-2.4, 1.0, "Barrel_01", 0), (-2.45, 1.7, "wine_barrel_01", 30), (2.3, 6.4, "wooden_crate_01", 80), (2.35, 7.3, "wooden_crate_01", 95), (-2.2, 8.6, "treasure_chest", 90), (2.4, 10.5, "Barrel_01", 10)):
        ph_modelo(aid, (cx + x, cy + y, cz), math.radians(r_))
    # faroles en las paredes con fuego que parpadea suave
    for j, x in ((1, -2.75), (3, 2.75), (5, -2.75), (7, 2.75)):
        y = cy - 2 + j * 2.4
        ph_modelo("Lantern_01", (cx + x * .97, y, cz + 2.0), 0, 1.4)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.04, location=(cx + x * .97, y, cz + 2.16)); fl = bpy.context.object; fl.data.materials.append(mat_emision("fuego", (1, .5, .12), 30))
        bpy.ops.object.light_add(type="POINT", location=(cx + x * .85, y, cz + 2.3)); l = bpy.context.object; l.data.color = (1, .55, .2); l.data.shadow_soft_size = .15
        clave(l.data, "energy", [(f0 + i * 6, random.uniform(380, 480)) for i in range(d // 6 + 2)], "SINE")
    area((cx, cy + 4, cz + 3.6), (cx, cy + 6, cz), 150, 4, (1, .8, .6))
    # portal naranja en el muro del fondo y azul en la pared lateral, más adelante
    fa = f0 + int(d * .3); fb = f0 + int(d * .45)
    portal((cx - 1.4, cy + 12.38, cz + 1.3), NAR, fa, tam=1.1, nombre="Portal naranja")
    portal((cx + 2.88, cy + 3.5, cz + 1.3), AZU, fb, rot=(math.radians(90), 0, math.radians(90)), tam=1.1, nombre="Portal azul")
    pr = princesa((cx - .3, cy + 2, cz))
    fe = f0 + int(d * .72)
    clave(pr, "location", [(f0, (cx - .6, cy + 1.0, cz)), (fe - 6, (cx - 1.35, cy + 11.4, cz)), (fe, (cx - 1.4, cy + 12.2, cz)), (fe + 1, (cx + 2.75, cy + 3.5, cz)), (fe + 7, (cx + 2.2, cy + 3.3, cz)), (f1, (cx + 1.3, cy + 2.6, cz))], "BEZIER")
    clave(pr, "rotation_euler", [(f0, (0, 0, 0)), (fe, (0, 0, 0)), (fe + 1, (0, 0, math.radians(110))), (f1, (0, 0, math.radians(150)))], "BEZIER")
    clave(pr, "scale", [(fe - 5, (1, 1, 1)), (fe, (.6, .6, .6)), (fe + 1, (.6, .6, .6)), (fe + 7, (1, 1, 1))], "BEZIER")
    vestido = [c for c in pr.children if c.type == "MESH"][0]
    for f in range(f0, f1, 7):   # balanceo del vestido al andar
        vestido.rotation_euler.y = .06 if (f // 7) % 2 else -.06; vestido.keyframe_insert("rotation_euler", frame=f, index=1)
        pr.location.z = cz; vestido.location.z = .48 + (.025 if (f // 7) % 2 else 0); vestido.keyframe_insert("location", frame=f, index=2)
    _suave_todo(vestido)
    claves = [(f0, (cx - 1.6, cy - 3.6, cz + 1.4), (cx, cy + 6, cz + 1.0)), (fe, (cx - .8, cy + 1.0, cz + 1.6), (cx - .6, cy + 8, cz + 1.0)), (f1, (cx - 1.2, cy - .2, cz + 1.4), (cx + 2, cy + 3.5, cz + 1.0))]
    return claves, 6, 2.2, 28

# ---------------------------------------------------------------- 2. Feria de empleo: los de la empresa se paran en su stand
def hq_feria(c, f0, f1, q, p):
    cx, cy, cz = c; d = f1 - f0
    _caja((cx, cy + 8, cz - .05), (30, 40, .1), mat_pbr("brushed_concrete", 3.0, (0.55, 0.56, 0.6), .7))
    _caja((cx, cy + 8, cz + 7.2), (30, 40, .2), _m("techo pabellón", (0.12, 0.13, 0.16), .9))
    _caja((cx, cy + 22, cz + 5), (30, .2, 10), mat_pbr("concrete_block_wall", 3.0, (0.5, 0.52, 0.6)))
    for x in (-8, 0, 8):
        for y in (2, 8, 14): ph_modelo("hanging_industrial_lamp", (cx + x, cy + y, cz + 7.1 - 1.36))
    cols = [(0.85, 0.15, 0.2), (0.15, 0.6, 0.3), (0.95, 0.65, 0.05), (0.45, 0.25, 0.85), (0.1, 0.55, 0.85), (0.85, 0.35, 0.1)]
    for k in range(6):   # stands a los lados del pasillo
        lado = -1 if k % 2 == 0 else 1; y = cy + 3 + (k // 2) * 5
        x = cx + lado * 4.4
        ph_modelo("metal_office_desk", (x, y, cz), math.radians(90 * lado))
        _caja((x + lado * 1.0, y, cz + 1.6), (.06, 2.6, 3.2), _m("lona", cols[k], .6))
        _caja((x + lado * .1, y + 1.3, cz + 2.6), (2.4, .06, .6), _m("rótulo", cols[k], emit=1.2))
        ph_modelo("cardboard_box_01", (x + lado * .7, y - 1.0, cz), random.uniform(0, 3))
        ph_modelo("potted_plant_02", (x + lado * .6, y + 1.1, cz))
        for j in range(random.randint(1, 3)):
            vi = persona((x - lado * 1.1 + random.uniform(-.3, .3), y + random.uniform(-.8, .8), cz), random.choice(cols), random.uniform(1.6, 1.85), nombre="Visitante", pelo=random.choice([(0.1, 0.07, 0.04), (0.35, 0.2, 0.08), (0.6, 0.45, 0.2)]))
            vi.rotation_euler.z = math.radians(90 * lado); reposo(vi, f0, f1, k * 10 + j, mirar=0)
    # nuestro stand, al fondo y en el centro, con la demo de los portales en pantalla
    sx, sy = cx, cy + 14
    ph_modelo("metal_office_desk", (sx, sy, cz), 0, 1.3)
    _caja((sx, sy + .9, cz + 2.2), (3.6, .08, 2.8), _m("lona 2", (0.1, 0.1, 0.12), .6))
    texto3d("NARBACULAR DROP", (sx, sy + .84, cz + 3.3), .3, _m("rótulo 2", (1, 1, 1), emit=2), ext=.01)
    pantalla_codigo((sx, sy + .8, cz + 2.0), 2.0, 1.1, NAR)
    portal((sx - .5, sy + .76, cz + 2.05), NAR, f0 + 4, tam=.4, luz=False, nombre="Mini naranja"); portal((sx + .5, sy + .76, cz + 2.05), AZU, f0 + 8, tam=.4, luz=False, nombre="Mini azul")
    ph_modelo("Television_01", (sx - 1.0, sy - .1, cz + .79), math.radians(180), .8)
    ph_modelo("classic_laptop", (sx + .9, sy - .1, cz + .79), math.radians(180), .6)
    for k in range(7): reposo(persona((sx - 1.5 + k * .5, sy + .45 + (k % 2) * .12, cz), (0.2, 0.25, 0.35), 1.7, nombre="Estudiante", pelo=(0.15, 0.1, 0.05)), f0, f1, 100 + k)
    # dos visitantes con acreditación naranja se acercan y se quedan mirando
    for k, x in enumerate((-.6, .6)):
        v = persona((sx + x, sy - 6, cz), (0.08, 0.08, 0.1), 1.82, nombre="Reclutador", pelo=(0.1, 0.08, 0.05))
        _caja((0, 0, 0), (.16, .02, .22), _m("acreditación", NAR, emit=1.5), v).location = (0, -.22, 1.2)
        llega = f0 + int(d * .6)
        andar(v, [(f0, (sx + x, sy - 6, cz)), (llega, (sx + x * .9, sy - 1.6, cz))]); reposo(v, llega + 8, f1, 200 + k, mirar=0)
    for x in (-8, 0, 8): area((cx + x, cy + 8, cz + 7), (cx + x, cy + 8, cz), 1100, 8, (1, .95, .88))
    foco_luz((sx, sy - 4, cz + 6), (sx, sy + .5, cz + 1.5), 2500, (1, .85, .6), 30, .5)
    claves = [(f0, (cx + .2, cy - 4, cz + 1.7), (cx, cy + 14, cz + 1.6)), (f1, (cx + .6, cy + 9.2, cz + 1.65), (sx, sy, cz + 1.7))]
    return claves, 5, 2.4, 30

# ---------------------------------------------------------------- 3. La sala de reuniones: alguien escucha al fondo, en sombra
def hq_sala(c, f0, f1, q, p):
    cx, cy, cz = c; d = f1 - f0
    _caja((cx, cy + 5, cz - .05), (12, 18, .1), mat_pbr("wood_floor", 2.0))
    pared = mat_pbr("painted_plaster_wall", 2.5, (0.45, 0.47, 0.52))
    for x in (-5, 5): _caja((cx + x, cy + 5, cz + 2), (.2, 18, 4), pared)
    _caja((cx, cy + 12, cz + 2), (12, .2, 4), pared)
    _caja((cx, cy + 5, cz + 4), (12, 18, .2), _m("techo sala", (0.3, 0.3, 0.32), .9))
    # cristalera con la ciudad de noche
    _caja((cx + 4.88, cy + 5, cz + 2.1), (.05, 9, 2.6), _m("cristal noche", (0.06, 0.1, 0.22), emit=.8))
    for k in range(50):
        _caja((cx + 4.86, cy + .8 + random.uniform(0, 8.5), cz + 1 + random.uniform(0, 2.2)), (.02, .08, .05), _m("ventanita", random.choice([(1, .8, .4), (.6, .8, 1)]), emit=5))
    # mesa larga (dos mesas juntas) con sillas
    _caja((cx, cy + 5, cz + .76), (1.5, 5.2, .07), mat_pbr("dark_wooden_planks", 1.5, None, .5), None, .02)
    for y in (2.6, 7.4):
        for x in (-.6, .6): _caja((cx + x, cy + y, cz + .37), (.07, .07, .74), _m("pata", (0.08, 0.08, 0.08), .35, .8))
    for k in range(4):
        for lado in (-1, 1): ph_modelo("dining_chair_02", (cx + lado * .95, cy + 3.2 + k * 1.05, cz), math.radians(90 * lado))
    for y in (cy + 3.4, cy + 6.6): ph_modelo("hanging_industrial_lamp", (cx, y, cz + 3.9 - 1.36))
    for y in (cy + 3.4, cy + 6.6):
        bpy.ops.object.light_add(type="POINT", location=(cx, y, cz + 2.55)); l = bpy.context.object; l.data.energy = 160; l.data.color = (1, .82, .6); l.data.shadow_soft_size = .1
    ph_modelo("potted_plant_02", (cx - 4.3, cy + 11.2, cz)); ph_modelo("potted_plant_02", (cx + 4.3, cy + 11.2, cz))
    ph_modelo("binder_notebook", (cx - .3, cy + 3.4, cz + .78), .3); ph_modelo("binder_notebook", (cx + .25, cy + 5.6, cz + .78), -.4)
    # los 7 estudiantes, de pie en este extremo, con la demo proyectada en la pared del fondo
    for k in range(7):
        xx = cx + (-1.55 - (k % 4) * .5 if k < 4 else 1.55 + (k - 4) * .5)
        es = persona((xx, cy + 1.6 + (k % 2) * .35, cz), [(0.2, 0.3, 0.5), (0.5, 0.2, 0.2), (0.25, 0.45, 0.3)][k % 3], random.uniform(1.65, 1.8), nombre="Estudiante", pelo=random.choice([(0.1, 0.07, 0.04), (0.35, 0.2, 0.08), (0.05, 0.05, 0.05)]))
        reposo(es, f0, f1, 300 + k, mirar=0)
    _caja((cx, cy + 11.88, cz + 2.3), (3.6, .02, 2.0), _m("proyección", (0.9, 0.92, 0.95), emit=1.2))
    portal((cx - .7, cy + 11.85, cz + 2.3), NAR, f0 + 2, tam=.55, luz=False, nombre="Proy naranja"); portal((cx + .7, cy + 11.85, cz + 2.3), AZU, f0 + 2, tam=.55, luz=False, nombre="Proy azul")
    # al fondo, en la cabecera, alguien sentado en sillón; una luz se enciende poco a poco sobre él
    ph_modelo("modern_arm_chair_01", (cx, cy + 8.9, cz), math.radians(180))
    sil = persona((cx, cy + 8.95, cz), (0.06, 0.06, 0.07), 1.8, nombre="El jefe", pelo=(0.08, 0.06, 0.04)); sil.location.z = cz - .42; sil.rotation_euler.z = math.radians(180)
    l = foco_luz((cx, cy + 8.0, cz + 3.8), (cx, cy + 8.9, cz + 1.1), 0, (1, .85, .65), 28, .7, .2)
    clave(l.data, "energy", [(f0, 0), (f0 + int(d * .35), 0), (f0 + int(d * .8), 1600)], "SINE")
    area((cx, cy + 1, cz + 3.8), (cx, cy + 4, cz), 500, 4, (0.8, 0.85, 1))
    claves = [(f0, (cx + .1, cy - 1.8, cz + 1.75), (cx, cy + 8, cz + 1.3)), (f1, (cx + .05, cy + 4.0, cz + 1.45), (cx, cy + 8.9, cz + 1.0))]
    return claves, 5.5, 1.8, 35

# ---------------------------------------------------------------- 4. Contratados: caen siete acreditaciones sobre la mesa
def hq_contrato(c, f0, f1, q, p):
    cx, cy, cz = c; d = f1 - f0
    _caja((cx, cy, cz - .05), (16, 16, .1), mat_pbr("dark_wooden_planks", 1.2, None, .6))
    ph_modelo("desk_lamp_arm_01", (cx - 2.1, cy + 1.3, cz), math.radians(150)); ph_modelo("potted_plant_04", (cx + 2.2, cy + 1.2, cz)); ph_modelo("binder_notebook", (cx + 1.9, cy - .9, cz), .5)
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
    blanco = mat_pbr("painted_plaster_wall", 1.2, (1.15, 1.15, 1.18), .8); gris = mat_pbr("brushed_concrete", 1.2, (0.45, 0.46, 0.5))
    for i in range(-4, 5):
        for j in range(-2, 9):
            _caja((cx + i * 1.2, cy + j * 1.2, cz - .05), (1.17, 1.17, .1), gris, None, .02)
    for j in range(-2, 9):
        for k in range(5):
            for x in (-5.4, 5.4): _caja((cx + x, cy + j * 1.2, cz + .6 + k * 1.2), (.1, 1.17, 1.17), blanco, None, .02)
    for i in range(-4, 5):
        for k in range(5): _caja((cx + i * 1.2, cy + 10.2, cz + .6 + k * 1.2), (1.17, .1, 1.17), blanco, None, .02)
    for i in range(-4, 5): _caja((cx + i * 1.2, cy + 4, cz + 6.1), (.1, 16, .1), _m("luz techo", (1, 1, 1), emit=1.6))
    area((cx, cy + 4, cz + 5.8), (cx, cy + 4, cz), 1400, 8)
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


# ---------------------------------------------------------------- Estilos de texturas (ESC["estilo"] o la variable ESTILO): real, juguete, dibujo
def _color_medio(img):
    try:
        px = img.pixels[:]; n = len(px) // 4; paso = max(1, n // 4000); r = g = b = 0; c = 0
        for i in range(0, n, paso): r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2]; c += 1
        return (r / c, g / c, b / c)
    except Exception: return (.6, .6, .6)

def _principleds():
    for m in bpy.data.materials:
        if not m.use_nodes or not m.node_tree: continue
        for nd in list(m.node_tree.nodes):
            if nd.type == "BSDF_PRINCIPLED": yield m, nd

def estilo_juguete():
    """Como de juguete o plastilina: colores lisos y alegres, sin arañazos ni vetas; superficies suaves con un poco de brillo."""
    import colorsys
    for m, bs in _principleds():
        L = m.node_tree.links; bc = bs.inputs["Base Color"]
        if bc.is_linked:
            src = bc.links[0].from_node; img = getattr(src, "image", None)
            if img is None:   # viene de una mezcla: busca la imagen detrás
                for nn in m.node_tree.nodes:
                    if nn.type == "TEX_IMAGE" and nn.image and nn.image.colorspace_settings.name == "sRGB": img = nn.image; break
            col = _color_medio(img) if img else (.6, .6, .6)
            for l in list(bc.links): L.remove(l)
        else:
            col = tuple(bc.default_value[:3])
        h, l_, sat = colorsys.rgb_to_hls(*col); sat = min(1, sat * 1.35 + .08); l_ = min(.85, l_ * 1.1 + .05)
        bc.default_value = (*colorsys.hls_to_rgb(h, l_, sat), 1)
        for nombre in ("Normal", "Roughness"):
            for l in list(bs.inputs[nombre].links): L.remove(l)
        bs.inputs["Roughness"].default_value = .42
        try: bs.inputs["Coat Weight"].default_value = .25; bs.inputs["Subsurface Weight"].default_value = .08
        except Exception: pass

def estilo_dibujo():
    """Como de dibujo animado: luz en 3 tonos planos y contorno negro en todo."""
    negro = bpy.data.materials.new("contorno"); negro.use_nodes = True; nn = negro.node_tree.nodes; nn.clear()
    em = nn.new("ShaderNodeEmission"); em.inputs[0].default_value = (0.02, 0.02, 0.03, 1); o = nn.new("ShaderNodeOutputMaterial"); negro.node_tree.links.new(em.outputs[0], o.inputs[0])
    negro.use_backface_culling = True
    for m, bs in list(_principleds()):
        L = m.node_tree.links; n = m.node_tree.nodes
        salida = [x for x in n if x.type == "OUTPUT_MATERIAL"]
        if not salida: continue
        s2 = n.new("ShaderNodeShaderToRGB"); L.new(bs.outputs[0], s2.inputs[0])
        rp = n.new("ShaderNodeValToRGB"); rp.color_ramp.interpolation = "CONSTANT"; e = rp.color_ramp.elements
        e[0].position = 0; e[0].color = (.35, .35, .4, 1); e[1].position = .18; e[1].color = (.75, .75, .78, 1); e.new(.55).color = (1, 1, 1, 1)
        bw = n.new("ShaderNodeRGBToBW"); L.new(s2.outputs[0], bw.inputs[0]); L.new(bw.outputs[0], rp.inputs[0])
        mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
        bc = bs.inputs["Base Color"]
        if bc.is_linked: L.new(bc.links[0].from_socket, mx.inputs[6])
        else: mx.inputs[6].default_value = bc.default_value
        L.new(rp.outputs[0], mx.inputs[7])
        e2 = n.new("ShaderNodeEmission"); L.new(mx.outputs[2], e2.inputs[0]); e2.inputs[1].default_value = 1.15
        L.new(e2.outputs[0], salida[0].inputs[0])
    hechos = set()
    for ob in list(bpy.data.objects):
        if ob.type != "MESH" or ob.data in hechos or ob.name.startswith("Volumen") or not ob.data.materials: continue
        if any(getattr(mm, "name", "").startswith(("Portal", "neon", "luz", "fuego", "pantalla", "línea")) for mm in ob.data.materials if mm): continue
        dim = max(ob.dimensions) if ob.dimensions else 1
        if dim > 12: continue   # suelos y paredes grandes sin contorno
        hechos.add(ob.data); ob.data.materials.append(negro)
        md = ob.modifiers.new("contorno", "SOLIDIFY"); md.thickness = -min(.02, .004 + dim * .004); md.use_flip_normals = True; md.material_offset = len(ob.data.materials) - 1; md.use_rim = False

def estilo_real_plus():
    """Realista, pero más cálido y con más vida: colores más vivos, menos rugoso y contraste de cine."""
    for m, bs in _principleds():
        L = m.node_tree.links; bc = bs.inputs["Base Color"]
        if bc.is_linked:
            hs = m.node_tree.nodes.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = 1.35; hs.inputs["Value"].default_value = 1.12
            L.new(bc.links[0].from_socket, hs.inputs["Color"]); L.new(hs.outputs[0], bc)
        nm = [x for x in m.node_tree.nodes if x.type == "NORMAL_MAP"]
        for x in nm: x.inputs["Strength"].default_value = .55

def _post(sc):
    est = os.environ.get("ESTILO") or ESC.get("estilo") or "real"
    print("estilo", est, flush=True)
    if est == "juguete": estilo_juguete()
    elif est == "dibujo": estilo_juguete(); estilo_dibujo()
    elif est == "realplus": estilo_real_plus()
    if est in ("juguete", "dibujo", "realplus"):
        try: sc.view_settings.look = "AgX - Punchy"
        except Exception: pass
HQ["_post"] = _post

HQ.update({"hq_aula": hq_aula, "hq_mazmorra": hq_mazmorra, "hq_feria": hq_feria, "hq_sala": hq_sala, "hq_contrato": hq_contrato, "hq_camara": hq_camara, "hq_final": hq_final})
