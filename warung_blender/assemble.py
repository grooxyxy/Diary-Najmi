"""Rakit video akhir di Blender VSE: frame 3D + audio + caption horor + vignette + grading -> MP4.
   python assemble.py --frames frames --out warung_buka_jam_3_pagi.mp4
   Uji caption tanpa frame 3D:  --placeholder still.png --still 31.0,34.0,...  (render PNG caption)"""
import bpy, os, sys, json, glob, random, math
ROOT = os.path.dirname(os.path.abspath(__file__)); A = lambda *p: os.path.join(ROOT, *p)
a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
FPS = 30; TOTAL = 5400
# Resolusi output ikut WARUNG_RES (di-set workflow dari input res/spp).
# Dulu W,H dikunci 1080x1920 sehingga frame draft 540p di-upscale jadi
# "HD palsu" (skill procedural-blender-animation: render resolusi rendah
# adalah preview — jangan di-upscale). Sekarang output = resolusi sumber.
_W = int(os.environ.get("WARUNG_RES", "1080"))
W, H = _W, _W * 16 // 9
random.seed(11)
TIM = json.load(open(A("data", "timings.json"), encoding="utf-8"))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = TOTAL - 1
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
se = sc.sequence_editor_create()
S = se.strips if hasattr(se, "strips") else se.sequences

# ---------------- frame 3D (atau placeholder untuk uji)
frames = sorted(glob.glob(os.path.join(g("--frames", "frames"), "f_*.png")))
ph = g("--placeholder")
if ph:
    v = S.new_image("video", os.path.abspath(ph), 1, 0); v.frame_final_duration = TOTAL
else:
    v = S.new_image("video", frames[0], 1, 0)
    for f in frames[1:]: v.elements.append(os.path.basename(f))
    # frame yang belum dirender ditahan dari frame terakhir yang ada
from PIL import Image
iw, ih = Image.open(ph if ph else frames[0]).size
v.transform.scale_x = W / iw; v.transform.scale_y = H / ih

# ---------------- vignette + goresan tepi gelap (PNG alpha dibuat sekali)
import numpy as np
yy, xx = np.mgrid[0:H, 0:W]; r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 1.6)
al = np.clip((r - 0.55) / 0.75, 0, 1) ** 1.7 * 0.78
vg = np.zeros((H, W, 4), np.uint8); vg[..., 3] = (al * 255).astype(np.uint8); vg[..., 0] = 4; vg[..., 2] = 8
os.makedirs(A("assets", "gen"), exist_ok=True); Image.fromarray(vg, "RGBA").save(A("assets", "gen", "vignette.png"))
vs = S.new_image("vignette", A("assets", "gen", "vignette.png"), 2, 0); vs.frame_final_duration = TOTAL; vs.blend_type = 'ALPHA_OVER'

# ---------------- caption horor: nama (merah darah) di atas, dialog (putih tulang) di bawah
fN = bpy.data.fonts.load(A("fonts", "Creepster-Regular.ttf")); fD = bpy.data.fonts.load(A("fonts", "IMFeENrm28P.ttf"))
NAME_COL = {"DIMAS": (0.80, 0.07, 0.05, 1), "BU SARI": (0.62, 0.02, 0.03, 1), "IBU": (0.78, 0.18, 0.08, 1), "NARATOR": (0.55, 0.62, 0.72, 1)}
def tstrip(name, ch, f0, f1, text, font, size, col, y, wrap=0.88, outline=0.12, shadow=True, ocol=(0, 0, 0, 1)):
    t = S.new_effect(name, 'TEXT', ch, f0, length=max(f1 - f0, 2))
    t.text = text; t.font = font; t.font_size = size; t.color = col
    t.location = (0.5, y); t.anchor_x = 'CENTER'; t.anchor_y = 'CENTER'; t.wrap_width = wrap
    t.use_outline = True; t.outline_color = ocol; t.outline_width = outline
    t.use_shadow = shadow; t.shadow_color = (0, 0, 0, 0.9)
    return t
def flick(t, f0, f1, base=1.0, tremble=False, x0=0.5):
    t.blend_alpha = 0.0; t.keyframe_insert("blend_alpha", frame=f0)
    seq = [(1, 0.15), (2, 1.0), (3, 0.35), (5, 0.9), (6, 0.55), (8, base)]      # muncul dengan kedip glitch
    for df, al in seq: t.blend_alpha = al * base if al < 1 else base; t.keyframe_insert("blend_alpha", frame=f0 + df)
    for fr in range(f0 + 12, f1 - 8, random.randint(26, 52)):                    # sesekali berkedip
        for df, al in ((0, base), (1, 0.3 * base), (2, base), (3, 0.6 * base), (4, base)): t.blend_alpha = al; t.keyframe_insert("blend_alpha", frame=fr + df)
    t.blend_alpha = base; t.keyframe_insert("blend_alpha", frame=f1 - 6); t.blend_alpha = 0.0; t.keyframe_insert("blend_alpha", frame=f1)
    if tremble:
        for fr in range(f0, f1, 3):
            t.location = (x0 + random.uniform(-0.0035, 0.0035), t.location[1] + 0.0); t.keyframe_insert("location", frame=fr)
n = 0
for c in TIM["captions"]:
    f0 = int(round(c["start"] * FPS)); f1 = min(int(round(c["end"] * FPS)), TOTAL)
    if f1 - f0 < 6: continue
    n += 1; sp = c["speaker"]; col = NAME_COL[sp]
    # glow merah di belakang nama
    gl = tstrip(f"glow{n}", 5, f0, f1, sp, fN, 118, (col[0], col[1] * .3, col[2] * .3, 1), 0.30, outline=0.45, shadow=False, ocol=(col[0], 0.0, 0.0, 0.55))
    nm = tstrip(f"nama{n}", 6, f0, f1, sp, fN, 118, col, 0.30, outline=0.14)
    dl = tstrip(f"dialog{n}", 7, f0, f1, c["text"], fD, 80, (0.94, 0.92, 0.85, 1), 0.215, outline=0.10)
    try: dl.use_box = True; dl.box_color = (0, 0, 0, 0.38); dl.box_margin = 0.012
    except Exception: pass
    flick(gl, f0, f1, 0.35, True); flick(nm, f0, f1, 1.0, True); flick(dl, f0, f1, 1.0, False)

# ---------------- audio
snd = S.new_sound("suara", A("audio", "warung-buka-jam-3-pagi-FINAL-v8-180s.mp3"), 3, 0)

# ---------------- keluaran
sc.render.use_sequencer = True
if g("--still"):
    os.makedirs(A("preview"), exist_ok=True); sc.render.image_settings.file_format = 'PNG'
    sc.render.resolution_percentage = 50
    for t in [float(x) for x in g("--still").split(",")]:
        sc.frame_set(int(t * FPS)); sc.render.filepath = A("preview", f"cap_{t:06.2f}.png"); bpy.ops.render.render(write_still=True); print("CAP", t)
else:
    try: sc.render.image_settings.media_type = 'VIDEO'
    except Exception: pass
    sc.render.image_settings.file_format = 'FFMPEG'
    ff = sc.render.ffmpeg; ff.format = 'MPEG4'; ff.codec = 'H264'; ff.constant_rate_factor = 'HIGH'; ff.ffmpeg_preset = 'GOOD'
    ff.audio_codec = 'AAC'; ff.audio_bitrate = 192
    sc.render.filepath = os.path.abspath(g("--out", "warung_buka_jam_3_pagi.mp4"))
    bpy.ops.render.render(animation=True); print("SELESAI", sc.render.filepath)
