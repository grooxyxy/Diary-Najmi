"""WARUNG BUKA JAM 3 PAGI - pembangun adegan Blender (bpy 5.x).
Pakai:  python build_scene.py [--draft] [--out warung.blend]
Semua aset dibaca dari ./assets, suara dari ./audio, timing dari ./data."""
import bpy
import math, json, os, sys, random
import mathutils
from mathutils import Vector

ROOT = os.path.dirname(os.path.abspath(__file__))
A = lambda *p: os.path.join(ROOT, *p)
FPS = 30
TOTAL = 180 * FPS
rad = math.radians
random.seed(3)
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
OUT = A("warung.blend")
for i, a in enumerate(ARGS):
    if a == "--out": OUT = ARGS[i + 1]
DRAFT = "--draft" in ARGS
TIM = json.load(open(A("data", "timings.json"), encoding="utf-8"))
ENV = json.load(open(A("data", "voice_env.json")))
F = lambda t: int(round(t * FPS))

# ------------------------------------------------------------------ util
def fcurves_of(idb):
    ad = getattr(idb, "animation_data", None)
    if not ad or not ad.action: return []
    act = ad.action
    try:
        return list(act.fcurves)
    except AttributeError:
        out = []
        for layer in act.layers:
            for strip in layer.strips:
                for cb in strip.channelbags: out += list(cb.fcurves)
        return out

def add_noise(idb, path_contains, index=None, strength=1.0, scale=40.0, depth=1):
    for fc in fcurves_of(idb):
        if path_contains in fc.data_path and (index is None or fc.array_index == index):
            m = fc.modifiers.new('NOISE'); m.strength = strength; m.scale = scale; m.depth = depth

def smooth_all(idb, mode='BEZIER'):
    for fc in fcurves_of(idb):
        for k in fc.keyframe_points: k.interpolation = mode

def mat(name, col, rough=0.5, metal=0.0, emit=None, emit_s=0.0, alpha=None, trans=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit is not None:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = emit_s
    if trans: b.inputs['Transmission Weight'].default_value = trans
    if alpha is not None: b.inputs['Alpha'].default_value = alpha
    return m

def prim(kind, name, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), **kw):
    if kind == 'cube': bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    elif kind == 'cyl': bpy.ops.mesh.primitive_cylinder_add(radius=kw.get('r', .5), depth=kw.get('d', 1), vertices=kw.get('v', 24), location=loc, rotation=rot)
    elif kind == 'sph': bpy.ops.mesh.primitive_uv_sphere_add(radius=kw.get('r', .5), segments=24, ring_count=16, location=loc, rotation=rot)
    elif kind == 'torus': bpy.ops.mesh.primitive_torus_add(major_radius=kw.get('R', .3), minor_radius=kw.get('r', .05), major_segments=28, minor_segments=10, location=loc, rotation=rot)
    elif kind == 'plane': bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    if m: o.data.materials.append(m)
    return o

def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    e.location = loc
    if parent: e.parent = parent
    return e

def key_loc(o, t, pos, interp=None):
    o.location = pos; o.keyframe_insert('location', frame=F(t))

def unwrap(prev, new):
    while new - prev > 180: new -= 360
    while new - prev < -180: new += 360
    return new

sc = bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = TOTAL - 1

# ------------------------------------------------------------------ render settings
sc.render.engine = 'CYCLES'
cy = sc.cycles
cy.device = 'CPU'
cy.samples = 24 if DRAFT else 64
cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.03
cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 8; cy.diffuse_bounces = 5; cy.glossy_bounces = 3; cy.transmission_bounces = 4; cy.volume_bounces = 0
cy.sample_clamp_indirect = 4.0; cy.sample_clamp_direct = 0.0
cy.caustics_reflective = False; cy.caustics_refractive = False
cy.volume_step_rate = 2.0; cy.volume_max_steps = 64
cy.use_light_tree = True
sc.render.resolution_x = 540 if DRAFT else 1080
sc.render.resolution_y = 960 if DRAFT else 1920
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'
sc.render.film_transparent = False
try:
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Punchy'
except Exception as e:
    print("look warn", e)
sc.view_settings.exposure = 0.0

# ------------------------------------------------------------------ dunia malam
w = bpy.data.worlds.new("Malam"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.010, 0.017, 0.040, 1); bg.inputs['Strength'].default_value = 0.9

# ------------------------------------------------------------------ latar desa
def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]

latar = import_glb(A("assets", "latar_desa_mawar.glb"))
LATAR_NAMES = {o.name for o in latar}
CEN = Vector((-10.5, -82.0, 0.0))
KEEP = {'Tanah_Dasar', 'Gunung_Latar', 'Air_Irigasi', 'Pematang', 'Sawah_Petak', 'Kabel_Listrik'}
removed = 0
for o in list(bpy.data.objects):
    if o.type != 'MESH' or o.name in KEEP or o.name not in LATAR_NAMES: continue
    ws = [o.matrix_world @ Vector(c) for c in o.bound_box]
    c = sum(ws, Vector()) / 8
    if (Vector((c.x, c.y, 0)) - CEN).length > 70:      # buang yang jauh dari warung (render lebih ringan)
        bpy.data.objects.remove(o, do_unlink=True); removed += 1
latar = [o for o in bpy.data.objects if o.name in LATAR_NAMES]
print("latar: dibuang", removed, "objek jauh")

# material basah/glossy untuk tanah & halaman -> kesan selepas hujan
for mn, r in (('tanah', 0.32), ('asphalt', 0.28), ('rumput', 0.55), ('concrete', 0.4), ('wood_plank', 0.55), ('porch_tile', 0.3)):
    m = bpy.data.materials.get(mn)
    if m and m.use_nodes:
        b = m.node_tree.nodes.get('Principled BSDF')
        if b: b.inputs['Roughness'].default_value = r

# lampu bawaan latar
LIGHTS = {o.name: o for o in latar if o.type == 'LIGHT'}
def tune(name, energy, col=None, radius=None):
    o = LIGHTS.get(name)
    if not o: return None
    o.data.energy = energy
    if col: o.data.color = col
    if radius is not None: o.data.shadow_soft_size = radius
    return o
L_in = tune('cahaya_dalam', 380, (1.0, 0.52, 0.2), 0.25)
L_t0 = tune('cahaya_teplok0', 260, (1.0, 0.56, 0.22), 0.12)
L_t1 = tune('cahaya_teplok1', 260, (1.0, 0.56, 0.22), 0.12)
L_g1 = tune('cahaya_ghaib', 0, None, 0.3)       # biru-hijau hantu: dinyalakan lewat keyframe
L_g2 = tune('cahaya_ghaib2', 0, None, 0.3)

def light(name, kind, loc, energy, col=(1, 1, 1), size=0.2, rot=None, parent=None, target=None, spot=None):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = col
    if kind == 'POINT': d.shadow_soft_size = size
    elif kind == 'AREA': d.size = size
    elif kind == 'SPOT':
        d.shadow_soft_size = size; d.spot_size = rad(spot or 60); d.spot_blend = 0.5
    elif kind == 'SUN': d.angle = rad(2.5)
    o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc
    if rot: o.rotation_euler = tuple(rad(x) for x in rot)
    if parent: o.parent = parent
    if target:
        c = o.constraints.new('TRACK_TO'); c.target = target; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    return o

def flicker(o, base, amount=0.12, scale=5.0):
    o.data.energy = base; o.data.keyframe_insert('energy', frame=0); o.data.keyframe_insert('energy', frame=TOTAL)
    add_noise(o.data, 'energy', strength=base * amount, scale=scale, depth=2)

MOON = light('Bulan', 'SUN', (0, 0, 30), 0.55, (0.52, 0.64, 1.0), rot=(58, 0, 215))
# "bounce light" buatan: kartu pantul hangat dari lantai kayu & meja, kartu biru dari jalan
BOUNCE1 = light('Pantul_Hangat', 'AREA', (-8.2, -82.0, 0.75), 90, (1.0, 0.45, 0.16), size=2.2, rot=(0, 0, 0))   # dari lantai ke atas
BOUNCE2 = light('Pantul_Meja', 'AREA', (-8.9, -82.0, 1.30), 38, (1.0, 0.55, 0.22), size=1.0, rot=(180, 0, 0))   # dari bawah meja
RIM = light('Rim_Biru', 'SPOT', (-3.5, -88.0, 3.2), 520, (0.35, 0.55, 1.0), size=0.3, spot=55)
RIM_T = empty('Rim_T', (-8.5, -82.2, 1.8)); c = RIM.constraints.new('TRACK_TO'); c.target = RIM_T; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
WALL_SPOT_T = empty('WallSpot_T', (-10.8, -84.9, 2.3))
WALL_SPOT = light('Spot_Dinding', 'SPOT', (-10.6, -82.8, 3.0), 0, (1.0, 0.62, 0.3), size=0.1, spot=48, target=WALL_SPOT_T)
for lo, base, amt, scl in ((L_in, 380, .10, 6), (L_t0, 260, .16, 4), (L_t1, 260, .16, 5)):
    if lo: flicker(lo, base, amt, scl)
