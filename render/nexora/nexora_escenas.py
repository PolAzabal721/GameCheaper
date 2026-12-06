# Escenas 3D de los ejemplos de Nexora (para animaciones que avanzan al bajar por la página).
# Uso: blender -b -P nexora_escenas.py -- <escena> <carpeta_salida> [res%] [muestras] [frames]
#   escena: ropa | comida | boxeo | reforma.   frames: "1-96" (todos) o "1,48,96" (pruebas)
import bpy, bmesh, math, os, sys, json, random, urllib.request
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["ropa", os.path.expanduser("~/nexora_out")]
ESCENA, SALIDA = args[0], args[1]
RES = int(args[2]) if len(args) > 2 else 100
MUESTRAS = int(args[3]) if len(args) > 3 else 48
FRAMES = args[4] if len(args) > 4 else "1-96"
N = 96
random.seed(7)
CACHE = os.path.join(os.path.expanduser("~"), "Videos", "pillao-render", "ph_cache")
H = {"User-Agent": "nexora"}

# ---------------------------------------------------------------- utilidades
def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, N; sc.render.fps = 24
    return sc

def mat(nombre, color, rough=.5, metal=0., emit=0., coat=0., sss=0., trans=0.):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; bs = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    bs.inputs["Base Color"].default_value = (*color, 1); bs.inputs["Roughness"].default_value = rough; bs.inputs["Metallic"].default_value = metal
    if coat: bs.inputs["Coat Weight"].default_value = coat
    if sss: bs.inputs["Subsurface Weight"].default_value = sss
    if trans: bs.inputs["Transmission Weight"].default_value = trans
    if emit: bs.inputs["Emission Color"].default_value = (*color, 1); bs.inputs["Emission Strength"].default_value = emit
    return m

def bajar(url, dest):
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True); open(dest, "wb").write(urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=60).read())
    return dest

def files(aid):
    p = os.path.join(CACHE, aid, "files.json")
    if not os.path.exists(p): bajar("https://api.polyhaven.com/files/" + aid, p)
    return json.load(open(p, encoding="utf-8"))

def pbr(aid, tile=1.5, tinte=None, res="1k"):
    f = files(aid); d = os.path.join(CACHE, aid, res)
    m = bpy.data.materials.new("pbr " + aid); m.use_nodes = True; n = m.node_tree.nodes; L = m.node_tree.links; bs = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    tc = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); L.new(tc.outputs["Object"], mp.inputs[0]); mp.inputs["Scale"].default_value = (1 / tile,) * 3
    def img(k, srgb):
        u = f[k][res]["jpg"]["url"]; i = n.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(bajar(u, os.path.join(d, os.path.basename(u))), check_existing=True)
        i.image.colorspace_settings.name = "sRGB" if srgb else "Non-Color"; i.projection = "BOX"; i.projection_blend = .2; L.new(mp.outputs[0], i.inputs[0]); return i
    di = img("Diffuse", True)
    if tinte:
        mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1; L.new(di.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*tinte, 1); L.new(mx.outputs[2], bs.inputs["Base Color"])
    else: L.new(di.outputs[0], bs.inputs["Base Color"])
    L.new(img("Rough", False).outputs[0], bs.inputs["Roughness"])
    nm = n.new("ShaderNodeNormalMap"); L.new(img("nor_gl", False).outputs[0], nm.inputs["Color"]); L.new(nm.outputs[0], bs.inputs["Normal"])
    return m

def modelo(aid, loc=(0, 0, 0), rz=0., esc=1., res="1k"):
    """Importa un modelo de Poly Haven (en caché) y devuelve un vacío padre con la base en loc."""
    d = os.path.join(CACHE, aid, res); g = os.path.join(d, aid + ".gltf")
    if not os.path.exists(g):
        e = files(aid)["gltf"][res]["gltf"]
        for rel, i in e["include"].items(): bajar(i["url"], os.path.join(d, rel))
        bajar(e["url"], g)
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=g); nuevos = [o for o in bpy.data.objects if o not in antes]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in nuevos if o.type == "MESH" for c in o.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)]); mx = Vector([max(p[i] for p in pts) for i in range(3)])
    raiz = bpy.data.objects.new(aid, None); bpy.context.collection.objects.link(raiz)
    for o in nuevos:
        if o.parent is None: o.parent = raiz; o.location = o.location - Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    raiz.location = loc; raiz.rotation_euler.z = rz; raiz.scale = (esc,) * 3
    return raiz

