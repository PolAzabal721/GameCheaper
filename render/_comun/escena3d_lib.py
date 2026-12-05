# Biblioteca de escenas 3D de Pillao (Blender): decorados genéricos y propios (sin modelos, logos ni personajes de nadie).
# Cada vídeo tiene render/<proyecto>/escena.json con la paleta y la lista de planos; este script los monta y renderiza.
# Uso:  blender -b -P escena3d_lib.py -- tramos.json salida(.mp4 o fr_####) INICIO FIN
#       ESCENA=ruta/escena.json (si no, busca escena.json junto a tramos.json). MOTOR=EEVEE para la gráfica en tiempo real.
import bpy, json, math, random, sys, os
from mathutils import Vector

FPS = 24
NEON = {"cian": (0.0, 0.85, 1.0), "magenta": (1.0, 0.1, 0.75), "amarillo": (0.99, 0.93, 0.04), "rojo": (1.0, 0.12, 0.2), "morado": (0.45, 0.2, 1.0)}

def args():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if a:
        t = json.load(open(a[0]))
        return t["t0"], t["dur"], a[1], int(a[2]), int(a[3])
    return [0.2, 4.0, 7.9, 12.6, 16.2, 19.9, 23.6, 27.6, 29.6], 33.5, None, None, None

T0, DUR, SALIDA, INI, FIN = args()
_ruta = os.environ.get("ESCENA") or (os.path.join(os.path.dirname(os.path.abspath(sys.argv[sys.argv.index("--") + 1])), "escena.json") if "--" in sys.argv else "escena.json")
ESC = json.load(open(_ruta, encoding="utf-8")) if os.path.exists(_ruta) else {"planos": []}
for _k, _v in (ESC.get("colores") or {}).items(): NEON[_k] = tuple(_v)
CIELO = ESC.get("cielo") or [[0.06, 0.012, 0.09], [0.004, 0.006, 0.02]]
NIEBLA = tuple(ESC.get("niebla") or (0.09, 0.02, 0.12))
F = lambda s: max(1, round(s * FPS) + 1)          # segundo → fotograma
ULTIMO = F(DUR)
random.seed(2077)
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
    try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception: pass
    sc.cycles.device = "CPU" if SALIDA else "GPU"
    if os.environ.get("GPU"):   # en un PC con tarjeta: la activa (OPTIX > CUDA > HIP > ONEAPI)
        pr = bpy.context.preferences.addons["cycles"].preferences
        for t in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
            try:
                pr.compute_device_type = t; pr.get_devices()
                gpus = [d for d in pr.devices if d.type != "CPU"]
                if gpus:
                    for d in pr.devices: d.use = d.type != "CPU"
                    sc.cycles.device = "GPU"; print("GPU:", t, [d.name for d in gpus], flush=True)
                    try: sc.cycles.denoiser = "OPTIX" if t == "OPTIX" else "OPENIMAGEDENOISE"; sc.cycles.denoising_use_gpu = True
                    except Exception as e: print("denoiser:", e)
                    try: sc.render.compositor_device = "GPU"
                    except Exception as e: print("compositor:", e)
                    break
            except Exception as e: print(t, e)
    if os.environ.get("MOTOR", "").upper() == "EEVEE":   # tiempo real en la gráfica: mucho más rápido
        try:
            sc.render.engine = "BLENDER_EEVEE"
            ee = sc.eevee; ee.taa_render_samples = int(os.environ.get("MUESTRAS", "32"))
            for k, v in (("use_raytracing", True), ("use_shadows", True), ("use_volumetric_shadows", False), ("ray_tracing_method", "SCREEN")):
                try: setattr(ee, k, v)
                except Exception: pass
            try: ee.ray_tracing_options.resolution_scale = "2"
            except Exception: pass
            print("motor: EEVEE", flush=True)
        except Exception as e: print("eevee:", e)
    sc.cycles.samples = int(os.environ.get("MUESTRAS", "20"))
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.06
    sc.cycles.use_denoising = True

    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2; sc.cycles.transmission_bounces = 2
    sc.cycles.sample_clamp_indirect = 6
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.render.resolution_percentage = int(os.environ.get("RES", "80"))
    sc.render.fps = FPS
    sc.frame_start, sc.frame_end = 1, ULTIMO
    try: sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"
    except Exception: pass
    sc.view_settings.exposure = 0.3
    w = bpy.data.worlds.get("Noche") or bpy.data.worlds.new("Noche"); sc.world = w; w.use_nodes = True
    n = w.node_tree.nodes; n.clear()
    tc = n.new("ShaderNodeTexCoord"); grad = n.new("ShaderNodeSeparateXYZ"); rampa = n.new("ShaderNodeValToRGB"); bg = n.new("ShaderNodeBackground"); out = n.new("ShaderNodeOutputWorld")
    w.node_tree.links.new(tc.outputs["Generated"], grad.inputs[0]); w.node_tree.links.new(grad.outputs["Z"], rampa.inputs[0])
    rampa.color_ramp.elements[0].position = 0.45; rampa.color_ramp.elements[0].color = (*CIELO[0], 1)
    rampa.color_ramp.elements[1].position = 0.75; rampa.color_ramp.elements[1].color = (*CIELO[1], 1)
    w.node_tree.links.new(rampa.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.0
    w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    if SALIDA and SALIDA.endswith(".mp4"):   # vídeo directo (render en el PC): H.264 casi sin pérdidas
        im = sc.render.image_settings
        try: im.media_type = "VIDEO"
        except Exception: pass
        im.file_format = "FFMPEG"; sc.render.ffmpeg.format = "MPEG4"; sc.render.ffmpeg.codec = "H264"
        sc.render.ffmpeg.constant_rate_factor = "HIGH"; sc.render.ffmpeg.ffmpeg_preset = "GOOD"
        sc.render.filepath = SALIDA
    elif SALIDA:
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

def niebla(m, sh, color=None, cerca=25, lejos=230):
    color = color or NIEBLA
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


# ---------------------------------------------------------------- utilidades nuevas
def texto3d(txt, loc, tam, mat, rot=(math.radians(90), 0, 0), ext=0.05, centro=True):
    bpy.ops.object.text_add(location=loc, rotation=rot); o = bpy.context.object
    o.data.body = txt; o.data.size = tam; o.data.extrude = ext
    if centro: o.data.align_x = "CENTER"; o.data.align_y = "CENTER"
    o.data.materials.append(mat); return o

def lineal(o):
    for fc in curvas_de(o):
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

def clave(o, prop, frames_valores, interp=None, index=-1):
    for f, v in frames_valores:
        setattr(o, prop, v) if not isinstance(v, (int, float)) or index < 0 else getattr(o, prop).__setitem__(index, v)
        o.keyframe_insert(prop, frame=f, index=index)
    if interp:
        for fc in curvas_de(o):
            for kp in fc.keyframe_points: kp.interpolation = interp

def parpadeo(mat, frames_valores):
    """Anima la fuerza de la emisión de un material (para encender, apagar o hacer fallar una luz)."""
    em = [x for x in mat.node_tree.nodes if x.type == "EMISSION"][0].inputs[1]
    for f, v in frames_valores: em.default_value = v; em.keyframe_insert("default_value", frame=f)
    try:
        for fc in curvas_de(mat.node_tree):
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
    except Exception as e: print("parpadeo:", e)

def temblor(cam, fuerza=0.06, escala=3):
    """Cámara en mano: ruido suave en la rotación."""
    for fc in curvas_de(cam):
        if fc.data_path == "rotation_euler":
            m = fc.modifiers.new("NOISE"); m.strength = fuerza; m.scale = escala; m.phase = random.uniform(0, 100)

def focos(centro, colores=("magenta", "cian"), energia=900, dist=7, alto=6):
    for k, c in enumerate(colores):
        x = centro[0] + (dist if k else -dist)
        bpy.ops.object.light_add(type="AREA", location=(x, centro[1] - 5, centro[2] + alto)); l = bpy.context.object
        l.data.energy = energia; l.data.color = NEON[c]; l.data.size = 5
        d = Vector(centro) - l.location; l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

# ---------------------------------------------------------------- decorados
def tienda(c, f_quita, t1="CYBERPUNK", t2="2077", color_caja=None, cartel="RETIRADO", quitar=True, color_texto=(0.02, 0.02, 0.03)):
    """Estantería de tienda con cajas de juego; la grande (CYBERPUNK 2077) falla y desaparece en f_quita."""
    cx, cy, cz = c
    caja("Suelo tienda", (cx, cy, cz - .05), (60, 60, .1), mat_brillante("suelo tienda", (0.01, 0.01, 0.014), .1, .4))
    caja("Pared", (cx, cy + 3.2, cz + 10), (40, .3, 20), mat_brillante("pared", (0.015, 0.012, 0.02), .5, 0))
    madera = mat_brillante("balda", (0.03, 0.03, 0.04), .3, .6)
    for z in (1.2, 3.4, 5.6):
        caja("Balda", (cx, cy + 2.4, cz + z), (16, 1.6, .12), madera)
        neon = caja("Luz balda", (cx, cy + 1.62, cz + z - .08), (16, .05, .05), mat_emision("luz balda", NEON["cian"], 6))
    tapas = [(0.12, 0.02, 0.25), (0.02, 0.1, 0.2), (0.25, 0.05, 0.02), (0.02, 0.15, 0.12), (0.18, 0.15, 0.02)]
    for z in (1.2, 3.4, 5.6):
        x = -7.4
        while x < 7.4:
            if abs(x) < 1.7 and z == 3.4: x += 3.4; continue   # hueco para la caja grande
            w = random.uniform(.9, 1.2)
            caja("Juego", (cx + x, cy + 2.2, cz + z + .85), (w, .25, 1.6), mat_brillante("tapa", random.choice(tapas), .35, 0)).rotation_euler.x = math.radians(-6)
            x += w + .12
    # la caja protagonista
    amar = mat_brillante("tapa cp", tuple(color_caja) if color_caja else NEON["amarillo"], .3, 0)
    hero = caja("Caja CP", (cx, cy + 2.1, cz + 4.55), (2.6, .35, 3.3), amar)
    neg = mat_emision("título cp", tuple(color_texto), 0 if max(color_texto) < .1 else 2)
    if t1: a = texto3d(t1, (0, -.19, .45), min(.48, 4.2 / max(4, len(t1))), neg, ext=.01); a.parent = hero
    if t2: b = texto3d(t2, (0, -.19, -.25), min(.85, 3.4 / max(2, len(t2))), neg, ext=.01); b.parent = hero
    marco = mat_emision("marco cp", NEON["amarillo"], 4)
    halo = caja("Halo", (cx, cy + 2.3, cz + 4.55), (3.0, .1, 3.7), marco)
    # falla y desaparece
    for o in ((hero, halo) if quitar else ()):
        o.keyframe_insert("scale", frame=f_quita - 8)
        for i, f in enumerate(range(f_quita - 7, f_quita + 3)):
            o.scale = (1 + (random.random() - .5) * .3, 1, 1 + (random.random() - .5) * .3) if i % 2 else (1, 1, 1)
            o.keyframe_insert("scale", frame=f)
        o.scale = (0, 0, 0); o.keyframe_insert("scale", frame=f_quita + 4)
        for fc in curvas_de(o):
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
    parpadeo(marco, [(1, 4), (f_quita - 7, 30), (f_quita - 5, 0), (f_quita - 3, 40), (f_quita - 1, 0), (f_quita + 1, 60), (f_quita + 3, 0)] if quitar else [(1, 4), (f_quita, 4), (f_quita + 2, 25), (f_quita + 6, 6)])
    # cartel rojo de «RETIRADO» que se enciende detrás
    rojo = mat_emision("retirado", NEON["rojo"], 0)
    if cartel:
        texto3d(cartel, (cx, cy + 1.1, cz + 4.55 if quitar else cz + 6.9), min(.95, 7.5 / max(6, len(cartel))), rojo, ext=.05)
        parpadeo(rojo, [(1, 0), (f_quita, 25), (f_quita + 2, 0), (f_quita + 4, 30)])
    focos((cx, cy + 2, cz + 4), energia=700, dist=6, alto=4)

def coche_fallo(c, f0, f1):
    """El fallo famoso de un juego roto: un coche boca abajo dando vueltas en el aire, con la ciudad detrás."""
    cx, cy, cz = c
    cuerpo = caja("Coche roto", (cx, cy, cz + 5), (2.0, 4.4, 1.0), mat_brillante("carroceria", (0.04, 0.03, 0.06), .15, .9))
    techo = caja("Techo", (0, 0, .75), (1.7, 2.4, .6), mat_brillante("cristal", (0.02, 0.05, 0.08), .05, .5)); techo.parent = cuerpo; techo.location = (0, -.2, .75)
    for dx, dy in ((-1, 1.5), (1, 1.5), (-1, -1.5), (1, -1.5)):
        bpy.ops.mesh.primitive_cylinder_add(radius=.45, depth=.35, location=(0, 0, 0), rotation=(0, math.radians(90), 0))
        r = bpy.context.object; r.data.materials.append(mat_brillante("rueda", (0.01, 0.01, 0.01), .6, 0)); r.parent = cuerpo; r.location = (dx * 1.05, dy, -.45)
    luz = caja("Faros", (0, 0, 0), (1.6, .1, .2), mat_emision("faros", (1, 1, .9), 30)); luz.parent = cuerpo; luz.location = (0, 2.25, 0)
    cuerpo.rotation_euler = (math.radians(170), math.radians(10), 0); cuerpo.keyframe_insert("rotation_euler", frame=f0)
    cuerpo.rotation_euler = (math.radians(170 + 400), math.radians(60), math.radians(300)); cuerpo.keyframe_insert("rotation_euler", frame=f1)
    cuerpo.location.z = cz + 4; cuerpo.keyframe_insert("location", index=2, frame=f0)
    cuerpo.location.z = cz + 7; cuerpo.keyframe_insert("location", index=2, frame=f1)
    lineal(cuerpo)
    # el suelo «sin cargar»: una rejilla de alambre que brilla
    rej = mat_emision("rejilla", NEON["magenta"], 3)
    for i in range(-12, 13):
        caja("Rejilla", (cx + i * 2, cy, cz), (.05, 60, .05), rej); caja("Rejilla", (cx, cy + i * 2.5, cz), (50, .05, .05), rej)
    for i in range(40):  # trozos de edificio flotando (texturas sin cargar)
        caja("Trozo", (cx + random.uniform(-25, 25), cy + random.uniform(8, 40), cz + random.uniform(0, 18)), (random.uniform(1, 4),) * 3,
             mat_emision("trozo", NEON[random.choice(["cian", "morado", "magenta"])], random.uniform(.5, 2))).rotation_euler = (random.random(), random.random(), random.random())
    focos((cx, cy, cz + 5), energia=800)

def monedas(c, f0, f1, n=160, simbolo="€"):
    """Lluvia de monedas de oro (los reembolsos) sobre un suelo negro brillante."""
    cx, cy, cz = c
    caja("Suelo monedas", (cx, cy, cz - .05), (80, 80, .1), mat_brillante("suelo negro", (0.006, 0.006, 0.01), .06, .3))
    oro = mat_brillante("oro", (1.0, 0.72, 0.25), .2, 1)
    euro = mat_emision("euro", NEON["amarillo"], 3)
    for i in range(n):
        x, y = cx + random.uniform(-4, 4), cy + random.uniform(-1, 6)
        bpy.ops.mesh.primitive_cylinder_add(radius=.6, depth=.1, vertices=32, location=(x, y, cz + 14)); m = bpy.context.object; m.data.materials.append(oro)
        fa = f0 + random.randint(-10, f1 - f0 - 10); fb = fa + random.randint(16, 26)
        m.location.z = cz + 7 + random.uniform(0, 4); m.keyframe_insert("location", index=2, frame=fa)
        m.location.z = cz + .04 + (i % 6) * .08; m.keyframe_insert("location", index=2, frame=fb)
        m.rotation_euler = (random.uniform(0, 6), random.uniform(0, 6), 0); m.keyframe_insert("rotation_euler", frame=fa)
        m.rotation_euler = (0, 0, random.uniform(0, 6)); m.keyframe_insert("rotation_euler", frame=fb)
        for fc in curvas_de(m):
            for kp in fc.keyframe_points: kp.interpolation = "QUAD"; kp.easing = "EASE_IN"
    if simbolo: texto3d(simbolo, (cx, cy + 10, cz + 5), 7 if len(simbolo) < 3 else 14 / len(simbolo), euro, ext=.3)
    for i in range(50):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.2, .5), location=(cx + random.uniform(-30, 30), cy + random.uniform(20, 50), cz + random.uniform(1, 18)))
        bpy.context.object.data.materials.append(mat_emision("bokeh", NEON[random.choice(["amarillo", "magenta", "morado"])], 3))
    focos((cx, cy + 2, cz + 2), colores=("amarillo", "magenta"), energia=1200)

