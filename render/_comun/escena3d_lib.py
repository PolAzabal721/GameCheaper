# Biblioteca de escenas 3D de Pillao (Blender): decorados genéricos y propios (sin modelos, logos ni personajes de nadie).
# Cada vídeo tiene render/<proyecto>/escena.json con la paleta y la lista de planos; este script los monta y renderiza.
# Uso:  blender -b -P escena3d_lib.py -- tramos.json salida(.mp4 o fr_####) INICIO FIN
#       ESCENA=ruta/escena.json (si no, busca escena.json junto a tramos.json). MOTOR=EEVEE para la gráfica en tiempo real.
import bpy, json, math, random, sys, os
from mathutils import Vector

FPS = 24
NEON = {"cian": (0.0, 0.85, 1.0), "magenta": (1.0, 0.1, 0.75), "amarillo": (0.99, 0.93, 0.04), "rojo": (1.0, 0.12, 0.2), "morado": (0.45, 0.2, 1.0),
        "blanco": (0.9, 0.9, 0.92), "verde": (0.1, 0.75, 0.25), "gris": (0.45, 0.46, 0.5), "negro": (0.03, 0.03, 0.035), "plata": (0.7, 0.72, 0.75), "naranja": (1.0, 0.42, 0.04), "azul": (0.08, 0.3, 0.9), "dorado": (1.0, 0.75, 0.25)}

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
            try: ee.shadow_pool_size = "1024"
            except Exception as e: print("sombras:", e)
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
    piedra = mat_brillante("piedra", (0.2, 0.2, 0.23), .7, 0)
    lp = caja("Lápida", (cx, cy, cz + 1.6), (2.4, .5, 3.2), piedra)
    bpy.ops.mesh.primitive_cylinder_add(radius=1.2, depth=.5, location=(cx, cy, cz + 3.2), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(piedra)
    grabado = mat_emision("grabado", (0.75, 0.8, 1.0), 1.6)
    if t1: texto3d(t1, (cx, cy - .27, cz + 2.6), min(.55, 1.8 / max(3, len(t1))), grabado, ext=.01)
    if t2: texto3d(t2, (cx, cy - .27, cz + 1.6), min(.9, 2.0 / max(2, len(t2))), grabado, ext=.01)
    bpy.ops.object.light_add(type="POINT", location=(cx - 2, cy - 4, cz + 3)); bpy.context.object.data.energy = 250; bpy.context.object.data.color = (0.7, 0.75, 1.0)
    vuelve = mat_emision("vuelve", NEON["magenta"], 0)
    neon_v = caja("Neón vuelve", (cx, cy + 12, cz + 7), (10, .3, .35), vuelve)
    caja("Neón vuelve", (cx, cy + 12, cz + 4), (10, .3, .35), vuelve)
    caja("Neón vuelve", (cx - 5, cy + 12, cz + 5.5), (.35, .3, 3.3), vuelve); caja("Neón vuelve", (cx + 5, cy + 12, cz + 5.5), (.35, .3, 3.3), vuelve)
    parpadeo(vuelve, [(1, 0), (f_vuelve, 20), (f_vuelve + 2, 0), (f_vuelve + 4, 25), (f_vuelve + 5, 0), (f_vuelve + 8, 30)])
    lluvia((cx, cy, cz), ancho=30, alto=16, n=700)
    bpy.ops.object.light_add(type="SPOT", location=(cx + 3, cy - 6, cz + 9)); l = bpy.context.object; l.data.energy = 3500; l.data.spot_size = math.radians(35)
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
    em = n.new("ShaderNodeEmission"); L.new(arte, em.inputs[0]); L.new(_mate(n, L, "MULTIPLY", ventana, .55), em.inputs[1])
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
    kk = (tuple(round(x, 3) for x in color), patron % 4, holo)
    if kk not in _DORSO: _DORSO[kk] = mat_holo(f"cara {len(_DORSO)}", color, patron=patron, holo=holo)
    cara.data.materials.append(_DORSO[kk])
    canto = _rect_redondo("Canto", 1.27, 1.77); canto.rotation_euler.x = math.radians(90); canto.parent = piv
    so = canto.modifiers.new("grosor", "SOLIDIFY"); so.thickness = .02; so.offset = 0
    if "canto" not in _DORSO: _DORSO["canto"] = mat_brillante("canto", (0.9, 0.88, 0.82), .4, 0)
    canto.data.materials.append(_DORSO["canto"])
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
    # destello: luz que se enciende al abrirse
    bpy.ops.object.light_add(type="POINT", location=(cx, cy - .6, cz + 4.2)); dl = bpy.context.object; dl.data.color = (1, .9, .7); dl.data.shadow_soft_size = .5
    clave(dl.data, "energy", [(1, 0), (f_abre, 0), (f_abre + 3, 4000), (f_abre + 20, 700), (f1, 500)])
    # cartas que salen y se abren en abanico delante del sobre
    nC = 5; colores = [col, NEON["amarillo"], NEON["cian"], NEON["magenta"], NEON["morado"]]
    for i in range(nC):
        k = carta3((cx, cy, cz + 2.6), colores[i % 5], patron=i + SEMILLA, holo=(i == nC - 1), nombre=f"Sale{i}")
        fa = f_abre + 4 + i * 3
        k.scale = (.001,) * 3; k.keyframe_insert("scale", frame=fa - 1); k.scale = (.95,) * 3; k.keyframe_insert("scale", frame=fa)
        k.keyframe_insert("location", frame=fa)
        k.location = (cx, cy - .1, cz + 5.0); k.keyframe_insert("location", frame=fa + 7)
        ang = (i - (nC - 1) / 2) * 16
        k.location = (cx + math.sin(math.radians(ang)) * 1.9, cy - 1.0 - (2 - abs(i - 2)) * .12, cz + 4.6 + math.cos(math.radians(ang)) * .4)
        k.keyframe_insert("location", frame=fa + 20)
        k.rotation_euler = (0, 0, 0); k.keyframe_insert("rotation_euler", frame=fa + 7)
        k.rotation_euler = (math.radians(-8), math.radians(ang), 0); k.keyframe_insert("rotation_euler", frame=fa + 20)
        for fc in curvas_de(k):
            for kp in fc.keyframe_points: kp.interpolation = "BACK" if fc.data_path != "scale" else "CONSTANT"; kp.easing = "EASE_OUT"
    chispas((cx, cy - 1, cz + 3), f_abre, f1, 70, "amarillo", 3.5, (1, 7))
    bokeh(cx, cy, cz, 60); focos((cx, cy, cz + 2.6), colores=(color, "cian"), energia=1100, dist=6, alto=5)
    bpy.ops.object.light_add(type="AREA", location=(cx, cy - 6, cz + 3)); l = bpy.context.object; l.data.energy = 400; l.data.size = 6
    l.rotation_euler = (math.radians(90), 0, 0)
    if v == 0: return [(f0, (cx - 1.6, -4.2, 2.3), (cx, cy, 2.6)), (f_abre, (cx, -4.6, 2.9), (cx, cy, 2.9)), (f1, (cx + .4, -6.6, 4.3), (cx, cy, 4.1))]
    if v == 1: return [(f0, (cx, -6.5, 5), (cx, cy, 3)), (f_abre, (cx + 1, -4.6, 2.6), (cx, cy, 2.8)), (f1, (cx, -6.6, 4), (cx, cy, 4.1))]
    return orbita(cx, cy, 2.8, 5.2, -35, 12, f0, f_abre, zc=(1.8, 2.6))[:-1] + [(f1, (cx + .4, -6.6, 4.2), (cx, cy, 4.1))]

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
        claves = [(f0, (cx, -3.9, 2.0), (cx, cy, 2.2)), (f1, (cx + .7, -3.1, 2.6), (cx, cy, 2.3))]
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
    return [(f0, (cx, cy - 12, 6.5), (cx, cy + 6, 2.5)), (f0 + int((f1 - f0) * .7), (cx, fin - 12, 6), (cx, fin, 3)), (f1, (cx + .5, fin - 8, 4), (cx, fin, 3))], 9, 6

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
        r = coche(c, f0, f1, color, formula)
        for x, col in ((-4, color), (4, "cian")):
            bpy.ops.object.light_add(type="AREA", location=(0, 0, 0)); l = bpy.context.object; l.data.energy = 700; l.data.size = 3; l.data.color = NEON[col]
            l.parent = r["objetivo"]; l.location = (x, -1.5, 3); d = Vector((0, 0, .7)) - Vector((x, -1.5, 3)); l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return r["claves"], r["objetivo"]
    # reusa la carrocería de coche() sin la pista: la construye y la recoloca
    antes = set(bpy.data.objects)
    r = coche((cx + 5000, cy, cz), f0, f1, color, formula); piv = r["objetivo"]
    for o in set(bpy.data.objects) - antes:   # borra pista, rayas y bokeh de la variante de carretera
        if o is piv or o.parent is piv: continue
        bpy.data.objects.remove(o, do_unlink=True)
    piv.animation_data_clear(); piv.location = (cx, cy, cz)
    for x, col in ((-5, color), (5, "cian")):
        bpy.ops.object.light_add(type="AREA", location=(cx + x, cy - 2, cz + 3)); l = bpy.context.object; l.data.energy = 900; l.data.size = 4; l.data.color = NEON[col]
        d = Vector((cx, cy, cz + .7)) - l.location; l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    if v == 1:   # sala de exposición: plataforma giratoria, suelo espejo y tiras de luz
        suelo_espejo(c)
        bpy.ops.mesh.primitive_cylinder_add(radius=3.6, depth=.25, vertices=64, location=(cx, cy, cz + .12)); disco = bpy.context.object; disco.data.materials.append(mat_brillante("disco", (0.05, 0.05, 0.06), .15, .9))
        bpy.ops.mesh.primitive_torus_add(major_radius=3.6, minor_radius=.04, location=(cx, cy, cz + .26)); bpy.context.object.data.materials.append(mat_emision("aro disco", NEON[color], 8))
        piv.location.z = cz + .25
        clave(piv, "rotation_euler", [(f0, math.radians(-60)), (f1, math.radians(60))], "LINEAR", 2)
        for x in range(-3, 4):
            caja("Tira techo", (cx + x * 2.2, cy, cz + 8), (.12, 12, .06), mat_emision("tira", (1, 1, 1), 10))
        bokeh(cx, cy, cz, 40, fondo=(10, 40))
        bpy.ops.object.light_add(type="AREA", location=(cx, cy, cz + 7)); l = bpy.context.object; l.data.energy = 2500; l.data.size = 8
        return [(f0, (cx - 4.2, cy - 4.4, 1.3), (cx, cy, .8)), (f1, (cx + 4, cy - 4.6, 2.0), (cx, cy, .9))], None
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
    suelo_negro(c); oro = mat_brillante("oro", (1.0, 0.75, 0.25), .3, .7)
    piv = bpy.data.objects.new("Medalla", None); bpy.context.collection.objects.link(piv); piv.location = (cx, cy, cz + 4)
    bpy.ops.mesh.primitive_cylinder_add(radius=2.2, depth=.35, vertices=64, rotation=(math.radians(90), 0, 0)); d = bpy.context.object; d.data.materials.append(oro); d.parent = piv; d.location = (0, 0, 0)
    bpy.ops.mesh.primitive_torus_add(major_radius=2.2, minor_radius=.14, rotation=(math.radians(90), 0, 0)); a = bpy.context.object; a.data.materials.append(oro); a.parent = piv; a.location = (0, 0, 0)
    for s in (-1, 1):
        t = texto3d(texto, (0, s * -.2, 0), min(1.8, 4 / max(1, len(texto))), mat_emision("relieve", (1, .9, .5), 4), ext=.08, rot=(math.radians(90), 0, 0 if s > 0 else math.pi)); t.parent = piv; t.location = (0, s * -.2, 0)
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
    # horizonte de columnas de luz que laten como un ecualizador
    suelo_espejo(c, 300)
    for i in range(-22, 23):
        for fila, (yy, esc) in enumerate(((30, 1.0), (45, 1.4))):
            h = random.uniform(2, 14) * esc * (1.2 - abs(i) / 30)
            col = NEON[random.choice([color, color, "cian", "magenta"])]
            o = caja("Columna", (cx + i * 1.6 * esc, cy + yy, cz), (.5 * esc, .5, 1), mat_emision("columna", col, 3 if fila == 0 else 1.6))
            o.data.transform(__import__("mathutils").Matrix.Translation((0, 0, .5)))
            for k, f in enumerate(range(f0, f1 + 1, 12)):
                o.scale.z = h * random.uniform(.6, 1.15); o.keyframe_insert("scale", index=2, frame=f)
    bokeh(cx, cy, cz, 60, ancho=45, fondo=(20, 80), alto=(1, 30))
    return [(f0, (cx, -12, 3), (cx, cy + 30, 7)), (f1, (cx, -7, 3.6), (cx, cy + 30, 8))]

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
        nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 90; nz.inputs["Detail"].default_value = 0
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
        bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=2.6, depth=.3, location=(cx, cy, cz + 3.3), rotation=(math.radians(90), 0, 0))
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
    mats = [mat_brillante("baldosa", (0.08, 0.08, 0.1), .25, .7)]; borde = mat_emision("grieta", NEON["magenta"], 6)
    fr = f0 + int((f1 - f0) * .3)
    for i in range(-5, 6):
        for j in range(-3, 6):
            b = caja("Baldosa", (cx + i * 1.6, cy + j * 1.6, cz), (1.5, 1.5, .4), mats[0])
            jn = caja("Junta", (0, 0, 0), (1.62, 1.62, .3), borde); jn.parent = b; jn.location = (0, 0, -.06)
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
    focos((cx, cy, cz + 2), colores=("magenta", "cian"), energia=900, dist=7, alto=6)
    return [(f0, (cx, cy - 7, 4), (cx, cy + 1.5, 0)), (f1, (cx + 1.5, cy - 5, 6.5), (cx, cy + 1.5, -1.5))], None, None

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
    return [(f0, (cx - 1.5, -16, 3.5), (cx, cy, 3.8)), (f1, (cx + 1.5, -14.5, 5), (cx, cy, 4.2))], 15, 3, 32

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
            claves, foco, fs = fallo3(c, f0, f1); lente = 26
        elif t == "monedas":
            monedas(c, f0, f1, simbolo=q.get("simbolo", "€")); claves = [(f0, (cx - 2, -7, 1.4), (cx, 2, 2.6)), (f1, (cx + 1.5, -5, 2.0), (cx, 2, 2.8))]; foco, fs, lente = 6, 2.2, 26
        elif t == "lapida":
            claves, foco, fs = lapida3(c, s(p["frase"], q.get("vuelve", 1.7)), q.get("t1", ""), q.get("t2", ""), f0, f1); lente = 32
        elif t == "progreso":
            parches(c, f0, min(f1, f0 + int(1.8 * FPS))); claves = [(f0, (cx - 4, -9, 3.6), (cx, 0, 3)), (f1, (cx + 2, -8, 3.2), (cx, 0, 3))]; foco, fs, lente = 9, 2.4, 28
        elif t == "pantalla":
            pantalla(c, f0 + 2); claves = [(f0, (cx - 6, -35, 2), (cx, 0, 38)), (f1, (cx + 4, -28, 3), (cx, 0, 45))]; lente = 18
        elif t == "record":
            record(c, f0, s(p["frase"], q.get("rompe", 2.3)), q.get("a", ""), q.get("b", ""))
            fr = s(p["frase"], q.get("rompe", 2.3)); claves = [(f0, (cx - 1.5, -11, 2.5), (cx, 0, 4.5)), (fr, (cx, -12, 6), (cx, 0, 7)), (max(f1, fr + 1), (cx + 2.5, -14, 8.5), (cx, 0, 6))]; foco, fs, lente = 12, 2.8, 26
        elif t == "contador":
            claves, foco, fs = contador3(c, f0, f1, q.get("texto", ""), q.get("sub", ""), q.get("color", "amarillo"))
        elif t == "anio":
            claves, foco, fs = anio3(c, f0, f1, q.get("desde", 2000), q.get("hasta", 2020), q.get("color", "cian"))
        elif t == "cartas":
            claves = cartas3(c, f0, f1, q.get("n", 7), tuple(q.get("colores", ("amarillo", "magenta", "cian", "morado", "rojo")))); foco, fs = 6.5, 2.4
        elif t == "sobre":
            claves = sobre3(c, f0, f1, q.get("color", "magenta"), q.get("texto", ""), s(p["frase"], q["abre"]) if "abre" in q else None); foco, fs = 8, 2.8
        elif t == "ladrillos":
            claves = ladrillos3(c, f0, f1, tuple(tuple(x) for x in q["colores"]) if "colores" in q else ((0.85, 0.05, 0.05), (0.0, 0.33, 0.75), (0.98, 0.78, 0.0), (0.05, 0.55, 0.2), (0.95, 0.95, 0.95)), q.get("niveles", 7)); lente = 28
        elif t == "cohete":
            claves = cohete(c, f0, f1, q.get("color", "rojo"), s(p["frase"], q["despega"]) if "despega" in q else None); lente = 26
        elif t == "globo":
            claves = globo3(c, f0, f1, q.get("color", "cian"), q.get("marcas", 8)); lente = 32
        elif t == "coche":
            claves, objetivo = coche3(c, f0, f1, q.get("color", "rojo"), q.get("formula", False)); lente = 26
        elif t == "consola":
            claves = consola(c, f0, f1, q.get("color", "morado")); foco, fs = 9, 2.8
        elif t == "trofeo":
            claves, foco, fs = trofeo3(c, f0, f1, q.get("color", "amarillo"), q.get("texto", "1"))
        elif t == "barras":
            claves, foco, fs, lente = barras3(c, f0, f1, q.get("valores", (1, 2, 3, 5, 8)), q.get("colores", ("morado", "morado", "magenta", "magenta", "amarillo")), q.get("etiquetas", ()))
        elif t == "titulo":
            claves, foco, fs = titulo3(c, f0, f1, q.get("texto", ""), q.get("sub", ""), q.get("color", "amarillo")); lente = 28
        elif t == "escena":
            claves = escena_v4(c, f0, f1, q); lente = q.get("lente", 30); foco, fs = None, None
        elif t == "ladrillos_forma":
            claves = ladrillos_forma(c, f0, f1, q.get("forma", "coche"), q.get("color", "rojo")); lente = 30
        elif t == "fondo4":
            ambiente(c, q.get("amb", "noche"), f0, f1, q.get("color", "cian")); bokeh(cx, 0, 0, 50)
            claves = [(f0, (cx - 1, -12, 3), (cx, 10, 5)), (f1, (cx + 1, -9, 3.5), (cx, 10, 5.5))]; lente = 26
        elif t == "fondo":
            claves = fondo3(c, f0, f1, q.get("color", "morado")); lente = 26
        elif t in HQ:
            claves, foco, fs, lente = HQ[t](c, f0, f1, q, p)
        else:
            raise ValueError("plano desconocido: " + t)
        cam = camara(f"{k:02d} {t}", lente, claves, foco=foco, f_stop=fs)
        if objetivo is not None:   # sigue al coche: cámara hija del coche
            cam.parent = objetivo
        if not ESC.get("sin_temblor"): temblor(cam, 0.012 if t in ("ciudad", "pantalla", "cohete") else 0.02)
        mk = sc.timeline_markers.new(cam.name, frame=f0); mk.camera = cam
        if k == 0: sc.camera = cam
    return sc

