"""Rakit video akhir di Blender VSE: frame 3D + audio + caption horor + vignette + grading -> MP4.
   python assemble.py --frames frames --out warung_buka_jam_3_pagi.mp4
   Uji caption tanpa frame 3D:  --placeholder still.png --still 31.0,34.0,...  (render PNG caption)"""
import bpy, os, sys, json, glob, random, math
ROOT = os.path.dirname(os.path.abspath(__file__)); A = lambda *p: os.path.join(ROOT, *p)
a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
FPS = 30; TOTAL = 5400; W, H = 1080, 1920
# opsi pratinjau: --range 30 32 (detik) dan --scale 25 (persen resolusi)
random.seed(11)
TIM = json.load(open(A("data", "timings.json"), encoding="utf-8"))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = TOTAL - 1
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = int(g("--scale", 100))
if "--range" in a:
    i_ = a.index("--range"); sc.frame_start, sc.frame_end = int(float(a[i_ + 1]) * FPS), int(float(a[i_ + 2]) * FPS) - 1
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

# ---------------- caption + watermark + jumpscare (PNG/WAV dari tools/gen_overlay.py)
import subprocess
subprocess.run([sys.executable, A("tools", "gen_overlay.py")], check=True)
def gambar(name, ch, png, f0, f1, alpha=1.0, fade=0):
    t = S.new_image(name, A("assets", "gen", png), ch, f0); t.frame_final_duration = max(f1 - f0, 2)
    t.blend_type = 'ALPHA_OVER'; t.blend_alpha = alpha
    if fade and f1 - f0 > 2 * fade:
        for fr, al in ((f0, 0.0), (f0 + fade, alpha), (f1 - fade, alpha), (f1 - 1, 0.0)):
            t.blend_alpha = al; t.keyframe_insert("blend_alpha", frame=fr)
    return t
for i, c in enumerate(TIM["captions"]):
    f0 = int(round(c["start"] * FPS)); f1 = min(int(round(c["end"] * FPS)), TOTAL)
    if f1 - f0 >= 6: gambar(f"cap{i}", 5 + i % 2, f"cap_{i:02d}.png", f0, f1, fade=3)
gambar("watermark", 8, "watermark.png", 0, TOTAL)
# jumpscare 02:19: satu kilat merah singkat + hentakan zoom + stinger
JS = 139 * FPS
k = gambar("kilat", 7, "kilat.png", JS, JS + 4, 0.55)
for fr, al in ((JS, 0.55), (JS + 1, 0.3), (JS + 3, 0.0)): k.blend_alpha = al; k.keyframe_insert("blend_alpha", frame=fr)
sx, sy = v.transform.scale_x, v.transform.scale_y
for df, z, dx, dy in ((-1, 1.0, 0, 0), (0, 1.22, 0, 0), (2, 1.14, -26, 18), (4, 1.17, 22, -14), (6, 1.10, -14, -10), (9, 1.08, 10, 8), (13, 1.04, -5, 4), (20, 1.0, 0, 0)):
    v.transform.scale_x, v.transform.scale_y = sx * z, sy * z; v.transform.offset_x, v.transform.offset_y = dx, dy
    for p_ in ("scale_x", "scale_y", "offset_x", "offset_y"): v.transform.keyframe_insert(p_, frame=JS + df)
st_ = S.new_sound("stinger", A("assets", "gen", "stinger.wav"), 4, JS); st_.volume = 0.8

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