if L_g1: L_g1.data.keyframe_insert('energy', frame=0)
if L_g2: L_g2.data.keyframe_insert('energy', frame=0)
flicker(BOUNCE1, 90, .08, 7)

# kabut tipis (cahaya lampu jadi terbaca) di sekitar warung
vol = prim('cube', 'Kabut', None, loc=(-8, -82, 3.6), scale=(34, 30, 7.2))
vm = bpy.data.materials.new('KabutMat'); vm.use_nodes = True
nt = vm.node_tree; nt.nodes.clear()
pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Density'].default_value = 0.018; pv.inputs['Anisotropy'].default_value = 0.42
pv.inputs['Color'].default_value = (0.75, 0.8, 0.95, 1)
mo = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs['Volume'], mo.inputs['Volume'])
vol.data.materials.append(vm); vol.display_type = 'WIRE'
vol.visible_shadow = False

# bohlam / lentera yang bisa dipadamkan (emisi dikeyframe)
BULBS = []
for o in latar:
    if o.type == 'MESH' and (o.name.startswith('lampu_kaca') or o.name.startswith('lampu_tudung') or o.name.startswith('lampu_alas')):
        for i, s in enumerate(o.material_slots):
            if s.material:
                m2 = s.material.copy(); s.material = m2; BULBS.append(m2)
print("bohlam material:", len(BULBS))

# ------------------------------------------------------------------ props
M = {
  'enamel': mat('enamel', (0.88, 0.86, 0.80), 0.28), 'kopi': mat('kopi', (0.012, 0.007, 0.004), 0.08),
  'coklat': mat('coklat', (0.20, 0.085, 0.04), 0.12), 'kaca': mat('kaca', (0.9, 0.95, 1.0), 0.03, trans=1.0),
  'kayu': mat('kayu_prop', (0.28, 0.16, 0.08), 0.55), 'logam': mat('logam', (0.55, 0.55, 0.58), 0.3, 0.9),
  'karet': mat('karet', (0.02, 0.02, 0.02), 0.8), 'merah': mat('cat_merah', (0.42, 0.035, 0.03), 0.3, 0.2),
  'hitam': mat('plastik_hitam', (0.02, 0.02, 0.025), 0.45), 'lampu_motor': mat('lampu_motor', (1, 1, 1), 0.1, emit=(1.0, 0.92, 0.7), emit_s=40),
  'lampu_blk': mat('lampu_belakang', (0.5, 0, 0), 0.2, emit=(1.0, 0.05, 0.03), emit_s=6),
  'helm': mat('helm', (0.04, 0.05, 0.07), 0.2, 0.3), 'visor': mat('visor', (0.02, 0.025, 0.03), 0.02, 0.6),
  'dinding': mat('dinding_rumah', (0.62, 0.55, 0.42), 0.8), 'lantai_rumah': mat('lantai_rumah', (0.33, 0.30, 0.26), 0.45),
  'kain': mat('kain', (0.42, 0.22, 0.2), 0.9),
}
def tex_mat(name, png, emit=0.18, rough=0.7):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(A("assets", "gen", png)); t.image.pack()
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); nt.links.new(t.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = emit; b.inputs['Roughness'].default_value = rough
    return m

def make_cup(name, loc):
    g = empty(name, loc)
    parts = [prim('cyl', name + '_b', M['enamel'], (0, 0, 0.045), r=0.043, d=0.09),
             prim('cyl', name + '_k', M['kopi'], (0, 0, 0.082), r=0.039, d=0.012),
             prim('torus', name + '_h', M['enamel'], (0.052, 0, 0.05), (math.pi / 2, 0, 0), R=0.022, r=0.007),
             prim('cyl', name + '_p', M['enamel'], (0, 0, 0.004), r=0.07, d=0.008)]
    for p in parts: p.parent = g
    return g

def make_glass(name, loc):
    g = empty(name, loc)
    parts = [prim('cyl', name + '_b', M['kaca'], (0, 0, 0.06), r=0.036, d=0.12),
             prim('cyl', name + '_s', M['coklat'], (0, 0, 0.045), r=0.032, d=0.09)]
    for p in parts: p.parent = g
    return g

def make_spoon(name, loc):
    g = empty(name, loc)
    p = prim('cyl', name + '_g', M['logam'], (0, 0, 0), r=0.004, d=0.16); p.parent = g
    return g

def make_stool(name, loc, yaw=0):
    g = empty(name, loc); g.rotation_euler = (0, 0, rad(yaw))
    p = [prim('cyl', name + '_d', M['kayu'], (0, 0, 0.46), r=0.19, d=0.045)]
    for i in range(3):
        a = i * 2.094 + 0.5; p.append(prim('cyl', f'{name}_k{i}', M['kayu'], (0.13 * math.cos(a), 0.13 * math.sin(a), 0.22), r=0.022, d=0.44))
    for q in p: q.parent = g
    return g

def make_motor(name, loc):
    g = empty(name, loc)     # depan = -Y lokal; dibuat pendek menyesuaikan proporsi aktor chibi
    parts = []
    hubs = []
    for y, sfx in ((-0.52, 'd'), (0.52, 'b')):
        parts.append(prim('cyl', f'{name}_ban_{sfx}', M['karet'], (0, y, 0.26), (0, math.pi / 2, 0), r=0.26, d=0.09))
        parts.append(prim('cyl', f'{name}_velg_{sfx}', M['logam'], (0, y, 0.26), (0, math.pi / 2, 0), r=0.15, d=0.10))
        hub = empty(f'{name}_poros_{sfx}', (0, y, 0.26), g); hubs.append(hub)
        for k, ang in enumerate((0, 90)):
            sp = prim('cube', f'{name}_jari_{sfx}{k}', M['hitam'], (0, 0, 0), (rad(ang), 0, 0), scale=(0.112, 0.27, 0.028)); sp.parent = hub
        tutup = prim('cyl', f'{name}_as_{sfx}', M['logam'], (0, 0, 0), (0, math.pi / 2, 0), r=0.035, d=0.13); tutup.parent = hub
    parts += [prim('cube', name + '_rangka', M['merah'], (0, 0.0, 0.40), scale=(0.18, 0.85, 0.20)),
              prim('cube', name + '_dok', M['hitam'], (0, 0.08, 0.58), scale=(0.26, 0.52, 0.09)),
              prim('cube', name + '_tameng', M['merah'], (0, -0.34, 0.56), (rad(-18), 0, 0), scale=(0.32, 0.10, 0.55)),
              prim('cyl', name + '_stang', M['logam'], (0, -0.32, 0.88), (0, math.pi / 2, 0), r=0.014, d=0.58),
              prim('sph', name + '_lampu', M['lampu_motor'], (0, -0.42, 0.80), scale=(0.09, 0.07, 0.09), r=1.0),
              prim('cube', name + '_blk', M['lampu_blk'], (0, 0.80, 0.70), scale=(0.12, 0.03, 0.05)),
              prim('cyl', name + '_fork', M['logam'], (0, -0.50, 0.50), (rad(18), 0, 0), r=0.02, d=0.60),
              prim('cube', name + '_knalpot', M['logam'], (0.15, 0.40, 0.26), scale=(0.09, 0.7, 0.09)),
              prim('cube', name + '_spakbor', M['merah'], (0, -0.56, 0.54), scale=(0.16, 0.34, 0.03))]
    for p_ in parts: p_.parent = g
    return g, hubs

def make_helmet(name, loc):
    g = empty(name, loc)
    a = prim('sph', name + '_a', M['helm'], (0, 0, 0), scale=(0.17, 0.2, 0.16), r=1.0)
    b = prim('cube', name + '_v', M['visor'], (0, -0.14, -0.005), scale=(0.2, 0.09, 0.075))
    a.parent = g; b.parent = g
    return g

cupA = make_cup('CupA', (-8.85, -82.6, 1.58))
glassB = make_glass('GlassB', (-8.85, -81.95, 1.58))
spoon = make_spoon('Spoon', (-9.4, -82.2, 1.2))
stool = make_stool('Stool', (-7.95, -82.6, 0.33))
motor, wheels = make_motor('Motor', (30, -82.0, 0.33)); motor.rotation_euler = (0, 0, rad(-90))
helmet = make_helmet('Helm', (30, -82, 1.9))
# lampu depan motor sebagai spot
mhl = light('Motor_Lampu', 'SPOT', (0, -0.5, 0.80), 650, (1.0, 0.92, 0.72), size=0.05, spot=42, parent=motor, rot=(90, 0, 0))
mhl.rotation_euler = (rad(90), 0, 0)
photo = prim('plane', 'FotoLama', tex_mat('foto', 'foto_lama.png', 0.16), (-11.16, -84.88, 2.28), (math.pi / 2, 0, 0), (0.42, 0.33, 1)); 
koran = prim('plane', 'Koran', tex_mat('koran', 'koran.png', 0.14), (-10.42, -84.88, 2.28), (math.pi / 2, 0, 0), (0.40, 0.53, 1))
photo.scale = (0.42, 0.34, 1); photo.rotation_euler = (math.pi / 2, 0, math.pi)
koran.rotation_euler = (math.pi / 2, 0, math.pi)
for p in (photo, koran): p.rotation_euler = (math.pi / 2, 0, math.pi)
mhl.rotation_euler = (rad(-90), 0, 0)

# ------------------------------------------------------------------ aktor
BASE_BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shoulder.L', 'shoulder.R', 'upper_arm.L', 'upper_arm.R',
              'forearm.L', 'forearm.R', 'thigh.L', 'thigh.R', 'shin.L', 'shin.R', 'foot.L', 'foot.R']