def caja(loc, dim, m, bisel=0.):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = dim; bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m)
    if bisel: b = o.modifiers.new("b", "BEVEL"); b.width = bisel; b.segments = 3
    return o

def esfera(loc, r, m, esc=(1, 1, 1), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=seg // 2, location=loc); o = bpy.context.object; o.scale = esc; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

def cil(loc, r, h, m, rot=(0, 0, 0), v=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=v, rotation=rot); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

def mirar(o, a):
    o.rotation_euler = (Vector(a) - Vector(o.location)).to_track_quat("-Z", "Y").to_euler()

def area(loc, a, e, tam=3, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.object; l.data.energy = e; l.data.size = tam; l.data.color = color; mirar(l, a); return l

def camara(lente=50, fstop=0):
    cd = bpy.data.cameras.new("cam"); c = bpy.data.objects.new("cam", cd); bpy.context.collection.objects.link(c); bpy.context.scene.camera = c; cd.lens = lente
    if fstop: cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop
    return c

def k(o, prop, pares, interp="BEZIER"):
    for f, v in pares:
        setattr(o, prop, v); o.keyframe_insert(prop, frame=f)
    ad = o.animation_data
    if ad and ad.action:
        a = ad.action
        fcs = list(a.fcurves) if hasattr(a, "fcurves") else list(a.layers[0].strips[0].channelbag(a.slots[0]).fcurves)
        for fc in fcs:
            for kp in fc.keyframe_points: kp.interpolation = interp

def suelo_infinito(color):
    """Fondo de estudio sin esquinas (suelo que sube en curva)."""
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0)); p = bpy.context.object
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT")
    for v in p.data.vertices: v.select = v.co.y > 0
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.extrude_region_move(TRANSFORM_OT_translate={"value": (0, 0, 12)}); bpy.ops.object.mode_set(mode="OBJECT")
    b = p.modifiers.new("b", "BEVEL"); b.width = 4; b.segments = 16; b.limit_method = "ANGLE"
    p.data.materials.append(mat("fondo", color, .7)); bpy.ops.object.shade_smooth(); p.location.y = 3
    return p

def mundo(color, fuerza):
    w = bpy.data.worlds.new("Mundo"); bpy.context.scene.world = w; w.use_nodes = True
    bg = next(x for x in w.node_tree.nodes if x.type == "BACKGROUND"); bg.inputs[0].default_value = (*color, 1); bg.inputs[1].default_value = fuerza

