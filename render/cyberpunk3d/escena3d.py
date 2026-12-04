# Escena 3D «Night City» para el vídeo de Pillao (Cyberpunk 2077). Todo procedural: sin modelos, logos ni personajes de nadie.
# Uso:  blender -b -P escena3d.py -- tramos.json salida/fr_#### INICIO FIN
#       (sin argumentos, desde la consola de Blender: monta la escena con tiempos de ejemplo para mirarla)
# tramos.json = {"t0":[...inicio de cada frase en s...], "dur": duración total en s}
# Planos: 0 calle con lluvia · 1 chip · 2 ciudad desde arriba · 3 barras que suben · 4 fondo para precio y cierre
import bpy, json, math, random, sys, os
from mathutils import Vector

FPS = 24
NEON = {"cian": (0.0, 0.85, 1.0), "magenta": (1.0, 0.1, 0.75), "amarillo": (0.99, 0.93, 0.04), "rojo": (1.0, 0.12, 0.2), "morado": (0.45, 0.2, 1.0)}

def args():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if a:
        t = json.load(open(a[0]))
        return t["t0"], t["dur"], a[1], int(a[2]), int(a[3])
    return [0.2, 3.8, 8.6, 12.9, 17.5, 21.0, 24.5], 28.0, None, None, None

T0, DUR, SALIDA, INI, FIN = args()
# frame en el que empieza cada plano (las 3 frases finales comparten el plano 4)
CORTES = [1] + [max(2, round(T0[i] * FPS)) for i in (1, 2, 3, 4)] + [round(DUR * FPS) + 1]
random.seed(2077)

# ---------------------------------------------------------------- base
def limpiar():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for col in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights, bpy.data.curves):
        for x in list(col): col.remove(x)
    sc = bpy.context.scene
    sc.timeline_markers.clear()
    return sc