def lapida(c, f_vuelve, t1="2020", t2="2077"):
    """Lápida con «2077» bajo la lluvia; en f_vuelve se enciende un neón detrás: no se rindieron."""
    cx, cy, cz = c
    caja("Suelo lápida", (cx, cy, cz - .05), (120, 120, .1), mat_suelo())
    piedra = mat_brillante("piedra", (0.05, 0.05, 0.06), .8, 0)
    lp = caja("Lápida", (cx, cy, cz + 1.6), (2.4, .5, 3.2), piedra)
    bpy.ops.mesh.primitive_cylinder_add(radius=1.2, depth=.5, location=(cx, cy, cz + 3.2), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(piedra)
    grabado = mat_emision("grabado", (0.6, 0.6, 0.7), 0.3)
    if t1: texto3d(t1, (cx, cy - .27, cz + 2.6), min(.55, 1.8 / max(3, len(t1))), grabado, ext=.01)
    if t2: texto3d(t2, (cx, cy - .27, cz + 1.6), min(.9, 2.0 / max(2, len(t2))), grabado, ext=.01)
    bpy.ops.object.light_add(type="POINT", location=(cx - 2, cy - 4, cz + 3)); bpy.context.object.data.energy = 250; bpy.context.object.data.color = (0.7, 0.75, 1.0)
    vuelve = mat_emision("vuelve", NEON["magenta"], 0)
    neon_v = caja("Neón vuelve", (cx, cy + 12, cz + 7), (10, .3, .35), vuelve)
    caja("Neón vuelve", (cx, cy + 12, cz + 4), (10, .3, .35), vuelve)
    caja("Neón vuelve", (cx - 5, cy + 12, cz + 5.5), (.35, .3, 3.3), vuelve); caja("Neón vuelve", (cx + 5, cy + 12, cz + 5.5), (.35, .3, 3.3), vuelve)
    parpadeo(vuelve, [(1, 0), (f_vuelve, 20), (f_vuelve + 2, 0), (f_vuelve + 4, 25), (f_vuelve + 5, 0), (f_vuelve + 8, 30)])
    lluvia((cx, cy, cz), ancho=30, alto=16, n=700)
    bpy.ops.object.light_add(type="SPOT", location=(cx + 3, cy - 6, cz + 9)); l = bpy.context.object; l.data.energy = 1500; l.data.spot_size = math.radians(35)
    l.data.color = (0.6, 0.7, 1.0); d = Vector((cx, cy, cz + 1.5)) - l.location; l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

def parches(c, f0, f1):
    """Barra de progreso holográfica que se llena (dos años de parches)."""
    cx, cy, cz = c
    caja("Suelo parches", (cx, cy, cz - .05), (80, 80, .1), mat_brillante("suelo negro", (0.006, 0.006, 0.01), .06, .3))
    caja("Marco barra", (cx, cy, cz + 3), (12.4, .2, 1.4), mat_brillante("cristal barra", (0.03, 0.06, 0.09), .05, .2))
    llena = caja("Barra llena", (cx - 6, cy - .15, cz + 3), (1, .15, 1.1), mat_emision("barra", NEON["cian"], 5))
    llena.data.transform(__import__("mathutils").Matrix.Translation((.5, 0, 0)))
    llena.scale.x = .02; llena.keyframe_insert("scale", index=0, frame=f0)
    llena.scale.x = 12; llena.keyframe_insert("scale", index=0, frame=f1)
    for i in range(8):   # marcas de cada parche
        caja("Marca", (cx - 6 + i * 12 / 7, cy - .2, cz + 3.9), (.08, .05, .4), mat_emision("marca", NEON["amarillo"], 4))
    for i in range(60):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.2, .5), location=(cx + random.uniform(-30, 30), cy + random.uniform(15, 45), cz + random.uniform(1, 15)))
        bpy.context.object.data.materials.append(mat_emision("bokeh", NEON[random.choice(list(NEON))], 3))

