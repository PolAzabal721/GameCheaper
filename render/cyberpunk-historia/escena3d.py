# Escena 3D de la historia de Cyberpunk 2077 (del desastre a la vuelta) para el vídeo de Pillao. Todo procedural: sin modelos ni logos de nadie.
# Uso:  blender -b -P escena3d.py -- tramos.json salida/fr_#### INICIO FIN   (sin argumentos: tiempos de ejemplo)
# tramos.json = {"t0":[inicio de cada frase en s], "dur": duración total}. 9 frases: 6 de historia + precio, descuento y cierre.
# Planos: tienda (lo retiran) · calle · coche con fallo · lluvia de monedas · lápida · barra de parches · pantalla gigante · récord · ciudad final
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
    rampa.color_ramp.elements[0].position = 0.45; rampa.color_ramp.elements[0].color = (0.06, 0.012, 0.09, 1)
    rampa.color_ramp.elements[1].position = 0.75; rampa.color_ramp.elements[1].color = (0.004, 0.006, 0.02, 1)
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
def tienda(c, f_quita):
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
    amar = mat_brillante("tapa cp", (0.99, 0.93, 0.04), .3, 0)
    hero = caja("Caja CP", (cx, cy + 2.1, cz + 4.55), (2.6, .35, 3.3), amar)
    neg = mat_emision("título cp", (0.02, 0.02, 0.03), 0)
    t1 = texto3d("CYBERPUNK", (0, -.19, .45), .48, neg, ext=.01); t1.parent = hero
    t2 = texto3d("2077", (0, -.19, -.25), .85, neg, ext=.01); t2.parent = hero
    marco = mat_emision("marco cp", NEON["amarillo"], 4)
    halo = caja("Halo", (cx, cy + 2.3, cz + 4.55), (3.0, .1, 3.7), marco)
    # falla y desaparece
    for o in (hero, halo):
        o.keyframe_insert("scale", frame=f_quita - 8)
        for i, f in enumerate(range(f_quita - 7, f_quita + 3)):
            o.scale = (1 + (random.random() - .5) * .3, 1, 1 + (random.random() - .5) * .3) if i % 2 else (1, 1, 1)
            o.keyframe_insert("scale", frame=f)
        o.scale = (0, 0, 0); o.keyframe_insert("scale", frame=f_quita + 4)
        for fc in curvas_de(o):
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
    parpadeo(marco, [(1, 4), (f_quita - 7, 30), (f_quita - 5, 0), (f_quita - 3, 40), (f_quita - 1, 0), (f_quita + 1, 60), (f_quita + 3, 0)])
    # cartel rojo de «RETIRADO» que se enciende detrás
    rojo = mat_emision("retirado", NEON["rojo"], 0)
    texto3d("RETIRADO", (cx, cy + 1.1, cz + 4.55), .95, rojo, ext=.05)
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

def monedas(c, f0, f1, n=160):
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
    texto3d("€", (cx, cy + 10, cz + 5), 7, euro, ext=.3)
    for i in range(50):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.2, .5), location=(cx + random.uniform(-30, 30), cy + random.uniform(20, 50), cz + random.uniform(1, 18)))
        bpy.context.object.data.materials.append(mat_emision("bokeh", NEON[random.choice(["amarillo", "magenta", "morado"])], 3))
    focos((cx, cy + 2, cz + 2), colores=("amarillo", "magenta"), energia=1200)