HQ = {}
if ESC.get("hq"):   # escenas hechas a mano para un vídeo concreto (alta calidad)
    exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(_ruta)), ESC["hq"]), encoding="utf-8").read(), ESC["hq"], "exec"), globals())
sc = montar()
if HQ.get("_post"): HQ["_post"](sc)   # retoques finales del vídeo (p. ej. el estilo de las texturas)
if ESC.get("calidad") == "alta":
    try:
        ee = sc.eevee; ee.taa_render_samples = int(os.environ.get("MUESTRAS_HQ", "96"))
        sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.35
        for k, v in (("use_raytracing", True), ("ray_tracing_method", "SCREEN"), ("use_shadows", True), ("shadow_ray_count", 2), ("shadow_step_count", 8),
                     ("volumetric_tile_size", "4"), ("volumetric_samples", 96), ("use_volumetric_shadows", True), ("fast_gi_method", "GLOBAL_ILLUMINATION"), ("use_fast_gi", True)):
            try: setattr(ee, k, v)
            except Exception as e: print("hq", k, e)
        try: ee.ray_tracing_options.resolution_scale = "1"; ee.ray_tracing_options.use_denoise = True
        except Exception as e: print("hq rt", e)
        if sc.view_settings.look in ("None", ""): sc.view_settings.look = "AgX - Medium High Contrast"
        print("calidad alta", flush=True)
    except Exception as e: print("calidad:", e)
if SALIDA:
    sc.frame_start, sc.frame_end = INI, min(FIN, ULTIMO)
    bpy.ops.render.render(animation=True)