ARM_REST = {'upper_arm.L': (0, 0, 0), 'upper_arm.R': (0, 0, 0)}

def pop(obj, t, on, val=1.0):
    """muncul/hilang seketika (skala 1 <-> 0.0001, interpolasi CONSTANT)."""
    f = F(t); v = val if on else 0.0001; pv = 0.0001 if on else val
    obj.scale = (pv, pv, pv); obj.keyframe_insert('scale', frame=f - 1)
    obj.scale = (v, v, v); obj.keyframe_insert('scale', frame=f)
    for fc in fcurves_of(obj):
        if fc.data_path == 'scale':
            for k in fc.keyframe_points: k.interpolation = 'CONSTANT'

class Actor:
    def __init__(s, key, glb, pos, yaw):
        objs = import_glb(A("assets", glb))
        s.key = key
        s.arm = [o for o in objs if o.type == 'ARMATURE'][0]; s.arm.name = key
        s.meshes = [o for o in objs if o.type == 'MESH']
        for o in objs:
            if o is not s.arm and o.type == 'MESH': o.name = key + '_' + o.name
        s.arm.location = pos; s.yaw = yaw; s.arm.rotation_euler = (0, 0, rad(yaw)); s.pos = Vector(pos)
        s.arm.rotation_mode = 'XYZ'
        for pb in s.arm.pose.bones: pb.rotation_mode = 'XYZ'
        s.state = {b: (0.0, 0.0, 0.0) for b in BASE_BONES}
        s.mouth = 1.0; s.eyes = 1.0; s.brow = 0.0
        s.ik = {}
        s.pose(0)
        s.face(0, 1.0, 1.0, 0.0)
        s.move(0, pos, yaw)
        s._make_ik()
    # ---------------- pose
    def pose(s, t, d=None):
        """d diberikan -> hanya tulang di d yang dikunci; d None -> semua tulang (inisialisasi)."""
        items = d.items() if d else s.state.items()
        for b, v in items:
            s.state[b] = tuple(v)
            pb = s.arm.pose.bones[b]; pb.rotation_euler = (rad(v[0]), rad(v[1]), rad(v[2]))
            pb.keyframe_insert('rotation_euler', frame=F(t))
    def move(s, t, pos=None, yaw=None):
        if pos is not None: s.pos = Vector(pos); s.arm.location = pos
        if yaw is not None: s.yaw = unwrap(s.yaw, yaw); s.arm.rotation_euler = (0, 0, rad(s.yaw))
        s.arm.keyframe_insert('location', frame=F(t)); s.arm.keyframe_insert('rotation_euler', frame=F(t))
    def show(s, t, on, val=1.0):
        pop(s.arm, t, on, val)
    # ---------------- wajah
    def face(s, t, mouth=None, eyes=None, brow=None):
        P = s.arm.pose.bones
        if mouth is not None:
            P['mouth'].scale = (1 + 0.12 * (mouth - 1), 1, mouth); P['mouth'].keyframe_insert('scale', frame=F(t))
        if eyes is not None:
            for n in ('eye.L', 'eye.R'):
                P[n].scale = (1, 1, eyes); P[n].keyframe_insert('scale', frame=F(t))
        if brow is not None:
            for n in ('brow.L', 'brow.R'):
                P[n].location = (0, 0, 0.022 * brow); P[n].keyframe_insert('location', frame=F(t))
    def blinks(s, t0, t1):
        t = t0 + random.uniform(1.0, 3.0)
        while t < t1 - 0.5:
            s.face(t - 0.04, eyes=1.0); s.face(t, eyes=0.12); s.face(t + 0.1, eyes=1.0)
            t += random.uniform(2.4, 5.2)
    def speak(s, t0, t1, gain=1.0):
        f0, f1 = F(t0), F(t1)
        seg = ENV[f0:f1 + 1]
        if len(seg) < 3: return
        lo = sorted(seg)[int(len(seg) * 0.10)]; hi = sorted(seg)[int(len(seg) * 0.90)]
        def mouth(f, o):
            P = s.arm.pose.bones['mouth']
            P.scale = (1 - 0.22 * o, 1, 1 + 3.0 * o * gain); P.keyframe_insert('scale', frame=f)
        mouth(f0 - 2, 0.0)
        cur, k = 0.0, 0
        for f in range(f0, f1, 2):
            v = sum(seg[f - f0:f - f0 + 2]) / len(seg[f - f0:f - f0 + 2])
            tgt = max(0.0, min(1.0, (v - lo) / max(hi - lo, 6)))
            cur += (tgt - cur) * (0.85 if tgt > cur else 0.6)
            k += 1
            mouth(f, cur * (1.0 if k % 3 else 0.45))     # variasi suku kata, tidak menganga terus
        mouth(f1 + 2, 0.0)
    # ---------------- IK tangan
    def _make_ik(s):
        for side, sx in (('L', 1), ('R', -1)):
            tgt = empty(f'{s.key}_ik_{side}', (0, 0, 0))
            pole = empty(f'{s.key}_pole_{side}', (0.55 * sx, 0.55, 1.0), parent=s.arm)
            pb = s.arm.pose.bones['forearm.' + side]
            c = pb.constraints.new('IK'); c.target = tgt; c.pole_target = pole; c.pole_angle = rad(IKPOLE[side])
            c.chain_count = 2; c.influence = 0.0; c.use_stretch = False
            s.ik[side] = (tgt, c)
            tgt.location = s.pos + Vector((0.2 * sx, 0, 0.9)); tgt.keyframe_insert('location', frame=0)
            c.keyframe_insert('influence', frame=0)
    def reach(s, side, pts, prop=None, poff=(0, 0, 0)):
        """pts: [(t,(x,y,z),ik)] posisi pergelangan tangan di dunia; prop ikut tangan."""
        tgt, c = s.ik[side]
        for t, p, ik in pts:
            tgt.location = p; tgt.keyframe_insert('location', frame=F(t))
            c.influence = ik; c.keyframe_insert('influence', frame=F(t))
            if prop is not None:
                prop.location = (p[0] + poff[0], p[1] + poff[1], p[2] + poff[2]); prop.keyframe_insert('location', frame=F(t))
    def release(s, side, t):
        tgt, c = s.ik[side]; c.influence = 0.0; c.keyframe_insert('influence', frame=F(t))
    # ---------------- jalan / lari
    def walk(s, t0, pts, speed=1.2, run=False, end_yaw=None):
        """pts: [(x,y)] dari posisi sekarang; kembalikan waktu selesai."""
        cur = Vector(s.pos); t = t0
        amp = 52 if run else 26 * min(speed / 1.2, 1.3); per = 0.5 if run else 1.0 / max(speed / 1.2, 0.6)
        v = 4.4 if run else speed
        s.move(t, cur, s.yaw)
        s.pose(t, {'thigh.L': (0, 0, 0), 'thigh.R': (0, 0, 0), 'shin.L': (0, 0, 0), 'shin.R': (0, 0, 0), 'upper_arm.L': (0, 0, 0), 'upper_arm.R': (0, 0, 0), 'forearm.L': (0, 0, 0), 'forearm.R': (0, 0, 0)})
        sign = 1
        for (x, y) in pts:
            nxt = Vector((x, y, cur.z)); d = nxt - cur; L = d.length
            if L < 1e-4: continue
            yaw = math.degrees(math.atan2(d.x, -d.y))
            if abs(unwrap(s.yaw, yaw) - s.yaw) > 2:      # putar badan dulu
                s.move(t + 0.38, cur, yaw); t += 0.38
            dur = L / v; tt = t
            while tt < t + dur - per / 4:
                sign = -sign
                s.pose(tt, {'thigh.L': (amp * sign, 0, 0), 'thigh.R': (-amp * sign, 0, 0),
                            'shin.L': (-(amp * 1.3 if sign < 0 else 4), 0, 0), 'shin.R': (-(amp * 1.3 if sign > 0 else 4), 0, 0),
                            'upper_arm.L': (-amp * 0.9 * sign, 0, 0), 'upper_arm.R': (amp * 0.9 * sign, 0, 0),
                            'forearm.L': (-(18 if not run else 60), 0, 0), 'forearm.R': (-(18 if not run else 60), 0, 0),
                            'spine': ((16 if run else 3), -amp * 0.12 * sign, 0), 'chest': (0, amp * 0.14 * sign, 0)})
                tt += per / 2
            t += dur; cur = nxt
            s.move(t, cur, yaw)
        s.pose(t + 0.35, {'thigh.L': (0, 0, 0), 'thigh.R': (0, 0, 0), 'shin.L': (0, 0, 0), 'shin.R': (0, 0, 0),
                          'upper_arm.L': (0, 0, 0), 'upper_arm.R': (0, 0, 0), 'forearm.L': (0, 0, 0), 'forearm.R': (0, 0, 0),
                          'spine': (0, 0, 0), 'chest': (0, 0, 0)})
        if end_yaw is not None: s.move(t + 0.5, cur, end_yaw)
        return t

