#!/usr/bin/env python3
"""Validasi cepat aset Pukul Tiga Desa Mawar: semua GLB ada, bisa dibaca,
dan laporkan ada/tidaknya animasi (action) di tiap file. Jalan: python3 check.py"""
import json
import os
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
EXPECTED = ["dimas.glb", "raka.glb", "pak_rt.glb", "ibu.glb",
            "bu_sari.glb", "bu_sari_hantu.glb", "latar_desa_mawar.glb"]

ok = True
for fname in EXPECTED:
    path = os.path.join(HERE, "assets", fname)
    if not os.path.exists(path):
        print(f"MISSING {fname}")
        ok = False
        continue
    with open(path, "rb") as fh:
        magic, _ver, _length = struct.unpack("<III", fh.read(12))
        assert magic == 0x46546C67, f"{fname}: bukan GLB"
        clen, _ctype = struct.unpack("<II", fh.read(8))
        js = json.loads(fh.read(clen))
    print(f"OK {fname:24s} {os.path.getsize(path)//1024:6d} KB  "
          f"mesh={len(js.get('meshes', [])):4d}  "
          f"animasi={len(js.get('animations', []))}  "
          f"skin={len(js.get('skins', []))}")
    if not js.get("animations"):
        print(f"   ^ tanpa animasi — gerak harus dibuat di build_scene.py")
sys.exit(0 if ok else 1)
