"""Rombak struktur HTML ui/index.html v2.2 -> v3 layout Blender desktop.

Satu kali pakai saat pembuatan scaffold. Setiap jangkar wajib ditemukan
tepat satu kali, kalau tidak skrip berhenti tanpa menulis apa pun.
"""
import pathlib
import re
import sys

p = pathlib.Path("ui/index.html")
html = p.read_text(encoding="utf-8")
orig = html


def once(pattern, repl, label, flags=0):
    global html
    new, n = re.subn(pattern, repl, html, count=1, flags=flags)
    if n != 1:
        sys.exit(f"jangkar tidak unik untuk {label}: {n}")
    html = new


def must_contain(s, label):
    if s not in html:
        sys.exit(f"tidak ditemukan: {label}")


# 1. Header: tombol Berkas + menu, dan tab workspace.
must_contain('<div class="brand">', "brand")
once(
    r'(<div class="brand">.*?</div>)',
    r"""\1
              <div class="filemenu-wrap">
                <button type="button" class="menubtn" id="btnFileMenu" aria-expanded="false" aria-controls="fileMenu">Berkas</button>
                <div class="filemenu" id="fileMenu" role="menu" aria-label="Menu Berkas" hidden>
                  <span class="menuhead">Contoh skrip</span>
                  <button type="button" role="menuitem" data-menu-sample="flange">Flange</button>
                  <button type="button" role="menuitem" data-menu-sample="mug">Mug</button>
                  <button type="button" role="menuitem" data-menu-sample="bolt">Bolt</button>
                  <button type="button" role="menuitem" data-menu-sample="gears">Dua gear</button>
                  <span class="menuhead">Impor dan ekspor</span>
                  <button type="button" role="menuitem" data-menu-import="model">Impor model...</button>
                  <button type="button" role="menuitem" data-menu-export="glb">Ekspor .glb</button>
                  <button type="button" role="menuitem" data-menu-export="png">Ekspor .png</button>
                </div>
              </div>""",
    "menu berkas",
    flags=re.S,
)
must_contain('<label class="sr-only" for="sampleSel">', "sampleSel label")
once(
    r'(<label class="sr-only" for="sampleSel">)',
    r"""<div class="workspaces" role="group" aria-label="Workspace">
                <button type="button" data-workspace="model" aria-pressed="true">Model</button>
                <button type="button" data-workspace="kode" aria-pressed="false">Kode</button>
                <button type="button" data-workspace="skill" aria-pressed="false">Skill</button>
              </div>
              \1""",
    "workspace tabs",
)

# 2. Viewport header (ala header viewport Blender): pindahkan tombol Panel
#    dan mode gizmo ke satu strip di atas viewport.
once(
    r'\s*<button type="button" class="mini vp-panel-btn" id="btnPanelToggle"[^>]*>Panel</button>',
    "",
    "panel toggle lama",
)
gizmodes_m = re.search(r'\s*<div class="gizmodes".*?</div>\s*(?=<div class="gizmo3d")', html, flags=re.S)
if not gizmodes_m:
    sys.exit("blok gizmodes tidak ditemukan")
gizmodes_block = gizmodes_m.group(0).strip()
html = html[: gizmodes_m.start()] + "\n" + html[gizmodes_m.end():]
must_contain('<div class="vp-obj">', "vp-obj")
once(
    r'(<div class="vp-obj">)',
    '<div class="vpheader">\n                    ' + gizmodes_block + '\n                    <span class="sp"></span>\n                    <button type="button" class="mini" id="btnPanelToggle" aria-expanded="true" aria-controls="appPanel">Panel</button>\n                  </div>\n                  \\1',
    "vpheader",
)

# 3. Status bar dikeluarkan dari viewport-wrap menjadi bar bawah penuh,
#    ditambah timeline sesi di atasnya.
status_m = re.search(r'\n\s*<div class="statusbar".*?</div>\s*(?=<\/section>)', html, flags=re.S)
if not status_m:
    sys.exit("statusbar di viewport-wrap tidak ditemukan")
status_block = status_m.group(0).strip()
html = html[: status_m.start()] + "\n" + html[status_m.end():]
timeline_block = """<div class="timeline" aria-label="Timeline sesi">
              <span class="tl-label">Timeline sesi</span>
              <div class="tl-track" id="timelineTrack"><span class="tl-empty">Belum ada checkpoint</span></div>
              <button type="button" class="mini" id="btnTimelineCheckpoint">Checkpoint</button>
            </div>
            """
must_contain("</aside>\n            </div>\n          </div>", "penutup workarea")
once(
    r"(</aside>\n            </div>)",
    r"\1\n          " + timeline_block + status_block.replace("\n                ", "\n            "),
    "timeline dan statusbar bawah",
    flags=re.S,
)