IKPOLE = {'L': -90, 'R': 90}
dimas = Actor('Dimas', 'dimas.glb', (46, -82.0, 0.21), -90)
busari = Actor('BuSari', 'bu_sari.glb', (-9.2, -82.45, 0.53), 90)
ibu = Actor('Ibu', 'ibu.glb', (0.9, -0.8, 200.0), -90)
hantu = Actor('Hantu', 'bu_sari_hantu.glb', (-7.8, -83.05, 1.2), 0)
for a_ in (ibu, hantu): a_.show(0, False)

# ------------------------------------------------------------------ rumah Ibu (z=200)
Z0 = 200.0
hs = []
hs.append(prim('cube', 'R_lantai', M['lantai_rumah'], (0, 0, Z0 - 0.05), scale=(9, 7, 0.1)))
hs.append(prim('cube', 'R_dinding_blk', M['dinding'], (0, 2.55, Z0 + 1.6), scale=(9, 0.1, 3.2)))
hs.append(prim('cube', 'R_dinding_kiri', M['dinding'], (-4.0, -0.5, Z0 + 1.6), scale=(0.1, 7, 3.2)))
hs.append(prim('cube', 'R_dinding_kanan', M['dinding'], (4.0, -0.5, Z0 + 1.6), scale=(0.1, 7, 3.2)))
hs.append(prim('cube', 'R_plafon', M['dinding'], (0, -0.5, Z0 + 3.2), scale=(9, 7, 0.1)))
TX, TY = 0.35, -0.8
hs.append(prim('cube', 'R_meja', M['kayu'], (TX, TY, Z0 + 0.73), scale=(1.1, 0.7, 0.04)))
for dx, dy in ((-.5, -.3), (.5, -.3), (-.5, .3), (.5, .3)):
    hs.append(prim('cube', 'R_meja_kaki', M['kayu'], (TX + dx, TY + dy, Z0 + 0.36), scale=(0.05, 0.05, 0.72)))
win = prim('plane', 'R_jendela', mat('jendela', (0.4, 0.55, 0.9), 0.5, emit=(0.45, 0.62, 1.0), emit_s=2.2), (0, 2.48, Z0 + 1.5), (math.pi / 2, 0, math.pi), (1.5, 1.3, 1))
bulbR = prim('sph', 'R_bohlam', mat('bohlam_rumah', (1, 1, 1), 0.2, emit=(1.0, 0.78, 0.45), emit_s=30), (TX, TY, Z0 + 2.3), scale=(0.07, 0.07, 0.09), r=1.0)
cord = prim('cyl', 'R_kabel', M['hitam'], (TX, TY, Z0 + 2.75), r=0.004, d=0.9)
LR = light('Rumah_Bohlam', 'POINT', (TX, TY, Z0 + 2.28), 210, (1.0, 0.68, 0.34), size=0.1)
flicker(LR, 210, 0.05, 9)
LW = light('Rumah_Jendela', 'AREA', (0, 2.3, Z0 + 1.5), 140, (0.42, 0.58, 1.0), size=1.4, rot=(-90, 0, 0))
LF = light('Rumah_Isi', 'AREA', (0.3, -3.0, Z0 + 1.9), 22, (1.0, 0.7, 0.45), size=2.0, rot=(75, 0, 0))   # pantulan lembut ke wajah
struk = empty('Struk', (0, 0, Z0 + 5))
_kertas = prim('plane', 'StrukKertas', tex_mat('struk', 'struk.png', 0.25), (0, 0, 0), scale=(0.17, 0.364, 1)); _kertas.parent = struk

# ------------------------------------------------------------------ KOREOGRAFI
def vanish(obj, t, on=False):
    pop(obj, t, on)
def lerp(a, b, u): return tuple(a[i] + (b[i] - a[i]) * u for i in range(3))

for o_ in (cupA, glassB, spoon): vanish(o_, 0, True)
vanish(glassB, 0.01, False); vanish(spoon, 0.01, False)
vanish(struk, 0, False); vanish(stool, 0, True)

SEAT = {'thigh.L': (82, 0, 0), 'thigh.R': (82, 0, 0), 'shin.L': (-84, 0, 0), 'shin.R': (-84, 0, 0), 'spine': (18, 0, 0), 'chest': (10, 0, 0), 'head': (-14, 0, 0)}

# ---------- S1  0-3 : cangkir kopi (BS tangan kanan masuk dari tepi)
bs = busari; dm = dimas
bs.pose(0, {'upper_arm.R': (0, 0, 0), 'forearm.R': (0, 0, 0), 'head': (4, 0, 0), 'neck': (0, 0, 0), 'spine': (2, 0, 0)})
CUPA = (-8.85, -82.6, 1.58)
bs.reach('R', [(0.0, (-9.1, -82.85, 1.45), 1.0), (0.55, (-8.95, -82.75, 1.62), 1.0), (1.25, (CUPA[0], CUPA[1], CUPA[2] + 0.06), 1.0),
               (1.45, (CUPA[0], CUPA[1], CUPA[2] + 0.06), 1.0), (2.4, (-9.0, -82.8, 1.5), 1.0), (3.0, (-9.1, -82.7, 1.35), 1.0)], prop=None)
cupA.location = (-9.0, -82.8, 1.64); cupA.keyframe_insert('location', frame=0)
cupA.location = (-8.95, -82.72, 1.64); cupA.keyframe_insert('location', frame=F(0.55))
cupA.location = CUPA; cupA.keyframe_insert('location', frame=F(1.25))
cupA.keyframe_insert('location', frame=F(2.9))
vanish(cupA, 3.0, False)
bs.release('R', 4.0)

# ---------- S2  3-27 : motor & Dimas
MK = [(0, 46), (3, 40), (9, 20), (15, 4.5), (19, -3.0), (21.4, -5.5)]
wheel_r = 0.26
cum = 0.0
for i, (t, x) in enumerate(MK):
    key_loc(motor, t, (x, -82.0, 0.33))
    motor.rotation_euler = (0, 0, rad(-90)); motor.keyframe_insert('rotation_euler', frame=F(t))
    # Dimas duduk di motor, kedua tangan di stang
    dm.move(t, (x, -82.0, 0.21), -90)
    dm.pose(t, SEAT)
    hxs = x - 0.30
    dm.reach('L', [(t, (hxs, -82.0 - 0.25, 1.18), 1.0)]); dm.reach('R', [(t, (hxs, -82.0 + 0.25, 1.18), 1.0)])
    key_loc(helmet, t, (x + 0.02, -82.0, 1.0 + 0.77 + 0.0))
helmet.location = (46.02, -82.0, 1.78)
# putaran ban dihitung per frame dari posisi motor -> gulir ke depan, tidak selip
_fx = [fc for fc in fcurves_of(motor) if fc.data_path == 'location' and fc.array_index == 0][0]
for f in range(0, F(21.4) + 1):
    for w_ in wheels:
        w_.rotation_euler = ((46.0 - _fx.evaluate(f)) / wheel_r, 0, 0); w_.keyframe_insert('rotation_euler', frame=f)
# helm dilepas 22.2-24.0 (kedua tangan ke kepala, helm turun ke tangan kiri)
hp = lambda dx, dy, z: (-5.5 + dx, -82.0 + dy, z)
dm.reach('L', [(21.4, hp(-0.30, -0.25, 1.18), 1.0), (22.6, hp(-0.04, -0.17, 1.55), 1.0), (23.3, hp(-0.04, -0.17, 1.55), 1.0), (24.2, hp(-0.15, -0.28, 1.0), 1.0)])
dm.reach('R', [(21.4, hp(-0.30, 0.25, 1.18), 1.0), (22.6, hp(-0.04, 0.17, 1.55), 1.0), (23.3, hp(-0.04, 0.17, 1.55), 1.0), (24.0, hp(-0.15, 0.25, 1.2), 1.0), (24.6, hp(-0.10, 0.20, 1.0), 0.0)])
helmet.location = (-5.48, -82.0, 1.78); helmet.keyframe_insert('location', frame=F(21.4))
helmet.location = (-5.48, -82.0, 1.78); helmet.keyframe_insert('location', frame=F(23.1))
helmet.location = (-5.65, -82.28, 1.12); helmet.keyframe_insert('location', frame=F(24.2))
helmet.location = (-5.65, -82.28, 1.14); helmet.keyframe_insert('location', frame=F(25.2))
helmet.location = (-5.52, -81.9, 1.14); helmet.keyframe_insert('location', frame=F(25.9))   # ditaruh di jok
helmet.location = (-5.52, -82.0, 1.12); helmet.keyframe_insert('location', frame=F(26.1))
dm.reach('L', [(24.2, hp(-0.15, -0.28, 1.0), 1.0), (24.7, hp(-0.15, -0.28, 0.9), 0.0)])
dm.face(22.0, brow=0.0)
# turun dari motor (24.2-24.9), lalu jalan ke meja
dm.pose(24.0, {'thigh.L': (82, 0, 0), 'thigh.R': (82, 0, 0), 'shin.L': (-84, 0, 0), 'shin.R': (-84, 0, 0), 'spine': (18, 0, 0), 'chest': (10, 0, 0), 'head': (-14, 0, 0)})
dm.move(24.0, (-5.5, -82.0, 0.21), -90)
dm.pose(24.6, {'thigh.L': (0, 0, 0), 'thigh.R': (0, 0, 0), 'shin.L': (0, 0, 0), 'shin.R': (0, 0, 0), 'spine': (0, 0, 0), 'chest': (0, 0, 0), 'head': (6, 0, 0)})
dm.move(24.6, (-5.5, -83.1, 0.33), -90)
dm.pose(24.8, {'head': (0, 40, 0), 'neck': (0, 15, 0)})           # menoleh ke warung
t_end = dm.walk(24.9, [(-6.4, -84.35), (-7.95, -84.35), (-7.95, -82.0)], speed=1.5, end_yaw=-90)
print("Dimas tiba di meja pada", round(t_end, 2))
dm.pose(t_end + 0.4, {'head': (4, 0, 0), 'neck': (0, 0, 0)})

