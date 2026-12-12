#!/usr/bin/env python3
"""Pukul Tiga Desa Mawar — bangun scene Blender dari GLB lalu render.

Dipakai dua tempat:
  1. Lokal (tes):  blender -b --python build_scene.py -- --start 1 --end 1 --size 360x640 --out /tmp/mawar-test
  2. GitHub Actions: tiap chunk memanggil script ini dengan rentang frame-nya
     sendiri (lihat .github/workflows/render-pukul-tiga-desa-mawar.yml).

Isi zip kiriman moon HANYA berisi aset statis, jadi yang bisa dirender saat ini
adalah showcase 6 detik (bukan film cerita penuh):
  - Shot A, frame 1-72   (3 detik): dolly-in ke Gapura Desa Mawar, malam.
  - Shot B, frame 73-144 (3 detik): push-in ke Warung Bu Sari — Dimas, Raka,
    Pak RT, Ibu, Bu Sari berdiri di depan warung, Bu Sari (hantu) melayang
    di belakang sambil naik-turun pelan.
  - 24 fps, 720x1280 (9:16). Kamera diganti lewat timeline marker.

Kenapa bukan film penuh: GLB di assets/ TIDAK berisi animasi apa pun
(bpy.data.actions kosong di semua file — dicek 12 Des 2026), tidak ada file
.blend, naskah, durasi, atau audio di dalam zip. Kalau moon kirim naskah +
durasi + audio, shot di bawah tinggal diganti shot cerita (file ini yang
diubah, workflow-nya tetap sama).

Lokasi penting di latar_desa_mawar.glb (dicek langsung dari file):
  - gapura_desa_mawar : (0, -37, 0)
  - warung_bu_sari    : (-10.5, -82, 0.33)  (empty locator bawaan latar)
  - tanah z = 0, kaki karakter di z = 0.
  - Tiap karakter membawa satu mesh 'Icosphere' (radius 1, z -1..1) yang
    bukan bagian badan — dihapus saat import.
"""
import argparse
import math
import os
import sys

import bpy

FPS = 24
TOTAL_FRAMES = 144  # 6 detik

# (file GLB, posisi x, y, putaran Z dalam derajat, nama)
# Warung di (-10.5, -82); kamera shot B di y -71,5..-73,5 (utara warung).
# Karakter menghadap +Y (ke kamera): GLB aslinya menghadap -Y (mulut/alis
# di y negatif — dicek dari mesh), jadi rotasi Z 180 derajat.
CHARACTERS = [
    ("dimas.glb", -12.4, -78.0, 180, "Dimas"),
    ("raka.glb", -11.3, -77.7, 180, "Raka"),
    ("pak_rt.glb", -10.2, -77.7, 180, "Pak_RT"),
    ("ibu.glb", -9.1, -77.7, 180, "Ibu"),
    ("bu_sari.glb", -10.5, -78.9, 180, "Bu_Sari"),
    ("bu_sari_hantu.glb", -10.5, -78.4, 180, "Bu_Sari_Hantu"),
]


def parse_args():
    p = argparse.ArgumentParser()
    p.add_argument("--start", type=int, default=1)
    p.add_argument("--end", type=int, default=TOTAL_FRAMES)
    p.add_argument("--size", default="720x1280")
    p.add_argument("--out", default="frames")
    p.add_argument("--assets", default="assets")
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
    w, h = args.size.lower().split("x")
    return args, int(w), int(h)