# ---------------------------------------------------------------- 1. Tienda de ropa: perchero con camisetas
def camiseta(loc, color, rz=0., estampado=None):
    """Camiseta de silueta real (contorno extruido, suavizado e inflado) colgada de su percha."""
    pts = [(-.08, .34), (.08, .34), (.2, .3), (.36, .2), (.3, .07), (.21, .12), (.21, -.34), (-.21, -.34), (-.21, .12), (-.3, .07), (-.36, .2), (-.2, .3)]
    me = bpy.data.meshes.new("camiseta"); bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in pts]; bm.faces.new(vs)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("camiseta", me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.subdivide(number_cuts=10); bpy.ops.object.mode_set(mode="OBJECT")
    so = o.modifiers.new("grosor", "SOLIDIFY"); so.thickness = .07; so.offset = 0
    ss = o.modifiers.new("suave", "SUBSURF"); ss.levels = 2; ss.render_levels = 2
    tx = bpy.data.textures.new("arrugas", "CLOUDS"); tx.noise_scale = .12
    dp = o.modifiers.new("arrugas", "DISPLACE"); dp.texture = tx; dp.strength = .012
    m = mat("tela", color, .85, sss=.05)
    if estampado:
        n = m.node_tree.nodes; L = m.node_tree.links; bs = next(x for x in n if x.type == "BSDF_PRINCIPLED")
        tc = n.new("ShaderNodeTexCoord"); sep = n.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sep.inputs[0])
        mz = n.new("ShaderNodeMath"); mz.operation = "LESS_THAN"; L.new(sep.outputs[2], mz.inputs[0]); mz.inputs[1].default_value = .18
        mz2 = n.new("ShaderNodeMath"); mz2.operation = "GREATER_THAN"; L.new(sep.outputs[2], mz2.inputs[0]); mz2.inputs[1].default_value = .02
        mx = n.new("ShaderNodeMath"); mx.operation = "MULTIPLY"; L.new(mz.outputs[0], mx.inputs[0]); L.new(mz2.outputs[0], mx.inputs[1])
        mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"; L.new(mx.outputs[0], mix.inputs[0]); mix.inputs[6].default_value = (*color, 1); mix.inputs[7].default_value = (*estampado, 1)
        L.new(mix.outputs[2], bs.inputs["Base Color"])
    o.data.materials.append(m); bpy.ops.object.shade_smooth()
    o.location = loc; o.rotation_euler.z = rz
    # percha
    pm = mat("percha", (.75, .75, .78), .25, 1.0)
    bpy.ops.mesh.primitive_torus_add(major_radius=.05, minor_radius=.006, location=(loc[0], loc[1], loc[2] + .42), rotation=(math.radians(90), 0, rz)); g = bpy.context.object; g.data.materials.append(pm)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(radius=.007, depth=.42, location=(loc[0] + s * .17 * math.cos(rz), loc[1] + s * .17 * math.sin(rz), loc[2] + .33), rotation=(0, math.radians(90 - s * 18), rz)); b = bpy.context.object; b.data.materials.append(pm)
    return o

def escena_ropa(sc):
    mundo((.95, .95, .95), .8); suelo_infinito((.93, .93, .93))
    metal = mat("barra", (.08, .08, .08), .3, 1.0)
    cil((0, 0, 1.92), .015, 4.2, metal, rot=(0, math.radians(90), 0))
    for x in (-2.05, 2.05): cil((x, 0, .96), .015, 1.92, metal)
    cols = [((.02, .02, .02), (.95, .95, .95)), ((.93, .92, .9), (.55, .03, .05)), ((.95, .82, .05), (.02, .02, .02)), ((.25, .3, .2), None), ((.5, .5, .52), (.95, .95, .95)), ((.08, .1, .22), (.9, .8, .3)), ((.6, .05, .06), None)]
    prendas = []
    for i, (c, e) in enumerate(cols):
        x = -1.65 + i * .55
        prendas.append(camiseta((x, 0, 1.45), c, math.radians(random.uniform(-6, 6)), e))
    # la prenda protagonista gira al final, delante
    h = prendas[2]; k(h, "location", [(60, h.location.copy()), (84, (0, -1.1, 1.3))]); k(h, "rotation_euler", [(60, h.rotation_euler.copy()), (96, (0, 0, math.radians(360)))])
    area((-3, -4, 4), (0, 0, 1.3), 1500, 6); area((3.5, -2, 3), (0, 0, 1.3), 700, 4, (1, .95, .9)); area((0, 3, 4), (0, 0, 1.4), 600, 4)
    c = camara(42, 2.8); k(c, "location", [(1, (-.2, -6.2, 1.5)), (40, (-1.2, -3.2, 1.5)), (60, (.6, -3.0, 1.45)), (96, (.05, -2.6, 1.32))])
    o = bpy.data.objects.new("mira", None); sc.collection.objects.link(o); k(o, "location", [(1, (0, 0, 1.2)), (40, (-1.2, 0, 1.4)), (60, (.6, 0, 1.4)), (84, (0, -1.1, 1.3))])
    t = c.constraints.new("TRACK_TO"); t.target = o; t.track_axis = "TRACK_NEGATIVE_Z"; t.up_axis = "UP_Y"; c.data.dof.focus_object = o