# ---------- Bu Sari: kembali ke posisi tengah, diam menghadap +X, kepala menunduk
bs.release('R', 3.2)
bs.pose(2.9, {'head': (4, 0, 0), 'neck': (0, 0, 0), 'spine': (2, 0, 0)}); bs.pose(4.5, {'head': (7, 0, 0), 'neck': (3, 0, 0), 'spine': (2, 0, 0)})
bs.move(3.0, (-9.2, -82.45, 0.53), 90)
bs.move(8.0, (-9.2, -82.2, 0.53), 90)
bs.pose(8.0, {'head': (7, 0, 0), 'neck': (3, 0, 0), 'spine': (2, 0, 0)}); bs.pose(48.0, {'head': (7, 0, 0), 'neck': (3, 0, 0)}); bs.pose(49.2, {'head': (4, 0, 0), 'neck': (0, 0, 0)}); bs.pose(53.6, {'head': (4, 0, 0), 'neck': (0, 0, 0)}); bs.pose(55.0, {'head': (9, 0, 0), 'neck': (3, 0, 0)})

# ---------- S4 50-55 : mengaduk gelas (tangan BS), tanpa wajah
glassB.location = (-8.88, -82.2, 1.58); glassB.keyframe_insert('location', frame=F(49.9)); vanish(glassB, 49.9, True)
spoon.location = (-8.88, -82.2, 1.75); spoon.keyframe_insert('location', frame=F(49.9)); vanish(spoon, 49.9, True)
bs.reach('L', [(49.2, (-9.05, -82.0, 1.4), 1.0), (49.9, (-8.95, -82.05, 1.66), 1.0), (50.6, (-8.95, -82.05, 1.66), 1.0), (53.0, (-8.95, -82.05, 1.66), 1.0), (54.0, (-9.1, -82.0, 1.4), 1.0), (55.0, (-9.1, -82.0, 1.2), 0.0)])
sp_pts = [(50.0, (-8.88, -82.15, 1.72)), (50.6, (-8.88, -82.2, 1.68))]
for k in range(8):
    a_ = k * 1.1; sp_pts.append((50.7 + 0.2 * k, (-8.88 + 0.022 * math.cos(a_), -82.2 + 0.022 * math.sin(a_), 1.68)))
sp_pts += [(52.6, (-8.88, -82.2, 1.70)), (52.95, (-8.866, -82.2, 1.69)), (53.2, (-8.88, -82.2, 1.80)), (53.5, (-8.9, -82.2, 1.9))]
bs.reach('R', [(t_, (p_[0] + 0.0, p_[1], p_[2] - 0.02), 1.0) for t_, p_ in [(49.3, (-9.1, -82.45, 1.4))] + sp_pts] + [(54.4, (-9.1, -82.4, 1.4), 1.0), (55.0, (-9.1, -82.4, 1.2), 0.0)])
for t_, p_ in sp_pts: spoon.location = p_; spoon.keyframe_insert('location', frame=F(t_))
vanish(spoon, 53.6, False); vanish(glassB, 53.6, False)

# ---------- S6 105-110 : dua minuman
vanish(cupA, 104.9, True)
bsx = -9.2
bs.move(103.0, (bsx, -82.2, 0.53), 90); bs.move(104.5, (bsx, -82.45, 0.53), 90)
bs.reach('R', [(104.6, (-9.1, -82.8, 1.35), 1.0), (105.3, (-9.0, -82.75, 1.55), 1.0), (106.4, (CUPA[0], CUPA[1], CUPA[2] + 0.06), 1.0), (106.7, (CUPA[0], CUPA[1], CUPA[2] + 0.06), 1.0),
               (107.5, (-9.05, -82.7, 1.45), 1.0), (108.6, (-9.1, -82.6, 1.3), 0.0)])
for t_, p_ in [(104.9, (-9.0, -82.8, 1.64)), (105.3, (-8.98, -82.77, 1.64)), (106.4, CUPA), (106.7, CUPA), (108.0, CUPA)]:
    cupA.location = p_; cupA.keyframe_insert('location', frame=F(t_))
bs.move(107.0, (bsx, -82.45, 0.53), 90); bs.move(108.1, (bsx, -82.4, 0.53), 90)
vanish(glassB, 108.0, True)
GL = (-8.85, -82.18, 1.58)
bs.reach('L', [(108.0, (-9.05, -82.15, 1.4), 1.0), (108.4, (-9.0, -82.16, 1.58), 1.0), (109.1, (GL[0], GL[1], GL[2] + 0.07), 1.0), (110.1, (GL[0], GL[1], GL[2] + 0.07), 1.0), (111.0, (-9.1, -82.1, 1.4), 1.0), (112.0, (-9.1, -82.1, 1.2), 0.0)])
for t_, p_ in [(108.0, (-9.0, -82.17, 1.62)), (108.4, (-8.96, -82.17, 1.64)), (109.1, GL), (110.1, GL)]:
    glassB.location = p_; glassB.keyframe_insert('location', frame=F(t_))
# kursi bergeser 127-129.6, gelas/cangkir bergetar
stool.location = (-7.95, -82.6, 0.33); stool.keyframe_insert('location', frame=F(126.9)); stool.rotation_euler = (0, 0, 0); stool.keyframe_insert('rotation_euler', frame=F(126.9))
stool.location = (-7.62, -82.9, 0.33); stool.keyframe_insert('location', frame=F(129.6)); stool.rotation_euler = (0, 0, rad(-14)); stool.keyframe_insert('rotation_euler', frame=F(129.6))
for k in range(14):
    t_ = 127.0 + k * 0.17; j = 0.006 * (1 if k % 2 else -1)
    cupA.location = (CUPA[0] + j, CUPA[1], CUPA[2]); cupA.keyframe_insert('location', frame=F(t_))
cupA.location = CUPA; cupA.keyframe_insert('location', frame=F(129.5))

# ---------- dialog: lipsync + anggukan kecil; ekspresi
for ln in TIM['dialogue']:
    a_ = {'dimas': dimas, 'busari': busari, 'ibu': ibu}[ln['key']]
    a_.speak(ln['start'], ln['end'])
    a_.pose(ln['start'] - 0.05, {'chest': (0, 0, 0)}); a_.pose(ln['start'] + 0.25, {'chest': (3.5, 0, 0)}); a_.pose(ln['end'], {'chest': (0, 0, 0)})
def angguk(a_, t0, t1):
    f0, f1 = F(t0), F(t1)
    fx = [fc for fc in fcurves_of(a_.arm) if fc.data_path == 'pose.bones["head"].rotation_euler' and fc.array_index == 0]
    if not fx: return
    f = f0 + 6
    while f < f1 - 8:
        pk = max(range(f, min(f + 14, f1 - 6)), key=lambda i: ENV[i])
        base = [fx[0].evaluate(pk + d) for d in (-5, 0, 6)]
        for d, v, add in zip((-5, 0, 6), base, (0, rad(3.2), 0)):
            fx[0].keyframe_points.insert(pk + d, v + add)
        f = pk + 16