def ajustes(sc):
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU" if SALIDA else "GPU"
    sc.cycles.samples = int(os.environ.get("MUESTRAS", "20"))
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.06
    sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception: pass
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2; sc.cycles.transmission_bounces = 2
    sc.cycles.sample_clamp_indirect = 6
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.render.resolution_percentage = int(os.environ.get("RES", "80"))
    sc.render.fps = FPS
    sc.frame_start, sc.frame_end = 1, CORTES[-1] - 1
    try: sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"
    except Exception: pass
    sc.view_settings.exposure = 0.3
    w = bpy.data.worlds.get("Noche") or bpy.data.worlds.new("Noche"); sc.world = w; w.use_nodes = True
    n = w.node_tree.nodes; n.clear()
    tc = n.new("ShaderNodeTexCoord"); grad = n.new("ShaderNodeSeparateXYZ"); rampa = n.new("ShaderNodeValToRGB"); bg = n.new("ShaderNodeBackground"); out = n.new("ShaderNodeOutputWorld")
    w.node_tree.links.new(tc.outputs["Generated"], grad.inputs[0]); w.node_tree.links.new(grad.outputs["Z"], rampa.inputs[0])
    rampa.color_ramp.elements[0].position = 0.45; rampa.color_ramp.elements[0].color = (0.06, 0.012, 0.09, 1)
    rampa.color_ramp.elements[1].position = 0.75; rampa.color_ramp.elements[1].color = (0.004, 0.006, 0.02, 1)
    w.node_tree.links.new(rampa.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.0
    w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    if SALIDA:
        sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 93
        sc.render.filepath = SALIDA
    brillo(sc)

def brillo(sc):  # resplandor de los neones (compositor 5.x; si la API cambia, se renderiza sin él)
    try:
        ng = bpy.data.node_groups.new("Brillo", "CompositorNodeTree"); sc.compositing_node_group = ng
        ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers"); gl = ng.nodes.new("CompositorNodeGlare"); out = ng.nodes.new("NodeGroupOutput")
        for k, v in (("Type", "Bloom"), ("Threshold", 1.2), ("Strength", 0.35), ("Size", 0.6)):
            try: gl.inputs[k].default_value = v
            except Exception: pass
        ng.links.new(rl.outputs["Image"], gl.inputs["Image"]); ng.links.new(gl.outputs["Image"], out.inputs[0])
    except Exception as e:
        print("sin brillo:", e)

# ---------------------------------------------------------------- materiales
def mat_emision(nombre, color, fuerza=8):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree.nodes; n.clear()
    e = n.new("ShaderNodeEmission"); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = fuerza
    o = n.new("ShaderNodeOutputMaterial"); m.node_tree.links.new(e.outputs[0], o.inputs[0]); return m

def niebla(m, sh, color=(0.09, 0.02, 0.12), cerca=25, lejos=230):
    """Niebla barata: mezcla con un color según la distancia a la cámara."""
    n, L = m.node_tree.nodes, m.node_tree.links
    cam = n.new("ShaderNodeCameraData"); mr = n.new("ShaderNodeMapRange")
    mr.inputs[1].default_value = cerca; mr.inputs[2].default_value = lejos
    L.new(cam.outputs["View Distance"], mr.inputs[0])
    e = n.new("ShaderNodeEmission"); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = 1
    mix = n.new("ShaderNodeMixShader"); L.new(mr.outputs[0], mix.inputs[0]); L.new(sh, mix.inputs[1]); L.new(e.outputs[0], mix.inputs[2])
    return mix.outputs[0]

def mat_edificio(nombre, tinte):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n, L = m.node_tree.nodes, m.node_tree.links; n.clear()
    tc = n.new("ShaderNodeTexCoord"); br = n.new("ShaderNodeTexBrick")
    br.inputs["Color1"].default_value = (0, 0, 0, 1); br.inputs["Color2"].default_value = (1, 1, 1, 1)
    br.inputs["Mortar"].default_value = (0, 0, 0, 1); br.inputs["Scale"].default_value = 1.0
    br.inputs["Mortar Size"].default_value = 0.12; br.inputs["Brick Width"].default_value = 1.6; br.inputs["Row Height"].default_value = 1.1
    br.offset = 0; br.squash_frequency = 1
    # ventanas en las fachadas: (x+y, z) para que la cuadrícula quede de pie en las paredes
    sep = n.new("ShaderNodeSeparateXYZ"); suma = n.new("ShaderNodeMath"); com = n.new("ShaderNodeCombineXYZ")
    L.new(tc.outputs["Object"], sep.inputs[0]); L.new(sep.outputs[0], suma.inputs[0]); L.new(sep.outputs[1], suma.inputs[1])
    L.new(suma.outputs[0], com.inputs[0]); L.new(sep.outputs[2], com.inputs[1]); L.new(com.outputs[0], br.inputs["Vector"])
    ramp = n.new("ShaderNodeValToRGB"); ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].position = 0; ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 0.72; ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    L.new(br.outputs["Color"], ramp.inputs[0])
    mk = n.new("ShaderNodeMath"); mk.operation = "MULTIPLY"; L.new(ramp.outputs[0], mk.inputs[0]); L.new(br.outputs["Fac"], mk.inputs[1])
    inv = n.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; L.new(br.outputs["Fac"], inv.inputs[1])
    mk2 = n.new("ShaderNodeMath"); mk2.operation = "MULTIPLY"; L.new(ramp.outputs[0], mk2.inputs[0]); L.new(inv.outputs[0], mk2.inputs[1])
    # ventanas encendidas: color cálido o del tinte según un ruido grande
    nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.05; L.new(tc.outputs["Object"], nz.inputs["Vector"])
    mc = n.new("ShaderNodeMix"); mc.data_type = "RGBA"; L.new(nz.outputs["Fac"], mc.inputs["Factor"])
    mc.inputs["A"].default_value = (1.0, 0.62, 0.3, 1); mc.inputs["B"].default_value = (*tinte, 1)
    em = n.new("ShaderNodeEmission"); L.new(mc.outputs["Result"], em.inputs[0])
    st = n.new("ShaderNodeMath"); st.operation = "MULTIPLY"; st.inputs[1].default_value = 3.2; L.new(mk2.outputs[0], st.inputs[0]); L.new(st.outputs[0], em.inputs[1])
    bs = n.new("ShaderNodeBsdfPrincipled"); bs.inputs["Base Color"].default_value = (0.012, 0.014, 0.025, 1); bs.inputs["Roughness"].default_value = 0.35
    bs.inputs["Metallic"].default_value = 0.4
    ad = n.new("ShaderNodeAddShader"); L.new(bs.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1])
    o = n.new("ShaderNodeOutputMaterial"); L.new(niebla(m, ad.outputs[0]), o.inputs[0]); return m