# ---------------------------------------------------------------- 2. Restaurante: la fruta cae dentro del bol
def escena_comida(sc):
    mundo((.97, .96, .95), .9); suelo_infinito((.96, .95, .94))
    bol = modelo("wooden_bowl_01", (0, 0, 0), 0, 3.2)
    crema = esfera((0, 0, .16), .3, mat("acai", (.33, .05, .28), .35, coat=.4, sss=.2), (1, 1, .22))
    frutas = ["food_kiwi_01", "food_lychee_01", "food_pomegranate_01", "food_lime_01", "food_apple_01", "food_avocado_01", "lemon", "food_pears_asian_01"]
    for i in range(16):
        aid = frutas[i % len(frutas)]
        a = i / 16 * math.tau; r = random.uniform(.05, .26)
        dest = (math.cos(a) * r, math.sin(a) * r, .2 + random.uniform(0, .08))
        ini = (math.cos(a) * random.uniform(.6, 1.3), math.sin(a) * random.uniform(.4, 1.0) - .3, random.uniform(1.0, 2.2))
        f = modelo(aid, ini, random.uniform(0, 6), random.uniform(.55, .8))
        f0 = 1 + int(i * 1.5); f1 = 56 + int(i * 1.6)
        k(f, "location", [(f0, ini), (f1, dest)]); k(f, "rotation_euler", [(f0, (random.uniform(-2, 2), random.uniform(-2, 2), random.uniform(0, 6))), (f1, (0, 0, random.uniform(0, 6)))])
    area((-2.5, -3, 3.5), (0, 0, .3), 900, 4, (1, .96, .9)); area((3, -1, 2.5), (0, 0, .3), 400, 3, (.9, .95, 1)); area((0, 2.5, 3), (0, 0, .3), 500, 3)
    c = camara(55, 3.5); k(c, "location", [(1, (0, -3.4, 2.2)), (96, (0, -2.1, 1.45))])
    o = bpy.data.objects.new("mira", None); sc.collection.objects.link(o); k(o, "location", [(1, (0, 0, .9)), (96, (0, 0, .2))])
    t = c.constraints.new("TRACK_TO"); t.target = o; t.track_axis = "TRACK_NEGATIVE_Z"; t.up_axis = "UP_Y"; c.data.dof.focus_object = o

# ---------------------------------------------------------------- 3. Entrenamiento: guante que golpea el saco
def guante(m, blanco):
    r = bpy.data.objects.new("guante", None); bpy.context.collection.objects.link(r)
    a = esfera((0, 0, 0), .16, m, (1, 1.25, .95)); a.parent = r
    p = esfera((-.12, -.04, -.04), .06, m, (.9, 1.6, .8)); p.parent = r; p.rotation_euler.x = .4
    pu = cil((0, .2, -.02), .11, .2, m, rot=(math.radians(90), 0, 0)); pu.parent = r
    b = cil((0, .23, -.02), .113, .05, blanco, rot=(math.radians(90), 0, 0)); b.parent = r
    return r