def import_glb(path, place, rot_z_deg=0.0, name=""):
    """Import satu GLB, buang Icosphere helper, taruh di empty penampung."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    for o in list(new):
        if o.type == "MESH" and o.name.startswith("Icosphere"):
            bpy.data.objects.remove(o, do_unlink=True)
            new.remove(o)
    anchor = bpy.data.objects.new(f"ANCHOR_{name}", None)
    bpy.context.scene.collection.objects.link(anchor)
    anchor.empty_display_size = 0.5
    for o in new:
        if o.parent is None:
            o.parent = anchor
    anchor.location = (place[0], place[1], place[2])
    anchor.rotation_euler = (0, 0, math.radians(rot_z_deg))
    return anchor


def make_camera(name, loc, target_loc):
    target = bpy.data.objects.new(f"TARGET_{name}", None)
    bpy.context.scene.collection.objects.link(target)
    target.location = target_loc
    cam_data = bpy.data.cameras.new(name)
    cam_data.lens = 35
    cam = bpy.data.objects.new(name, cam_data)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = loc
    con = cam.constraints.new("TRACK_TO")
    con.target = target
    con.track_axis = "TRACK_NEGATIVE_Z"
    con.up_axis = "UP_Y"
    return cam, target


def key_loc(obj, frame, loc):
    obj.location = loc
    obj.keyframe_insert(data_path="location", frame=frame)


def build(args, width, height):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    except Exception:
        scene.render.engine = "BLENDER_EEVEE"  # Blender 5.3: nama lama lagi
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = TOTAL_FRAMES
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = os.path.join(os.path.abspath(args.out), "frame_####")
    try:
        scene.eevee.taa_render_samples = 16
    except Exception:
        pass

    # --- latar desa (ikut membawa 5 point light: cahaya_dalam, cahaya_ghaib,
    #     cahaya_ghaib2, cahaya_teplok0/1) ---
    import_glb(os.path.join(args.assets, "latar_desa_mawar.glb"),
               (0, 0, 0), name="Latar")
    # Hemat render: 780 petak padi di latar tidak kelihatan dari kamera darat
    # di malam hari, tapi tiap petak adalah objek sendiri (1/3 scene).
    for o in bpy.data.objects:
        if o.name.startswith("padi_"):
            o.hide_render = True

    # --- karakter di depan warung ---
    hantu = None
    for fname, x, y, rot, name in CHARACTERS:
        anchor = import_glb(os.path.join(args.assets, fname), (x, y, 0),
                            rot, name)
        if name == "Bu_Sari_Hantu":
            hantu = anchor
    # Bu Sari hantu melayang TINGGI di belakang kelompok (z 2,2-2,6) supaya
    # kelihatan di atas kepala mereka — kalau di tanah atau di balik dinding
    # bambu warung, kamera tidak melihatnya.
    if hantu is not None:
        for frame, z in [(1, 2.2), (36, 2.6), (72, 2.2),
                         (108, 2.6), (144, 2.2)]:
            hantu.location = (hantu.location.x, hantu.location.y, z)
            hantu.keyframe_insert(data_path="location", frame=frame)

    # --- malam pukul 03.00: dunia gelap biru + bulan + lampu teplok warung ---
    world = bpy.data.worlds.new("Malam_0300")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.008, 0.012, 0.03, 1)
    bg.inputs["Strength"].default_value = 0.5
    scene.world = world

    sun_data = bpy.data.lights.new("Bulan", "SUN")
    sun_data.energy = 0.6
    sun_data.color = (0.65, 0.75, 1.0)
    sun_data.use_shadow = False  # hemat render: shadow map matahari me-render
    # ulang seluruh scene 1 km (2.400 objek) tiap frame; malam hari tetap
    # kebaca dari lampu point + shading.
    sun = bpy.data.objects.new("Bulan", sun_data)
    bpy.context.scene.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(55), math.radians(10),
                          math.radians(30))

    teplok_data = bpy.data.lights.new("Teplok_Warung", "POINT")
    teplok_data.energy = 120
    teplok_data.color = (1.0, 0.6, 0.25)
    teplok_data.shadow_soft_size = 0.5
    teplok_data.use_shadow = False  # hemat waktu render; bayangan dari bulan saja
    # Lampu point bawaan latar juga tanpa bayangan (hemat render).
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.data.type == "POINT":
            o.data.use_shadow = False
    teplok = bpy.data.objects.new("Teplok_Warung", teplok_data)
    bpy.context.scene.collection.objects.link(teplok)
    teplok.location = (-10.5, -81.0, 2.4)

    # Lampu depan warung: menerangi wajah karakter (mereka menghadap +Y,
    # ke kamera di utara; lampu teplok di dalam warung ada di belakang mereka).
    depan_data = bpy.data.lights.new("Lampu_Depan", "POINT")
    depan_data.energy = 80
    depan_data.color = (1.0, 0.75, 0.45)
    depan_data.use_shadow = False
    depan = bpy.data.objects.new("Lampu_Depan", depan_data)
    bpy.context.scene.collection.objects.link(depan)
    depan.location = (-10.5, -76.0, 2.5)

    # --- kamera: 2 shot, ganti lewat marker (frame 1 dan 73) ---
    cam_a, _ = make_camera("CAM_Gapura", (0, -24.0, 2.4), (0, -37, 2.4))
    cam_a.data.lens = 28
    key_loc(cam_a, 1, (0, -24.0, 2.4))
    key_loc(cam_a, 72, (0, -30.0, 2.0))
    cam_b, _ = make_camera("CAM_Warung", (-5.5, -71.5, 2.2),
                           (-10.5, -78.0, 1.4))
    cam_b.data.lens = 28  # lensa lebar: grup 3,3 m harus muat di frame 9:16
    key_loc(cam_b, 73, (-5.5, -71.5, 2.2))
    key_loc(cam_b, 144, (-8.0, -73.5, 1.9))
    # Interpolasi keyframe dibiarkan default (Bezier) — dolly jadi ease-in/out
    # halus; di Blender 5.3 API fcurve sudah layered (channelbag butuh slot),
    # jadi tidak dipaksa LINEAR di sini.

    scene.camera = cam_a
    m1 = scene.timeline_markers.new("shot_gapura", frame=1)
    m1.camera = cam_a
    m2 = scene.timeline_markers.new("shot_warung", frame=73)
    m2.camera = cam_b

    # --- render rentang yang diminta ---
    os.makedirs(os.path.abspath(args.out), exist_ok=True)
    scene.frame_start = args.start
    scene.frame_end = args.end
    print(f"[mawar] render frame {args.start}-{args.end} "
          f"{width}x{height} -> {os.path.abspath(args.out)}")
    bpy.ops.render.render(animation=True)
    print("[mawar] selesai")


if __name__ == "__main__":
    a, w, h = parse_args()
    build(a, w, h)