# 4. Panel: outliner di atas, properties dengan rel tab vertikal di bawah.
#    Fieldset material dipindah ke pane-nya sendiri.
fs_m = re.search(r'\s*<fieldset id="fsMaterial">.*?</fieldset>', html, flags=re.S)
if not fs_m:
    sys.exit("fsMaterial tidak ditemukan")
fs_block = fs_m.group(0).strip()
html = html[: fs_m.start()] + "\n" + html[fs_m.end():]

# Hapus pane-parts lama (digantikan outliner).
parts_m = re.search(r'\s*<section class="tabpane" id="pane-parts".*?</section>', html, flags=re.S)
if not parts_m:
    sys.exit("pane-parts tidak ditemukan")
html = html[: parts_m.start()] + "\n" + html[parts_m.end():]

old_tabs = re.search(r'<div class="paneltabs" role="tablist" aria-label="Bagian panel">.*?</div>', html, flags=re.S)
if not old_tabs:
    sys.exit("paneltabs lama tidak ditemukan")
new_tabs = """<section class="outliner" aria-label="Outliner scene">
                  <div class="outl-head"><span>Outliner</span><span class="outl-count" id="outlCount">Scene Collection</span></div>
                  <div class="outl-list" id="outlinerList"><p class="empty">Belum ada part. Jalankan Eval untuk melihat isi scene.</p></div>
                </section>
                <div class="props-area">
                  <div class="paneltabs proptabs" role="tablist" aria-label="Tab properties" aria-orientation="vertical">
                    <button type="button" role="tab" id="tab-bentuk" data-panel="bentuk" aria-selected="false" aria-controls="pane-bentuk" tabindex="-1">Bentuk</button>
                    <button type="button" role="tab" id="tab-material" data-panel="material" aria-selected="false" aria-controls="pane-material" tabindex="-1">Material</button>
                    <button type="button" role="tab" id="tab-code" data-panel="code" aria-selected="true" aria-controls="pane-code">Kode</button>
                    <button type="button" role="tab" id="tab-export" data-panel="export" aria-selected="false" aria-controls="pane-export" tabindex="-1">Export</button>
                    <button type="button" role="tab" id="tab-skill" data-panel="skill" aria-selected="false" aria-controls="pane-skill" tabindex="-1">Skill</button>
                    <button type="button" role="tab" id="tab-mcp" data-panel="mcp" aria-selected="false" aria-controls="pane-mcp" tabindex="-1">MCP</button>
                    <button type="button" class="pclose" id="btnPanelClose" aria-label="Tutup panel">&times;</button>
                  </div>
                  <div class="propbody">"""
html = html[: old_tabs.start()] + new_tabs + html[old_tabs.end():]

# Sisipkan pane-material setelah pane-bentuk, pane-skill sebelum pane-mcp,
# lalu tutup propbody dan props-area sebelum aside ditutup.
bentuk_m = re.search(r'<section class="tabpane" id="pane-bentuk".*?</section>', html, flags=re.S)
if not bentuk_m:
    sys.exit("pane-bentuk tidak ditemukan")
material_section = (
    '\n                <section class="tabpane" id="pane-material" role="tabpanel" aria-labelledby="tab-material">\n                  '
    + fs_block
    + "\n                </section>"
)
html = html[: bentuk_m.end()] + material_section + html[bentuk_m.end():]

skill_section = """
                <section class="tabpane" id="pane-skill" role="tabpanel" aria-labelledby="tab-skill">
                  <p class="micro" style="margin-top:0">Skill Sculta Indonesia dibundel di dalam APK dan bisa dibaca offline: alur kerja generator, cheat sheet bahasa, pola generator, resep bangunan Indonesia, koordinat, QA, dan katalog model proyek. Template generator dan builder bisa diunduh sebagai berkas.</p>
                  <div class="skilllist" id="skillList" role="group" aria-label="Daftar dokumen skill"></div>
                  <div class="skilldoc" id="skillView" aria-live="polite"><p class="empty">Pilih dokumen di atas untuk membacanya.</p></div>
                </section>
"""
must_contain('<section class="tabpane" id="pane-mcp"', "pane-mcp marker")
once(r'(<section class="tabpane" id="pane-mcp")', skill_section.strip() + "\n                " + r"\1", "pane skill")

mcp_m = re.search(r'(<section class="tabpane" id="pane-mcp".*?</section>)(\s*</aside>)', html, flags=re.S)
if not mcp_m:
    sys.exit("penutup pane-mcp tidak ditemukan")
html = html[: mcp_m.start()] + mcp_m.group(1) + "\n                  </div>\n                </div>" + mcp_m.group(2) + html[mcp_m.end():]

if html == orig:
    sys.exit("tidak ada perubahan")
p.write_text(html, encoding="utf-8")
print("restructure ok", len(html))