ANGGUK = angguk
# Dimas: ekspresi & arah pandang
dm.face(55.7, brow=0.8); dm.face(59.0, brow=0.0)
dm.pose(58.9, {'spine': (0, 0, 0)}); dm.pose(59.4, {'spine': (-9, 0, 0)}); dm.pose(64.0, {'spine': (-9, 0, 0)}); dm.pose(66.0, {'spine': (0, 0, 0)})
dm.pose(66.0, {'head': (4, 0, 0), 'neck': (0, 0, 0)}); dm.pose(69.5, {'head': (2, 26, 0), 'neck': (0, 8, 0)}); dm.pose(73.0, {'head': (2, -18, 0), 'neck': (0, -6, 0)})
dm.pose(75.5, {'head': (6, 48, 0), 'neck': (0, 22, 0)}); dm.pose(84.0, {'head': (6, 48, 0), 'neck': (0, 22, 0)})
dm.pose(85.8, {'head': (2, 12, 0), 'neck': (0, 4, 0)}); dm.pose(88.0, {'head': (2, 12, 0), 'neck': (0, 4, 0)})
dm.pose(89.6, {'head': (8, 48, 0), 'neck': (0, 22, 0)}); dm.pose(99.5, {'head': (8, 48, 0), 'neck': (0, 22, 0)})
dm.pose(102.0, {'head': (4, 0, 0), 'neck': (0, 0, 0)})
dm.face(113.0, brow=0.7); dm.face(120.0, brow=1.0, eyes=1.1)
dm.pose(126.8, {'head': (4, 0, 0), 'neck': (0, 0, 0)}); dm.pose(128.2, {'head': (16, 52, 0), 'neck': (6, 20, 0)}); dm.pose(131.5, {'head': (16, 52, 0), 'neck': (6, 20, 0)})
dm.pose(132.5, {'head': (4, 0, 0), 'neck': (0, 0, 0)})
dm.face(139.0, brow=1.0, eyes=1.2)
bs.pose(103.0, {'head': (9, 0, 0), 'neck': (3, 0, 0)}); bs.pose(104.4, {'head': (4, 0, 0), 'neck': (0, 0, 0)}); bs.pose(110.5, {'head': (4, 0, 0), 'neck': (0, 0, 0)}); bs.pose(112.5, {'head': (10, 0, 0), 'neck': (3, 0, 0)}); bs.pose(120.0, {'head': (10, 0, 0)}); bs.pose(124.0, {'head': (14, 0, 0)}); bs.pose(134.0, {'head': (6, 0, 0)})

# ---------- S7: Dimas pergi, Bu Sari lenyap, hantu muncul, lari
dm.pose(134.2, {'head': (4, 0, 0), 'neck': (0, 0, 0)})
t_go = dm.walk(135.2, [(-7.95, -84.35)], speed=1.15, end_yaw=0)
print("Dimas di ujung lorong", round(t_go, 2))
bs.show(139.0, False)
HS = 1.2
hantu.show(139.0, True, HS)
GZ = 0.20
for t_, y_, z_ in ((138.97, -82.75, GZ), (139.0, -82.75, GZ), (139.2, -83.42, GZ), (139.33, -83.36, GZ), (139.9, -83.55, GZ), (139.97, -83.5, GZ),
                   (140.0, -82.9, 0.33), (142.5, -83.3, 0.33)):
    hantu.move(t_, (-7.95, y_, z_), 0)
hantu.pose(139.0, {'head': (0, 0, 0), 'neck': (0, 0, 0), 'upper_arm.L': (-55, 0, 14), 'upper_arm.R': (-55, 0, -14), 'forearm.L': (-35, 0, 0), 'forearm.R': (-35, 0, 0)})
hantu.pose(139.2, {'head': (-8, 0, 14), 'upper_arm.L': (-80, 0, 18), 'upper_arm.R': (-80, 0, -18)})
hantu.pose(139.9, {'head': (-4, 0, -6)})
hantu.pose(140.0, {'head': (0, 0, 0), 'upper_arm.L': (-25, 0, 8), 'upper_arm.R': (-25, 0, -8), 'forearm.L': (0, 0, 0), 'forearm.R': (0, 0, 0)})
hantu.face(139.0, mouth=2.0, eyes=1.2); hantu.face(139.2, mouth=3.6, eyes=1.5); hantu.face(140.0, mouth=3.0, eyes=1.2)
hantu.show(143.2, False, HS)
for o_ in hantu.meshes:
    if 'Mata' in o_.name or 'Iris' in o_.name or 'Pupil' in o_.name:
        for sl in o_.material_slots:
            if sl.material and ('Iris' in o_.name or 'Pupil' in o_.name):
                m_ = sl.material.copy(); sl.material = m_
                b_ = m_.node_tree.nodes.get('Principled BSDF')
                if b_: b_.inputs['Emission Color'].default_value = (1.0, 0.02, 0.01, 1); b_.inputs['Emission Strength'].default_value = 9
# Dimas disembunyikan selama POV
dm.arm.scale = (1, 1, 1); dm.arm.keyframe_insert('scale', frame=F(139.0) - 1)
dm.arm.scale = (0.0001,) * 3; dm.arm.keyframe_insert('scale', frame=F(139.0))
dm.arm.keyframe_insert('scale', frame=F(139.97) - 1)
dm.arm.scale = (1, 1, 1); dm.arm.keyframe_insert('scale', frame=F(139.97))
for fc in fcurves_of(dm.arm):
    if fc.data_path == 'scale':
        for k in fc.keyframe_points: k.interpolation = 'CONSTANT'
dm.pose(139.0, {'spine': (-10, 0, 0)}); dm.pose(139.5, {'spine': (-14, 0, 0)})
dm.move(139.9, (-7.95, -84.35, 0.33), 0)
dm.move(140.5, (-7.95, -84.35, 0.33), 180)        # menoleh ke hantu, panik
t_run = dm.walk(140.9, [(-6.6, -84.9), (-3.0, -85.6), (4.0, -86.0), (10.0, -84.5)], run=True)
print("Dimas selesai lari", round(t_run, 2))
dm.pose(140.0, {'spine': (-6, 0, 0)}); 

# ---------- cahaya hantu & lampu padam
def key_energy(light_obj, pts):
    for t_, e_ in pts: light_obj.data.energy = e_; light_obj.data.keyframe_insert('energy', frame=F(t_))
if L_g1: key_energy(L_g1, [(126.0, 0), (128.0, 120), (138.9, 120), (139.0, 1100), (139.3, 220), (146.3, 220), (146.4, 0)])
if L_g2: key_energy(L_g2, [(126.0, 0), (128.0, 90), (138.9, 90), (139.0, 700), (139.3, 140), (146.3, 140), (146.4, 0)])
GH = light('Hantu_Wajah', 'POINT', (-7.85, -84.0, 2.3), 0, (0.55, 0.9, 0.95), size=0.2)
key_energy(GH, [(138.9, 0), (139.96, 0), (140.0, 80), (143.1, 80), (143.2, 0)])
# lampu khusus wajah hantu: dingin dari depan-bawah + merah dari samping
for nm_, loc_, col_, e_ in (('JS_Dingin', (-7.75, -84.3, 1.35), (0.6, 0.85, 1.0), 26), ('JS_Merah', (-8.65, -83.7, 2.1), (1.0, 0.04, 0.02), 34)):
    l_ = light(nm_, 'POINT', loc_, 0, col_, size=0.08)
    key_energy(l_, [(138.97, 0), (139.0, e_), (139.95, e_), (140.0, 0)])
key_energy(WALL_SPOT, [(74.0, 0), (75.0, 300), (104.0, 300), (105.5, 0)])
for L_ in (L_in, L_t0, L_t1, BOUNCE1, BOUNCE2):
    if not L_: continue
    base = L_.data.energy
    for fc in fcurves_of(L_.data):
        for m_ in fc.modifiers:
            m_.use_restricted_range = True; m_.frame_start = 0; m_.frame_end = F(146.2)
    key_energy(L_, [(146.2, base), (146.34, 0.0), (TOTAL, 0.0)])
# kedip lampu menjelang koran terbaca (99-104)
base = 380
key_energy(L_in, [(99.0, base), (99.08, 20), (99.22, base), (101.5, base), (101.58, 8), (101.8, base * 0.5), (101.9, base), (103.4, base), (103.48, 5), (103.9, base)])
for m_ in BULBS:
    b_ = m_.node_tree.nodes.get('Principled BSDF')
    if b_ and 'Emission Strength' in b_.inputs:
        v = b_.inputs['Emission Strength'].default_value
        for t_, f_ in ((146.2, 1.0), (146.34, 0.0), (TOTAL / FPS, 0.0)):
            b_.inputs['Emission Strength'].default_value = v * f_; b_.inputs['Emission Strength'].keyframe_insert('default_value', frame=F(t_))
for L_ in (L_in, L_t0, L_t1, BOUNCE1, BOUNCE2):
    if L_:
        b_ = 90.0 if L_ is BOUNCE1 else 38.0 if L_ is BOUNCE2 else (380.0 if L_ is L_in else 260.0)
        key_energy(L_, [(138.97, b_), (139.0, b_ * 0.08), (139.95, b_ * 0.08), (140.0, b_)])
