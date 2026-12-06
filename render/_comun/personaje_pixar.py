# Personajes y decorado con aire de película de animación (para los vídeos de Pillao), hechos en Blender sin pagar nada.
# Persona de proporciones de dibujo (cabeza grande, ojos grandes), piel suave con luz que la atraviesa, cejas, párpados, pupilas y boca animables.
# Se usa dentro de Blender: exec(open(ruta).read()) y luego cara(...)/salon_lujo(...). Sin parecido con nadie real.
import bpy, math, os, json, urllib.request
from mathutils import Vector

def _mat(nombre, color, rough=.5, metal=0., sss=0., emit=0., coat=0.):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; bs = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    bs.inputs["Base Color"].default_value = (*color, 1); bs.inputs["Roughness"].default_value = rough; bs.inputs["Metallic"].default_value = metal
    if sss:
        bs.inputs["Subsurface Weight"].default_value = sss; bs.inputs["Subsurface Radius"].default_value = (1.0, .35, .2); bs.inputs["Subsurface Scale"].default_value = .03
    if coat: bs.inputs["Coat Weight"].default_value = coat
    if emit: bs.inputs["Emission Color"].default_value = (*color, 1); bs.inputs["Emission Strength"].default_value = emit
    return m

def _esfera(nombre, padre, loc, r, mat, esc=(1, 1, 1), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=seg // 2, location=(0, 0, 0)); o = bpy.context.object; o.name = nombre
    o.data.materials.append(mat); bpy.ops.object.shade_smooth(); o.parent = padre; o.location = loc; o.scale = esc; return o

def _vacio(nombre, padre, loc):
    e = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(e); e.parent = padre; e.location = loc; return e

def persona_pixar(nombre, loc, piel=(0.78, 0.52, 0.38), pelo=(0.07, 0.05, 0.04), ropa=(0.08, 0.09, 0.12), camisa=(0.92, 0.92, 0.9), corbata=(0.6, 0.05, 0.08),
                 iris=(0.35, 0.2, 0.08), alto=1.0, barba=False, rz=0.0):
    """Devuelve el objeto raíz. Partes animables: «cejaI/cejaD», «parpI/parpD», «pupI/pupD», «boca», «cabeza», «cuerpo»."""
    r = _vacio(nombre, None, loc); r.rotation_euler.z = rz; r.scale = (alto, alto, alto)
    mp = _mat("piel " + nombre, piel, .45, sss=.25, coat=.05); mr = _mat("ropa " + nombre, ropa, .55); mc = _mat("camisa " + nombre, camisa, .6)
    mpelo = _mat("pelo " + nombre, pelo, .55, coat=.15)
    cu = _vacio("cuerpo", r, (0, 0, 0))
    t = _esfera("torso", cu, (0, 0, .78), .27, mr, (1, .72, 1.25)); _esfera("cuello camisa", cu, (0, -.05, 1.07), .12, mc, (1, .8, .5))
    if corbata: _esfera("corbata", cu, (0, -.19, .88), .045, _mat("corbata " + nombre, corbata, .35, coat=.3), (1, .5, 3.2))
    for x in (-.11, .11): _esfera("pierna", cu, (x, 0, .3), .1, mr, (1, 1, 3.0))
    for x in (-.11, .11): _esfera("zapato", cu, (x, -.06, .03), .085, _mat("zapato", (0.04, 0.03, 0.03), .25, coat=.6), (1, 1.7, .55))
    for x in (-.31, .31):
        _esfera("brazo", cu, (x, 0, .8), .085, mr, (1, 1, 3.1)); _esfera("mano", cu, (x, -.02, .5), .065, mp)
    cab = _vacio("cabeza", cu, (0, 0, 1.12))
    _esfera("craneo", cab, (0, 0, .26), .27, mp, (.98, .95, 1.1))   # cabeza grande, como en los dibujos
    _esfera("nariz", cab, (0, -.255, .22), .055, mp, (1, 1.1, .9))
    for x in (-.27, .27): _esfera("oreja", cab, (x, 0, .25), .06, mp, (.5, 1, 1.2))
    mojo = _mat("ojo blanco", (0.95, 0.94, 0.92), .15, coat=1.0); miris = _mat("iris " + nombre, iris, .2, coat=1.0); mpup = _mat("pupila", (0.01, 0.01, 0.01), .1, coat=1.0)
    for lado, x in (("I", -.1), ("D", .1)):
        ojo = _vacio("ojo" + lado, cab, (x, -.19, .32))
        _esfera("blanco", ojo, (0, 0, 0), .085, mojo, (1, .8, 1.05))
        pup = _vacio("pup" + lado, ojo, (0, 0, 0))
        _esfera("iris", pup, (0, -.062, 0), .052, miris, (1, .45, 1)); _esfera("pupila", pup, (0, -.083, 0), .026, mpup, (1, .4, 1))
        _esfera("brillo", pup, (.018, -.092, .02), .009, _mat("brillo", (1, 1, 1), .1, emit=6), (1, .5, 1))
        parp = _vacio("parp" + lado, ojo, (0, 0, 0))   # párpado: media esfera de piel que baja al parpadear
        pa = _esfera("parpado", parp, (0, 0, 0), .091, mp, (1.04, .86, 1.08))
        bpy.context.view_layer.objects.active = pa; bpy.ops.object.mode_set(mode="EDIT"); import bmesh
        bm = bmesh.from_edit_mesh(pa.data); [bm.verts.remove(v) for v in [v for v in bm.verts if v.co.z < .02]]; bmesh.update_edit_mesh(pa.data); bpy.ops.object.mode_set(mode="OBJECT")
        parp.rotation_euler.x = math.radians(-35)   # abierto
        ceja = _vacio("ceja" + lado, cab, (x, -.235, .44))
        cj = _esfera("pelo ceja", ceja, (0, 0, 0), .06, mpelo, (1.5, .45, .38)); cj.rotation_euler.y = math.radians(8 if x < 0 else -8)
    boca = _vacio("boca", cab, (0, -.245, .1))
    _esfera("labios", boca, (0, 0, 0), .06, _mat("boca", (0.25, 0.06, 0.06), .4), (1.4, .4, .35))
    _esfera("pelo", cab, (0, .03, .43), .265, mpelo, (1.03, 1.05, .62))
    if barba: _esfera("barba", cab, (0, -.08, .08), .22, mpelo, (1.05, .9, .6))
    return r

def _parte(r, nombre):
    def busca(o):
        for c in o.children:
            if c.name.startswith(nombre): return c
            x = busca(c)
            if x: return x
    return busca(r)

def _clave(o, prop, f):
    o.keyframe_insert(prop, frame=f)

def gesto(r, f, emocion="normal"):
    """Pone la cara en una emoción en el fotograma f: normal, enfado, triste, sorpresa, sonrisa."""
    cI, cD = _parte(r, "cejaI"), _parte(r, "cejaD"); b = _parte(r, "boca")
    v = {"normal": (0, 0, 1), "enfado": (-.03, 18, .8), "triste": (.01, -16, .7), "sorpresa": (.04, 0, 1.6), "sonrisa": (.012, -4, 1.25)}[emocion]
    for c, s in ((cI, 1), (cD, -1)):
        c.location.z = .44 + v[0]; c.rotation_euler.y = math.radians(v[1] * s); _clave(c, "location", f); _clave(c, "rotation_euler", f)
    b.scale = (v[2] if emocion != "triste" else .85, 1, 1); _clave(b, "scale", f)

def parpadear(r, f):
    for l in ("parpI", "parpD"):
        p = _parte(r, l)
        p.rotation_euler.x = math.radians(-35); _clave(p, "rotation_euler", f - 2)
        p.rotation_euler.x = math.radians(40); _clave(p, "rotation_euler", f)
        p.rotation_euler.x = math.radians(-35); _clave(p, "rotation_euler", f + 3)

def hablar(r, f0, f1, ritmo=4):
    """Boca que se abre y cierra mientras habla (sílabas a ritmo irregular)."""
    b = _parte(r, "boca"); import random; rnd = random.Random(f0)
    f = f0
    while f < f1:
        b.scale.z = rnd.uniform(1.4, 3.2); _clave(b, "scale", f); f += rnd.randint(ritmo - 1, ritmo + 2)
        b.scale.z = 1; _clave(b, "scale", f); f += rnd.randint(1, 3)

def mirar(r, f, x=0, z=0):
    for l in ("pupI", "pupD"):
        p = _parte(r, l); p.rotation_euler = (math.radians(z), 0, math.radians(x)); _clave(p, "rotation_euler", f)

# ---------------------------------------------------------------- decorado: salón dorado de lujo
CACHE = os.path.join(os.path.expanduser("~"), "Videos", "pillao-render", "ph_cache")
def pbr(aid, tile=2.0, res="1k"):
    d = os.path.join(CACHE, aid, res); os.makedirs(d, exist_ok=True); fj = os.path.join(CACHE, aid, "files.json")
    if not os.path.exists(fj): open(fj, "wb").write(urllib.request.urlopen(urllib.request.Request("https://api.polyhaven.com/files/" + aid, headers={"User-Agent": "pillao"})).read())
    f = json.load(open(fj))
    m = bpy.data.materials.new("pbr " + aid); m.use_nodes = True; n = m.node_tree.nodes; L = m.node_tree.links; bs = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    tc = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); L.new(tc.outputs["Object"], mp.inputs[0]); mp.inputs["Scale"].default_value = (1 / tile,) * 3
    def img(k, srgb):
        u = f[k][res]["jpg"]["url"]; p = os.path.join(d, os.path.basename(u))
        if not os.path.exists(p): open(p, "wb").write(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "pillao"})).read())
        i = n.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(p, check_existing=True); i.image.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
        i.projection = "BOX"; i.projection_blend = .2; L.new(mp.outputs[0], i.inputs[0]); return i
    L.new(img("Diffuse", True).outputs[0], bs.inputs["Base Color"]); L.new(img("Rough", False).outputs[0], bs.inputs["Roughness"])
    nm = n.new("ShaderNodeNormalMap"); L.new(img("nor_gl", False).outputs[0], nm.inputs["Color"]); L.new(nm.outputs[0], bs.inputs["Normal"]); nm.inputs["Strength"].default_value = .6
    return m