def mat_suelo():
    m = bpy.data.materials.new("Asfalto mojado"); m.use_nodes = True; n, L = m.node_tree.nodes, m.node_tree.links; n.clear()
    bs = n.new("ShaderNodeBsdfPrincipled"); bs.inputs["Base Color"].default_value = (0.008, 0.008, 0.012, 1)
    nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.6
    rr = n.new("ShaderNodeMapRange"); rr.inputs[3].default_value = 0.04; rr.inputs[4].default_value = 0.4
    L.new(nz.outputs["Fac"], rr.inputs[0]); L.new(rr.outputs[0], bs.inputs["Roughness"])
    o = n.new("ShaderNodeOutputMaterial"); L.new(niebla(m, bs.outputs[0]), o.inputs[0]); return m

def mat_brillante(nombre, color, rough=0.2, metal=0.0):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree.nodes; n.clear()   # sin nombres de nodo: cambian con el idioma
    bs = n.new("ShaderNodeBsdfPrincipled"); o = n.new("ShaderNodeOutputMaterial"); m.node_tree.links.new(bs.outputs[0], o.inputs[0])
    bs.inputs["Base Color"].default_value = (*color, 1); bs.inputs["Roughness"].default_value = rough; bs.inputs["Metallic"].default_value = metal
    return m

# ---------------------------------------------------------------- piezas
def caja(nombre, loc, dim, mat, col=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object; o.name = nombre; o.scale = dim
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat); return o

def neon_rect(loc, w, h, color, rot_z=0, fuerza=14, grosor=0.12):
    m = mat_emision("neon", NEON[color], fuerza)
    piezas = []
    for dx, dz, sw, sh in ((0, h / 2, w, grosor), (0, -h / 2, w, grosor), (-w / 2, 0, grosor, h), (w / 2, 0, grosor, h)):
        piezas.append(caja("neon", (loc[0] + dx * math.cos(rot_z), loc[1] + dx * math.sin(rot_z), loc[2] + dz), (sw, grosor, sh), m))
        piezas[-1].rotation_euler.z = rot_z
    return piezas