# motor lampu depan & helm: padam setelah motor berhenti
key_energy(mhl, [(19.0, 650), (21.5, 650), (21.9, 0), (TOTAL / FPS, 0)])
M['lampu_motor'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 40
es = M['lampu_motor'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
es.keyframe_insert('default_value', frame=F(21.5)); es.default_value = 0; es.keyframe_insert('default_value', frame=F(21.9))

# ---------- S8: rumah (potong keras ke rumah pada 148)
def hard_cut_after(obj, t):
    f0 = F(t)
    for fc in fcurves_of(obj):
        if fc.data_path in ('location', 'rotation_euler'):
            prev = [k for k in fc.keyframe_points if k.co[0] < f0]
            if prev: max(prev, key=lambda k: k.co[0]).interpolation = 'CONSTANT'
dm.pose(146.0, {'spine': (14, 0, 0)})
dm.move(147.9, (-0.55, -0.8, Z0), 90); hard_cut_after(dm.arm, 147.9)
dm.pose(147.9, {'spine': (14, 0, 0), 'head': (8, 0, 0), 'thigh.L': (0, 0, 0), 'thigh.R': (0, 0, 0), 'shin.L': (0, 0, 0), 'shin.R': (0, 0, 0), 'upper_arm.L': (0, 0, 0), 'upper_arm.R': (0, 0, 0), 'forearm.L': (0, 0, 0), 'forearm.R': (0, 0, 0), 'neck': (0, 0, 0)})
for k in range(10):                         # terengah
    t_ = 148.0 + k * 0.55
    dm.pose(t_, {'chest': (7 if k % 2 == 0 else 0, 0, 0), 'spine': (14 - (4 if k % 2 == 0 else 0), 0, 0)})
dm.pose(154.0, {'spine': (4, 0, 0), 'head': (4, 0, 0)})
dm.pose(155.5, {'spine': (4, 0, 0), 'head': (6, -12, 0)})
ibu.move(0, (2.8, -0.8, Z0), -90)
ibu.show(149.9, True)
t_ib = ibu.walk(150.0, [(1.25, -0.8)], speed=1.1, end_yaw=-90)
ibu.pose(t_ib + 0.5, {'head': (8, 0, 0)}); ibu.face(156.0, brow=0.8); ibu.face(162.5, brow=-0.3, eyes=1.15)
ibu.pose(170.0, {'head': (8, 0, 0)}); ibu.pose(171.4, {'head': (32, 0, 0), 'neck': (10, 0, 0)}); ibu.pose(178.0, {'head': (32, 0, 0), 'neck': (10, 0, 0)})
# struk dari saku Dimas
vanish(struk, 165.1, True)
POCK = (-0.55, -1.0, Z0 + 0.82)
dm.reach('R', [(164.0, (-0.52, -0.98, Z0 + 0.9), 0.0), (164.6, POCK, 1.0), (165.2, (-0.47, -0.97, Z0 + 0.9), 1.0), (166.4, (-0.3, -0.88, Z0 + 0.88), 1.0),
               (167.3, (-0.18, -0.82, Z0 + 0.79), 1.0), (168.3, (0.05, -0.8, Z0 + 0.79), 1.0), (169.2, (-0.2, -0.9, Z0 + 0.95), 1.0), (170.2, (-0.45, -1.0, Z0 + 0.8), 0.0)])
for t_, p_ in [(165.1, (-0.5, -0.97, Z0 + 0.84)), (165.3, (-0.46, -0.97, Z0 + 0.9)), (166.4, (-0.3, -0.88, Z0 + 0.86)), (167.3, (-0.18, -0.82, Z0 + 0.772)), (168.3, (0.12, -0.8, Z0 + 0.772)), (169.0, (0.22, -0.8, Z0 + 0.772)), (180, (0.22, -0.8, Z0 + 0.772))]:
    struk.location = p_; struk.keyframe_insert('location', frame=F(t_))
struk.rotation_euler = (0, 0, 0)
for a_ in (dimas, busari, ibu, hantu):
    a_.blinks(0, 180)
hs += [bulbR]

for ln in TIM['dialogue']:
    ANGGUK({'dimas': dimas, 'busari': busari, 'ibu': ibu}[ln['key']], ln['start'], ln['end'])
# ------------------------------------------------------------------ KAMERA
# Prinsip: tanpa noise/getar (kecuali hentakan jumpscare), gerak ease-in/out pelan, subjek selalu terbaca.
CAMS = []
def cam(name, t0, t1, keys, lens=35, fstop=2.8, linear=False):
    cd = bpy.data.cameras.new(name); cd.lens = lens; cd.sensor_fit = 'AUTO'; cd.sensor_width = 36; cd.clip_start = 0.05
    cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop
    co = bpy.data.objects.new(name, cd); sc.collection.objects.link(co)
    tg = empty(name + '_T'); cd.dof.focus_object = tg
    c = co.constraints.new('TRACK_TO'); c.target = tg; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    for t_, p_, g_ in keys:
        co.location = p_; co.keyframe_insert('location', frame=F(t_)); tg.location = g_; tg.keyframe_insert('location', frame=F(t_))
    if linear:
        for o_ in (co, tg):
            for fc in fcurves_of(o_):
                for k in fc.keyframe_points: k.interpolation = 'LINEAR'
    m = sc.timeline_markers.new(name, frame=F(t0)); m.camera = co
    CAMS.append((name, t0, t1)); return co

def move(name, t0, t1, p0, g0, p1=None, g1=None, lens=35, fstop=2.8, push=0.06):
    """satu gerakan halus; tanpa p1 = dorong masuk pelan."""
    p0, g0 = Vector(p0), Vector(g0)
    g1 = Vector(g1) if g1 else g0
    p1 = Vector(p1) if p1 else p0.lerp(g0, push)
    return cam(name, t0, t1, [(t0, p0, g0), (t1 - 1 / FPS, p1, g1)], lens, fstop)

def kepala(a_, t):
    sc.frame_set(F(t)); bpy.context.view_layer.update()
    h = a_.arm.matrix_world @ a_.arm.pose.bones['head'].head
    return h + Vector((0, 0, 0.19))

def terhalang(pos, pts, own):
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for p in pts:
        d = p - pos
        hit, loc, nor, idx, ob, mx = sc.ray_cast(dg, pos, d.normalized(), distance=d.length - 0.05)
        if hit and ob.name not in own: n += 1
    return n

def wajah(name, t0, t1, a_, lens=60, isi=0.34, fstop=2.2, sudut=(28, -28, 42, -42, 15, -15, 60, -60, 0), naik=0.12):
    """close-up otomatis: coba beberapa sudut di depan wajah, pilih yang tidak terhalang."""
    vol.hide_viewport = True
    h = kepala(a_, (t0 + t1) / 2)
    yaw = a_.arm.rotation_euler.z
    d = 0.58 * lens / (36 * isi)
    own = {o.name for o in a_.arm.children_recursive}
    tgt = h + Vector((0, 0, -0.10))           # kepala sedikit di atas tengah -> ruang untuk caption
    best = None
    for ang in sudut:
        th = yaw + rad(ang)
        fw = Vector((math.sin(th), -math.cos(th), 0)); side = Vector((-fw.y, fw.x, 0))
        pos = h + fw * d + Vector((0, 0, naik))
        pts = [h, h + side * 0.2, h - side * 0.2, h + Vector((0, 0, 0.2)), h - Vector((0, 0, 0.22)), h - Vector((0, 0, 0.45))]
        n = terhalang(pos, pts, own)
        if best is None or n < best[0]: best = (n, ang, pos)
        if n == 0: break
    vol.hide_viewport = False
    print('kamera', name, 'sudut', best[1], 'terhalang', best[0])
    return move(name, t0, t1, best[2], tgt, lens=lens, fstop=fstop, push=0.05)

def makro(name, t0, t1, titik, awalan, isi=0.42, az_list=range(0, 360, 10)):
    """close-up gelas/cangkir: pilih sudut yang tidak terhalang dan tidak menampakkan wajah penjual."""
    sc.frame_set(F(t1 - 0.4)); bpy.context.view_layer.update()
    wjh = busari.arm.matrix_world @ busari.arm.pose.bones['head'].head + Vector((0, 0, 0.19))
    tgt = Vector(titik); vol.hide_viewport = True; dg = bpy.context.evaluated_depsgraph_get(); best = None
    lens = 70; d = isi * lens / 36; hh = 18 / lens; hw = hh * 9 / 16
    for el in (32, 45, 22, 58):
        for az in az_list:
            dr = Vector((math.cos(rad(el)) * math.cos(rad(az)), math.cos(rad(el)) * math.sin(rad(az)), math.sin(rad(el))))
            pos = tgt + dr * d; f = -dr; r = f.cross(Vector((0, 0, 1))).normalized(); u = r.cross(f)
            n = 0
            for off in ((0, 0, 0), (0.05, 0, 0), (-0.05, 0, 0), (0, 0.05, 0), (0, -0.05, 0), (0, 0, 0.06), (0, 0, -0.04)):
                q = tgt + Vector(off) - pos
                hit, loc, nor, i_, ob, mx = sc.ray_cast(dg, pos, q.normalized(), distance=q.length - 0.09)
                if hit and not ob.name.startswith(awalan): n += 1
            v = wjh - pos; z = v.dot(f); muka = 0.0
            if z > 0.05:
                muka = max(0.0, min(1.0, (hw + 0.3 / z - abs(v.dot(r) / z)) / (0.3 / z))) * max(0.0, min(1.0, (hh + 0.3 / z - abs(v.dot(u) / z)) / (0.3 / z)))
            skor = n * 2 + muka * 6 + abs(el - 32) * 0.01
            if best is None or skor < best[0]: best = (skor, pos, az, el, n, muka)
    vol.hide_viewport = False
    print('makro', name, 'az', best[2], 'el', best[3], 'terhalang', best[4], 'wajah', round(best[5], 2))
    return move(name, t0, t1, best[1], tgt, lens=lens, fstop=3.5, push=0.07)

# ---------- cangkir & gelas: makro dari samping, wajah penjual di luar frame
makro('S1_cangkir', 0, 3, (-8.85, -82.6, 1.63), 'CupA')

# lampu isi kecil agar gelas cokelat terbaca
LG_ = light('Isi_Gelas', 'POINT', (-8.5, -81.9, 2.15), 0, (1.0, 0.78, 0.55), size=0.15)
key_energy(LG_, [(107.97, 0), (108.0, 9), (109.95, 9), (110.0, 0)])

# ---------- motor datang: target mengikuti motor mulus
ks = []
for i in range(0, 36):
    t = 3 + i * 0.5
    x = _fx.evaluate(F(t))
    u = (t - 3) / 17.5
    ks.append((t, Vector((-8.4, -86.2 + 0.35 * u, 1.25)), Vector((x, -82.0, 1.05))))
cam('S2a_motor_datang', 3, 20.5, ks, lens=40, fstop=3.2, linear=True)
move('S2b_berhenti', 20.5, 27, (0.6, -86.4, 1.45), (-6.0, -82.3, 1.35), (-1.6, -85.6, 1.45), (-7.4, -82.3, 1.6), lens=32)
move('S3a_masuk', 27, 30, (-4.6, -84.9, 1.8), (-8.2, -83.4, 1.6), (-5.6, -84.3, 1.8), (-8.4, -82.5, 1.7), lens=30)
D = (-7.95, -82.0, 1.84)
move('S3b_dimas', 30, 32, (-10.4, -81.15, 1.95), D, lens=65, fstop=2.0, push=0.04)
move('S3c_busari_punggung', 32, 35, (-11.2, -81.2, 1.75), (-8.7, -82.1, 1.82), lens=38, fstop=2.2)
move('S3d_dimas', 35, 38, (-10.2, -80.9, 2.0), D, lens=70, fstop=2.0, push=0.05)
move('S3e_dua', 38, 50, (-11.9, -80.2, 1.8), (-8.6, -82.1, 1.75), (-11.2, -80.7, 1.82), lens=36)
makro('S4a_aduk', 50, 53, (-8.88, -82.2, 1.67), ('GlassB', 'Spoon'))
move('S4b_punggung', 53, 56, (-10.9, -81.5, 1.8), (-8.3, -82.0, 1.82), lens=45, push=0.05)
move('S4c_dimas_curiga', 56, 59, (-10.3, -81.2, 2.0), D, lens=80, fstop=2.0, push=0.07)
move('S4d_sanggul', 59, 62, (-11.4, -80.8, 1.95), (-9.0, -82.2, 1.85), lens=45, fstop=2.4, push=0.05)
wajah('S4e_dimas_cemas', 62, 65, dimas)
move('S4f_dorong', 65, 75, (-12.0, -84.0, 1.8), (-8.3, -82.0, 1.8), (-11.3, -83.3, 1.8), lens=32)
move('S5a_dinding', 75, 83, (-10.6, -82.6, 2.2), (-10.8, -84.88, 2.25), (-10.8, -83.0, 2.25), lens=38, fstop=2.8)
move('S5b_foto', 83, 86, (-11.12, -83.7, 2.3), (-11.16, -84.88, 2.26), lens=50, fstop=2.4)
wajah('S5c_dimas', 86, 89, dimas)
move('S5d_koran', 89, 99, (-10.3, -83.55, 2.28), (-10.42, -84.88, 2.26), lens=50, fstop=3.2, push=0.12)
move('S5e_tahan', 99, 105, (-11.3, -81.0, 1.85), (-8.3, -82.0, 1.82), lens=45, push=0.05)
makro('S6a_cangkir', 105, 108, (-8.86, -82.63, 1.63), 'CupA', az_list=(240, 250, 230))
makro('S6b_gelas', 108, 110, (-8.87, -82.18, 1.66), 'GlassB', az_list=(100, 90, 110, 80))
wajah('S6c_dimas', 110, 113, dimas)
wajah('S6d_dimas_tanya', 113, 116, dimas, lens=70, isi=0.38)
move('S6e_dua', 116, 120, (-11.9, -80.3, 1.85), (-8.6, -82.2, 1.72), (-11.4, -80.6, 1.85), lens=38)
wajah('S6f_dimas_tertahan', 120, 123, dimas, isi=0.36)
move('S6f2_busari', 123, 126, (-11.3, -83.2, 1.85), (-8.7, -82.0, 1.80), lens=38, fstop=2.4)
move('S6g_kursi', 126, 130, (-6.2, -84.6, 1.9), (-8.0, -82.6, 1.05), lens=40, fstop=3.2, push=0.0)
wajah('S7a_dimas_diam', 130, 132, dimas)
move('S7b_busari', 132, 135, (-11.0, -81.0, 1.85), (-8.7, -82.3, 1.80), lens=42, fstop=2.4)
move('S7c_lorong', 135, 139, (-8.1, -87.2, 1.65), (-7.95, -84.0, 1.55), lens=40, fstop=3.5, push=0.10)
# jumpscare: POV, satu hentakan lalu diam gemetar
jp = Vector((-7.95, -84.35, 1.88)); jg = Vector((-7.95, -83.4, 1.86))
jk = []
for i in range(0, 30):
    t = 139.0 + i / FPS
    a = 0.035 * max(0.0, 1 - i / 14)
    off = Vector((random.uniform(-a, a), 0, random.uniform(-a, a)))
    jk.append((t, jp + off, jg + off * 0.4))
cam('S7d_jumpscare', 139, 140, jk, lens=30, fstop=2.8, linear=True)

# ---------- lari: kamera mengikuti kepala Dimas per frame (mulus, tidak kehilangan subjek)
def ikuti(name, t0, t1, pos_fn, lens):
    ks = []
    for i in range(int((t1 - t0) * 6) + 1):
        t = min(t0 + i / 6, t1 - 1 / FPS)
        h = kepala(dimas, t)
        ks.append((t, pos_fn(t, h), h + Vector((0, 0, -0.3))))
    cam(name, t0, t1, ks, lens=lens, fstop=3.5, linear=True)
ikuti('S7e_panik', 140, 143, lambda t, h: Vector((h.x + 2.7, h.y - 1.0, 1.75)), 34)
ikuti('S7f_lari_keluar', 143, 148, lambda t, h: Vector((h.x - 2.6, h.y - 2.0, 1.75)), 34)

# ---------- rumah
move('S8a_terengah', 148, 151, (1.3, -3.6, Z0 + 1.55), (-0.45, -0.8, Z0 + 1.2), lens=38, fstop=2.4)
move('S8b_ibu_datang', 151, 154, (0.3, -4.4, Z0 + 1.45), (0.35, -0.8, Z0 + 1.15), lens=35, fstop=3.2)
wajah('S8c_dimas', 154, 157, dimas, lens=55, isi=0.32)
wajah('S8d_ibu', 157, 163, ibu, lens=55, isi=0.32)
cam('S8e_struk_keluar', 163, 171, [(163, (0.3, -3.0, Z0 + 1.75), (-0.4, -0.9, Z0 + 1.15)), (165.5, (0.15, -2.75, Z0 + 1.75), (-0.35, -0.9, Z0 + 1.0)),
                                   (167, (0.05, -2.4, Z0 + 1.65), (-0.16, -0.85, Z0 + 0.84)), (168.3, (0.05, -2.2, Z0 + 1.6), (0.1, -0.82, Z0 + 0.82)), (170.95, (0.1, -2.05, Z0 + 1.55), (0.15, -0.82, Z0 + 0.82))], lens=55, fstop=3.2)
wajah('S8f_ibu_bisik', 171, 174, ibu, lens=75, isi=0.4)
move('S8g_tulisan', 174, 180, (0.22, -1.0, Z0 + 1.95), (0.22, -0.8, Z0 + 0.77), (0.22, -0.92, Z0 + 1.5), lens=55, fstop=5.6)
sc.camera = bpy.data.objects[CAMS[0][0]]
sc.frame_set(0)

# interpolasi halus untuk semua aksi
for o_ in bpy.data.objects:
    if o_.animation_data and o_.animation_data.action:
        for fc in fcurves_of(o_):
            for k in fc.keyframe_points:
                if k.interpolation == 'BEZIER': k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
json.dump([dict(name=n, start=a, end=b) for n, a, b in CAMS], open(A("data", "shots.json"), "w"), indent=1)

# ------------------------------------------------------------------ simpan / still uji
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("DISIMPAN", OUT, "kamera:", len(CAMS))
if "--still" in ARGS:
    ts_ = [float(x) for x in ARGS[ARGS.index("--still") + 1].split(",")]
    if "--res" in ARGS: sc.render.resolution_x = int(ARGS[ARGS.index("--res") + 1]); sc.render.resolution_y = int(sc.render.resolution_x * 16 / 9)
    if "--spp" in ARGS: cy.samples = int(ARGS[ARGS.index("--spp") + 1])
    os.makedirs(A("preview"), exist_ok=True)
    import time
    for t_ in ts_:
        sc.frame_set(F(t_)); sc.render.filepath = A("preview", f"still_{t_:07.2f}.png"); t0 = time.time()
        bpy.ops.render.render(write_still=True); print("STILL", t_, round(time.time() - t0, 1), "s")