def lapida(c, f_vuelve):
    """Lápida con «2077» bajo la lluvia; en f_vuelve se enciende un neón detrás: no se rindieron."""
    cx, cy, cz = c
    caja("Suelo lápida", (cx, cy, cz - .05), (120, 120, .1), mat_suelo())
    piedra = mat_brillante("piedra", (0.05, 0.05, 0.06), .8, 0)
    lp = caja("Lápida", (cx, cy, cz + 1.6), (2.4, .5, 3.2), piedra)
    bpy.ops.mesh.primitive_cylinder_add(radius=1.2, depth=.5, location=(cx, cy, cz + 3.2), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(piedra)
    grabado = mat_emision("grabado", (0.6, 0.6, 0.7), 0.3)
    texto3d("2020", (cx, cy - .27, cz + 2.6), .55, grabado, ext=.01)
    texto3d("2077", (cx, cy - .27, cz + 1.6), .9, grabado, ext=.01)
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

def record(c, f0, f_rompe):
    """Dos barras: The Witcher 3 (récord) y la de Cyberpunk que sube, la supera y revienta el techo."""
    cx, cy, cz = c
    caja("Suelo récord", (cx, cy, cz - .05), (80, 80, .1), mat_brillante("suelo negro", (0.006, 0.006, 0.01), .06, .3))
    blanco = mat_emision("w3", (0.75, 0.75, 0.85), 1.6)
    w3 = caja("Barra W3", (cx - 2, cy, cz), (2.4, 2.4, 1), blanco); w3.data.transform(__import__("mathutils").Matrix.Translation((0, 0, .5))); w3.scale.z = 8
    texto3d("THE WITCHER 3", (cx - 2, cy - 1.25, cz + .5), .45, mat_emision("rótulo", (1, 1, 1), 3), rot=(math.radians(90), 0, 0))
    techo = mat_emision("techo récord", NEON["rojo"], 6)
    caja("Línea récord", (cx, cy - 1.3, cz + 8), (9, .06, .06), techo)
    amar = mat_emision("cp barra", NEON["amarillo"], 4)
    cp = caja("Barra CP", (cx + 2, cy, cz), (2.4, 2.4, 1), amar); cp.data.transform(__import__("mathutils").Matrix.Translation((0, 0, .5)))
    texto3d("CYBERPUNK 2077", (cx + 2, cy - 1.25, cz + .5), .4, mat_emision("rótulo cp", NEON["amarillo"], 4), rot=(math.radians(90), 0, 0))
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
def montar():
    sc = limpiar(); ajustes(sc)
    T = T0
    s = lambda i, d=0: F(T[i] + d)      # fotograma de la frase i, d segundos después de empezar
    ciudad()
    lluvia((0, -95, 0), ancho=30, alto=22, n=700)
    for i in range(10):
        y = random.uniform(-150, 100); z = random.uniform(30, 80); f = random.randint(1, ULTIMO)
        coche_volador((-180, y, z), (180, y + random.uniform(-30, 30), z), f - 100, f + random.randint(80, 160), random.choice(["rojo", "cian", "magenta"]))
    coche_volador((0, -150, 10), (0, 60, 12), s(1), s(1) + 140, "magenta")
    tienda((1000, 0, 0), s(0, 1.5))
    coche_fallo((1500, 0, 0), s(1, 2.3), s(2))
    monedas((2000, 0, 0), s(2), s(3))
    lapida((2500, 0, 0), s(3, 1.7))
    parches((3000, 0, 0), s(4), s(4, 1.8))
    pantalla((3500, 0, 0), s(4, 2.0))
    record((4000, 0, 0), s(5), s(5, 2.3))
    planos = [  # (fotograma de corte, nombre, lente, claves, foco, f)
        (s(0), "Tienda", 30, [(s(0), (1000, -7, 4.5), (1000, 2, 4.5)), (s(1), (1000, -3.6, 4.6), (1000, 2, 4.5))], 5, 2.8),
        (s(1), "Calle", 20, [(s(1), (2, -125, 2.0), (0, -60, 10)), (s(1, 2.3), (-1, -100, 3.5), (0, -40, 14))], None, None),
        (s(1, 2.3), "Fallo", 24, [(s(1, 2.3), (1500 - 3, -14, 6), (1500, 0, 5)), (s(2), (1500 + 4, -11, 4.5), (1500, 0, 5.5))], None, None),
        (s(2), "Monedas", 26, [(s(2), (2000 - 2, -7, 1.4), (2000, 2, 2.6)), (s(3), (2000 + 1.5, -5, 2.0), (2000, 2, 2.8))], 6, 2.2),
        (s(3), "Lápida", 32, [(s(3), (2500 - 1, -9, 2.2), (2500, 0, 2.2)), (s(4), (2500 + 1, -6.5, 2.6), (2500, 3, 3.2))], 6.5, 2.0),
        (s(4), "Parches", 28, [(s(4), (3000 - 4, -9, 3.6), (3000, 0, 3)), (s(4, 2.0), (3000 + 2, -8, 3.2), (3000, 0, 3))], 9, 2.4),
        (s(4, 2.0), "Pantalla", 18, [(s(4, 2.0), (3500 - 6, -35, 2), (3500, 0, 38)), (s(5), (3500 + 4, -28, 3), (3500, 0, 45))], None, None),
        (s(5), "Récord", 26, [(s(5), (4000 - 1.5, -11, 2.5), (4000, 0, 4.5)), (s(5, 2.3), (4000, -12, 6), (4000, 0, 7)), (s(6), (4000 + 2.5, -14, 8.5), (4000, 0, 6))], 12, 2.8),
        (s(6), "Ciudad", 28, [(s(6), (-40, -170, 85), (0, -20, 10)), (ULTIMO, (15, -120, 110), (0, 20, 0))], None, None),
    ]
    for f, nombre, lente, claves, foco, fs in planos:
        cam = camara(nombre, lente, claves, foco=foco, f_stop=fs)
        temblor(cam, 0.012 if nombre in ("Ciudad", "Pantalla") else 0.02)
        mk = sc.timeline_markers.new(nombre, frame=f); mk.camera = cam
        if f == s(0): sc.camera = cam
    return sc

sc = montar()
if SALIDA:
    sc.frame_start, sc.frame_end = INI, min(FIN, ULTIMO)
    bpy.ops.render.render(animation=True)
