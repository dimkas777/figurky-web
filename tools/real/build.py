"""Skladá realistické ukážky z knižnice Microsoft Rocketbox (MIT) do GLB.
Spustenie: pip install bpy; python3 tools/real/build.py CESTA_K_ROCKETBOX [názov…]"""
import bpy, sys, os, glob, math, tempfile
import numpy as np
from PIL import Image
from mathutils import Matrix, Vector, Euler
from recipes import RECIPES
R = sys.argv[1].rstrip("/") + "/Assets/"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/figurky3d/")
TMP = tempfile.mkdtemp()
os.makedirs(OUT, exist_ok=True)
one = lambda p: glob.glob(R + p, recursive=True)[0]

def load(path):
    old = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    return [o for o in bpy.data.objects if o not in old]

def pose_from(arm, anim, frame):
    """Prenesie natočenie kostí z animácie, dĺžky kostí ostanú vlastné"""
    new = load(one(f"Animations/**/{anim}.max.fbx"))
    src = next(o for o in new if o.type == "ARMATURE")
    bpy.context.scene.frame_set(frame)
    rot = {b.name.split(".")[0]: b.matrix.to_quaternion() for b in src.pose.bones}
    hip = src.pose.bones["Bip01 Pelvis"].matrix.translation.copy()
    hip0 = src.data.bones["Bip01 Pelvis"].matrix_local.translation.copy()
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
    def walk(b):
        q = rot.get(b.name)
        if q is not None:
            if b.parent: loc = b.parent.matrix @ (b.parent.bone.matrix_local.inverted() @ b.bone.matrix_local.translation)
            else: loc = b.bone.matrix_local.translation.copy()
            b.matrix = Matrix.LocRotScale(loc, q, Vector((1, 1, 1)))
            bpy.context.view_layer.update()
        for c in b.children: walk(c)
    for b in arm.pose.bones:
        if not b.parent: walk(b)

def turn(arm, bone, x=0, y=0, z=0):
    """Dodatočné natočenie kosti v stupňoch okolo osí postavy"""
    b = arm.pose.bones[bone]; m = b.matrix.copy(); t = m.translation.copy()
    r = Euler([math.radians(v) for v in (x, y, z)]).to_matrix().to_4x4()
    b.matrix = Matrix.Translation(t) @ r @ Matrix.Translation(-t) @ m
    bpy.context.view_layer.update()

def material(name, folder, size, paint, rough):
    files = {os.path.basename(p).lower(): p for p in glob.glob(folder + "/*.tga")}
    col = next(p for f, p in files.items() if f.startswith(name.lower()) and f.endswith("color.tga"))
    nor = next((p for f, p in files.items() if f.startswith(name.lower()) and f.endswith("normal.tga")), None)
    alpha = "opacity" in name.lower()
    im = Image.open(col).convert("RGBA" if alpha else "RGB")
    if paint: im = Image.fromarray(paint(np.asarray(im).copy(), name))
    im = im.resize((size, size) if not alpha else (512, 512), Image.LANCZOS)
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree; b = next(x for x in n.nodes if x.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = 0
    def tex(img, key, cs="sRGB"):
        p = f"{TMP}/{key}.png"; img.save(p)
        t = n.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(p); t.image.colorspace_settings.name = cs; return t
    key = f"{name}_{len(bpy.data.images)}"
    t = tex(im, key); n.links.new(t.outputs[0], b.inputs["Base Color"])
    if alpha: 
        r = n.nodes.new("ShaderNodeMath"); r.operation = "GREATER_THAN"; r.inputs[1].default_value = .42
        n.links.new(t.outputs[1], r.inputs[0]); n.links.new(r.outputs[0], b.inputs["Alpha"])
    elif nor:
        t = tex(Image.open(nor).convert("RGB").resize((size, size), Image.LANCZOS), key + "n", "Non-Color")
        k = n.nodes.new("ShaderNodeNormalMap"); n.links.new(t.outputs[0], k.inputs[1]); n.links.new(k.outputs[0], b.inputs["Normal"])
    m.use_backface_culling = not alpha
    return m

def figure(p):
    folder = os.path.dirname(os.path.dirname(one(f"A*/**/{p['who']}/Export/{p['who']}.fbx")))
    new = load(f"{folder}/Export/{p['who']}.fbx")
    arm = next(o for o in new if o.type == "ARMATURE"); mesh = next(o for o in new if o.type == "MESH")
    if p.get("anim"): pose_from(arm, *p["anim"])
    for b, r in p.get("turn", {}).items(): turn(arm, b, **r)
    names = [m.name.split(".")[0] for m in mesh.data.materials]
    dep = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(mesh.evaluated_get(dep)); me.transform(mesh.matrix_world)
    marks = {b: arm.matrix_world @ arm.pose.bones[b].matrix for b in p.get("marks", [])}
    o = bpy.data.objects.new(p["who"], me); bpy.context.collection.objects.link(o)
    idx = [f.material_index for f in me.polygons]
    me.materials.clear()
    for n in names: me.materials.append(material(n, folder + "/Textures", p.get("size", 1024), p.get("paint"), p.get("rough", .62)))
    for f, i in zip(me.polygons, idx): f.use_smooth = True; f.material_index = i
    for x in new: bpy.data.objects.remove(x, do_unlink=True)
    z = min(v.co.z for v in me.vertices)
    M = Matrix.Translation((*p.get("at", (0, 0)), 0)) @ Matrix.Rotation(math.radians(p.get("yaw", 0)), 4, "Z") @ Matrix.Translation((0, 0, -z))
    me.transform(M)
    if p.get("extra"): p["extra"](o, {k: M @ v for k, v in marks.items()}, TMP)
    return o

names = sys.argv[2:] or list(RECIPES)
for n in names:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for p in RECIPES[n]: figure(p)
    bpy.ops.export_scene.gltf(filepath=OUT + n + ".glb", export_format="GLB", export_image_format="WEBP", export_image_quality=82, export_animations=False, export_apply=True, export_tangents=False)
    print("OK", n, os.path.getsize(OUT + n + ".glb") // 1024, "kB")
