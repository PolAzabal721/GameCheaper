# Logos de las 3 webs de Pillao en 3D (la parte pequeña del logo), animados en bucle y con fondo transparente.
# blender -b -P logo3d.py -- <juegos|bloques|cartas> <carpeta_salida> [tamaño] [muestras]
import bpy, sys, math, os
from mathutils import Vector

arg = sys.argv[sys.argv.index("--") + 1:]
QUE, OUT = arg[0], arg[1]
TAM = int(arg[2]) if len(arg) > 2 else 256
MUESTRAS = int(arg[3]) if len(arg) > 3 else 64
FR = 72  # 3 s a 24 fps, en bucle

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.samples = MUESTRAS; sc.cycles.use_denoising = True; sc.cycles.device = "CPU"
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = TAM
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
sc.frame_start, sc.frame_end, sc.render.fps = 1, FR, 24
sc.view_settings.view_transform = "Standard"

def mat(nombre, color, rough=0.35, metal=0.0, coat=0.3):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    for k in ("Coat Weight", "Clearcoat"):
        if k in b.inputs: b.inputs[k].default_value = coat; break
    return m

def hex2(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

def bisel(o, w=0.04, seg=4):
    m = o.modifiers.new("Bevel", "BEVEL"); m.width = w; m.segments = seg; m.limit_method = "ANGLE"
    bpy.ops.object.shade_smooth() if bpy.context.view_layer.objects.active == o else None

raiz = bpy.data.objects.new("raiz", None); sc.collection.objects.link(raiz)

def hijo(o): o.parent = raiz

if QUE == "juegos":
    # Etiqueta amarilla de precio con el «€», girada como en la web
    bpy.ops.mesh.primitive_cube_add(size=1); t = bpy.context.object; t.scale = (1.5, 0.28, 1.2)
    bpy.ops.object.transform_apply(scale=True); bisel(t, 0.22, 6); t.data.materials.append(mat("amarillo", hex2("#ffd23f"), 0.3, 0, 0.6)); hijo(t)
    bpy.ops.object.text_add(); tx = bpy.context.object; tx.data.body = "€"; tx.data.align_x = "CENTER"; tx.data.align_y = "CENTER"
    tx.data.extrude = 0.09; tx.data.bevel_depth = 0.02; tx.data.bevel_resolution = 3; tx.data.size = 1.55
    tx.rotation_euler = (math.radians(90), 0, 0); tx.location = (0, -0.16, 0.02)
    tx.data.materials.append(mat("tinta", hex2("#1a1300"), 0.45)); hijo(tx)
    raiz.rotation_euler = (0, math.radians(-4), 0)
elif QUE == "bloques":
    # Pieza de construcción 2x2 roja con sus 4 tetones
    bpy.ops.mesh.primitive_cube_add(size=1); b = bpy.context.object; b.scale = (2, 2, 1.2)
    bpy.ops.object.transform_apply(scale=True); bisel(b, 0.05, 3); rojo = mat("rojo", hex2("#e3000b"), 0.22, 0, 0.8); b.data.materials.append(rojo); hijo(b)
    for x in (-0.5, 0.5):
        for y in (-0.5, 0.5):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.3, depth=0.36, vertices=48, location=(x, y, 0.78)); c = bpy.context.object
            bisel(c, 0.03, 3); c.data.materials.append(rojo); hijo(c)
    raiz.rotation_euler = (math.radians(0), 0, math.radians(30))
else:
    # Dos cartas: la de atrás lisa y la de delante holográfica (el color cambia según el ángulo)
    def carta(nombre, loc, rot, holo):
        bpy.ops.mesh.primitive_cube_add(size=1); c = bpy.context.object; c.scale = (1.1, 0.05, 1.55)
        bpy.ops.object.transform_apply(scale=True); bisel(c, 0.12, 6); c.location = loc; c.rotation_euler = rot
        if holo:
            m = bpy.data.materials.new("holo"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
            lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.6
            tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); suma = nt.nodes.new("ShaderNodeMath"); suma.operation = "ADD"
            nt.links.new(tc.outputs["Generated"], sep.inputs[0]); nt.links.new(lw.outputs["Facing"], suma.inputs[0]); nt.links.new(sep.outputs["Z"], suma.inputs[1])
            ramp = nt.nodes.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
            cols = ["#7af0ff", "#b57cff", "#ff8ad8", "#ffe27a", "#8dffb8", "#7af0ff"]
            cr.elements[0].color = (*hex2(cols[0]), 1); cr.elements[1].position = 1; cr.elements[1].color = (*hex2(cols[-1]), 1)
            for i, h in enumerate(cols[1:-1], 1): e = cr.elements.new(i / (len(cols) - 1)); e.color = (*hex2(h), 1)
            nt.links.new(suma.outputs[0], ramp.inputs["Fac"]); nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
            b.inputs["Roughness"].default_value = 0.18; b.inputs["Metallic"].default_value = 0.55
            c.data.materials.append(m)
        else:
            c.data.materials.append(mat("papel", hex2("#e9e4d8"), 0.5))
        hijo(c); return c
    carta("atras", (0.55, 0.25, -0.05), (0, math.radians(6), 0), False)
    carta("delante", (0, 0, 0), (0, math.radians(-8), 0), True)

# Animación en bucle: gira despacio de un lado a otro y flota un poco
for f, ang, z in ((1, -22, 0), (FR // 2 + 1, 22, 0.12), (FR + 1, -22, 0)):
    sc.frame_set(f); raiz.rotation_euler[2] = (math.radians(30) if QUE == "bloques" else 0) + math.radians(ang); raiz.location.z = z
    raiz.keyframe_insert("rotation_euler", index=2); raiz.keyframe_insert("location", index=2)
for fc in raiz.animation_data.action.fcurves:
    for k in fc.keyframe_points: k.interpolation = "BEZIER"; k.easing = "EASE_IN_OUT"

# Cámara y luces de estudio (tres puntos)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 85
cam.location = Vector((0, -9.5, 2.6 if QUE == "bloques" else 1.2)); cam.rotation_euler = (Vector((0, 0, 0.1)) - cam.location).to_track_quat("-Z", "Y").to_euler()
def luz(n, loc, e, tam):
    l = bpy.data.objects.new(n, bpy.data.lights.new(n, "AREA")); l.data.energy = e; l.data.size = tam; l.location = loc
    l.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(l)
luz("clave", (-4, -5, 5), 900, 4); luz("relleno", (5, -4, 1), 300, 5); luz("recorte", (0, 5, 4), 700, 3)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0.35

# Encaje: que el objeto llene ~80 % del cuadro
bpy.context.view_layer.update()
pts = [o.matrix_world @ Vector(c) for o in raiz.children for c in o.bound_box]
r = max((p - Vector((0, 0, 0))).length for p in pts)
cam.data.lens = 85 * (2.2 / max(r, 0.1)) * 0.95

os.makedirs(OUT, exist_ok=True)
sc.render.filepath = os.path.join(OUT, QUE + "_")
bpy.ops.render.render(animation=True)