def ciudad():
    tintes = [NEON["cian"], NEON["magenta"], NEON["morado"]]
    mats = [mat_edificio(f"Edificio {i}", t) for i, t in enumerate(tintes)]
    suelo = mat_suelo()
    bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, 0)); bpy.context.object.data.materials.append(suelo)
    # calle principal (eje Y, x=0) con edificios a los dos lados y manzanas alrededor
    for gx in range(-9, 10):
        for gy in range(-9, 10):
            cx, cy = gx * 22, gy * 22
            if abs(cx) < 12: continue                       # la calle
            if random.random() < 0.12: continue
            alto = random.uniform(18, 70) * (1.5 if abs(gx) < 3 and random.random() < .3 else 1)
            if abs(gx) > 5 or abs(gy) > 6: alto *= 0.7
            w, d = random.uniform(10, 17), random.uniform(10, 17)
            caja("Torre", (cx + random.uniform(-2, 2), cy + random.uniform(-2, 2), alto / 2), (w, d, alto), random.choice(mats))
            if random.random() < 0.35:                       # bloque encima, más estrecho
                caja("Torre", (cx, cy, alto + 6), (w * .6, d * .6, 12), random.choice(mats))
    # carteles de neón en las fachadas que dan a la calle
    for i in range(26):
        lado = random.choice((-1, 1)); y = random.uniform(-180, 120); z = random.uniform(6, 30)
        x = lado * (12 - 0.6)
        c = random.choice(list(NEON))
        if random.random() < .5:
            neon_rect((x, y, z), random.uniform(3, 6), random.uniform(2, 5), c, rot_z=math.pi / 2, fuerza=18)
        else:  # rótulo vertical relleno
            m = mat_emision("cartel", NEON[c], 6)
            caja("Cartel", (x + lado * -0.4, y, z), (0.3, random.uniform(1.2, 2), random.uniform(5, 10)), m)
    # líneas de la calzada
    amarillo = mat_emision("Línea", NEON["amarillo"], 3)
    for y in range(-200, 160, 8): caja("Línea", (0, y, 0.02), (0.25, 3.5, 0.02), amarillo)
    # farolas de luz cian a los lados
    for y in range(-190, 140, 18):
        for lado in (-1, 1):
            caja("Farola", (lado * 9, y, 4), (0.15, 0.15, 8), mat_brillante("poste", (0.02, 0.02, 0.03), .4, .8))
            caja("Luz", (lado * 8.2, y, 8), (1.6, 0.3, 0.12), mat_emision("luz", (0.7, 0.9, 1.0), 25))

def lluvia(centro, ancho=40, alto=24, n=1400):
    """Gotas como rayitas finas, en bucle sin costuras (dos copias que caen con un modificador cíclico)."""
    m = mat_emision("Lluvia", (0.6, 0.75, 1.0), 0.45)
    verts, caras = [], []
    for i in range(n):
        x, y, z = random.uniform(-ancho / 2, ancho / 2), random.uniform(-ancho / 2, ancho / 2), random.uniform(0, alto)
        k = len(verts); l = random.uniform(.5, .9); g = .012
        verts += [(x - g, y, z), (x + g, y, z), (x + g, y, z + l), (x - g, y, z + l)]; caras.append((k, k + 1, k + 2, k + 3))
    me = bpy.data.meshes.new("Lluvia"); me.from_pydata(verts, [], caras); me.materials.append(m)
    for j in (0, 1):
        o = bpy.data.objects.new("Lluvia", me); bpy.context.collection.objects.link(o)
        o.location = (centro[0], centro[1], centro[2] + j * alto)
        o.keyframe_insert("location", index=2, frame=1)
        o.location.z -= alto; o.keyframe_insert("location", index=2, frame=1 + round(alto / 9 * FPS))
        for f in curvas_de(o):
            for kp in f.keyframe_points: kp.interpolation = "LINEAR"
            f.modifiers.new("CYCLES")

def curvas_de(o):
    a = o.animation_data.action
    if hasattr(a, "fcurves"): return list(a.fcurves)
    return list(a.layers[0].strips[0].channelbag(a.slots[0]).fcurves)

def coche_volador(ruta_a, ruta_b, f0, f1, color):
    cuerpo = caja("Coche", ruta_a, (1.8, 4.2, 0.9), mat_brillante("carroceria", (0.03, 0.03, 0.05), .15, .9))
    luz = caja("Piloto", (ruta_a[0], ruta_a[1] - 2.15, ruta_a[2]), (1.6, 0.1, 0.18), mat_emision("piloto", NEON[color], 30))
    luz.parent = cuerpo; luz.location = (0, -2.15, 0)
    del_ = caja("Faro", (0, 0, 0), (1.4, 0.1, 0.15), mat_emision("faro", (1, 1, .9), 30)); del_.parent = cuerpo; del_.location = (0, 2.15, 0)
    cuerpo.location = ruta_a; cuerpo.keyframe_insert("location", frame=f0)
    cuerpo.location = ruta_b; cuerpo.keyframe_insert("location", frame=f1)
    for f in curvas_de(cuerpo):
        for kp in f.keyframe_points: kp.interpolation = "LINEAR"
        f.extrapolation = "LINEAR"
    d = Vector(ruta_b) - Vector(ruta_a); cuerpo.rotation_euler.z = math.atan2(-d.x, d.y)