def pantalla(c, f_on):
    """Pantalla gigante en un rascacielos que se enciende con colores de anime (sin imágenes de nadie)."""
    cx, cy, cz = c
    m = bpy.data.materials.new("Pantalla"); m.use_nodes = True; n, L = m.node_tree.nodes, m.node_tree.links; n.clear()
    tc = n.new("ShaderNodeTexCoord"); nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 2.5
    try: nz.inputs["Detail"].default_value = 4
    except Exception: pass
    L.new(tc.outputs["Generated"], nz.inputs["Vector"])
    w = nz.inputs.get("W"); 
    try:
        nz.noise_dimensions = "4D"; nz.inputs["W"].default_value = 0; nz.inputs["W"].keyframe_insert("default_value", frame=1)
        nz.inputs["W"].default_value = 6; nz.inputs["W"].keyframe_insert("default_value", frame=ULTIMO)
    except Exception as e: print("pantalla W:", e)
    rp = n.new("ShaderNodeValToRGB"); els = rp.color_ramp.elements
    els[0].color = (1.0, 0.1, 0.6, 1); els[1].color = (0.1, 0.9, 1.0, 1); e3 = els.new(.5); e3.color = (1.0, 0.9, 0.1, 1)
    L.new(nz.outputs["Fac"], rp.inputs[0])
    em = n.new("ShaderNodeEmission"); L.new(rp.outputs[0], em.inputs[0]); o = n.new("ShaderNodeOutputMaterial"); L.new(em.outputs[0], o.inputs[0])
    em.inputs[1].default_value = 0; em.inputs[1].keyframe_insert("default_value", frame=1)
    em.inputs[1].default_value = 0; em.inputs[1].keyframe_insert("default_value", frame=f_on)
    em.inputs[1].default_value = 3.5; em.inputs[1].keyframe_insert("default_value", frame=f_on + 3)
    oscuro = [mat_edificio(f"Edificio p{i}", t) for i, t in enumerate([NEON["morado"], NEON["cian"]])]
    caja("Rascacielos", (cx, cy + 2, cz + 40), (30, 4, 80), oscuro[0])
    caja("Pantalla", (cx, cy - .05, cz + 40), (24, .1, 42), m)
    for i in range(14):
        x = cx + random.choice((-1, 1)) * random.uniform(20, 45)
        h = random.uniform(30, 90); caja("Torre", (x, cy + random.uniform(-10, 20), cz + h / 2), (12, 12, h), random.choice(oscuro))
    caja("Suelo pantalla", (cx, cy, cz - .05), (300, 300, .1), mat_suelo())

def record(c, f0, f_rompe, etq_a="THE WITCHER 3", etq_b="CYBERPUNK 2077"):
    """Dos barras: The Witcher 3 (récord) y la de Cyberpunk que sube, la supera y revienta el techo."""
    cx, cy, cz = c
    caja("Suelo récord", (cx, cy, cz - .05), (80, 80, .1), mat_brillante("suelo negro", (0.006, 0.006, 0.01), .06, .3))
    blanco = mat_emision("w3", (0.75, 0.75, 0.85), 1.6)
    w3 = caja("Barra W3", (cx - 2, cy, cz), (2.4, 2.4, 1), blanco); w3.data.transform(__import__("mathutils").Matrix.Translation((0, 0, .5))); w3.scale.z = 8
    texto3d(etq_a, (cx - 2, cy - 1.25, cz + .5), min(.45, 4.6 / max(8, len(etq_a))), mat_emision("rótulo", (1, 1, 1), 3), rot=(math.radians(90), 0, 0))
    techo = mat_emision("techo récord", NEON["rojo"], 6)
    caja("Línea récord", (cx, cy - 1.3, cz + 8), (9, .06, .06), techo)
    amar = mat_emision("cp barra", NEON["amarillo"], 4)
    cp = caja("Barra CP", (cx + 2, cy, cz), (2.4, 2.4, 1), amar); cp.data.transform(__import__("mathutils").Matrix.Translation((0, 0, .5)))
    texto3d(etq_b, (cx + 2, cy - 1.25, cz + .5), min(.45, 4.6 / max(8, len(etq_b))), mat_emision("rótulo cp", NEON["amarillo"], 4), rot=(math.radians(90), 0, 0))
    cp.scale.z = .02; cp.keyframe_insert("scale", index=2, frame=f0)
    cp.scale.z = 6.5; cp.keyframe_insert("scale", index=2, frame=f_rompe - 10)
    cp.scale.z = 8.6; cp.keyframe_insert("scale", index=2, frame=f_rompe)
    for fc in curvas_de(cp):
        for kp in fc.keyframe_points: kp.interpolation = "SINE"
    # trozos que salen disparados al pasar el récord
    for i in range(36):
        t = caja("Trozo récord", (cx + 2, cy, cz + 8.6), (.3, .3, .3), amar if i % 3 else techo)
        t.scale = (0, 0, 0); t.keyframe_insert("scale", frame=f_rompe - 1)
        t.scale = (1, 1, 1); t.keyframe_insert("scale", frame=f_rompe)
        t.keyframe_insert("location", frame=f_rompe)
        a = random.uniform(0, 2 * math.pi); v = random.uniform(2, 6)
        t.location = (cx + 2 + math.cos(a) * v, cy + math.sin(a) * v * .5, cz + 8.6 + random.uniform(1, 6)); t.keyframe_insert("location", frame=f_rompe + 18)
        t.location.z = cz + .2; t.keyframe_insert("location", index=2, frame=f_rompe + 40)
        t.rotation_euler = (random.uniform(0, 9), random.uniform(0, 9), 0); t.keyframe_insert("rotation_euler", frame=f_rompe + 40)
    for i in range(60):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.2, .5), location=(cx + random.uniform(-35, 35), cy + random.uniform(20, 55), cz + random.uniform(1, 22)))
        bpy.context.object.data.materials.append(mat_emision("bokeh", NEON[random.choice(list(NEON))], 3))
    focos((cx, cy, cz + 6), colores=("amarillo", "cian"), energia=900, dist=8, alto=8)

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

