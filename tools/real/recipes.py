"""Kto stojí v ktorej ukážke, prefarbenie a doplnky (šaty, závoj, kytica, plášť, prilba, sekera)."""
import bpy, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
from PIL import Image, ImageFilter

# --- pomocníci ---------------------------------------------------------------
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]

def mat(name, color, rough=.6, metal=0, alpha=1, two=False):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*lin(color), 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal; b.inputs["Alpha"].default_value = alpha
    m.use_backface_culling = not two
    return m

def mesh(name, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.materials.append(m)
    for f in me.polygons: f.use_smooth = smooth
    me.validate(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def grid(name, fn, nu, nv, m, loop=False, thick=0):
    """Plocha fn(u, v), pri loop je u uzavreté dookola"""
    w = nu if loop else nu + 1
    V = [Vector(fn(i / nu, j / nv)) for j in range(nv + 1) for i in range(w)]
    F = [(j * w + i, j * w + (i + 1) % w, (j + 1) * w + (i + 1) % w, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
    o = mesh(name, V, F, m)
    if thick:
        s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = thick; s.offset = 0
    return o

def tube(name, pts, r, m, n=14):
    pts = [Vector(p) for p in pts]; V = []; F = []
    for k, p in enumerate(pts):
        d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
        a = d.orthogonal().normalized(); b = d.cross(a); rr = r[k] if isinstance(r, (list, tuple)) else r
        V += [p + (a * math.cos(t) + b * math.sin(t)) * rr for t in [2 * math.pi * i / n for i in range(n)]]
    for k in range(len(pts) - 1): F += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    F += [tuple(range(n))[::-1], tuple(range((len(pts) - 1) * n, len(pts) * n))]
    return mesh(name, V, F, m)

def ball(name, c, r, m, seg=20, bump=0, seed=0):
    r = Vector(r) if hasattr(r, "__len__") else Vector((r, r, r)); c = Vector(c)
    def f(u, v):
        t, p = 2 * math.pi * u, math.pi * (.001 + .998 * v)
        d = Vector((math.cos(t) * math.sin(p), math.sin(t) * math.sin(p), math.cos(p)))
        k = 1 + bump * noise.noise(d * 3.2 + Vector((seed, 0, 0)))
        return c + Vector((d.x * r.x, d.y * r.y, d.z * r.z)) * k
    return grid(name, f, seg, seg // 2, m, loop=True)

def profile(o, c, rmax=.23, bins=48):
    """Polomer tela okolo osi c v danej výške, bez rúk"""
    co = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    d = co[:, :2] - np.array(c[:2]); r = np.hypot(*d.T); a = (np.arctan2(d[:, 1], d[:, 0]) / (2 * np.pi)) % 1
    def at(z, h=.022):
        k = (abs(co[:, 2] - z) < h) & (r < rmax); out = np.zeros(bins)
        np.maximum.at(out, (a[k] * bins).astype(int) % bins, r[k])
        for _ in range(3): out = np.where(out == 0, np.maximum(np.roll(out, 1), np.roll(out, -1)), out)
        for _ in range(2): out = np.maximum(out, (np.roll(out, 1) + np.roll(out, -1)) / 2)
        for _ in range(2): out = (np.roll(out, 1) + out * 2 + np.roll(out, -1)) / 4
        return out
    return at
smp = lambda arr, u: (lambda x, i: arr[i % len(arr)] * (1 - (x - i)) + arr[(i + 1) % len(arr)] * (x - i))(u * len(arr), int(u * len(arr)))
mix = lambda a, b, t: a + (b - a) * t
ease = lambda t: t * t * (3 - 2 * t)

def rose(c, r, color, seed):
    m = mat("ruza" + color, color, .7); c = Vector(c)
    ball("r", c, r * .55, m, 8)
    for ring, (n, k, tilt) in enumerate([(3, .62, .15), (4, .82, .5), (5, 1.0, .95)]):
        for i in range(n):
            t0 = 2 * math.pi * (i / n + ring * .13 + seed * .37)
            def f(u, v, t0=t0, k=k, tilt=tilt, n=n):
                t = t0 + (u - .5) * 2 * math.pi / n * 1.35; s = v * (1 - (2 * u - 1) ** 4 * .35)
                rad = r * k * (.35 + .65 * s ** .7 + .12 * tilt * s ** 3); z = r * (-.55 + s * (1.15 - .55 * tilt))
                return c + Vector((math.cos(t) * rad, math.sin(t) * rad, z))
            grid("p", f, 4, 3, m, thick=r * .07)

# --- prefarbenie -------------------------------------------------------------
def lum(a): return (a[..., :3] @ np.array([.3, .59, .11]))[..., None]
def bride(a, n):
    if "body" not in n: return a
    f = a.astype(float); g = (f[..., 1] > f[..., 0] * .985) & (f[..., 1] >= f[..., 2] * .97); jeans = f[..., 2] > f[..., 0] * 1.03
    w = np.clip(.62 + lum(f) / 255 * .62, 0, 1) * np.array([250, 247, 240]); k = (g | jeans)[..., None]
    k = np.asarray(Image.fromarray((k[..., 0] * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.5)))[..., None] / 255
    return (f * (1 - k) + w * k).clip(0, 255).astype("uint8")
def viking(a, n):
    if "body" not in n: return a
    f = a.astype(float); red = (f[..., 0] > f[..., 1] * 1.9) | ((f.max(-1) < 60) & (np.arange(a.shape[0])[:, None] < a.shape[0] * .8))
    H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W] / np.array([H, W])[:, None, None]
    shirt = ((xx > .32) & (xx < .68) & (yy < .79)) | ((yy > .4) & (yy < .83)); shirt &= ~((yy > .4) & (xx < .3) & (yy < .42))
    s = np.asarray(Image.fromarray(lum(f)[..., 0].astype("uint8")).filter(ImageFilter.GaussianBlur(9)), float)[..., None]
    fine = np.random.default_rng(1).normal(0, 1, (H, W)); fine = np.asarray(Image.fromarray(((fine * 40) + 128).clip(0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.6)), float)[..., None] - 128
    leather = (np.array([118, 80, 52]) * (.55 + s / 150) + fine * .7)
    jeans = np.array([96, 88, 78]) * (.35 + lum(f) / 130)
    out = np.where(shirt[..., None], leather, f); trousers = (yy < .42) & ~((xx > .32) & (xx < .68))
    return np.where(trousers[..., None], jeans, out).clip(0, 255).astype("uint8")

# --- doplnky -----------------------------------------------------------------
def dress(o, m, tmp):
    c = m["Bip01 Pelvis"].translation; at0 = profile(o, c, .185); memo = {}
    def at(z): z = round(z, 2); return memo.setdefault(z, at0(z, .03) if z in memo else np.minimum(at0(z, .03), np.median(at0(z, .03)) * 1.28))
    satin = mat("saten", "#f7f3ea", .5, two=True)
    top = 1.075
    def f(u, v):
        z = mix(top, .012, v); t = 2 * math.pi * u; body = smp(at(max(z, .90)), u) + .010
        flare = mix(.13, .40, ease(min(1, v * 1.02)) ** 1.05); back = max(0, math.sin(t))
        r = max(body if z > .88 else 0, flare * (1 + .16 * back * v * v))
        r += (.020 * math.sin(11 * t + 1.1) + .011 * math.sin(19 * t + 2)) * ease(min(1, max(0, (v - .12) / .7)))
        return c.x + math.cos(t) * r, c.y + math.sin(t) * r, z
    grid("sukna", f, 110, 30, satin, loop=True)
    band = mat("stuha", "#d9b7a6", .45)
    grid("stuha", lambda u, v: (c.x + math.cos(2 * math.pi * u) * (smp(at(1.075), u) + .016 + .004 * math.sin(math.pi * v)), c.y + math.sin(2 * math.pi * u) * (smp(at(1.075), u) + .016 + .004 * math.sin(math.pi * v)), 1.055 + .042 * v), 72, 4, band, loop=True)
    h = m["Bip01 Head"].translation; tulle = mat("tyl", "#ffffff", .8, alpha=.62, two=True)
    def veil(u, v):
        s = 2 * u - 1; w = mix(.062, .27, ease(min(1, v * 1.25))); z = mix(h.z + .135, .62, v)
        y = h.y + mix(.10, .215, ease(min(1, v * 1.5))) - .10 * s * s * (1 - .3 * v) + .013 * math.sin(s * 15) * v
        return h.x + s * w, y, z - .05 * (1 - s * s) * 0
    grid("zavoj", veil, 60, 30, tulle, thick=.002)
    for k, x in enumerate((-.04, 0, .04)): rose((h.x + x, h.y + .085, h.z + .155 - abs(x) * .4), .017, "#fbf6ef", k)
    q = m["Bip01 L Hand"]; p = q @ Vector((.085, -.02, 0)); bouquet(p)

def bouquet(p):
    p = Vector(p); rnd = random.Random(4); C = p + Vector((0, -.055, .075))
    tube("stonky", [p + Vector((0, .01, -.10)), p, C], [.016, .013, .022], mat("stonka", "#4f7a45", .7))
    for i in range(17):
        t = i * 2.39996; h = 1 - i / 17 * 1.15; r = math.sqrt(max(0, 1 - h * h))
        d = Vector((math.cos(t) * r, math.sin(t) * r, h)); rose(C + d * .058, .024 + rnd.random() * .004, ["#f3c9cf", "#fbf3ea", "#d4697f"][i % 3], i)
    leaf = mat("list", "#5f8a58", .7, two=True)
    for i in range(12):
        t = 2 * math.pi * i / 12
        def f(u, v, t=t): w = .017 * math.sin(math.pi * min(1, v * .93 + .05)); s = (2 * u - 1) * w; r = .03 + .075 * v; return C + Vector((math.cos(t) * r - math.sin(t) * s, math.sin(t) * r + math.cos(t) * s, -.035 + .045 * v - .03 * v * v))
        grid("l", f, 3, 6, leaf)

def groom(o, m, tmp):
    k = m["Bip01 Spine2"].translation; front = min(v.co.y for v in o.data.vertices if abs(v.co.x - (k.x + .085)) < .02 and abs(v.co.z - 1.36) < .02)
    rose((k.x + .085, front - .008, 1.36), .02, "#fbf3ea", 1)

def armour(o, m, tmp):
    h = m["Bip01 Head"].translation; steel = mat("ocel", "#aeb6bd", .34, .85); brass = mat("mosadz", "#c69a4c", .35, .8); wood = mat("drevo", "#6e4a2c", .75)
    V = np.array([v.co for v in o.data.vertices]); hd = V[V[:, 2] > h.z + .10]; c = (hd.min(0) + hd.max(0)) / 2; r = (hd.max(0) - hd.min(0)) / 2; top = hd[:, 2].max()
    z0 = h.z + .112; R = Vector((r[0] + .010, r[1] + .012, top - z0 + .014))
    def helm(u, v): t = 2 * math.pi * u; p = math.pi / 2 * (.001 + .999 * v); return c[0] + math.cos(t) * math.sin(p) * R.x, c[1] + math.sin(t) * math.sin(p) * R.y, z0 + math.cos(p) * R.z
    grid("prilba", helm, 48, 14, steel, loop=True, thick=.006)
    grid("lem", lambda u, v: (c[0] + math.cos(2 * math.pi * u) * (R.x + .004 + .004 * math.sin(math.pi * v)), c[1] + math.sin(2 * math.pi * u) * (R.y + .004 + .004 * math.sin(math.pi * v)), z0 - .012 + .026 * v), 48, 4, brass, loop=True)
    tube("hreben", [(c[0], c[1] - math.cos(a) * (R.y + .003), z0 + math.sin(a) * (R.z + .003)) for a in np.linspace(.05, math.pi - .05, 20)], .0075, brass, 8)
    n = [(c[0], c[1] - R.y - .006 - .006 * v, z0 + .005 - .068 * v) for v in np.linspace(0, 1, 5)]; tube("nos", n, [.012, .010, .009, .010, .011], steel, 8)
    pel = m["Bip01 Pelvis"].translation; at = profile(o, pel, .25); zb = 1.02; b = at(zb, .03)
    grid("opasok", lambda u, v: (pel.x + math.cos(2 * math.pi * u) * (smp(b, u) + .012 + .003 * math.sin(math.pi * v)), pel.y + math.sin(2 * math.pi * u) * (smp(b, u) + .012 + .003 * math.sin(math.pi * v)), zb - .026 + .052 * v), 64, 4, mat("remen", "#3a2517", .6), loop=True)
    ball("pracka", (pel.x, pel.y - b[36] - .016, zb), (.034, .009, .030), brass, 24)
    s = m["Bip01 Neck"].translation; cloth = mat("plast", "#5b2e86", .85, two=True)
    back = {}
    def cape(u, v):
        s1 = 2 * u - 1; z = mix(s.z + .015, .20, v); w = mix(.155, .34, ease(min(1, v * 1.6))) ; drop = .10 * abs(s1) ** 1.6 * min(1, v * 9 + .25) * (1 - v)
        key = (round(s1 * w, 2), round(z, 2)); 
        near = V[(abs(V[:, 0] - s.x - s1 * w) < .05) & (abs(V[:, 2] - z + drop) < .07)]
        yb = near[:, 1].max() if len(near) and z > .78 else -9
        y = max(yb + .030, s.y + .055 + .13 * ease(min(1, v * 1.5)) + .08 * v - .055 * s1 * s1)
        return s.x + s1 * w, y + (.018 * math.sin(s1 * 13 + .5) + .009 * math.sin(s1 * 23)) * ease(min(1, v * 1.8)), z - drop
    g = grid("plast", cape, 72, 44, cloth, thick=.007); sm = g.modifiers.new("m", "SMOOTH"); sm.iterations = 5; sm.factor = .6
    fur = [mat("kozusina", "#8d8173", .95), mat("kozusina2", "#6f6458", .95)]
    for i in range(58):
        a = 2 * math.pi * i / 58; f0 = max(0, -math.sin(a)); px = s.x + math.cos(a) * .165; py = s.y + .012 + math.sin(a) * .098; near = V[(np.hypot(V[:, 0] - px, V[:, 1] - py) < .03) & (V[:, 2] < s.z + .06) & (V[:, 2] > 1.25)]
        z = (near[:, 2].max() if len(near) else s.z) + .008
        ball("k", (px, py, z), (.036, .034, .030), fur[i % 2], 12, .55, i)
    p = m["Bip01 L Hand"] @ Vector((.088, -.022, 0)); q = Vector((.0, -.10, .995)).normalized()
    tube("porisko", [p + q * t for t in (-.62, -.3, 0, .3, .52)], [.0135, .0145, .0135, .0135, .0145], wood)
    for t in (-.035, .055, .40): tube("ovin", [p + q * t, p + q * (t + .02)], .0175, brass)
    hc = p + q * .455; d = Vector((1, -.35, 0)).normalized(); up = q
    prof = [(-.055, .034, .017), (0, .030, .020), (.045, .034, .013), (.10, .062, .007), (.15, .105, .0015)]
    nrm = d.cross(up).normalized(); VV = []; 
    for x, hh, th in prof: VV += [hc + d * x + up * hh + nrm * th, hc + d * x + up * hh - nrm * th, hc + d * x - up * hh * 1.25 - nrm * th, hc + d * x - up * hh * 1.25 + nrm * th]
    F = [(0, 1, 2, 3), (19, 18, 17, 16)] + [(k * 4 + i, (k + 1) * 4 + i, (k + 1) * 4 + (i + 1) % 4, k * 4 + (i + 1) % 4) for k in range(4) for i in range(4)]
    a = mesh("cepel", VV, F, steel, False); bv = a.modifiers.new("b", "BEVEL"); bv.width = .0025; bv.segments = 2

RECIPES = {
    "martin": [dict(who="Male_Adult_08", anim=("m_wave_01", 30))],
    "lucia": [dict(who="Female_Adult_08", anim=("f_idle_waiting_01", 40))],
    "dedko": [dict(who="Male_Adult_03", anim=("m_idle_neutral_03", 10))],
    "pes": [dict(who="Dog_Beagle_01", rough=.8)],
    "ovciak": [dict(who="Dog_GermanShepard_01", rough=.8)],
    "svadba": [dict(who="Business_Male_02", anim=("m_idle_neutral_01", 10), at=(-.27, .03), yaw=8, marks=["Bip01 Spine2"], extra=groom),
               dict(who="Female_Adult_17", anim=("f_umbrella_idle_01", 20), at=(.30, 0), yaw=-6, paint=bride, marks=["Bip01 Pelvis", "Bip01 Head", "Bip01 L Hand"], extra=dress)],
    "rytier": [dict(who="Delivery_Male_01", anim=("m_umbrella_idle_01", 20), paint=viking, marks=["Bip01 Pelvis", "Bip01 Head", "Bip01 Neck", "Bip01 L Hand"], extra=armour)],
}