def caja(loc, dim, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = dim; bpy.ops.object.transform_apply(scale=True); o.data.materials.append(mat); return o

def salon_lujo(c=(0, 0, 0)):
    cx, cy, cz = c
    oro = _mat("oro", (1.0, 0.72, 0.32), .25, 1.0); crema = _mat("pared crema", (0.86, 0.78, 0.64), .6); rojo = _mat("alfombra", (0.42, 0.03, 0.05), .9)
    caja((cx, cy + 6, cz - .05), (30, 30, .1), pbr("marble_01", 1.6))
    caja((cx, cy + 2, cz + .002), (2.2, 20, .01), rojo)
    caja((cx, cy + 14, cz + 5), (30, .3, 10), crema)
    for x in (-3.2, 3.2):
        for y in (2, 6, 10):
            bpy.ops.mesh.primitive_cylinder_add(radius=.32, depth=7, location=(cx + x, cy + y, cz + 3.5), vertices=40); col = bpy.context.object; col.data.materials.append(crema); bpy.ops.object.shade_smooth()
            for z in (.15, 6.85): caja((cx + x, cy + y, cz + z), (.85, .85, .3), oro)
    for y in (3, 8):   # lámparas de araña: anillos de bombillas que brillan
        for k in range(18):
            a = k / 18 * math.tau
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.07, location=(cx + math.cos(a) * .9, cy + y + math.sin(a) * .9, cz + 5.2)); b = bpy.context.object
            b.data.materials.append(_mat("bombilla", (1, .78, .45), .2, emit=25))
        bpy.ops.object.light_add(type="POINT", location=(cx, cy + y, cz + 4.9)); l = bpy.context.object; l.data.energy = 2500; l.data.color = (1, .75, .45); l.data.shadow_soft_size = 1
    bpy.ops.object.light_add(type="AREA", location=(cx - 2.5, cy - 3, cz + 3)); k = bpy.context.object; k.data.energy = 900; k.data.size = 3; k.data.color = (1, .82, .62)
    k.rotation_euler = (Vector((cx, cy + 1, cz + 1.3)) - Vector(k.location)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.light_add(type="AREA", location=(cx + 2.5, cy + 3, cz + 2.5)); rim = bpy.context.object; rim.data.energy = 700; rim.data.size = 2; rim.data.color = (.7, .8, 1)
    rim.rotation_euler = (Vector((cx, cy + 1, cz + 1.3)) - Vector(rim.location)).to_track_quat("-Z", "Y").to_euler()
    w = bpy.context.scene.world or bpy.data.worlds.new("Mundo"); bpy.context.scene.world = w; w.use_nodes = True
    bg = next(x for x in w.node_tree.nodes if x.type == "BACKGROUND"); bg.inputs[0].default_value = (0.25, 0.17, 0.1, 1); bg.inputs[1].default_value = .4