def chip(centro):
    cx, cy, cz = centro
    base = caja("Mesa", (cx, cy, cz - .05), (300, 300, .1), mat_brillante("mesa", (0.01, 0.01, 0.015), .12, .3))
    caja("Chip", (cx, cy, cz + .25), (3, 3, .5), mat_brillante("silicio", (0.015, 0.015, 0.02), .25, .6))
    oro = mat_brillante("oro", (1.0, 0.7, 0.25), .25, 1)
    for i in range(10):
        o = -1.35 + i * .3
        for (x, y, sx, sy) in ((o, 1.75, .12, .5), (o, -1.75, .12, .5), (1.75, o, .5, .12), (-1.75, o, .5, .12)):
            caja("Pata", (cx + x, cy + y, cz + .08), (sx, sy, .1), oro)
    nucleo = caja("Núcleo", (cx, cy, cz + .52), (1.2, 1.2, .06), mat_emision("nucleo", NEON["amarillo"], 12))
    # pistas que salen del chip, con luz que late
    pista = mat_emision("pista", NEON["cian"], 6)
    em = [x for x in pista.node_tree.nodes if x.type == "EMISSION"][0].inputs[1]
    for f, v in ((1, 3), (8, 14), (16, 3)):
        em.default_value = v; em.keyframe_insert("default_value", frame=f)
    try:
        for fc in curvas_de(pista.node_tree): fc.modifiers.new("CYCLES")
    except Exception as e: print("pulso:", e)
    for i in range(36):
        ang = i / 36 * 2 * math.pi; r0 = 2.2; largo = random.uniform(3, 12)
        x0, y0 = cx + math.cos(ang) * r0, cy + math.sin(ang) * r0
        # pista en L: sale recta y luego gira 45º
        x1, y1 = x0 + math.cos(ang) * largo * .5, y0 + math.sin(ang) * largo * .5
        p = caja("Pista", ((x0 + x1) / 2, (y0 + y1) / 2, cz + .01), (largo * .5, .14, .04), pista); p.rotation_euler.z = ang
        a2 = ang + random.choice((-1, 1)) * math.pi / 4
        x2, y2 = x1 + math.cos(a2) * largo * .5, y1 + math.sin(a2) * largo * .5
        q = caja("Pista", ((x1 + x2) / 2, (y1 + y2) / 2, cz + .01), (largo * .5, .14, .04), pista); q.rotation_euler.z = a2
        bpy.ops.mesh.primitive_cylinder_add(radius=.2, depth=.06, location=(x2, y2, cz + .02)); bpy.context.object.data.materials.append(pista)
    for k, c in ((0, "magenta"), (1, "cian")):
        bpy.ops.object.light_add(type="AREA", location=(cx + (6 if k else -6), cy - 4, cz + 5)); l = bpy.context.object
        l.data.energy = 600; l.data.color = NEON[c]; l.data.size = 4; l.rotation_euler = (math.radians(50), 0, math.radians(-50 if k else 50))