# ---------------------------------------------------------------- montaje

# ================================================================ piezas nuevas (lote 2)
def bokeh(cx, cy, cz, n=50, ancho=35, fondo=(20, 55), alto=(1, 20), cols=None, fuerza=3):
    cols = cols or list(NEON)
    for i in range(n):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.2, .5), segments=12, ring_count=8,
            location=(cx + random.uniform(-ancho, ancho), cy + random.uniform(*fondo), cz + random.uniform(*alto)))
        bpy.context.object.data.materials.append(mat_emision("bokeh", NEON[random.choice(cols)], fuerza))

def suelo_negro(c, tam=90):
    caja("Suelo", (c[0], c[1], c[2] - .05), (tam, tam, .1), mat_brillante("suelo negro", (0.006, 0.006, 0.01), .07, .3))

def contador(c, f0, f1, texto="2009", sub="", color="amarillo"):
    """Texto 3D enorme sobre un pedestal con focos (una cifra, un año, un récord)."""
    cx, cy, cz = c; suelo_negro(c)
    caja("Pedestal", (cx, cy, cz + .6), (7, 3, 1.2), mat_brillante("pedestal", (0.02, 0.02, 0.03), .2, .7))
    caja("Borde", (cx, cy - 1.52, cz + 1.15), (7, .04, .06), mat_emision("borde", NEON[color], 8))
    t = texto3d(texto, (cx, cy, cz + 2.9), min(2.2, 9.5 / max(3, len(texto))), mat_emision("cifra", NEON[color], 6), ext=.35)
    t.scale = (.2, .2, .2); t.keyframe_insert("scale", frame=f0)
    t.scale = (1.08, 1.08, 1.08); t.keyframe_insert("scale", frame=f0 + 9)
    t.scale = (1, 1, 1); t.keyframe_insert("scale", frame=f0 + 14)
    if sub: texto3d(sub, (cx, cy - .2, cz + 1.65), min(.5, 6 / max(8, len(sub))), mat_emision("sub", (1, 1, 1), 3), ext=.03)
    bokeh(cx, cy, cz, 60); focos((cx, cy, cz + 3), colores=(color, "morado"), energia=900, dist=7, alto=6)
    return [(f0, (cx - 1.5, -8, 2.4), (cx, cy, 2.9)), (f1, (cx + 1.5, -6.5, 3.2), (cx, cy, 2.9))]

def anio(c, f0, f1, desde=1990, hasta=2020, color="cian"):
    """Calendario de años que pasan a toda velocidad hasta quedarse en el último."""
    cx, cy, cz = c; suelo_negro(c)
    m = mat_emision("año", NEON[color], 6)
    anos = list(range(int(desde), int(hasta) + 1)); paso = max(1, len(anos) // 24); anos = anos[::paso] + ([int(hasta)] if anos[::paso][-1] != int(hasta) else [])
    durf = max(len(anos), int((f1 - f0) * .65))
    for i, a in enumerate(anos):
        o = texto3d(str(a), (cx, cy, cz + 3.2), 2.0, m, ext=.25)
        fa = f0 + int(i * durf / len(anos)); fb = f0 + int((i + 1) * durf / len(anos))
        o.scale = (0, 0, 0); o.keyframe_insert("scale", frame=max(1, fa - 1))
        o.scale = (1, 1, 1); o.keyframe_insert("scale", frame=fa)
        if i < len(anos) - 1: o.keyframe_insert("scale", frame=fb - 1); o.scale = (0, 0, 0); o.keyframe_insert("scale", frame=fb)
        for fc in curvas_de(o):
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
    # anillos de reloj que giran detrás
    for r, v in ((5, 1), (6.2, -1)):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.05, location=(cx, cy + 2, cz + 3.2), rotation=(math.radians(90), 0, 0))
        t = bpy.context.object; t.data.materials.append(mat_emision("anillo", NEON["morado" if v > 0 else color], 3))
        t.rotation_euler.y = 0; t.keyframe_insert("rotation_euler", index=1, frame=f0); t.rotation_euler.y = v * 6; t.keyframe_insert("rotation_euler", index=1, frame=f1); lineal(t)
    bokeh(cx, cy, cz, 40)
    return [(f0, (cx, -8.5, 3.3), (cx, cy, 3.2)), (f1, (cx, -6.8, 3.25), (cx, cy, 3.2))]