def escena_boxeo(sc):
    mundo((.02, .02, .025), .3)
    caja((0, 0, -.05), (20, 20, .1), pbr("concrete_floor_worn_001" if False else "concrete_floor", 2, (.35, .35, .38)))
    caja((0, 4, 3), (20, .2, 8), pbr("brick_wall_001", 2.5, (.35, .3, .3)))
    cuero = mat("cuero saco", (.12, .02, .02), .45, coat=.3); rojo = mat("cuero guante", (.75, .04, .05), .35, coat=.5); blanco = mat("franja", (.95, .95, .95), .4)
    piv = bpy.data.objects.new("pivote", None); sc.collection.objects.link(piv); piv.location = (0, 1, 3.4)
    s = cil((0, 0, -1.6), .32, 1.4, cuero); s.parent = piv
    for z in (-.95, -2.25): cc = cil((0, 0, z), .325, .06, mat("cincha", (.05, .05, .05), .5)); cc.parent = piv
    for x in (-.15, .15): ch = cil((x, 0, -.45), .012, .9, mat("cadena", (.6, .6, .62), .3, 1)); ch.parent = piv; ch.rotation_euler.y = math.radians(-12 if x < 0 else 12)
    k(piv, "rotation_euler", [(1, (0, 0, 0)), (52, (0, 0, 0)), (60, (math.radians(-14), 0, math.radians(3))), (72, (math.radians(7), 0, 0)), (84, (math.radians(-3), 0, 0)), (96, (math.radians(1), 0, 0))])
    g = guante(rojo, blanco)
    k(g, "location", [(1, (.55, -2.6, 1.25)), (30, (.4, -1.3, 1.55)), (50, (.08, .45, 1.8)), (53, (.06, .56, 1.8)), (70, (.3, -.6, 1.6)), (96, (.45, -1.2, 1.5))])
    k(g, "rotation_euler", [(1, (0, 0, .3)), (50, (0, math.radians(-90), 0)), (96, (0, math.radians(-60), .2))])
    # polvo del golpe
    for i in range(40):
        d = esfera((0, .7, 1.8), .006, mat("polvo", (1, .9, .7), .5, emit=3)); v = Vector((random.uniform(-1, 1), random.uniform(-1.2, -.2), random.uniform(-.6, 1))).normalized() * random.uniform(.3, .9)
        k(d, "location", [(52, (random.uniform(-.05, .05), .62, 1.8)), (80, (v.x, .62 + v.y, 1.8 + v.z))]); k(d, "scale", [(51, (0, 0, 0)), (53, (1, 1, 1)), (80, (0, 0, 0))])
    bpy.ops.object.light_add(type="SPOT", location=(0, -.5, 5.5)); l = bpy.context.object; l.data.energy = 3000; l.data.spot_size = math.radians(45); l.data.spot_blend = .6; mirar(l, (0, 1, 1.6))
    area((-3, -2, 2), (0, 1, 1.6), 300, 2, (.4, .6, 1)); area((3, 0, 2.5), (0, 1, 1.6), 400, 2, (1, .5, .3))
    c = camara(35, 2.2); k(c, "location", [(1, (1.6, -3.2, 1.3)), (50, (.9, -1.6, 1.55)), (96, (1.4, -2.4, 1.4))])
    o = bpy.data.objects.new("mira", None); sc.collection.objects.link(o); k(o, "location", [(1, (.2, .2, 1.7)), (50, (0, .5, 1.8)), (96, (0, .8, 1.8))])
    t = c.constraints.new("TRACK_TO"); t.target = o; t.track_axis = "TRACK_NEGATIVE_Z"; t.up_axis = "UP_Y"; c.data.dof.focus_object = o

# ---------------------------------------------------------------- 4. Reformas: el baño se construye
def aparece(o, f0, f1, modo="crece"):
    if modo == "crece": t = tuple(o.scale); k(o, "scale", [(1, (0, 0, 0)), (f0, (0, 0, 0)), (f1, t)])
    elif modo == "sube":
        z = o.location.z; k(o, "location", [(1, (o.location.x, o.location.y, z - 3)), (f0, (o.location.x, o.location.y, z - 3)), (f1, (o.location.x, o.location.y, z))])
    elif modo == "entra":
        x = o.location.x; k(o, "location", [(1, (x + 3, o.location.y, o.location.z)), (f0, (x + 3, o.location.y, o.location.z)), (f1, (x, o.location.y, o.location.z))])