def barras(centro):
    cx, cy, cz = centro
    caja("Suelo barras", (cx, cy, cz - .05), (80, 80, .1), mat_brillante("suelo negro", (0.006, 0.006, 0.01), .08, .2))
    alturas = [2.2, 1.4, 1.9, 3.0, 7.5]   # la última: el empujón de 2022
    colores = ["morado", "morado", "magenta", "magenta", "amarillo"]
    for i, (h, c) in enumerate(zip(alturas, colores)):
        o = caja("Barra", (cx - 4.8 + i * 2.4, cy, cz), (1.6, 1.6, 1), mat_emision("barra", NEON[c], 2.2 if i < 4 else 3.5))
        o.data.transform(__import__("mathutils").Matrix.Translation((0, 0, .5)))
        f0 = CORTES[3] + 4 + i * 5
        o.scale.z = 0.01; o.keyframe_insert("scale", index=2, frame=f0)
        o.scale.z = h; o.keyframe_insert("scale", index=2, frame=f0 + (14 if i < 4 else 26))
        for fc in curvas_de(o):
            for kp in fc.keyframe_points: kp.interpolation = "BACK" if i == 4 else "EXPO"; kp.easing = "EASE_OUT"
    # luces de fondo desenfocadas
    for i in range(60):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.2, .5), location=(cx + random.uniform(-40, 40), cy + random.uniform(25, 60), cz + random.uniform(1, 20)))
        bpy.context.object.data.materials.append(mat_emision("bokeh", NEON[random.choice(list(NEON))], 4))

# ---------------------------------------------------------------- cámaras
def camara(nombre, lente, claves, foco=None, f_stop=None):
    cd = bpy.data.cameras.new(nombre); cd.lens = lente; cd.clip_end = 2000; cd.sensor_fit = "HORIZONTAL"
    o = bpy.data.objects.new(nombre, cd); bpy.context.collection.objects.link(o)
    if foco:
        cd.dof.use_dof = True; cd.dof.focus_distance = foco; cd.dof.aperture_fstop = f_stop or 2.8
    for f, loc, mira in claves:
        o.location = loc
        d = Vector(mira) - Vector(loc); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_euler", frame=f)
    for fc in curvas_de(o):
        for kp in fc.keyframe_points: kp.interpolation = "SINE"; kp.easing = "EASE_IN_OUT"
    return o

def montar():
    sc = limpiar(); ajustes(sc)
    ciudad()
    lluvia((0, -95, 0), ancho=30, alto=22, n=700)
    C = CORTES
    coche_volador((-60, -70, 16), (60, -70, 16), C[0], C[0] + 70, "rojo")
    coche_volador((40, -40, 22), (-60, -40, 26), C[0], C[0] + 90, "cian")
    coche_volador((0, -150, 12), (0, 60, 12), C[0], C[0] + 160, "magenta")
    for i in range(8):
        y = random.uniform(-150, 100); z = random.uniform(40, 80); f = random.randint(C[2] - 20, C[2] + 10)
        coche_volador((-180, y, z), (180, y + random.uniform(-30, 30), z), f, f + random.randint(120, 200), random.choice(["rojo", "cian", "magenta"]))
    chip((1000, 0, 0))
    barras((2000, 0, 0))
    cams = [
        camara("Calle", 22, [(C[0], (2, -120, 2.2), (0, -60, 9)), (C[1], (-1, -96, 3.2), (0, -40, 12))]),
        camara("Chip", 35, [(C[1], (1000 - 3.0, -4.0, 7.5), (1000, 0.6, 0.3)), (C[2], (1000 + 1.8, -5.0, 5.2), (1000, 0.6, 0.3))], foco=8.0, f_stop=4),
        camara("Ciudad", 28, [(C[2], (-30, -170, 95), (0, -20, 0)), (C[3], (10, -110, 120), (0, 20, 0))]),
        camara("Barras", 40, [(C[3], (2000 - 2, -17, 3.0), (2000, 0, 3.4)), (C[4], (2000 + 1.5, -14, 4.5), (2000, 0, 4.0))], foco=15, f_stop=1.2),
        camara("Fondo", 30, [(C[4], (-60, -150, 70), (0, -10, 25)), (C[5], (-25, -165, 62), (0, -10, 25))]),
    ]
    for i, cam in enumerate(cams):
        mk = sc.timeline_markers.new(cam.name, frame=C[i]); mk.camera = cam
    sc.camera = cams[0]
    return sc

sc = montar()
if SALIDA:
    sc.frame_start, sc.frame_end = INI, min(FIN, CORTES[-1] - 1)
    bpy.ops.render.render(animation=True)