def carta_mat(nombre, color, patron=0):
    """Cara de carta: marco brillante y un dibujo abstracto (ondas o anillos) en el color dado; sin nada de nadie."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n, L = m.node_tree.nodes, m.node_tree.links; n.clear()
    tc = n.new("ShaderNodeTexCoord")
    if patron % 2: tx = n.new("ShaderNodeTexWave"); tx.inputs["Scale"].default_value = 3 + patron
    else: tx = n.new("ShaderNodeTexMagic"); tx.inputs["Scale"].default_value = 2 + patron * .5
    L.new(tc.outputs["UV"], tx.inputs["Vector"])
    rp = n.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].color = (*[x * .15 for x in color], 1); rp.color_ramp.elements[1].color = (*color, 1)
    L.new(tx.outputs["Fac"] if "Fac" in tx.outputs else tx.outputs[0], rp.inputs[0])
    bs = n.new("ShaderNodeBsdfPrincipled"); L.new(rp.outputs[0], bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = .25
    try: bs.inputs["Coat Weight"].default_value = .6
    except Exception: pass
    em = n.new("ShaderNodeEmission"); L.new(rp.outputs[0], em.inputs[0]); em.inputs[1].default_value = .6
    ad = n.new("ShaderNodeAddShader"); L.new(bs.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1])
    o = n.new("ShaderNodeOutputMaterial"); L.new(ad.outputs[0], o.inputs[0]); return m

def carta(loc, mat, marco):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc); cara = bpy.context.object
    cara.scale = (.63 * 2, 1, .88 * 2); cara.rotation_euler.x = math.radians(90)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); cara.data.materials.append(mat)
    m = caja("Marco carta", loc, (1.34, .02, 1.84), marco); cara.parent = m; cara.location = (0, -.012, 0)
    return m

def cartas(c, f0, f1, n=7, colores=("amarillo", "magenta", "cian", "morado", "rojo")):
    """Abanico de cartas que se abre desde un mazo y gira, con una carta brillante en el centro."""
    cx, cy, cz = c; suelo_negro(c)
    marco = mat_brillante("marco", (0.9, 0.75, 0.3), .25, 1)
    pivote = bpy.data.objects.new("Abanico", None); bpy.context.collection.objects.link(pivote); pivote.location = (cx, cy, cz + 1.2)
    for i in range(n):
        k = carta((0, 0, 0), carta_mat(f"carta{i}", NEON[colores[i % len(colores)]], i), marco)
        k.parent = pivote; k.location = (0, i * .01, 1.0)
        ang = (i - (n - 1) / 2) * 14
        k.rotation_euler.y = 0; k.keyframe_insert("rotation_euler", index=1, frame=f0)
        k.rotation_euler.y = math.radians(ang); k.keyframe_insert("rotation_euler", index=1, frame=f0 + 18 + i * 2)
        k.location = (0, i * .01, 1.0); k.keyframe_insert("location", frame=f0)
        k.location = (math.sin(math.radians(ang)) * 1.2, i * -.02, 1.0 + math.cos(math.radians(ang)) * .2); k.keyframe_insert("location", frame=f0 + 18 + i * 2)
        for fc in curvas_de(k):
            for kp in fc.keyframe_points: kp.interpolation = "BACK"; kp.easing = "EASE_OUT"
    pivote.rotation_euler.z = math.radians(-12); pivote.keyframe_insert("rotation_euler", index=2, frame=f0)
    pivote.rotation_euler.z = math.radians(12); pivote.keyframe_insert("rotation_euler", index=2, frame=f1); lineal(pivote)
    bokeh(cx, cy, cz, 60); focos((cx, cy, cz + 2), colores=(colores[0], colores[1]), energia=700, dist=6, alto=5)
    return [(f0, (cx, -4.6, 2.3), (cx, cy, 2.2)), (f1, (cx + .8, -3.6, 2.5), (cx, cy, 2.3))]

def sobre(c, f0, f1, color="magenta", texto="", f_abre=None):
    """Sobre de cartas (almohada brillante) que se abre con un destello y deja salir cartas."""
    cx, cy, cz = c; suelo_negro(c); f_abre = f_abre or f0 + int((f1 - f0) * .45)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, cy, cz + 2.4)); s = bpy.context.object; s.name = "Sobre"
    s.scale = (1.8, .28, 2.9); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = s.modifiers.new("biselar", "BEVEL"); mod.width = .12; mod.segments = 4
    s.data.materials.append(mat_brillante("sobre", NEON[color], .15, .8))
    for z in (1.08, -1.08):
        t = caja("Cierre", (cx, cy, cz + 2.4 + z), (1.55, .3, .12), mat_brillante("cierre", (0.8, 0.8, 0.85), .2, 1)); t.parent = s; t.location = (0, 0, z)
    if texto: tx = texto3d(texto, (0, -.17, .2), min(.42, 3.2 / max(4, len(texto))), mat_emision("texto sobre", (1, 1, 1), 4), ext=.02); tx.parent = s
    s.rotation_euler.z = math.radians(-20); s.keyframe_insert("rotation_euler", index=2, frame=f0)
    s.rotation_euler.z = math.radians(10); s.keyframe_insert("rotation_euler", index=2, frame=f_abre)
    # tapa que sale volando y el sobre que baja
    s.keyframe_insert("location", frame=f_abre); s.location.z -= 1.2; s.keyframe_insert("location", frame=f_abre + 10)
    luz = caja("Destello", (cx, cy, cz + 3.6), (1.4, .2, .08), mat_emision("destello", (1, .95, .8), 0))
    em = [x for x in luz.data.materials[0].node_tree.nodes if x.type == "EMISSION"][0].inputs[1]
    for f, v in ((1, 0), (f_abre - 1, 0), (f_abre + 2, 60), (f_abre + 14, 8)): em.default_value = v; em.keyframe_insert("default_value", frame=f)
    marco = mat_brillante("marco", (0.9, 0.75, 0.3), .25, 1)
    for i in range(6):
        k = carta((cx, cy, cz + 2.4), carta_mat(f"sale{i}", NEON[random.choice(list(NEON))], i), marco)
        k.scale = (0, 0, 0); k.keyframe_insert("scale", frame=f_abre)
        k.scale = (.8, .8, .8); k.keyframe_insert("scale", frame=f_abre + 4)
        k.keyframe_insert("location", frame=f_abre)
        k.location = (cx + (i - 2.5) * 1.1, cy - .5 - i * .05, cz + 4.4 + math.sin(i) * .4); k.keyframe_insert("location", frame=f_abre + 16 + i * 2)
        k.rotation_euler.y = 0; k.keyframe_insert("rotation_euler", index=1, frame=f_abre)
        k.rotation_euler.y = math.radians((i - 2.5) * 12); k.keyframe_insert("rotation_euler", index=1, frame=f_abre + 16 + i * 2)
    bokeh(cx, cy, cz, 60); focos((cx, cy, cz + 2.4), colores=(color, "cian"), energia=900, dist=6, alto=5)
    return [(f0, (cx, -6.2, 2.9), (cx, cy, 2.8)), (f1, (cx + .6, -5.4, 3.5), (cx, cy, 3.3))]

def mat_plastico(nombre, color):
    return mat_brillante(nombre, color, .18, 0)

def ladrillo(loc, ancho, fondo, color_mat):
    """Pieza de construcción genérica (caja con tetones), medidas en tetones."""
    u = .8; h = .96
    b = caja("Pieza", (loc[0], loc[1], loc[2] + h / 2), (ancho * u - .02, fondo * u - .02, h), color_mat)
    for i in range(ancho):
        for j in range(fondo):
            bpy.ops.mesh.primitive_cylinder_add(radius=.24, depth=.18, vertices=16, location=(0, 0, 0))
            t = bpy.context.object; t.data.materials.append(color_mat); t.parent = b
            t.location = ((i - (ancho - 1) / 2) * u, (j - (fondo - 1) / 2) * u, h / 2 + .09)
    return b

def ladrillos(c, f0, f1, colores=((0.85, 0.05, 0.05), (0.0, 0.33, 0.75), (0.98, 0.78, 0.0), (0.05, 0.55, 0.2), (0.95, 0.95, 0.95)), niveles=7):
    """Piezas que caen una a una y montan una torre (construir paso a paso)."""
    cx, cy, cz = c; suelo_negro(c)
    base = caja("Base", (cx, cy, cz + .05), (9.6, 9.6, .1), mat_plastico("base", (0.1, 0.45, 0.15)))
    mats = [mat_plastico(f"pl{i}", col) for i, col in enumerate(colores)]
    total = niveles * 3; dur = max(total * 3, int((f1 - f0) * .8)); k = 0
    for nv in range(niveles):
        for j, (x, y, a, f) in enumerate(((-.8, 0, 4, 2), (.8, .8, 2, 2), (.8, -.8, 2, 2)) if nv % 2 == 0 else ((0, -.8, 4, 2), (-.8, .8, 2, 2), (.8, .8, 2, 2))):
            b = ladrillo((cx + x, cy + y, cz + .1 + nv * .96), a, f, mats[(nv * 3 + j) % len(mats)])
            fa = f0 + int(k * dur / total); k += 1
            b.keyframe_insert("location", frame=fa + 6); b.location.z += 8; b.keyframe_insert("location", frame=fa)
            b.scale = (0, 0, 0); b.keyframe_insert("scale", frame=max(1, fa - 1)); b.scale = (1, 1, 1); b.keyframe_insert("scale", frame=fa)
            for fc in curvas_de(b):
                for kp in fc.keyframe_points: kp.interpolation = "BOUNCE" if fc.data_path == "location" else "CONSTANT"; kp.easing = "EASE_OUT"
    for i in range(30):   # piezas sueltas alrededor
        x, y = cx + random.uniform(-14, 14), cy + random.uniform(-2, 14)
        if abs(x - cx) < 5.5 and y < cy + 5: continue
        ladrillo((x, y, cz), random.choice((1, 2, 2, 4)), random.choice((1, 2)), random.choice(mats)).rotation_euler.z = random.uniform(0, 3)
    bokeh(cx, cy, cz, 40, fondo=(25, 60))
    bpy.ops.object.light_add(type="SUN", location=(cx, cy, cz + 20)); sol = bpy.context.object; sol.data.energy = 3.5; sol.rotation_euler = (math.radians(40), 0, math.radians(30))
    focos((cx, cy, cz + 4), colores=("amarillo", "cian"), energia=700, dist=8, alto=7)
    return [(f0, (cx - 3, -9, 4.5), (cx, cy, 2.6)), (f1, (cx + 3, -8, 8.5), (cx, cy, 4.2))]

def cohete(c, f0, f1, color="rojo", f_despega=None):
    """Cohete genérico en su plataforma que despega entre humo y fuego."""
    cx, cy, cz = c; suelo_negro(c, 200); f_despega = f_despega or f0 + int((f1 - f0) * .35)
    cuerpo_m = mat_brillante("cohete", (0.92, 0.92, 0.95), .25, .2); col_m = mat_brillante("cohete color", NEON[color], .25, .2)
    piv = bpy.data.objects.new("Cohete", None); bpy.context.collection.objects.link(piv); piv.location = (cx, cy, cz)
    for k, (z, h, m) in enumerate(((2.5, 3, col_m), (5.5, 3, cuerpo_m), (8.5, 3, col_m))):
        bpy.ops.mesh.primitive_cylinder_add(radius=1.1, depth=h, vertices=32, location=(0, 0, 0)); o = bpy.context.object; o.data.materials.append(m); o.parent = piv; o.location = (0, 0, z)
    bpy.ops.mesh.primitive_cone_add(radius1=1.1, depth=2.6, vertices=32, location=(0, 0, 0)); o = bpy.context.object; o.data.materials.append(col_m); o.parent = piv; o.location = (0, 0, 11.3)
    for a in range(3):
        bpy.ops.mesh.primitive_cube_add(size=1); al = bpy.context.object; al.scale = (.15, 1.4, 2); al.data.materials.append(col_m); al.parent = piv
        al.location = (math.cos(a * 2.09) * 1.4, math.sin(a * 2.09) * 1.4, 1.4); al.rotation_euler.z = a * 2.09 + math.pi / 2
    fuego = mat_emision("fuego", (1.0, 0.45, 0.08), 0)
    bpy.ops.mesh.primitive_cone_add(radius1=.9, depth=4, vertices=24, location=(0, 0, 0), rotation=(math.pi, 0, 0)); fl = bpy.context.object; fl.data.materials.append(fuego); fl.parent = piv; fl.location = (0, 0, -1.4)
    em = [x for x in fuego.node_tree.nodes if x.type == "EMISSION"][0].inputs[1]
    for f, v in ((1, 0), (f_despega - 12, 0), (f_despega - 6, 30), (f_despega, 60)): em.default_value = v; em.keyframe_insert("default_value", frame=f)
    piv.keyframe_insert("location", frame=f_despega); piv.location.z = cz + 90; piv.keyframe_insert("location", frame=f1 + 30)
    for fc in curvas_de(piv):
        for kp in fc.keyframe_points: kp.interpolation = "EXPO"; kp.easing = "EASE_IN"
    humo = mat_brillante("humo", (0.6, 0.6, 0.65), 1, 0)
    for i in range(40):   # bolas de humo que crecen en la base
        bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=2, location=(cx + random.uniform(-5, 5), cy + random.uniform(-3, 4), cz + random.uniform(0, 1.5)))
        h = bpy.context.object; h.data.materials.append(humo); fa = f_despega - 10 + random.randint(0, 20)
        h.scale = (0, 0, 0); h.keyframe_insert("scale", frame=fa); h.scale = (random.uniform(1, 2.5),) * 3; h.keyframe_insert("scale", frame=fa + 30)
    caja("Torre", (cx + 3.2, cy + .5, cz + 6), (.6, .6, 12), mat_brillante("torre", (0.3, 0.3, 0.32), .5, .8))
    bokeh(cx, cy, cz, 80, ancho=60, fondo=(40, 90), alto=(5, 50), cols=["amarillo", "cian"], fuerza=6)
    bpy.ops.object.light_add(type="SUN", location=(cx, cy, cz + 20)); sol = bpy.context.object; sol.data.energy = 2; sol.rotation_euler = (math.radians(50), 0, math.radians(-30))
    return [(f0, (cx - 4, -15, 3), (cx, cy, 6.5)), (f_despega + 10, (cx - 3, -17, 5), (cx, cy, 18)), (f1, (cx - 2, -19, 7), (cx, cy, 42))]

def globo(c, f0, f1, color="cian", marcas=8):
    """Planeta de alambre que gira con puntos de luz que se encienden (por todo el mundo)."""
    cx, cy, cz = c
    bpy.ops.mesh.primitive_uv_sphere_add(radius=4, segments=48, ring_count=24, location=(cx, cy, cz + 5)); g = bpy.context.object
    g.data.materials.append(mat_brillante("planeta", (0.01, 0.02, 0.05), .4, .3))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=4.03, segments=24, ring_count=12, location=(cx, cy, cz + 5)); w = bpy.context.object
    w.modifiers.new("alambre", "WIREFRAME").thickness = .03; w.data.materials.append(mat_emision("red", NEON[color], 3)); w.parent = g; w.location = (0, 0, 0)
    for i in range(marcas):
        th, ph = random.uniform(0, 2 * math.pi), random.uniform(.4, 2.7)
        p = (4.1 * math.sin(ph) * math.cos(th), 4.1 * math.sin(ph) * math.sin(th), 4.1 * math.cos(ph))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.18, location=(0, 0, 0)); m = bpy.context.object; m.parent = g; m.location = p
        mm = mat_emision("ciudad", NEON[random.choice(["amarillo", "magenta"])], 0); m.data.materials.append(mm)
        parpadeo(mm, [(1, 0), (f0 + 4 + i * 5, 0), (f0 + 6 + i * 5, 40), (f0 + 10 + i * 5, 14)])
    g.rotation_euler.z = 0; g.keyframe_insert("rotation_euler", index=2, frame=f0); g.rotation_euler.z = math.radians(120); g.keyframe_insert("rotation_euler", index=2, frame=f1); lineal(g)
    bokeh(cx, cy, cz, 120, ancho=50, fondo=(15, 70), alto=(-20, 30), cols=["cian", "morado"], fuerza=4)
    focos((cx, cy, cz + 5), colores=(color, "morado"), energia=500, dist=8, alto=4)
    return [(f0, (cx, -11, 5.5), (cx, cy, 5)), (f1, (cx + 2, -9, 6), (cx, cy, 5))]

def coche(c, f0, f1, color="rojo", formula=False):
    """Coche deportivo genérico (o monoplaza) rodando por una pista de noche con rayas de velocidad."""
    cx, cy, cz = c
    caja("Pista", (cx, cy, cz - .05), (16, 400, .1), mat_brillante("asfalto", (0.015, 0.015, 0.02), .3, .2))
    blanca = mat_emision("raya", (1, 1, 1), 2)
    for y in range(-200, 200, 6): caja("Raya", (cx, cy + y, cz + .01), (.25, 3, .02), blanca)
    for lado in (-1, 1):
        for y in range(-200, 200, 4): caja("Piano", (cx + lado * 7.6, cy + y, cz + .02), (.8, 2, .04), mat_emision("piano", NEON["rojo"] if (y // 4) % 2 else (1, 1, 1), 1.5))
    piv = bpy.data.objects.new("Coche", None); bpy.context.collection.objects.link(piv); piv.location = (cx, cy - 20, cz)
    pin = mat_brillante("pintura", NEON[color], .12, .6); neg = mat_brillante("negro", (0.01, 0.01, 0.012), .3, .2)
    if formula:
        partes = [((0, 0, .45), (.9, 4.6, .5), pin), ((0, 2.55, .3), (2.4, .4, .08), pin), ((0, -2.3, .9), (2.2, .5, .1), pin), ((0, -.4, .85), (.7, 1.2, .5), neg)]
        ruedas = [(-1.1, 1.6, .45), (1.1, 1.6, .45), (-1.15, -1.7, .5), (1.15, -1.7, .5)]
    else:
        partes = [((0, 0, .55), (2.1, 4.6, .7), pin), ((0, -.3, 1.1), (1.7, 2.2, .55), neg), ((0, -2.2, 1.0), (1.9, .3, .08), pin)]
        ruedas = [(-1.05, 1.5, .4), (1.05, 1.5, .4), (-1.05, -1.5, .4), (1.05, -1.5, .4)]
    for loc, dim, m in partes:
        o = caja("Carrocería", (0, 0, 0), dim, m); o.parent = piv; o.location = loc
        bv = o.modifiers.new("bisel", "BEVEL"); bv.width = .08; bv.segments = 3
    for (x, y, z) in ruedas:
        bpy.ops.mesh.primitive_cylinder_add(radius=.42, depth=.38, vertices=24, rotation=(0, math.radians(90), 0)); r = bpy.context.object; r.data.materials.append(neg); r.parent = piv; r.location = (x, y, z)
    for x in (-.6, .6):
        f = caja("Faro", (0, 0, 0), (.4, .05, .12), mat_emision("faro", (1, 1, .95), 30)); f.parent = piv; f.location = (x, 2.32, .62)
        t = caja("Piloto", (0, 0, 0), (.5, .05, .1), mat_emision("piloto", NEON["rojo"], 25)); t.parent = piv; t.location = (x, -2.32, .65)
    piv.keyframe_insert("location", frame=f0); piv.location.y = cy + 40; piv.keyframe_insert("location", frame=f1); lineal(piv)
    for i in range(70):   # rayas de velocidad
        caja("Velocidad", (cx + random.choice((-1, 1)) * random.uniform(3, 14), cy + random.uniform(-100, 100), cz + random.uniform(.2, 6)), (.03, random.uniform(3, 9), .03), mat_emision("vel", NEON[random.choice(["cian", "amarillo", "morado"])], 6))
    bokeh(cx, cy + 60, cz, 80, ancho=50, fondo=(20, 120), alto=(1, 25))
    return {"objetivo": piv, "claves": [(f0, (-2.6, -5.2, 1.1), (0, 0, .6)), (f0 + (f1 - f0) // 2, (-3.8, -.5, 1.0), (0, 0, .6)), (f1, (-2.4, 4.8, 1.2), (0, 0, .6))]}

def consola(c, f0, f1, color="morado"):
    """Consola portátil genérica (bloque con pantalla verde y botones) que se enciende."""
    cx, cy, cz = c; suelo_negro(c)
    cuerpo = caja("Consola", (cx, cy, cz + 3), (3.4, .7, 5.6), mat_plastico("carcasa", (0.75, 0.75, 0.72)))
    bv = cuerpo.modifiers.new("bisel", "BEVEL"); bv.width = .25; bv.segments = 5
    caja("Marco pantalla", (cx, cy - .36, cz + 4.15), (2.8, .05, 2.4), mat_plastico("marco", (0.25, 0.25, 0.3)))
    pm = mat_emision("pantalla gb", (0.55, 0.75, 0.15), 0); caja("Pantalla", (cx, cy - .39, cz + 4.15), (2.0, .04, 1.8), pm)
    parpadeo(pm, [(1, 0), (f0 + 10, 0), (f0 + 12, 4), (f0 + 14, 1), (f0 + 16, 5)])
    cruz = mat_plastico("cruz", (0.05, 0.05, 0.06))
    caja("Cruceta", (cx - .9, cy - .38, cz + 2.0), (.85, .12, .28), cruz); caja("Cruceta", (cx - .9, cy - .38, cz + 2.0), (.28, .12, .85), cruz)
    for x, z in ((.6, 1.85), (1.15, 2.2)):
        bpy.ops.mesh.primitive_cylinder_add(radius=.27, depth=.15, rotation=(math.radians(90), 0, 0), location=(cx + x, cy - .4, cz + z)); bpy.context.object.data.materials.append(mat_plastico("botón", (0.6, 0.05, 0.3)))
    cuerpo.rotation_euler.z = math.radians(-25); cuerpo.keyframe_insert("rotation_euler", index=2, frame=f0)
    cuerpo.rotation_euler.z = math.radians(15); cuerpo.keyframe_insert("rotation_euler", index=2, frame=f1)
    bokeh(cx, cy, cz, 60); focos((cx, cy, cz + 3), colores=(color, "cian"), energia=700, dist=6, alto=5)
    return [(f0, (cx, -6.2, 3.3), (cx, cy, 3.1)), (f1, (cx + .6, -5.2, 3.5), (cx, cy, 3.2))]

def trofeo(c, f0, f1, color="amarillo", texto="1"):
    """Copa en un podio con confeti que cae."""
    cx, cy, cz = c; suelo_negro(c)
    oro = mat_brillante("oro", (1.0, 0.75, 0.25), .18, 1)
    for x, h, t in ((-2.6, 1.2, "2"), (0, 1.9, texto), (2.6, .8, "3")):
        caja("Podio", (cx + x, cy, cz + h / 2), (2.5, 2.2, h), mat_brillante("podio", (0.9, 0.9, 0.92), .3, 0))
        texto3d(t, (cx + x, cy - 1.12, cz + h / 2), .6, mat_emision("num", NEON[color], 3), ext=.02)
    bpy.ops.mesh.primitive_cylinder_add(radius=.6, depth=.3, location=(cx, cy, cz + 2.05)); bpy.context.object.data.materials.append(oro)
    bpy.ops.mesh.primitive_cylinder_add(radius=.15, depth=1.0, location=(cx, cy, cz + 2.7)); bpy.context.object.data.materials.append(oro)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(cx, cy, cz + 3.9)); cp = bpy.context.object; cp.scale.z = 1.1; cp.data.materials.append(oro)
    for x in (-1.15, 1.15):
        bpy.ops.mesh.primitive_torus_add(major_radius=.4, minor_radius=.08, location=(cx + x, cy, cz + 4.0), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(oro)
    for i in range(140):
        p = caja("Confeti", (cx + random.uniform(-7, 7), cy + random.uniform(-3, 6), cz + 14), (.12, .02, .2), mat_emision("conf", NEON[random.choice(list(NEON))], 2))
        fa = f0 + random.randint(0, max(1, f1 - f0 - 30)); p.keyframe_insert("location", frame=fa); p.location.z = cz + random.uniform(.05, 6); p.keyframe_insert("location", frame=fa + 60)
        p.rotation_euler = (0, 0, 0); p.keyframe_insert("rotation_euler", frame=fa); p.rotation_euler = (random.uniform(0, 12),) * 3; p.keyframe_insert("rotation_euler", frame=fa + 60)
    bokeh(cx, cy, cz, 50); focos((cx, cy, cz + 3), colores=(color, "magenta"), energia=900, dist=7, alto=6)
    bpy.ops.object.light_add(type="SPOT", location=(cx, cy - 3, cz + 10)); l = bpy.context.object; l.data.energy = 2500; l.data.spot_size = math.radians(30)
    d = Vector((cx, cy, cz + 3)) - l.location; l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return [(f0, (cx, -8, 2.8), (cx, cy, 2.8)), (f1, (cx + 1.5, -6.2, 4), (cx, cy, 3.2))]

def barras(c, f0, f1, valores=(1, 2, 3, 5, 8), colores=("morado", "morado", "magenta", "magenta", "amarillo"), etiquetas=()):
    """Barras que crecen una detrás de otra (la última, la grande)."""
    cx, cy, cz = c; suelo_negro(c); n = len(valores); mx = max(valores)
    for i, (v, col) in enumerate(zip(valores, list(colores) * 4)):
        x = cx - (n - 1) * 1.2 + i * 2.4
        o = caja("Barra", (x, cy, cz), (1.6, 1.6, 1), mat_emision("barra", NEON[col], 2.4 if i < n - 1 else 3.6))
        o.data.transform(__import__("mathutils").Matrix.Translation((0, 0, .5)))
        fa = f0 + 4 + i * 6; o.scale.z = .01; o.keyframe_insert("scale", index=2, frame=fa)
        o.scale.z = 7.5 * v / mx; o.keyframe_insert("scale", index=2, frame=fa + (14 if i < n - 1 else 26))
        for fc in curvas_de(o):
            for kp in fc.keyframe_points: kp.interpolation = "BACK" if i == n - 1 else "EXPO"; kp.easing = "EASE_OUT"
        if i < len(etiquetas) and etiquetas[i]:
            texto3d(str(etiquetas[i]), (x, cy - .85, cz + .45), min(.42, 2.2 / max(3, len(str(etiquetas[i])))), mat_emision("etq", (1, 1, 1), 3), ext=.02)
    bokeh(cx, cy, cz, 60)
    return [(f0, (cx - 2, -17, 3.0), (cx, cy, 3.4)), (f1, (cx + 1.5, -14, 4.5), (cx, cy, 4.0))]

def mat_texto_de(nombre, color, fuerza=4): return mat_emision(nombre, NEON.get(color, color) if isinstance(color, str) else tuple(color), fuerza)

def titulo(c, f0, f1, texto="", sub="", color="amarillo"):
    """Rótulo de neón grande en una pared de ladrillo oscuro (para nombres, frases o cifras)."""
    cx, cy, cz = c
    caja("Pared", (cx, cy + 1, cz + 6), (30, .4, 14), mat_brillante("pared rótulo", (0.03, 0.025, 0.04), .6, 0))
    for z in (1.5, 10.5): caja("Neón pared", (cx, cy + .75, cz + z), (12, .1, .1), mat_emision("neón pared", NEON[color], 4))
    caja("Suelo", (cx, cy - 10, cz - .05), (60, 30, .1), mat_suelo())
    lineas = texto.split("|")
    for k, l in enumerate(lineas):
        o = texto3d(l, (cx, cy + .7, cz + 6.2 - k * 2.2 + (len(lineas) - 1) * 1.1), min(2.2, 16 / max(5, len(l))), mat_emision("rótulo", NEON[color], 0), ext=.15)
        parpadeo(o.data.materials[0], [(1, 0), (f0 + 3 + k * 4, 0), (f0 + 5 + k * 4, 25), (f0 + 7 + k * 4, 2), (f0 + 9 + k * 4, 22)])
    if sub: texto3d(sub, (cx, cy + .7, cz + 2.4), min(.8, 9 / max(8, len(sub))), mat_emision("sub", (1, 1, 1), 3), ext=.05)
    lluvia((cx, cy - 8, cz), ancho=24, alto=14, n=400)
    return [(f0, (cx - 2, -11, 3.5), (cx, cy, 5.5)), (f1, (cx + 1.5, -8.5, 4), (cx, cy, 5.5))]

def fondo(c, f0, f1, color="morado"):
    """Fondo tranquilo para el precio y el cierre: suelo de rejilla brillante, anillos y luces desenfocadas."""
    cx, cy, cz = c; suelo_negro(c, 200)
    rej = mat_emision("rejilla fondo", NEON[color], 1.2)
    for i in range(-20, 21): caja("Rejilla", (cx + i * 3, cy + 30, cz + .01), (.04, 120, .02), rej)
    for j in range(0, 40): caja("Rejilla", (cx, cy - 20 + j * 3, cz + .01), (120, .04, .02), rej)
    for r, v, col in ((7, 1, color), (9, -1, "cian"), (11, 1, "magenta")):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.06, location=(cx, cy + 25, cz + 9), rotation=(math.radians(90), 0, 0))
        t = bpy.context.object; t.data.materials.append(mat_emision("anillo fondo", NEON[col], 3))
        t.keyframe_insert("rotation_euler", index=1, frame=f0); t.rotation_euler.y = v * 3; t.keyframe_insert("rotation_euler", index=1, frame=f1); lineal(t)
    bokeh(cx, cy, cz, 120, ancho=45, fondo=(15, 80), alto=(1, 30))
    return [(f0, (cx, -14, 4), (cx, cy + 25, 8)), (f1, (cx, -6, 5), (cx, cy + 25, 9))]

# ---------------------------------------------------------------- montaje genérico
def montar():
    sc = limpiar(); ajustes(sc)
    T = T0
    s = lambda i, d=0: F(T[min(i, len(T) - 1)] + d)
    planos = ESC.get("planos") or []
    ini = [s(p["frase"], p.get("d", 0)) for p in planos]
    fins = ini[1:] + [ULTIMO]
    if any(p["tipo"] in ("ciudad", "calle") for p in planos):
        ciudad(); lluvia((0, -95, 0), ancho=30, alto=22, n=700)
        for i in range(10):
            y = random.uniform(-150, 100); z = random.uniform(30, 80); f = random.randint(1, ULTIMO)
            coche_volador((-180, y, z), (180, y + random.uniform(-30, 30), z), f - 100, f + random.randint(80, 160), random.choice(["rojo", "cian", "magenta"]))
    for k, (p, f0, f1) in enumerate(zip(planos, ini, fins)):
        c = (1000 * (k + 1), 0, 0); cx = c[0]; t = p["tipo"]; q = p.get("p", {}); foco = None; fs = None; lente = q.get("lente", 30); objetivo = None
        if t == "calle":
            claves = [(f0, (2, -125, 2.0), (0, -60, 10)), (f1, (-1, -100, 3.5), (0, -40, 14))]; lente = 20
        elif t == "ciudad":
            claves = [(f0, (-40, -170, 85), (0, -20, 10)), (f1, (15, -120, 110), (0, 20, 0))]; lente = 28
        elif t == "tienda":
            tienda(c, s(p["frase"], q.get("quita", 1.5)), q.get("t1", ""), q.get("t2", ""), NEON.get(q.get("color", "amarillo")), q.get("cartel", ""), q.get("quitar", False), q.get("color_texto", (0.02, 0.02, 0.03)))
            claves = [(f0, (cx, -7, 4.5), (cx, 2, 4.5)), (f1, (cx, -3.6, 4.6), (cx, 2, 4.5))]; foco, fs = 5, 2.8
        elif t == "fallo":
            coche_fallo(c, f0, f1); claves = [(f0, (cx - 3, -14, 6), (cx, 0, 5)), (f1, (cx + 4, -11, 4.5), (cx, 0, 5.5))]; lente = 24
        elif t == "monedas":
            monedas(c, f0, f1, simbolo=q.get("simbolo", "€")); claves = [(f0, (cx - 2, -7, 1.4), (cx, 2, 2.6)), (f1, (cx + 1.5, -5, 2.0), (cx, 2, 2.8))]; foco, fs, lente = 6, 2.2, 26
        elif t == "lapida":
            lapida(c, s(p["frase"], q.get("vuelve", 1.7)), q.get("t1", ""), q.get("t2", "")); claves = [(f0, (cx - 1, -9, 2.2), (cx, 0, 2.2)), (f1, (cx + 1, -6.5, 2.6), (cx, 3, 3.2))]; foco, fs, lente = 6.5, 2.0, 32
        elif t == "progreso":
            parches(c, f0, min(f1, f0 + int(1.8 * FPS))); claves = [(f0, (cx - 4, -9, 3.6), (cx, 0, 3)), (f1, (cx + 2, -8, 3.2), (cx, 0, 3))]; foco, fs, lente = 9, 2.4, 28
        elif t == "pantalla":
            pantalla(c, f0 + 2); claves = [(f0, (cx - 6, -35, 2), (cx, 0, 38)), (f1, (cx + 4, -28, 3), (cx, 0, 45))]; lente = 18
        elif t == "record":
            record(c, f0, s(p["frase"], q.get("rompe", 2.3)), q.get("a", ""), q.get("b", ""))
            fr = s(p["frase"], q.get("rompe", 2.3)); claves = [(f0, (cx - 1.5, -11, 2.5), (cx, 0, 4.5)), (fr, (cx, -12, 6), (cx, 0, 7)), (max(f1, fr + 1), (cx + 2.5, -14, 8.5), (cx, 0, 6))]; foco, fs, lente = 12, 2.8, 26
        elif t == "contador":
            claves = contador(c, f0, f1, q.get("texto", ""), q.get("sub", ""), q.get("color", "amarillo")); foco, fs = 11, 3.5
        elif t == "anio":
            claves = anio(c, f0, f1, q.get("desde", 2000), q.get("hasta", 2020), q.get("color", "cian")); foco, fs = 11, 4
        elif t == "cartas":
            claves = cartas(c, f0, f1, q.get("n", 7), tuple(q.get("colores", ("amarillo", "magenta", "cian", "morado", "rojo")))); foco, fs = 7.5, 2.8
        elif t == "sobre":
            claves = sobre(c, f0, f1, q.get("color", "magenta"), q.get("texto", ""), s(p["frase"], q["abre"]) if "abre" in q else None); foco, fs = 9, 3
        elif t == "ladrillos":
            claves = ladrillos(c, f0, f1, tuple(tuple(x) for x in q["colores"]) if "colores" in q else ((0.85, 0.05, 0.05), (0.0, 0.33, 0.75), (0.98, 0.78, 0.0), (0.05, 0.55, 0.2), (0.95, 0.95, 0.95)), q.get("niveles", 7)); lente = 28
        elif t == "cohete":
            claves = cohete(c, f0, f1, q.get("color", "rojo"), s(p["frase"], q["despega"]) if "despega" in q else None); lente = 26
        elif t == "globo":
            claves = globo(c, f0, f1, q.get("color", "cian"), q.get("marcas", 8)); lente = 32
        elif t == "coche":
            r = coche(c, f0, f1, q.get("color", "rojo"), q.get("formula", False)); objetivo = r["objetivo"]; claves = r["claves"]; lente = 26
        elif t == "consola":
            claves = consola(c, f0, f1, q.get("color", "morado")); foco, fs = 9, 2.8
        elif t == "trofeo":
            claves = trofeo(c, f0, f1, q.get("color", "amarillo"), q.get("texto", "1")); foco, fs = 12, 3
        elif t == "barras":
            claves = barras(c, f0, f1, q.get("valores", (1, 2, 3, 5, 8)), q.get("colores", ("morado", "morado", "magenta", "magenta", "amarillo")), q.get("etiquetas", ())); foco, fs = 16, 2.8; lente = 40
        elif t == "titulo":
            claves = titulo(c, f0, f1, q.get("texto", ""), q.get("sub", ""), q.get("color", "amarillo")); lente = 28
        elif t == "fondo":
            claves = fondo(c, f0, f1, q.get("color", "morado")); lente = 26
        else:
            raise ValueError("plano desconocido: " + t)
        cam = camara(f"{k:02d} {t}", lente, claves, foco=foco, f_stop=fs)
        if objetivo is not None:   # sigue al coche: cámara hija del coche
            cam.parent = objetivo
        temblor(cam, 0.012 if t in ("ciudad", "pantalla", "cohete") else 0.02)
        mk = sc.timeline_markers.new(cam.name, frame=f0); mk.camera = cam
        if k == 0: sc.camera = cam
    return sc

sc = montar()
if SALIDA:
    sc.frame_start, sc.frame_end = INI, min(FIN, ULTIMO)
    bpy.ops.render.render(animation=True)