def escena_reforma(sc):
    mundo((.9, .88, .85), .6)
    yeso = mat("yeso", (.82, .8, .76), .9)
    caja((0, 0, -.05), (6, 6, .1), mat("cemento", (.55, .54, .52), .95))
    for o in (caja((0, 2.5, 1.5), (5, .1, 3), yeso), caja((-2.5, 0, 1.5), (.1, 5, 3), yeso), caja((2.5, 0, 1.5), (.1, 5, 3), yeso)): pass
    # suelo de baldosas que aparece fila a fila
    bal = pbr("marble_01", .9, (1, .97, .94))
    for i in range(10):
        b = caja((0, -2.25 + i * .5, .01), (5, .5, .02), bal); b.scale = (1, 1, 1); k(b, "scale", [(1, (1, 0, 1)), (4 + i, (1, 0, 1)), (12 + i, (1, 1, 1))])
    # pared de mármol rojizo a la izquierda (sube)
    mr = caja((-2.43, .3, 1.5), (.04, 4.2, 3), pbr("red_slate_wall" if False else "marble_01", 1.4, (.75, .32, .28))); aparece(mr, 18, 32, "sube")
    # listones de madera al fondo
    madera = pbr("wood_table_001" if False else "dark_wooden_planks", 1.2, (1.1, .75, .55))
    for i in range(14):
        l = caja((-.3 + i * .16, 2.43, 1.5), (.12, .05, 3), madera); k(l, "location", [(1, (l.location.x, 2.43, 4.6)), (30 + i, (l.location.x, 2.43, 4.6)), (40 + i, (l.location.x, 2.43, 1.5))])
    # mampara de cristal
    vid = caja((-1.2, .3, 1.1), (.02, 1.6, 2.2), mat("cristal", (.9, .95, 1), .02, trans=1)); aparece(vid, 44, 54, "crece")
    # mueble flotante con lavabo
    mue = caja((1.0, 2.15, .75), (1.4, .5, .4), madera, .01); lav = caja((1.0, 2.15, .97), (1.45, .52, .04), mat("encimera", (.95, .94, .92), .3, coat=.4))
    for o in (mue, lav): aparece(o, 52, 64, "entra")
    # espejo redondo con luz por detrás
    bpy.ops.mesh.primitive_cylinder_add(radius=.42, depth=.03, location=(1.0, 2.39, 1.75), rotation=(math.radians(90), 0, 0), vertices=96); es = bpy.context.object; es.data.materials.append(mat("espejo", (.9, .9, .9), .02, 1.0)); bpy.ops.object.shade_smooth()
    es.scale = (.75, 1, 1.25)
    bpy.ops.mesh.primitive_torus_add(major_radius=.45, minor_radius=.015, location=(1.0, 2.41, 1.75), rotation=(math.radians(90), 0, 0)); halo = bpy.context.object; halo.scale = (.75, 1.25, 1)
    m_halo = mat("luz espejo", (1, .8, .55), .5, emit=0.); halo.data.materials.append(m_halo)
    bs = next(x for x in m_halo.node_tree.nodes if x.type == "BSDF_PRINCIPLED"); s = bs.inputs["Emission Strength"]
    s.default_value = 0; s.keyframe_insert("default_value", frame=68); s.default_value = 25; s.keyframe_insert("default_value", frame=76)
    aparece(es, 62, 70, "crece"); aparece(halo, 62, 70, "crece")
    pl = modelo("potted_plant_02", (2.05, 1.9, 0), 0, .9); k(pl, "scale", [(1, (0, 0, 0)), (78, (0, 0, 0)), (88, (.9, .9, .9))])
    lp = modelo("modern_ceiling_lamp_01", (0, .8, 2.3), 0, 1.0); k(lp, "location", [(1, (0, .8, 4)), (80, (0, .8, 4)), (90, (0, .8, 2.45))])
    sol = area((-1.5, -2, 2.8), (0, 1, 1), 300, 3, (1, .92, .82)); k(sol.data, "energy", [(1, 250), (96, 650)])
    area((1.5, -1, 2.9), (1, 2, 1), 200, 2, (1, .85, .7))
    c = camara(24, 0); k(c, "location", [(1, (.15, -2.35, 1.55)), (96, (.05, -2.1, 1.5))]); mirar(c, (.2, 2.4, 1.3))

ESCENAS = {"ropa": escena_ropa, "comida": escena_comida, "boxeo": escena_boxeo, "reforma": escena_reforma}

sc = limpiar()
ESCENAS[ESCENA](sc)
sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = MUESTRAS
for kk, vv in (("use_raytracing", True), ("use_fast_gi", True), ("use_shadows", True)):
    try: setattr(sc.eevee, kk, vv)
    except Exception: pass
sc.render.use_motion_blur = ESCENA in ("boxeo", "comida"); sc.render.motion_blur_shutter = .3
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1600, 900, RES
sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 88
try:
    p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "CUDA"; p.get_devices(); [setattr(d, "use", True) for d in p.devices]
except Exception: pass
os.makedirs(SALIDA, exist_ok=True)
lista = list(range(int(FRAMES.split("-")[0]), int(FRAMES.split("-")[1]) + 1)) if "-" in FRAMES else [int(x) for x in FRAMES.split(",")]
for f in lista:
    sc.frame_set(f); sc.render.filepath = os.path.join(SALIDA, "f%03d.jpg" % f); bpy.ops.render.render(write_still=True)
print("HECHO", ESCENA, len(lista), flush=True)
