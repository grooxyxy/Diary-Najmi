"""Render rentang frame dari warung.blend (Cycles).  Contoh:
   python render_frames.py --blend warung.blend --start 0 --end 134 --out frames
   Variabel lingkungan: WARUNG_SPP (default 64), WARUNG_RES (lebar, default 1080), WARUNG_THREADS."""
import bpy, os, sys, time
a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(g("--blend", "warung.blend")))
sc = bpy.context.scene
s0, s1 = int(g("--start", 0)), int(g("--end", sc.frame_end)); out = os.path.abspath(g("--out", "frames")); os.makedirs(out, exist_ok=True)
sc.cycles.samples = int(os.environ.get("WARUNG_SPP", sc.cycles.samples))
w = int(os.environ.get("WARUNG_RES", sc.render.resolution_x)); sc.render.resolution_x = w; sc.render.resolution_y = int(round(w * 16 / 9 / 2)) * 2
if os.environ.get("WARUNG_THREADS"): sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ["WARUNG_THREADS"])
sc.render.image_settings.file_format = 'PNG'
t0 = time.time()
for f in range(s0, s1 + 1):
    p = os.path.join(out, f"f_{f:05d}.png")
    if os.path.exists(p): continue
    sc.frame_set(f); sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    print(f"frame {f} ok  ({(time.time()-t0)/(f-s0+1):.1f}s/frame)", flush=True)
