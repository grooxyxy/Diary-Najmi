import { loadSculta } from "./sculta-edge.mjs";
import { convertGlbToFbx } from "./fbx.mjs";

const $ = (id) => document.getElementById(id);
const codeBox = $("codeBox"), gutter = $("gutter"), consoleBox = $("consoleBox");
const renderImg = $("renderImg"), vpEmpty = $("vpEmpty"), guides = $("guides");
const stWt = $("stWt"), stStats = $("stStats"), stRev = $("stRev"), stMs = $("stMs");
const staleBadge = $("staleBadge"), objLabel = $("objLabel");
const appEl = document.querySelector(".app");

const SAMPLES = {
  flange: {
    unit: "m",
    code: `flange = box(4, 2, 0.4)
  | mat("brushed_steel", color=(0.55, 0.68, 0.85), metallic=0.9, roughness=0.25)
  | cut(cyl(0.5, 1.0))
  | cut(cyl(0.25, 1.0), at=[(-1.4,-0.5,0), (-1.4,0.5,0), (1.4,-0.5,0), (1.4,0.5,0)])
section(flange, 0.0)`,
  },
  mug: {
    unit: "m",
    code: `_body = cyl(0.5, 1.0, segs=32, z0=0) | shell(0.08, open_top=true)
_handle = arc_tube(center=(0.48, 0, 0.5), rx=0.26, rz=0.28, start=-85, end=85, r=0.065)
mug = _body | add(_handle)
  | mat("terracotta", color=(0.72, 0.36, 0.24), metallic=0.0, roughness=0.72)`,
  },
  bolt: {
    unit: "m",
    code: `_head = cyl(0.7, 0.4, segs=6, z0=0)
_shank = thread(0.32, 0.42, 0.16, 6) | align_z0(0.38)
bolt = _head | add(_shank)
  | mat("titanium", color=(0.74, 0.78, 0.84), metallic=0.92, roughness=0.22)`,
  },
  gears: {
    unit: "mm",
    code: `units("mm")
m = 2.0
z1 = 12
z2 = 24
h = 8.0
cd = m * (z1 + z2) / 2
def ring(n, r, z=0) = [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), z) for i in range(n)]
_hole = cyl(2.5, h + 4)
pinion = gear(z1, module=m, h=h, bore=3, z0=0)
  | mat("steel", color=(0.62, 0.68, 0.76), metallic=0.9, roughness=0.25)
wheel = gear(z2, module=m, h=h, bore=4, z0=0)
  | cut(_hole, at=ring(6, 13, h / 2))
  | rot(0, 0, 180 / z2)
  | move(cd, 0, 0)
  | mat("brass", color=(0.82, 0.66, 0.28), metallic=0.88, roughness=0.28)`,
  },
};

/* Material preset PBR: warna sRGB 0-1, sisanya mengikuti parameter mat() upstream. */
const PRESETS = [
  { id: "baja", label: "Baja", color: [0.55, 0.68, 0.85], metallic: 0.9, roughness: 0.25, alpha: 1, transmission: 0, ior: 1.5, emissive: [0, 0, 0], emissiveStrength: 0, doubleSided: false },
  { id: "kuningan", label: "Kuningan", color: [0.82, 0.66, 0.28], metallic: 0.88, roughness: 0.28, alpha: 1, transmission: 0, ior: 1.5, emissive: [0, 0, 0], emissiveStrength: 0, doubleSided: false },
  { id: "kayu", label: "Kayu", color: [0.62, 0.45, 0.3], metallic: 0, roughness: 0.8, alpha: 1, transmission: 0, ior: 1.5, emissive: [0, 0, 0], emissiveStrength: 0, doubleSided: false },
  { id: "terakota", label: "Terakota", color: [0.72, 0.36, 0.24], metallic: 0, roughness: 0.72, alpha: 1, transmission: 0, ior: 1.5, emissive: [0, 0, 0], emissiveStrength: 0, doubleSided: false },
  { id: "plastik_hitam", label: "Plastik hitam", color: [0.09, 0.09, 0.1], metallic: 0, roughness: 0.35, alpha: 1, transmission: 0, ior: 1.5, emissive: [0, 0, 0], emissiveStrength: 0, doubleSided: false },
  { id: "kaca", label: "Kaca", color: [0.85, 0.95, 1], metallic: 0, roughness: 0.08, alpha: 0.18, transmission: 0.85, ior: 1.5, emissive: [0, 0, 0], emissiveStrength: 0, doubleSided: true },
  { id: "air", label: "Air", color: [0.2, 0.5, 0.7], metallic: 0, roughness: 0.05, alpha: 0.45, transmission: 0.9, ior: 1.33, emissive: [0, 0, 0], emissiveStrength: 0, doubleSided: false },
  { id: "lampu", label: "Lampu menyala", color: [0.9, 0.78, 0.5], metallic: 0, roughness: 0.4, alpha: 1, transmission: 0, ior: 1.5, emissive: [1, 0.72, 0.42], emissiveStrength: 2, doubleSided: false },
];
function clonePreset(id) {
  const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
  return { presetId: p.id, name: p.id, color: [...p.color], metallic: p.metallic, roughness: p.roughness, alpha: p.alpha, transmission: p.transmission, ior: p.ior, emissive: [...p.emissive], emissiveStrength: p.emissiveStrength, doubleSided: p.doubleSided };
}

const SHAPES = {
  box: {
    label: "Box", prefix: "blok", mat: "kayu",
    params: [
      { k: "w", label: "Panjang", min: 0.2, max: 6, step: 0.1 },
      { k: "d", label: "Lebar", min: 0.2, max: 6, step: 0.1 },
      { k: "h", label: "Tinggi", min: 0.1, max: 4, step: 0.05 },
    ],
    make: () => ({ params: { w: 2, d: 1, h: 0.5 }, pos: { x: 0, y: 0, z: 0.25 } }),
  },
  cyl: {
    label: "Silinder", prefix: "silinder", mat: "baja",
    params: [
      { k: "r", label: "Radius", min: 0.05, max: 2, step: 0.05 },
      { k: "h", label: "Tinggi", min: 0.1, max: 4, step: 0.1 },
      { k: "segs", label: "Segmen", min: 8, max: 96, step: 2, int: true },
    ],
    make: () => ({ params: { r: 0.5, h: 1.2, segs: 32 }, pos: { x: 0, y: 0, z: 0.6 } }),
  },
  cone: {
    label: "Kerucut", prefix: "kerucut", mat: "terakota",
    params: [
      { k: "r0", label: "Radius bawah", min: 0.05, max: 2, step: 0.05 },
      { k: "r1", label: "Radius atas", min: 0, max: 2, step: 0.05 },
      { k: "h", label: "Tinggi", min: 0.1, max: 4, step: 0.1 },
    ],
    make: () => ({ params: { r0: 0.65, r1: 0.25, h: 1 }, pos: { x: 0, y: 0, z: 0.5 } }),
  },
  sphere: {
    label: "Bola", prefix: "bola", mat: "plastik_hitam",
    params: [{ k: "r", label: "Radius", min: 0.1, max: 2, step: 0.05 }],
    make: () => ({ params: { r: 0.6 }, pos: { x: 0, y: 0, z: 0.6 } }),
  },
  torus: {
    label: "Torus", prefix: "torus", mat: "baja",
    params: [
      { k: "R", label: "Radius cincin", min: 0.2, max: 2, step: 0.05 },
      { k: "r", label: "Radius tabung", min: 0.05, max: 1, step: 0.02 },
    ],
    make: () => ({ params: { R: 0.7, r: 0.22 }, pos: { x: 0, y: 0, z: 0.22 } }),
  },
  pipe: {
    label: "Pipa", prefix: "pipa", mat: "baja",
    params: [
      { k: "ro", label: "Radius luar", min: 0.1, max: 2, step: 0.05 },
      { k: "ri", label: "Radius dalam", min: 0.02, max: 1.9, step: 0.02 },
      { k: "h", label: "Tinggi", min: 0.1, max: 4, step: 0.1 },
    ],
    make: () => ({ params: { ro: 0.5, ri: 0.32, h: 1.2 }, pos: { x: 0, y: 0, z: 0.6 } }),
  },
  gear: {
    label: "Gear", prefix: "gear", mat: "kuningan",
    params: [
      { k: "teeth", label: "Jumlah gigi", min: 6, max: 48, step: 1, int: true },
      { k: "mod", label: "Modul", min: 0.05, max: 0.5, step: 0.01 },
      { k: "h", label: "Tinggi", min: 0.05, max: 1, step: 0.05 },
      { k: "bore", label: "Lubang tengah", min: 0, max: 0.6, step: 0.02 },
    ],
    make: () => ({ params: { teeth: 12, mod: 0.15, h: 0.4, bore: 0.12 }, pos: { x: 0, y: 0, z: 0.2 } }),
  },
  text: {
    label: "Teks 3D", prefix: "teks", mat: "terakota",
    params: [
      { k: "height", label: "Tinggi huruf", min: 0.2, max: 3, step: 0.05 },
      { k: "depth", label: "Kedalaman", min: 0.02, max: 0.6, step: 0.02 },
    ],
    make: () => ({ params: { text: "SCULTA", height: 0.6, depth: 0.12 }, pos: { x: 0, y: 0, z: 0 } }),
  },
  load: {
    label: "Model impor", prefix: "impor", mat: "baja",
    params: [],
    make: () => ({ params: {}, pos: { x: 0, y: 0, z: 0 } }),
  },
};

let session = null;
let currentView = "quad";
let lastPart = null;
let partNames = [];
let lastObsParts = {};
let hasRender = false;
let dirty = false;
let renderUrl = null;
let mode = "code"; // "code" | "manual"
let manualParts = [];
let selectedId = null;
let manualStale = false;
let restoringSnapshot = false;
let appliedSnapshots = [];
let nextId = 1;
let applyTimer = null;
let settingCode = false;
let assetStore = {};
let dynRefs = { rot: {}, scale: {} };
let gizmoMode = null;
let currentPanel = "code";
let layers = [{ id: 1, name: "Scene Collection", visible: true, locked: false, color: "#f07d1e" }];
let activeLayerId = 1;
let nextLayerId = 2;
const collapsedLayers = new Set();
const LAYER_COLORS = ["#f07d1e", "#4cc2ff", "#8fe6bb", "#ffd479", "#ff9db0", "#c9b8ff"];
let liveSubscribers = new Set();
let engineRef = null;
function layerOf(p) { return layers.find((l) => l.id === p.layerId) ?? layers[0] ?? null; }
function isPartVisible(p) { const l = layerOf(p); return !p.hidden && (!l || l.visible); }
function isPartLocked(p) { const l = layerOf(p); return Boolean(l?.locked); }
let lastRev = 0;
let checkpoints = [];
let checkpointSeq = 0;

function fmt(n, digits = 3) {
  const v = Number(n);
  return Number.isFinite(v) ? v.toFixed(digits) : String(n);
}
function num(v) {
  const x = Number(v);
  return Number.isFinite(x) ? String(Math.round(x * 10000) / 10000) : "0";
}
function hexToRgb(hex) {
  const h = String(hex).replace("#", "");
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}
function rgbToHex(rgb) {
  return "#" + rgb.map((c) => Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16).padStart(2, "0")).join("");
}
function updateGutter() {
  const lines = codeBox.value.split("\n").length;
  let s = "";
  for (let i = 1; i <= lines; i++) s += i + (i < lines ? "\n" : "");
  gutter.textContent = s || "1";
  gutter.scrollTop = codeBox.scrollTop;
}
function markDirty() {
  dirty = true;
  updateGutter();
  if (hasRender) staleBadge.hidden = false;
}
function setConsole(text, isErr = false) {
  consoleBox.textContent = text;
  consoleBox.classList.toggle("err", isErr);
}
function switchPanel(name, opts = {}) {
  if (opts.toggle && name === currentPanel && isPanelOpen()) {
    setPanelOpen(false);
    $("btnPanelToggle")?.focus();
    return;
  }
  currentPanel = name;
  document.querySelectorAll(".paneltabs button[data-panel]").forEach((b) => {
    const on = b.dataset.panel === name;
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
  });
  document.querySelectorAll(".tabpane").forEach((p) => {
    p.classList.toggle("active", p.id === "pane-" + name);
  });
  const wsMap = { bentuk: "model", material: "model", export: "model", mcp: "model", code: "kode", skill: "skill" };
  document.querySelectorAll("[data-workspace]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.workspace === wsMap[name]));
  });
  if (name === "skill") ensureSkillLoaded();
}
/* Panel: di portrait ini lembar bawah, di landscape drawer overlay yang bisa ditutup penuh. */
function setPanelOpen(open) {
  appEl.classList.toggle("panel-closed", !open);
  $("btnPanelToggle").setAttribute("aria-expanded", String(open));
}
function isPanelOpen() {
  return !appEl.classList.contains("panel-closed");
}

function updateModeInfo() {
  const manualText = "Mode panel: scene digenerate dari bentuk, ukuran, transformasi, operator, dan material di tab Bentuk. Kode di tab Kode adalah hasil generate dan tetap bisa diedit lalu di-Eval; setelah edit manual, panel Bentuk berhenti sinkron.";
  const codeText = "Mode kode: scene berasal dari skrip. Ketuk bentuk di tab Bentuk untuk memulai scene manual baru, kode akan digenerate otomatis.";
  $("modeInfo").textContent = mode === "manual" ? manualText : codeText;
  $("modeInfoCode").textContent = mode === "manual"
    ? "Mode panel aktif. Mengedit kode lalu Eval akan mengembalikan mode ke kode."
    : "Mode kode: perubahan GUI di tab Bentuk akan membuat scene manual baru.";
}

/* ---------- state manual: tambah, atur, duplikat, hapus ---------- */
function selectedPart() {
  return manualParts.find((p) => p.id === selectedId) ?? null;
}
function uniqueName(base) {
  let name = base.replace(/[^A-Za-z0-9_]/g, "_");
  if (!name || /^[0-9]/.test(name)) name = "bentuk_" + (name || "1");
  let candidate = name;
  let i = 2;
  while (manualParts.some((p) => p.name === candidate)) candidate = name + "_" + i++;
  return candidate;
}
function activateManual(clearExisting) {
  if (mode !== "manual") {
    mode = "manual";
    manualStale = false;
    if (clearExisting) { manualParts = []; appliedSnapshots = []; selectedId = null; }
  }
  updateModeInfo();
}
function addPart(type) {
  const def = SHAPES[type];
  if (!def) return;
  activateManual(manualParts.length === 0 ? false : false);
  const base = def.make();
  const part = {
    id: nextId++,
    type,
    layerId: activeLayerId,
    hidden: false,
    name: uniqueName(def.prefix),
    params: base.params,
    pos: { ...base.pos },
    rot: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
    keepImportedMat: false,
    bevel: 0,
    shell: 0,
    subsurf: 0,
    mirror: "",
    holeOn: false,
    holeR: 0.25,
    holeX: 0,
    holeY: 0,
    material: clonePreset(def.mat),
  };
  manualParts.push(part);
  selectedId = part.id;
  setPanelOpen(true);
  switchPanel("bentuk");
  renderShapeEditor();
  scheduleManualApply();
  showUndoBar(part);
}
let lastAddedId = null;
let undoBarTimer = null;
function showUndoBar(part) {
  const bar = $("undoBar");
  if (!bar) return;
  lastAddedId = part.id;
  $("undoBarText").textContent = `${part.name} ditambahkan ke layer ${layerOf(part)?.name ?? "-"}.`;
  bar.hidden = false;
  clearTimeout(undoBarTimer);
  undoBarTimer = setTimeout(hideUndoBar, 9000);
}
function hideUndoBar() {
  const bar = $("undoBar");
  if (bar) bar.hidden = true;
  lastAddedId = null;
}
function removePartById(id) {
  manualParts = manualParts.filter((x) => x.id !== id);
  if (selectedId === id) selectedId = manualParts.length ? manualParts[manualParts.length - 1].id : null;
  renderShapeEditor();
  renderParts(lastObsParts);
  scheduleManualApply();
}
function approxMax(p) {
  const q = p.params;
  switch (p.type) {
    case "box": return Math.max(q.w, q.d, q.h);
    case "cyl": return Math.max(2 * q.r, q.h);
    case "cone": return Math.max(2 * q.r0, q.h);
    case "sphere": return 2 * q.r;
    case "torus": return 2 * (q.R + q.r);
    case "pipe": return Math.max(2 * q.ro, q.h);
    case "gear": return Math.max(q.mod * q.teeth, q.h);
    case "text": return Math.max(q.height * 3, q.height);
    default: return 1;
  }
}
function primCode(p) {
  const q = p.params;
  switch (p.type) {
    case "box": return `box(${num(q.w)}, ${num(q.d)}, ${num(q.h)})`;
    case "cyl": return `cyl(${num(q.r)}, ${num(q.h)}, segs=${Math.round(q.segs)})`;
    case "cone": return `cone(${num(q.r0)}, ${num(q.r1)}, ${num(q.h)})`;
    case "sphere": return `sphere(${num(q.r)})`;
    case "torus": return `torus(${num(q.R)}, ${num(q.r)})`;
    case "pipe": return `pipe(${num(q.ro)}, ${num(Math.min(q.ri, Math.max(0.01, q.ro - 0.01)))}, ${num(q.h)})`;
    case "gear": return `gear(${Math.round(q.teeth)}, module=${num(q.mod)}, h=${num(q.h)}, bore=${num(q.bore)})`;
    case "text": return `text3d(${JSON.stringify(String(q.text ?? ""))}, height=${num(q.height)}, depth=${num(q.depth)})`;
    case "load": return `load(${JSON.stringify(p.params.assetKey)})`;
    default: return "box(1, 1, 1)";
  }
}
function matCode(p) {
  const m = p.material;
  const args = [`${num(m.color[0])}, ${num(m.color[1])}, ${num(m.color[2])}`];
  const extra = [
    `metallic=${num(m.metallic)}`,
    `roughness=${num(m.roughness)}`,
  ];
  if (m.alpha < 0.999) extra.push(`alpha=${num(m.alpha)}`);
  if (m.transmission > 0.001) extra.push(`transmission=${num(m.transmission)}`, `ior=${num(m.ior)}`);
  if (m.emissiveStrength > 0.001) extra.push(`emissive=(${num(m.emissive[0])}, ${num(m.emissive[1])}, ${num(m.emissive[2])})`, `emissive_strength=${num(m.emissiveStrength)}`);
  if (m.doubleSided) extra.push(`double_sided=true`);
  return `mat(${JSON.stringify(m.name || "material")}, color=(${args[0]}), ${extra.join(", ")})`;
}
function generatePartCode(p) {
  const ops = [];
  if (p.bevel > 0.001) ops.push(`bevel(vertical, ${num(p.bevel)}, segs=2)`);
  if (p.shell > 0.001) ops.push(`shell(${num(p.shell)}, open_top=true)`);
  if (p.subsurf > 0) ops.push(`subsurf(${Math.round(p.subsurf)})`);
  if (p.mirror) ops.push(`mirror(${p.mirror})`);
  if (p.holeOn) {
    const depth = approxMax(p) * 2 + 1;
    ops.push(`cut(cyl(${num(p.holeR)}, ${num(depth)}), at=[(${num(p.holeX)}, ${num(p.holeY)}, 0)])`);
  }
  if (!(p.type === "load" && p.keepImportedMat)) ops.push(matCode(p));
  const sc = typeof p.scale === "number" ? { x: p.scale, y: p.scale, z: p.scale } : p.scale;
  if (sc && (Math.abs(sc.x - 1) > 0.001 || Math.abs(sc.y - 1) > 0.001 || Math.abs(sc.z - 1) > 0.001)) {
    ops.push(`scale(${num(sc.x)}, ${num(sc.y)}, ${num(sc.z)})`);
  }
  if (p.rot.x || p.rot.y || p.rot.z) ops.push(`rot(${num(p.rot.x)}, ${num(p.rot.y)}, ${num(p.rot.z)})`);
  if (p.pos.x || p.pos.y || p.pos.z) ops.push(`move(${num(p.pos.x)}, ${num(p.pos.y)}, ${num(p.pos.z)})`);
  return `${p.name} = ${primCode(p)}` + (ops.length ? `\n  | ${ops.join("\n  | ")}` : "");
}
function generateSceneCode() {
  return manualParts.filter(isPartVisible).map(generatePartCode).join("\n");
}
function scheduleManualApply() {
  clearTimeout(applyTimer);
  applyTimer = setTimeout(applyManual, 220);
}
function applyManual() {
  if (mode !== "manual") return;
  const generated = generateSceneCode();
  settingCode = true;
  codeBox.value = generated;
  settingCode = false;
  updateGutter();
  if (!manualParts.filter(isPartVisible).length) {
    if (session) {
      try { session.tx("reset"); } catch (_) { /* sesi baru */ }
      const obs = session.inspect();
      lastObsParts = {};
      partNames = [];
      lastPart = null;
      updateStatsFromObs(obs);
    }
    renderImg.hidden = true;
    hasRender = false;
    vpEmpty.hidden = false;
    vpEmpty.textContent = "Scene manual kosong. Tambah bentuk di tab Bentuk untuk mulai lagi.";
    setConsole("Scene manual kosong. Tidak ada kode yang dieval.");
    dirty = false;
    staleBadge.hidden = true;
    return;
  }
  dirty = false;
  runEval({ resetFirst: true, fromManual: true });
}
function selectPart(id) {
  selectedId = id;
  renderShapeEditor();
  renderParts(lastObsParts);
  const p = selectedPart();
  if (p && !$("chkScene").checked) objLabel.textContent = "Part: " + p.name;
}

/* ---------- editor properti bentuk ---------- */
function makeRangeRow(labelText, def, getVal, setVal) {
  const row = document.createElement("div");
  row.className = "prow";
  const lab = document.createElement("label");
  lab.textContent = labelText;
  const range = document.createElement("input");
  range.type = "range";
  range.min = def.min; range.max = def.max; range.step = def.step;
  range.value = getVal();
  range.setAttribute("aria-label", labelText + " (geser)");
  const numIn = document.createElement("input");
  numIn.type = "number";
  numIn.min = def.min; numIn.max = def.max; numIn.step = def.step;
  numIn.value = getVal();
  numIn.setAttribute("aria-label", labelText);
  lab.htmlFor = "";
  range.addEventListener("input", () => {
    const v = parseFloat(range.value);
    setVal(v);
    numIn.value = v;
    scheduleManualApply();
  });
  numIn.addEventListener("change", () => {
    const v = parseFloat(numIn.value);
    if (!Number.isFinite(v)) return;
    setVal(v);
    range.value = v;
    scheduleManualApply();
  });
  row.append(lab, range, numIn);
  return row;
}
function renderMatPresets() {
  const wrap = $("matPresets");
  wrap.textContent = "";
  const p = selectedPart();
  for (const preset of PRESETS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "preset" + (p && p.material.presetId === preset.id ? " active" : "");
    b.setAttribute("aria-label", "Pakai preset material " + preset.label);
    const sw = document.createElement("span");
    sw.className = "sw";
    sw.style.background = rgbToHex(preset.color);
    const t = document.createElement("span");
    t.textContent = preset.label;
    b.append(sw, t);
    b.addEventListener("click", () => {
      const sel = selectedPart();
      if (!sel) return;
      sel.material = clonePreset(preset.id);
      renderShapeEditor();
      scheduleManualApply();
    });
    wrap.append(b);
  }
}
function renderShapeEditor() {
  const p = selectedPart();
  const has = Boolean(p) && mode === "manual";
  $("shapeEmpty").hidden = has;
  $("shapeControls").hidden = !has;
  for (const id of ["fsParams", "fsTransform", "fsOps", "fsMaterial"]) {
    if ($(id)) $(id).disabled = !has;
  }
  renderMatPresets();
  updateGizmo();
  if (!has) return;
  const def = SHAPES[p.type];
  const locked = isPartLocked(p);
  for (const id of ["fsParams", "fsTransform", "fsOps", "fsMaterial"]) {
    if ($(id)) $(id).disabled = locked;
  }
  $("lockNote").hidden = !locked;
  if (locked) $("lockNote").textContent = `Layer ${layerOf(p)?.name ?? ""} terkunci. Buka kunci layer di outliner untuk mengedit bentuk ini.`;
  const selLayer = $("selLayer");
  selLayer.textContent = "";
  for (const l of layers) {
    const o = document.createElement("option");
    o.value = String(l.id);
    o.textContent = l.name;
    selLayer.append(o);
  }
  selLayer.value = String(p.layerId ?? layers[0].id);
  selLayer.disabled = locked;
  $("btnDuplicate").disabled = locked;
  $("btnDeletePart").disabled = locked;
  $("selLegend").textContent = def.label + " terpilih";
  $("selType").textContent = def.label;
  if (document.activeElement !== $("selName")) $("selName").value = p.name;
  $("textParamWrap").hidden = p.type !== "text";
  if (p.type === "text" && document.activeElement !== $("textParam")) $("textParam").value = p.params.text ?? "";

  const fields = $("paramFields");
  fields.textContent = "";
  for (const pd of def.params) {
    fields.append(makeRangeRow(pd.label, pd, () => p.params[pd.k], (v) => { p.params[pd.k] = pd.int ? Math.round(v) : v; }));
  }
  dynRefs = { rot: {}, scale: {} };
  const rotFields = $("rotFields");
  rotFields.textContent = "";
  for (const axis of ["x", "y", "z"]) {
    const row = makeRangeRow("Rotasi " + axis.toUpperCase(), { min: -180, max: 180, step: 1 }, () => p.rot[axis], (v) => { p.rot[axis] = Math.round(v); });
    rotFields.append(row);
    dynRefs.rot[axis] = { range: row.querySelector('input[type="range"]'), num: row.querySelector('input[type="number"]') };
  }
  const scaleFields = $("scaleFields");
  scaleFields.textContent = "";
  const sc = typeof p.scale === "number" ? { x: p.scale, y: p.scale, z: p.scale } : p.scale;
  p.scale = sc;
  for (const axis of ["x", "y", "z"]) {
    const row = makeRangeRow("Skala " + axis.toUpperCase(), { min: 0.3, max: 2.5, step: 0.05 }, () => p.scale[axis], (v) => { p.scale[axis] = Math.max(0.05, v); });
    scaleFields.append(row);
    dynRefs.scale[axis] = { range: row.querySelector('input[type="range"]'), num: row.querySelector('input[type="number"]') };
  }
  $("importMatWrap").hidden = p.type !== "load";
  $("importMatChk").checked = Boolean(p.keepImportedMat);
  $("fsMaterial").disabled = locked || (p.type === "load" && Boolean(p.keepImportedMat));
  const setNum = (id, v) => { const el = $(id); if (document.activeElement !== el) el.value = v; };
  setNum("posX", p.pos.x); setNum("posY", p.pos.y); setNum("posZ", p.pos.z);
  if (document.activeElement !== $("bevelRange")) $("bevelRange").value = p.bevel;
  $("bevelVal").textContent = fmt(p.bevel, 2);
  if (document.activeElement !== $("shellRange")) $("shellRange").value = p.shell;
  $("shellVal").textContent = fmt(p.shell, 2);
  $("subsurfSel").value = String(p.subsurf);
  $("mirrorSel").value = p.mirror || "";
  $("holeChk").checked = p.holeOn;
  if (document.activeElement !== $("holeRRange")) $("holeRRange").value = p.holeR;
  $("holeRVal").textContent = fmt(p.holeR, 2);
  setNum("holeX", p.holeX); setNum("holeY", p.holeY);

  const m = p.material;
  if (document.activeElement !== $("matName")) $("matName").value = m.name;
  $("matColor").value = rgbToHex(m.color);
  $("matColorVal").textContent = rgbToHex(m.color);
  const setPct = (rangeId, valId, v) => {
    const pct = Math.round(v * 100);
    if (document.activeElement !== $(rangeId)) $(rangeId).value = pct;
    $(valId).textContent = pct + "%";
  };
  setPct("matMetalRange", "matMetalVal", m.metallic);
  setPct("matRoughRange", "matRoughVal", m.roughness);
  setPct("matAlphaRange", "matAlphaVal", m.alpha);
  setPct("matTransRange", "matTransVal", m.transmission);
  $("matEmissiveColor").value = rgbToHex(m.emissive);
  $("matEmissiveVal").textContent = m.emissiveStrength > 0 ? "aktif" : "0";
  if (document.activeElement !== $("matEmissiveStrRange")) $("matEmissiveStrRange").value = m.emissiveStrength;
  $("matEmissiveStrVal").textContent = fmt(m.emissiveStrength, 1);
  setNum("matIor", m.ior);
  $("matDouble").checked = Boolean(m.doubleSided);
}
function bindStaticControls() {
  const posMap = { posX: "x", posY: "y", posZ: "z" };
  for (const [id, axis] of Object.entries(posMap)) {
    $(id).addEventListener("change", () => {
      const p = selectedPart(); if (!p) return;
      const v = parseFloat($(id).value);
      if (Number.isFinite(v)) { p.pos[axis] = v; scheduleManualApply(); }
    });
  }
  $("importMatChk").addEventListener("change", () => {
    const p = selectedPart(); if (!p) return;
    p.keepImportedMat = $("importMatChk").checked;
    renderShapeEditor();
    scheduleManualApply();
  });
  $("bevelRange").addEventListener("input", () => { const p = selectedPart(); if (!p) return; p.bevel = parseFloat($("bevelRange").value); $("bevelVal").textContent = fmt(p.bevel, 2); scheduleManualApply(); });
  $("shellRange").addEventListener("input", () => { const p = selectedPart(); if (!p) return; p.shell = parseFloat($("shellRange").value); $("shellVal").textContent = fmt(p.shell, 2); scheduleManualApply(); });
  $("subsurfSel").addEventListener("change", () => { const p = selectedPart(); if (!p) return; p.subsurf = parseInt($("subsurfSel").value, 10); scheduleManualApply(); });
  $("mirrorSel").addEventListener("change", () => { const p = selectedPart(); if (!p) return; p.mirror = $("mirrorSel").value; scheduleManualApply(); });
  $("holeChk").addEventListener("change", () => { const p = selectedPart(); if (!p) return; p.holeOn = $("holeChk").checked; scheduleManualApply(); });
  $("holeRRange").addEventListener("input", () => { const p = selectedPart(); if (!p) return; p.holeR = parseFloat($("holeRRange").value); $("holeRVal").textContent = fmt(p.holeR, 2); scheduleManualApply(); });
  for (const id of ["holeX", "holeY"]) {
    $(id).addEventListener("change", () => {
      const p = selectedPart(); if (!p) return;
      const v = parseFloat($(id).value);
      if (Number.isFinite(v)) { p[id === "holeX" ? "holeX" : "holeY"] = v; scheduleManualApply(); }
    });
  }
  $("selLayer").addEventListener("change", () => {
    const p = selectedPart(); if (!p) return;
    p.layerId = parseInt($("selLayer").value, 10);
    activeLayerId = p.layerId;
    renderParts(lastObsParts);
    scheduleManualApply();
  });
  $("btnUndoAdd").addEventListener("click", () => {
    const id = lastAddedId;
    hideUndoBar();
    if (id !== null) removePartById(id);
  });
  $("btnDismissUndo").addEventListener("click", hideUndoBar);
  $("btnAddLayer").addEventListener("click", () => {
    const n = nextLayerId++;
    const layer = { id: n, name: "Layer " + (layers.length + 1), visible: true, locked: false, color: LAYER_COLORS[(n - 1) % LAYER_COLORS.length] };
    layers.push(layer);
    activeLayerId = layer.id;
    renderParts(lastObsParts);
  });
  $("btnRenameLayer").addEventListener("click", () => {
    const row = $("layerRenameRow");
    const input = $("renameLayerInput");
    const active = layers.find((l) => l.id === activeLayerId);
    input.value = active?.name ?? "";
    row.hidden = false;
    input.focus();
    input.select();
  });
  $("btnSaveLayerName").addEventListener("click", () => {
    const active = layers.find((l) => l.id === activeLayerId);
    const name = $("renameLayerInput").value.trim().slice(0, 40);
    if (active && name) active.name = name;
    $("layerRenameRow").hidden = true;
    renderParts(lastObsParts);
    renderShapeEditor();
  });
  $("btnDeleteLayer").addEventListener("click", () => {
    if (layers.length <= 1) {
      $("activeLayerLabel").textContent = "Layer terakhir tidak bisa dihapus.";
      return;
    }
    const removeId = activeLayerId;
    layers = layers.filter((l) => l.id !== removeId);
    for (const p of manualParts) {
      if (p.layerId === removeId) p.layerId = layers[0].id;
    }
    activeLayerId = layers[0].id;
    collapsedLayers.delete(removeId);
    $("layerRenameRow").hidden = true;
    renderParts(lastObsParts);
    renderShapeEditor();
    if (mode === "manual") scheduleManualApply();
  });
  $("selName").addEventListener("change", () => {
    const p = selectedPart(); if (!p) return;
    const cleaned = $("selName").value.replace(/[^A-Za-z0-9_]/g, "_").replace(/^([0-9])/, "bentuk_$1") || "bentuk";
    p.name = uniqueNameForRename(cleaned, p.id);
    $("selName").value = p.name;
    renderParts(lastObsParts);
    scheduleManualApply();
  });
  $("textParam").addEventListener("change", () => {
    const p = selectedPart(); if (!p || p.type !== "text") return;
    p.params.text = $("textParam").value;
    scheduleManualApply();
  });
  $("btnDuplicate").addEventListener("click", () => {
    const p = selectedPart(); if (!p) return;
    const copy = JSON.parse(JSON.stringify(p));
    copy.id = nextId++;
    copy.name = uniqueName(p.name + "_copy");
    copy.pos.x += Math.max(0.5, approxMax(p) * 0.75);
    manualParts.splice(manualParts.indexOf(p) + 1, 0, copy);
    selectedId = copy.id;
    renderShapeEditor();
    scheduleManualApply();
  });
  $("btnDeletePart").addEventListener("click", () => {
    const p = selectedPart(); if (!p) return;
    manualParts = manualParts.filter((x) => x.id !== p.id);
    selectedId = manualParts.length ? manualParts[manualParts.length - 1].id : null;
    renderShapeEditor();
    scheduleManualApply();
  });
  const matInput = () => {
    const p = selectedPart(); if (!p) return;
    p.material.presetId = null;
    renderMatPresets();
    scheduleManualApply();
  };
  $("matName").addEventListener("change", () => { const p = selectedPart(); if (!p) return; p.material.name = $("matName").value.trim() || "material"; scheduleManualApply(); });
  $("matColor").addEventListener("input", () => { const p = selectedPart(); if (!p) return; p.material.color = hexToRgb($("matColor").value); $("matColorVal").textContent = $("matColor").value; matInput(); });
  const pctBind = (rangeId, valId, key) => {
    $(rangeId).addEventListener("input", () => {
      const p = selectedPart(); if (!p) return;
      p.material[key] = parseFloat($(rangeId).value) / 100;
      $(valId).textContent = $(rangeId).value + "%";
      matInput();
    });
  };
  pctBind("matMetalRange", "matMetalVal", "metallic");
  pctBind("matRoughRange", "matRoughVal", "roughness");
  pctBind("matAlphaRange", "matAlphaVal", "alpha");
  pctBind("matTransRange", "matTransVal", "transmission");
  $("matEmissiveColor").addEventListener("input", () => { const p = selectedPart(); if (!p) return; p.material.emissive = hexToRgb($("matEmissiveColor").value); matInput(); });
  $("matEmissiveStrRange").addEventListener("input", () => {
    const p = selectedPart(); if (!p) return;
    p.material.emissiveStrength = parseFloat($("matEmissiveStrRange").value);
    $("matEmissiveStrVal").textContent = fmt(p.material.emissiveStrength, 1);
    $("matEmissiveVal").textContent = p.material.emissiveStrength > 0 ? "aktif" : "0";
    matInput();
  });
  $("matIor").addEventListener("change", () => { const p = selectedPart(); if (!p) return; const v = parseFloat($("matIor").value); if (Number.isFinite(v)) { p.material.ior = v; scheduleManualApply(); } });
  $("matDouble").addEventListener("change", () => { const p = selectedPart(); if (!p) return; p.material.doubleSided = $("matDouble").checked; scheduleManualApply(); });
}
function uniqueNameForRename(cleaned, excludeId) {
  let candidate = cleaned;
  let i = 2;
  while (manualParts.some((p) => p.name === candidate && p.id !== excludeId)) candidate = cleaned + "_" + i++;
  return candidate;
}

/* ---------- inti engine (sama seperti v2) ---------- */
function insertAtCursor(text) {
  const start = codeBox.selectionStart ?? codeBox.value.length;
  const end = codeBox.selectionEnd ?? codeBox.value.length;
  const sep = codeBox.value.length && !codeBox.value.slice(0, start).endsWith("\n") ? "\n" : "";
  codeBox.value = codeBox.value.slice(0, start) + sep + text + codeBox.value.slice(end);
  const caret = (codeBox.value.slice(0, start) + sep + text).length;
  markDirty();
  codeBox.focus();
  codeBox.setSelectionRange(caret, caret);
  codeBox.scrollTop = codeBox.scrollHeight;
}
function lastAssignedName() {
  const matches = [...codeBox.value.matchAll(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/gm)];
  const named = matches.map((m) => m[1]).filter((n) => !n.startsWith("_"));
  if (named.length) return named[named.length - 1];
  return lastPart;
}
function updateStatsFromObs(obs) {
  const parts = obs.parts ?? {};
  lastObsParts = parts;
  partNames = Object.keys(parts).sort();
  let verts = 0, faces = 0, nm = 0, allWt = true;
  for (const inv of Object.values(parts)) {
    verts += inv.verts ?? 0;
    faces += inv.faces ?? 0;
    nm += inv.non_manifold_edges ?? 0;
    if (!inv.watertight) allWt = false;
  }
  const ok = Boolean(obs.ok) && allWt && nm === 0;
  stWt.textContent = partNames.length ? (ok ? "WT ok NM 0" : "WT gagal NM " + nm) : "BELUM ADA PART";
  stWt.className = "wt " + (ok ? "ok" : "bad");
  stStats.textContent = `Verts: ${verts} Faces: ${faces} Parts: ${partNames.length}`;
  stMs.textContent = `${fmt(obs.elapsed_ms ?? 0, 2)} ms`;
  try {
    const sync = session ? session.syncStatus() : null;
    if (sync) {
      lastRev = sync.rev;
      stRev.textContent = "rev r" + sync.rev;
      lastPart = sync.last_part ?? lastPart;
      $("syncInfo").textContent = sync.text ?? "";
    }
  } catch (_) { /* status tetap */ }
  renderTimeline();
  renderParts(parts);
  return ok;
}
function layerHeaderEl(layer) {
  const head = document.createElement("div");
  head.className = "layerhead" + (layer.id === activeLayerId ? " active" : "") + (!layer.visible ? " dimmed" : "");
  const expand = document.createElement("button");
  expand.type = "button";
  expand.className = "ltoggle";
  expand.textContent = collapsedLayers.has(layer.id) ? "Buka" : "Tutup";
  expand.setAttribute("aria-expanded", String(!collapsedLayers.has(layer.id)));
  expand.setAttribute("aria-label", (collapsedLayers.has(layer.id) ? "Buka " : "Tutup ") + layer.name);
  expand.addEventListener("click", () => {
    if (collapsedLayers.has(layer.id)) collapsedLayers.delete(layer.id);
    else collapsedLayers.add(layer.id);
    renderParts(lastObsParts);
  });
  const dot = document.createElement("span");
  dot.className = "layerdot";
  dot.style.background = layer.color;
  const nameBtn = document.createElement("button");
  nameBtn.type = "button";
  nameBtn.className = "lname" + (layer.id === activeLayerId ? " active" : "");
  const lt = document.createElement("span");
  lt.className = "lt";
  lt.textContent = layer.name;
  nameBtn.append(lt);
  nameBtn.setAttribute("aria-label", "Jadikan " + layer.name + " layer aktif");
  nameBtn.addEventListener("click", () => { activeLayerId = layer.id; renderParts(lastObsParts); });
  const eye = document.createElement("button");
  eye.type = "button";
  eye.className = "ltoggle";
  eye.textContent = layer.visible ? "Tampil" : "Sembunyi";
  eye.setAttribute("aria-pressed", String(layer.visible));
  eye.setAttribute("aria-label", (layer.visible ? "Sembunyikan layer " : "Tampilkan layer ") + layer.name);
  eye.addEventListener("click", () => { layer.visible = !layer.visible; renderParts(lastObsParts); if (mode === "manual") scheduleManualApply(); });
  const lock = document.createElement("button");
  lock.type = "button";
  lock.className = "ltoggle";
  lock.textContent = layer.locked ? "Terkunci" : "Kunci";
  lock.setAttribute("aria-pressed", String(layer.locked));
  lock.setAttribute("aria-label", (layer.locked ? "Buka kunci layer " : "Kunci layer ") + layer.name);
  lock.addEventListener("click", () => { layer.locked = !layer.locked; renderParts(lastObsParts); renderShapeEditor(); });
  head.append(expand, dot, nameBtn, eye, lock);
  return head;
}
function metricCells(inv) {
  return [
    [inv.verts, "verts"], [inv.faces, "faces"], [inv.tris, "tris"],
    [fmt(inv.volume), "volume"], [fmt(inv.surface_area), "luas"], [inv.genus, "genus"],
  ];
}
function renderParts(parts) {
  const wrap = $("outlinerList");
  wrap.textContent = "";
  const oc = $("outlCount");
  if (oc) oc.textContent = "Scene Collection · " + partNames.length + (partNames.length === 1 ? " part" : " parts");
  const layerActionsEl = $("layerActions");
  if (layerActionsEl) layerActionsEl.hidden = mode !== "manual";
  const addLayerBtn = $("btnAddLayer");
  if (addLayerBtn) addLayerBtn.hidden = mode !== "manual";
  const renameRow = $("layerRenameRow");
  if (renameRow && mode !== "manual") renameRow.hidden = true;
  if (mode === "manual") {
    const activeLayer = layers.find((l) => l.id === activeLayerId);
    const lab = $("activeLayerLabel");
    if (lab) lab.textContent = "Layer aktif: " + (activeLayer?.name ?? "-");
    if (!manualParts.length) {
      for (const layer of layers) wrap.append(layerHeaderEl(layer, parts));
      const note = document.createElement("p");
      note.className = "empty";
      note.textContent = "Scene manual kosong. Tambah bentuk di tab Bentuk, bentuk baru masuk ke layer aktif.";
      wrap.append(note);
      return;
    }
    for (const layer of layers) {
      wrap.append(layerHeaderEl(layer, parts));
      if (collapsedLayers.has(layer.id)) continue;
      const inLayer = manualParts.filter((p) => (p.layerId ?? layers[0].id) === layer.id);
      if (!inLayer.length) {
        const e = document.createElement("p");
        e.className = "empty";
        e.style.paddingLeft = "30px";
        e.textContent = "Layer ini belum berisi bentuk.";
        wrap.append(e);
        continue;
      }
      for (const p of inLayer) {
        const inv = parts[p.name];
        const row = document.createElement("div");
        row.className = "partrow";
        const b = document.createElement("button");
        b.type = "button";
        b.className = "partbtn" + (p.id === selectedId ? " active" : "") + (!isPartVisible(p) ? " dimmed" : "");
        const nm = document.createElement("span");
        nm.className = "pname";
        nm.textContent = p.name;
        const sub = document.createElement("span");
        sub.className = "psub";
        const matLabel = p.type === "load" && p.keepImportedMat ? `material bawaan ${p.params.assetName ?? ""}` : `material ${p.material.name}`;
        const stateLabel = !layer.visible ? "layer tersembunyi" : p.hidden ? "tersembunyi" : layer.locked ? "layer terkunci" : null;
        sub.textContent = inv
          ? `${SHAPES[p.type].label} · ${matLabel} · ${inv.verts} verts, ${inv.faces} faces, volume ${fmt(inv.volume)}${stateLabel ? " · " + stateLabel : ""}`
          : `${SHAPES[p.type].label} · ${matLabel} · belum dieval${stateLabel ? " · " + stateLabel : ""}`;
        b.append(nm, sub);
        b.addEventListener("click", () => { selectPart(p.id); switchPanel("bentuk"); setPanelOpen(true); });
        const eye = document.createElement("button");
        eye.type = "button";
        eye.className = "ltoggle";
        eye.textContent = p.hidden ? "Sembunyi" : "Tampil";
        eye.setAttribute("aria-pressed", String(!p.hidden));
        eye.setAttribute("aria-label", (p.hidden ? "Tampilkan " : "Sembunyikan ") + p.name);
        eye.addEventListener("click", () => { p.hidden = !p.hidden; renderParts(lastObsParts); scheduleManualApply(); });
        const del = document.createElement("button");
        del.type = "button";
        del.className = "ltoggle delbtn";
        del.textContent = "Hapus";
        del.setAttribute("aria-pressed", "false");
        del.setAttribute("aria-label", "Hapus " + p.name + " dari scene");
        del.addEventListener("click", () => { hideUndoBar(); removePartById(p.id); });
        row.append(b, eye, del);
        wrap.append(row);
      }
    }
    return;
  }
  if (!partNames.length) {
    wrap.innerHTML = '<p class="empty">Belum ada part. Jalankan Eval untuk melihat invariants tiap part.</p>';
    return;
  }
  for (const name of partNames) {
    const inv = parts[name];
    const block = document.createElement("div");
    block.className = "partblock compact";
    const nm = document.createElement("span");
    nm.className = "pname";
    nm.textContent = name;
    const st = document.createElement("span");
    st.className = "pstat" + (inv.watertight && inv.non_manifold_edges === 0 ? "" : " bad");
    st.textContent = inv.watertight ? `WT ok NM ${inv.non_manifold_edges}` : `WT gagal NM ${inv.non_manifold_edges}`;
    const sub = document.createElement("span");
    sub.className = "psub";
    const sz = Array.isArray(inv.size) ? inv.size.map((x) => fmt(x, 2)).join(" x ") : "-";
    sub.textContent = `${inv.verts} verts · ${inv.faces} faces · volume ${fmt(inv.volume)} · ukuran ${sz}`;
    block.append(nm, st, sub);
    wrap.append(block);
  }
}
function renderCurrent() {
  if (!session || !partNames.length) return;
  try {
    const scene = $("chkScene").checked;
    const bytes = scene
      ? session.exportScenePngBytes(640, currentView)
      : session.exportBytes("png", { part: lastPart ?? "", size: 640, view: currentView });
    const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
    if (renderUrl) URL.revokeObjectURL(renderUrl);
    renderUrl = url;
    renderImg.src = url;
    renderImg.alt = `Render studio mode ${scene ? "scene" : "part terakhir"} pandangan ${currentView} dari engine Sculta`;
    renderImg.hidden = false;
    vpEmpty.hidden = true;
    hasRender = true;
    staleBadge.hidden = !dirty;
    if (scene) {
      const sel = selectedPart();
      objLabel.textContent = sel ? "Scene · terpilih: " + sel.name : "Scene";
    } else {
      objLabel.textContent = "Part: " + (lastPart ?? "-");
    }
  } catch (e) {
    vpEmpty.hidden = false;
    vpEmpty.textContent = `Render gagal: ${e.message || e}. Perbaiki kode lalu tekan Eval.`;
  }
}
function runEval(opts = {}) {
  if (!session) {
    setConsole("Engine belum siap. Tunggu pesan engine termuat di viewport, lalu tekan Eval lagi.", true);
    return;
  }
  setConsole("Mengevaluasi...");
  try {
    if (opts.resetFirst) {
      try { session.tx("reset"); } catch (_) { /* abaikan */ }
    }
    if (opts.fromManual) {
      for (const p of manualParts) {
        if (p.type === "load") {
          const asset = assetStore[p.params.assetKey];
          if (asset) session.insertAsset(p.params.assetKey, asset.bytes);
        }
      }
    }
    const obs = session.eval(codeBox.value, {
      strict: $("chkStrict").checked,
      unit: $("selUnit").value,
    });
    updateStatsFromObs(obs);
    let note = obs.text + (obs.ok ? "" : "\nStatus engine: tidak ok. Scene valid sebelumnya tetap dipertahankan bila strict aktif.");
    if (opts.fromManual && mode === "manual" && !restoringSnapshot) {
      appliedSnapshots.push(JSON.stringify({ parts: manualParts, layers }));
      if (appliedSnapshots.length > 40) appliedSnapshots.shift();
    }
    if (manualStale && mode === "manual") {
      mode = "code";
      selectedId = null;
      manualStale = false;
      note += "\nKode diedit manual: kembali ke mode kode. Panel Bentuk tidak lagi sinkron sampai scene manual dibuat ulang.";
      renderShapeEditor();
      updateModeInfo();
    }
    restoringSnapshot = false;
    setConsole(note, !obs.ok);
    if (!partNames.length) {
      renderImg.hidden = true;
      hasRender = false;
      vpEmpty.hidden = false;
      vpEmpty.textContent = mode === "manual"
        ? "Scene manual belum menghasilkan part. Periksa kembali ukuran dan operator di tab Bentuk."
        : "Skrip berhasil jalan tetapi belum menghasilkan part bernama. Tambahkan assignment seperti blok = box(2,2,2), lalu tekan Eval.";
    } else {
      dirty = false;
      renderCurrent();
    }
    if (!obs.ok) { stWt.textContent = "EVAL TIDAK OK"; stWt.className = "wt bad"; }
    return obs;
  } catch (e) {
    restoringSnapshot = false;
    setConsole(`Gagal eval: ${e.message || e}\nPerbaiki baris yang ditunjuk pesan engine, lalu tekan Eval lagi.`, true);
    stWt.textContent = "ERROR";
    stWt.className = "wt bad";
    if (!hasRender) {
      vpEmpty.hidden = false;
      vpEmpty.textContent = `Eval gagal: ${e.message || e}. Perbaiki kode lalu tekan Eval.`;
    }
    return { ok: false, text: String(e.message || e), parts: {} };
  }
}
function afterTx(message) {
  try {
    const obs = session.inspect();
    updateStatsFromObs(obs);
    setConsole(message + "\n" + (obs.text ?? ""));
    dirty = false;
    if (partNames.length) renderCurrent();
    else { renderImg.hidden = true; hasRender = false; vpEmpty.hidden = false; vpEmpty.textContent = "Tidak ada part pada revisi ini. Tekan Eval untuk menjalankan skrip editor."; }
  } catch (e) {
    setConsole(`Tx selesai tetapi inspeksi gagal: ${e.message || e}`, true);
  }
}
function undoManual() {
  if (appliedSnapshots.length < 2) { setConsole("Belum ada snapshot bentuk sebelumnya untuk undo."); return; }
  appliedSnapshots.pop();
  const prev = appliedSnapshots[appliedSnapshots.length - 1];
  restoringSnapshot = true;
  const snapData = JSON.parse(prev);
  if (Array.isArray(snapData)) {
    manualParts = snapData;
  } else {
    manualParts = snapData.parts ?? [];
    if (Array.isArray(snapData.layers) && snapData.layers.length) {
      layers = snapData.layers;
      if (!layers.some((l) => l.id === activeLayerId)) activeLayerId = layers[0].id;
    }
  }
  selectedId = manualParts.length ? manualParts[manualParts.length - 1].id : null;
  renderShapeEditor();
  applyManual();
}

/* ---------- gizmo transformasi: pindah, putar, skala ---------- */
const GC = { x: 220, y: 150 };
const AXIS_COLORS = { x: "#ff6b5e", y: "#35c93a", z: "#5ea2ff" };
const VIEW_VECTORS = {
  iso: { x: [0.87, 0.5], y: [-0.87, 0.5], z: [0, -1] },
  front: { x: [1, 0], y: [0.42, 0.42], z: [0, -1] },
  top: { x: [1, 0], y: [0, -1], z: [0.42, 0.42] },
  right: { x: [0.42, 0.42], y: [-1, 0], z: [0, -1] },
  left: { x: [0.42, 0.42], y: [1, 0], z: [0, -1] },
  back: { x: [-1, 0], y: [-0.42, 0.42], z: [0, -1] },
};
function axisVec(axis) {
  const table = VIEW_VECTORS[currentView === "quad" ? "iso" : currentView] ?? VIEW_VECTORS.iso;
  const v = table[axis] ?? [1, 0];
  const len = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / len, v[1] / len];
}
function syncTransformInputs() {
  const p = selectedPart();
  if (!p) return;
  const setNum = (id, v) => { const el = $(id); if (el && document.activeElement !== el) el.value = Math.round(v * 100) / 100; };
  setNum("posX", p.pos.x); setNum("posY", p.pos.y); setNum("posZ", p.pos.z);
  for (const axis of ["x", "y", "z"]) {
    const r = dynRefs.rot[axis];
    if (r?.range && document.activeElement !== r.range) r.range.value = p.rot[axis];
    if (r?.num && document.activeElement !== r.num) r.num.value = p.rot[axis];
    const sref = dynRefs.scale[axis];
    const sv = typeof p.scale === "number" ? p.scale : p.scale[axis];
    if (sref?.range && document.activeElement !== sref.range) sref.range.value = sv;
    if (sref?.num && document.activeElement !== sref.num) sref.num.value = Math.round(sv * 100) / 100;
  }
}
function cubePoints(cx, cy, s) {
  const pts = [[0, -1.1], [0.95, -0.55], [0.95, 0.55], [0, 1.05], [-0.95, 0.55], [-0.95, -0.55]];
  return pts.map(([dx, dy]) => `${(cx + dx * s).toFixed(1)},${(cy + dy * s).toFixed(1)}`).join(" ");
}
function buildGizmo() {
  const root = $("gizmoRoot");
  const p = selectedPart();
  const show = Boolean(gizmoMode && p && mode === "manual" && !isPartLocked(p));
  $("gizmo3d").hidden = !show;
  document.querySelectorAll("[data-gmode]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.gmode === gizmoMode));
    b.disabled = !(p && mode === "manual" && !isPartLocked(p));
  });
  root.textContent = "";
  if (!show) return;
  const C = GC;
  let markup = "";
  if (gizmoMode === "move") {
    for (const axis of ["x", "y", "z"]) {
      const u = axisVec(axis);
      const col = AXIS_COLORS[axis];
      const s = [C.x + u[0] * 16, C.y + u[1] * 16];
      const e = [C.x + u[0] * 82, C.y + u[1] * 82];
      const tip = [C.x + u[0] * 98, C.y + u[1] * 98];
      const b1 = [tip[0] - u[0] * 20 - u[1] * 11, tip[1] - u[1] * 20 + u[0] * 11];
      const b2 = [tip[0] - u[0] * 20 + u[1] * 11, tip[1] - u[1] * 20 - u[0] * 11];
      const val = Math.round(p.pos[axis] * 100) / 100;
      markup += `<g class="ghandle" data-kind="move" data-axis="${axis}" tabindex="0" role="slider" aria-label="Geser sumbu ${axis.toUpperCase()}. Seret panah ${axis.toUpperCase()}, atau fokus lalu tekan panah kiri kanan." aria-valuetext="${val}">
        <line class="hit" x1="${s[0]}" y1="${s[1]}" x2="${e[0]}" y2="${e[1]}"/>
        <line x1="${s[0]}" y1="${s[1]}" x2="${e[0]}" y2="${e[1]}" stroke="rgba(10,10,10,.55)" stroke-width="11" stroke-linecap="round"/>
        <line x1="${s[0]}" y1="${s[1]}" x2="${e[0]}" y2="${e[1]}" stroke="${col}" stroke-width="7" stroke-linecap="round"/>
        <polygon points="${tip[0]},${tip[1]} ${b1[0]},${b1[1]} ${b2[0]},${b2[1]}" fill="${col}" stroke="#141414" stroke-width="2"/>
        <circle class="fring" cx="${tip[0]}" cy="${tip[1]}" r="18"/>
      </g>`;
    }
  } else if (gizmoMode === "rotate") {
    const transforms = { x: `rotate(-30 ${C.x} ${C.y})`, y: `rotate(30 ${C.x} ${C.y})`, z: "" };
    const offsets = { x: 60, y: 300, z: 430 };
    for (const axis of ["x", "y", "z"]) {
      const col = AXIS_COLORS[axis];
      const val = Math.round(p.rot[axis]);
      markup += `<g class="ghandle" data-kind="rotate" data-axis="${axis}" tabindex="0" role="slider" aria-label="Putar mengelilingi sumbu ${axis.toUpperCase()}. Seret cincin ${axis.toUpperCase()}, atau fokus lalu tekan panah kiri kanan." aria-valuetext="${val} derajat">
        <ellipse class="hit" cx="${C.x}" cy="${C.y}" rx="104" ry="42" transform="${transforms[axis]}"/>
        <ellipse cx="${C.x}" cy="${C.y}" rx="104" ry="42" fill="none" stroke="#9aa0a8" stroke-width="2" opacity="0.55" transform="${transforms[axis]}"/>
        <ellipse cx="${C.x}" cy="${C.y}" rx="104" ry="42" fill="none" stroke="rgba(10,10,10,.5)" stroke-width="11" stroke-dasharray="170 520" stroke-dashoffset="${offsets[axis]}" transform="${transforms[axis]}"/>
        <ellipse cx="${C.x}" cy="${C.y}" rx="104" ry="42" fill="none" stroke="${col}" stroke-width="7" stroke-dasharray="170 520" stroke-dashoffset="${offsets[axis]}" transform="${transforms[axis]}"/>
        <ellipse class="fring" cx="${C.x}" cy="${C.y}" rx="112" ry="50" transform="${transforms[axis]}"/>
      </g>`;
    }
    markup += `<circle cx="${C.x}" cy="${C.y}" r="5" fill="#e8eaed" stroke="rgba(0,0,0,.4)"/>`;
  } else if (gizmoMode === "scale") {
    for (const axis of ["x", "y", "z"]) {
      const u = axisVec(axis);
      const col = AXIS_COLORS[axis];
      const s = [C.x + u[0] * 16, C.y + u[1] * 16];
      const e = [C.x + u[0] * 84, C.y + u[1] * 84];
      const sv = typeof p.scale === "number" ? p.scale : p.scale[axis];
      markup += `<g class="ghandle" data-kind="scale" data-axis="${axis}" tabindex="0" role="slider" aria-label="Skala sumbu ${axis.toUpperCase()}. Seret kubus ${axis.toUpperCase()}, atau fokus lalu tekan panah kiri kanan." aria-valuetext="${fmt(sv, 2)} kali">
        <line class="hit" x1="${s[0]}" y1="${s[1]}" x2="${e[0]}" y2="${e[1]}"/>
        <line x1="${s[0]}" y1="${s[1]}" x2="${e[0]}" y2="${e[1]}" stroke="rgba(10,10,10,.55)" stroke-width="10" stroke-linecap="round"/>
        <line x1="${s[0]}" y1="${s[1]}" x2="${e[0]}" y2="${e[1]}" stroke="${col}" stroke-width="6" stroke-linecap="round"/>
        <rect class="hitarea" x="${e[0] - 22}" y="${e[1] - 22}" width="44" height="44"/>
        <polygon points="${cubePoints(e[0], e[1], 13)}" fill="${col}" stroke="#141414" stroke-width="2"/>
        <rect class="fring" x="${e[0] - 20}" y="${e[1] - 20}" width="40" height="40"/>
      </g>`;
    }
    markup += `<g class="ghandle" data-kind="scale-center" data-axis="" tabindex="0" role="slider" aria-label="Skala semua sumbu sekaligus. Seret kubus kuning tengah, atau fokus lalu tekan panah kiri kanan." aria-valuetext="semua sumbu">
      <rect class="hitarea" x="${C.x - 28}" y="${C.y - 28}" width="56" height="56"/>
      <polygon points="${cubePoints(C.x, C.y, 18)}" fill="#ffd23e" stroke="#141414" stroke-width="2"/>
      <rect class="fring" x="${C.x - 26}" y="${C.y - 26}" width="52" height="52"/>
    </g>`;
  }
  root.innerHTML = markup;
  root.querySelectorAll(".ghandle").forEach(bindGizmoHandle);
}
function updateGizmo() { buildGizmo(); }
function setGizmoMode(m) {
  gizmoMode = gizmoMode === m ? null : m;
  if (gizmoMode && currentView === "quad") setView("iso");
  else buildGizmo();
}
function svgPoint(evt) {
  const svg = $("gizmoSvg");
  const r = svg.getBoundingClientRect();
  return [
    (evt.clientX - r.left) / Math.max(1, r.width) * 440,
    (evt.clientY - r.top) / Math.max(1, r.height) * 300,
  ];
}
function clampScale(v) { return Math.max(0.1, Math.min(4, v)); }
function bindGizmoHandle(g) {
  const kind = g.dataset.kind;
  const axis = g.dataset.axis || "";
  let drag = null;
  g.addEventListener("pointerdown", (e) => {
    const p = selectedPart();
    if (!p || mode !== "manual") return;
    e.preventDefault();
    g.focus();
    try { g.setPointerCapture(e.pointerId); } catch (_) { /* abaikan */ }
    const [mx, my] = svgPoint(e);
    drag = {
      id: e.pointerId,
      startX: mx, startY: my,
      startAngle: Math.atan2(my - GC.y, mx - GC.x) * 180 / Math.PI,
      pos: { ...p.pos },
      rot: { ...p.rot },
      scale: typeof p.scale === "number" ? { x: p.scale, y: p.scale, z: p.scale } : { ...p.scale },
    };
  });
  g.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = selectedPart();
    if (!p) return;
    const [mx, my] = svgPoint(e);
    const dx = mx - drag.startX, dy = my - drag.startY;
    if (kind === "move") {
      const u = axisVec(axis);
      p.pos[axis] = Math.round((drag.pos[axis] + (dx * u[0] + dy * u[1]) / 70) * 100) / 100;
    } else if (kind === "rotate") {
      let d = Math.atan2(my - GC.y, mx - GC.x) * 180 / Math.PI - drag.startAngle;
      while (d > 180) d -= 360;
      while (d < -180) d += 360;
      let v = (drag.rot[axis] + d) % 360;
      if (v > 180) v -= 360;
      if (v < -180) v += 360;
      p.rot[axis] = Math.round(v);
    } else if (kind === "scale") {
      const u = axisVec(axis);
      const proj = dx * u[0] + dy * u[1];
      p.scale[axis] = clampScale(drag.scale[axis] * (1 + proj / 84));
    } else if (kind === "scale-center") {
      const r0 = Math.max(12, Math.hypot(drag.startX - GC.x, drag.startY - GC.y));
      const r1 = Math.hypot(mx - GC.x, my - GC.y);
      const f = r1 / r0;
      p.scale = { x: clampScale(drag.scale.x * f), y: clampScale(drag.scale.y * f), z: clampScale(drag.scale.z * f) };
    }
    syncTransformInputs();
    scheduleManualApply();
  });
  const endDrag = (e) => {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    drag = null;
    renderShapeEditor();
    scheduleManualApply();
  };
  g.addEventListener("pointerup", endDrag);
  g.addEventListener("pointercancel", endDrag);
  g.addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    const p = selectedPart();
    if (!p || mode !== "manual") return;
    e.preventDefault();
    const dir = (e.key === "ArrowRight" || e.key === "ArrowUp") ? 1 : -1;
    if (typeof p.scale === "number") p.scale = { x: p.scale, y: p.scale, z: p.scale };
    if (kind === "move") p.pos[axis] = Math.round((p.pos[axis] + dir * 0.1) * 100) / 100;
    else if (kind === "rotate") {
      let v = (p.rot[axis] + dir * 5) % 360;
      if (v > 180) v -= 360;
      if (v < -180) v += 360;
      p.rot[axis] = v;
    } else if (kind === "scale") p.scale[axis] = clampScale(p.scale[axis] + dir * 0.05);
    else if (kind === "scale-center") {
      p.scale = { x: clampScale(p.scale.x + dir * 0.05), y: clampScale(p.scale.y + dir * 0.05), z: clampScale(p.scale.z + dir * 0.05) };
    }
    syncTransformInputs();
    scheduleManualApply();
    buildGizmo();
    const refocus = document.querySelector(`.ghandle[data-kind="${kind}"][data-axis="${axis}"]`);
    if (refocus) refocus.focus();
  });
}
document.querySelectorAll("[data-gmode]").forEach((b) => {
  b.addEventListener("click", () => setGizmoMode(b.dataset.gmode));
});

/* ---------- impor model, tekstur, dan material ---------- */
function importMsg(text) {
  const el = $("importMsg");
  if (el) el.textContent = text;
}
function ensureManualSelection() {
  if (mode !== "manual") {
    manualParts = [];
    appliedSnapshots = [];
    selectedId = null;
  }
  if (!selectedPart()) addPart("box");
  return selectedPart();
}
function createImportedPart(file, bytes) {
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  if (!["glb", "obj", "stl"].includes(ext)) {
    importMsg(`Format .${ext} tidak didukung. Pakai .glb, .obj, atau .stl.`);
    return;
  }
  if (file.size > 15 * 1024 * 1024) {
    importMsg(`Berkas ${file.name} terlalu besar (${file.size} byte, batas prototipe 15 MB).`);
    return;
  }
  activateManual(false);
  const base = file.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]/g, "_") || "model";
  let key = base;
  let i = 2;
  while (assetStore[key]) key = base + "_" + i++;
  assetStore[key] = { bytes, fileName: file.name };
  const part = {
    id: nextId++,
    type: "load",
    layerId: activeLayerId,
    hidden: false,
    name: uniqueName("impor_" + base.slice(0, 24)),
    params: { assetKey: key, assetName: file.name },
    pos: { x: 0, y: 0, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
    keepImportedMat: true,
    bevel: 0, shell: 0, subsurf: 0, mirror: "",
    holeOn: false, holeR: 0.25, holeX: 0, holeY: 0,
    material: clonePreset("baja"),
  };
  manualParts.push(part);
  selectedId = part.id;
  switchPanel("bentuk");
  renderShapeEditor();
  scheduleManualApply();
  importMsg(`Model ${file.name} (${file.size} byte) dimasukkan sebagai part ${part.name} dengan material bawaan berkas.`);
}
async function imageAverageColor(file) {
  const size = 24;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  let sw = 0, sh = 0;
  let draw = null;
  try {
    const bmp = await createImageBitmap(file);
    sw = bmp.width; sh = bmp.height;
    draw = () => { const s = Math.min(sw, sh); ctx.drawImage(bmp, (sw - s) / 2, (sh - s) / 2, s, s, 0, 0, size, size); if (bmp.close) bmp.close(); };
  } catch (_) { /* lanjut ke jalur Image */ }
  if (!draw) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error("browser tidak bisa membaca gambar ini"));
        img.src = url;
      });
      sw = img.naturalWidth; sh = img.naturalHeight;
      draw = () => { const s = Math.min(sw, sh); ctx.drawImage(img, (sw - s) / 2, (sh - s) / 2, s, s, 0, 0, size, size); };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  draw();
  const data = ctx.getImageData(0, 0, size, size).data;
  let r = 0, g = 0, b = 0, a = 0, count = 0, total = 0;
  for (let i = 0; i < data.length; i += 4) {
    total++;
    a += data[i + 3];
    if (data[i + 3] > 10) { r += data[i]; g += data[i + 1]; b += data[i + 2]; count++; }
  }
  if (!count) throw new Error("gambar tidak memiliki piksel yang terlihat");
  return {
    color: [r / count / 255, g / count / 255, b / count / 255],
    alpha: a / (total * 255),
  };
}
function clamp01(v, fallback) {
  const x = Number(v);
  return Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : fallback;
}
function parseColorValue(v, fallback) {
  if (Array.isArray(v) && v.length >= 3) {
    const raw = v.slice(0, 3).map(Number);
    if (raw.some((x) => !Number.isFinite(x))) throw new Error("warna array harus berisi angka");
    const div = raw.some((x) => x > 1) ? 255 : 1;
    return raw.map((x) => Math.max(0, Math.min(1, x / div)));
  }
  if (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim())) return hexToRgb(v.trim());
  if (v === undefined) return [...fallback];
  throw new Error("format warna tidak dikenal (pakai array [r,g,b] 0-1 atau string #rrggbb)");
}
function normalizeImportedMaterial(obj, current) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new Error("JSON material harus berupa objek, bukan array atau nilai tunggal");
  const m = { ...current, color: [...current.color], emissive: [...current.emissive], presetId: null };
  const applied = [];
  if (obj.name !== undefined) { m.name = String(obj.name).replace(/["\\]/g, "").trim().slice(0, 40) || "material"; applied.push("name"); }
  if (obj.color !== undefined) { m.color = parseColorValue(obj.color, m.color); applied.push("color"); }
  if (obj.metallic !== undefined) { m.metallic = clamp01(obj.metallic, m.metallic); applied.push("metallic"); }
  if (obj.roughness !== undefined) { m.roughness = clamp01(obj.roughness, m.roughness); applied.push("roughness"); }
  if (obj.alpha !== undefined) { m.alpha = Math.max(0.05, clamp01(obj.alpha, m.alpha)); applied.push("alpha"); }
  if (obj.transmission !== undefined) { m.transmission = clamp01(obj.transmission, m.transmission); applied.push("transmission"); }
  if (obj.ior !== undefined) { const x = Number(obj.ior); if (Number.isFinite(x)) { m.ior = Math.max(1, Math.min(2.5, x)); applied.push("ior"); } }
  const em = obj.emissive;
  if (em !== undefined) { m.emissive = parseColorValue(em, m.emissive); applied.push("emissive"); }
  const ems = obj.emissiveStrength ?? obj.emissive_strength;
  if (ems !== undefined) { const x = Number(ems); if (Number.isFinite(x)) { m.emissiveStrength = Math.max(0, Math.min(4, x)); applied.push("emissiveStrength"); } }
  const dbl = obj.doubleSided ?? obj.double_sided;
  if (dbl !== undefined) { m.doubleSided = Boolean(dbl); applied.push("doubleSided"); }
  if (!applied.length) throw new Error("tidak ada field material yang dikenal di JSON (color, metallic, roughness, alpha, transmission, ior, emissive)");
  return { material: m, applied };
}
function bindImportControls() {
  $("modelImport").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      createImportedPart(file, bytes);
    } catch (err) {
      importMsg(`Impor model gagal: ${err.message || err}`);
    }
  });
  $("textureImport").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const avg = await imageAverageColor(file);
      const p = ensureManualSelection();
      p.material.color = avg.color;
      p.material.alpha = avg.alpha < 0.99 ? Math.max(0.05, avg.alpha) : 1;
      p.material.presetId = null;
      p.material.name = (file.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_]/g, "_") || "tekstur").slice(0, 40);
      p.keepImportedMat = false;
      renderShapeEditor();
      scheduleManualApply();
      importMsg(`Tekstur ${file.name} (${file.size} byte) dipakai sebagai warna rata-rata ${rgbToHex(avg.color)} pada part ${p.name}, bukan sebagai tekstur permukaan.`);
    } catch (err) {
      importMsg(`Impor tekstur gagal: ${err.message || err}`);
    }
  });
  $("matImport").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      const p = ensureManualSelection();
      const { material, applied } = normalizeImportedMaterial(obj, p.material);
      p.material = material;
      p.keepImportedMat = false;
      renderShapeEditor();
      scheduleManualApply();
      importMsg(`Material JSON diterapkan ke part ${p.name}. Field yang dipakai: ${applied.join(", ")}.`);
    } catch (err) {
      importMsg(`Impor material JSON gagal: ${err.message || err}`);
    }
  });
  $("btnSavePreset").addEventListener("click", () => {
    const p = selectedPart();
    if (!p) { importMsg("Pilih bentuk dulu untuk menyimpan materialnya sebagai preset."); return; }
    const m = p.material;
    const id = "custom_" + (PRESETS.filter((x) => x.id.startsWith("custom_")).length + 1);
    PRESETS.push({ id, label: m.name || id, color: [...m.color], metallic: m.metallic, roughness: m.roughness, alpha: m.alpha, transmission: m.transmission, ior: m.ior, emissive: [...m.emissive], emissiveStrength: m.emissiveStrength, doubleSided: m.doubleSided });
    p.material.presetId = id;
    renderShapeEditor();
    importMsg(`Preset "${m.name}" tersimpan untuk sesi ini. Preset kustom belum permanen antar sesi.`);
  });
}

/* ---------- tab Skill: dokumen skill Indonesia yang dibundel di APK ---------- */
const SKILL_FILES = [
  ["Skill utama", "SKILL.md"],
  ["Alur kerja", "references/01-workflow.md"],
  ["Bahasa Sculta", "references/02-sculta-language.md"],
  ["Pola generator", "references/03-generator-pattern.md"],
  ["Resep bangunan", "references/04-indonesian-building-recipes.md"],
  ["Koordinat dan denah", "references/05-coordinate-and-layout.md"],
  ["QA dan troubleshooting", "references/06-qa-and-troubleshooting.md"],
  ["Katalog proyek", "references/07-project-catalog.md"],
  ["Template generator", "assets/templates/generator-template.mjs"],
  ["Template builder", "assets/templates/builder-template.mjs"],
  ["Pemeriksa GLB", "scripts/check-glb.mjs"],
  ["README skill", "README.md"],
];
let skillLoaded = false;
function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function inlineMd(s) {
  let out = escapeHtml(s);
  out = out.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  return out;
}
function renderMarkdown(text) {
  const lines = String(text).split("\n");
  let html = "";
  let inFence = false;
  let fenceBuf = [];
  let listOpen = false;
  const closeList = () => { if (listOpen) { html += "</ul>"; listOpen = false; } };
  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (inFence) {
        html += "<pre><code>" + escapeHtml(fenceBuf.join("\n")) + "</code></pre>";
        fenceBuf = [];
        inFence = false;
      } else {
        closeList();
        inFence = true;
      }
      continue;
    }
    if (inFence) { fenceBuf.push(line); continue; }
    if (line.trim() === "") { closeList(); continue; }
    if (line.trimStart().startsWith("|")) {
      closeList();
      html += '<div class="mdtable">' + escapeHtml(line) + "</div>";
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      closeList();
      const lvl = Math.min(4, h[1].length + 1);
      html += `<h${lvl}>${inlineMd(h[2])}</h${lvl}>`;
      continue;
    }
    const li = line.match(/^\s*[-*]\s+(.*)$/);
    if (li) {
      if (!listOpen) { html += "<ul>"; listOpen = true; }
      html += "<li>" + inlineMd(li[1]) + "</li>";
      continue;
    }
    if (/^\s*---+\s*$/.test(line)) { closeList(); html += "<hr>"; continue; }
    if (line.trimStart().startsWith(">")) {
      closeList();
      html += "<blockquote>" + inlineMd(line.trimStart().replace(/^>\s?/, "")) + "</blockquote>";
      continue;
    }
    closeList();
    html += "<p>" + inlineMd(line) + "</p>";
  }
  if (inFence && fenceBuf.length) html += "<pre><code>" + escapeHtml(fenceBuf.join("\n")) + "</code></pre>";
  closeList();
  return html;
}
async function loadSkillFile(path, label, btn) {
  const view = $("skillView");
  document.querySelectorAll(".skillitem").forEach((b) => {
    const on = b === btn;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  });
  view.innerHTML = '<p class="empty">Memuat ' + escapeHtml(label) + "...</p>";
  try {
    const res = await fetch("./skill/" + path);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const text = await res.text();
    if (path.endsWith(".md")) {
      view.innerHTML = renderMarkdown(text);
    } else {
      view.textContent = "";
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = text;
      pre.append(code);
      const dl = document.createElement("button");
      dl.type = "button";
      dl.className = "mini";
      dl.textContent = "Unduh " + path.split("/").pop();
      dl.addEventListener("click", () => {
        const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = path.split("/").pop();
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      });
      view.append(pre, dl);
    }
  } catch (e) {
    view.innerHTML = '<p class="empty">Dokumen gagal dimuat: ' + escapeHtml(e.message || e) + ". Di APK berkas skill ini dibundel aplikasi, jadi kegagalan ini hanya terjadi bila asetnya hilang.</p>";
  }
}
function ensureSkillLoaded() {
  if (skillLoaded) return;
  skillLoaded = true;
  const list = $("skillList");
  if (!list) return;
  list.textContent = "";
  SKILL_FILES.forEach(([label, path], idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "skillitem";
    b.textContent = label;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => loadSkillFile(path, label, b));
    list.append(b);
    if (idx === 0) loadSkillFile(path, label, b);
  });
}

/* ---------- Live Bridge: agent live modeling lewat tool MCP yang sama ---------- */
let liveLogStarted = false;
function logLive(text) {
  const list = $("liveLog");
  if (!list) return;
  if (!liveLogStarted) { list.textContent = ""; liveLogStarted = true; }
  const li = document.createElement("li");
  const time = new Date().toLocaleTimeString("id-ID");
  li.textContent = `[${time}] ${text}`;
  list.prepend(li);
  while (list.children.length > 30) list.lastElementChild.remove();
}
function emitLive(type, detail) {
  const event = { type, at: new Date().toISOString(), rev: lastRev, parts: [...partNames], ...detail };
  for (const fn of [...liveSubscribers]) {
    try { fn(event); } catch (_) { /* subscriber lain tetap jalan */ }
  }
  const summary = type === "eval" ? `agent eval: parts=${partNames.join(", ") || "kosong"} rev r${lastRev}`
    : type === "export" ? `agent export: ${detail.format ?? ""}`
    : `agent ${type}`;
  logLive(summary);
}
async function runMcpTool(name, args = {}) {
  if (!session) return { text: "ERR engine belum siap", isError: true };
  try {
    if (name === "eval") {
      if (typeof args.code !== "string") return { text: "ERR argumen code wajib berupa string", isError: true };
      if (args.strict !== undefined) $("chkStrict").checked = Boolean(args.strict);
      if (args.unit) $("selUnit").value = String(args.unit);
      if (args.scene !== undefined) $("chkScene").checked = Boolean(args.scene);
      mode = "code";
      manualStale = false;
      selectedId = null;
      settingCode = true;
      codeBox.value = args.code;
      settingCode = false;
      updateGutter();
      renderShapeEditor();
      updateModeInfo();
      const obs = runEval();
      setPanelOpen(true);
      if (Array.isArray(args.out)) {
        for (const p of args.out) {
          const fmtName = String(p).split(".").pop().toLowerCase();
          if (["glb", "step", "3mf", "stl", "obj", "fbx", "svg", "png"].includes(fmtName)) doExport(fmtName);
        }
      }
      emitLive("eval", { ok: Boolean(obs?.ok) });
      return { text: String(obs?.text ?? consoleBox.textContent), isError: !obs?.ok };
    }
    if (name === "inspect") {
      if (args.topic) {
        const t = engineRef ? engineRef.specTopic(String(args.topic)) : "";
        emitLive("inspect", { topic: String(args.topic) });
        return { text: String(t), isError: !t };
      }
      if (args.part) {
        const partName = String(args.part);
        const inv = session.invariants(partName);
        const obs = session.inspect();
        updateStatsFromObs(obs);
        if (partNames.length) renderCurrent();
        emitLive("inspect", { part: partName });
        return { text: session.inspectPart(partName) + "\n" + JSON.stringify(inv, null, 2), isError: false };
      }
      const obs = session.inspect();
      updateStatsFromObs(obs);
      if (partNames.length) renderCurrent();
      emitLive("inspect", {});
      return { text: String(obs.text ?? ""), isError: false };
    }
    if (name === "tx") {
      const action = String(args.action || "");
      if (!["checkpoint", "rollback", "undo", "reset"].includes(action)) {
        return { text: `ERR action tx tidak dikenal '${action}' (valid: checkpoint, rollback, undo, reset)`, isError: true };
      }
      if (mode === "manual") {
        mode = "code";
        selectedId = null;
        manualStale = false;
      }
      const msg = session.tx(action, String(args.tag || "default"));
      if (action === "reset") { checkpoints = []; renderTimeline(); }
      if (action === "checkpoint") {
        checkpoints.push({ tag: String(args.tag || "default"), rev: session.syncStatus().rev });
        renderTimeline();
      }
      renderShapeEditor();
      updateModeInfo();
      afterTx(msg);
      emitLive("tx", { action });
      return { text: String(msg), isError: false };
    }
    if (name === "export") {
      const fmtName = String(args.format || args.path || (Array.isArray(args.paths) ? args.paths[0] : "") || "glb").split(".").pop().toLowerCase();
      if (args.scene !== undefined) $("chkScene").checked = Boolean(args.scene);
      doExport(fmtName);
      const text = $("exportInfo").textContent;
      emitLive("export", { format: fmtName });
      return { text, isError: /gagal|ditolak/i.test(text) };
    }
    return { text: `ERR tool tidak dikenal '${name}' (valid: eval, inspect, tx, export)`, isError: true };
  } catch (e) {
    return { text: `ERR ${e.message || e}`, isError: true };
  }
}
window.ScultaLive = {
  eval: (args) => runMcpTool("eval", args),
  inspect: (args) => runMcpTool("inspect", args),
  tx: (args) => runMcpTool("tx", args),
  export: (args) => runMcpTool("export", args),
  getState: () => ({
    mode,
    parts: [...partNames],
    rev: lastRev,
    selected: selectedPart()?.name ?? null,
    layers: layers.map((l) => ({ name: l.name, visible: l.visible, locked: l.locked })),
  }),
  subscribe: (fn) => { liveSubscribers.add(fn); return () => liveSubscribers.delete(fn); },
};
let mcpRunning = false;
async function registerTauriBridge() {
  const tauri = window.__TAURI__;
  if (!tauri?.event?.listen || !tauri?.core?.invoke) return;
  try {
    await tauri.event.listen("mcp://tool-call", async (event) => {
      const payload = event.payload || {};
      const res = await runMcpTool(payload.name, payload.arguments || {});
      try {
        await tauri.core.invoke("mcp_respond", { requestId: payload.requestId, text: res.text, isError: Boolean(res.isError) });
      } catch (_) { /* server mungkin sudah berhenti */ }
    });
    logLive("Jembatan Tauri terdaftar: panggilan MCP dari server Rust akan masuk lewat event mcp://tool-call.");
  } catch (e) {
    logLive("Jembatan Tauri gagal terdaftar: " + (e.message || e));
  }
}
function bindLiveControls() {
  $("btnGenToken").addEventListener("click", () => {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    $("mcpToken").value = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  });
  document.querySelectorAll("[data-live-sim]").forEach((b) => {
    b.addEventListener("click", async () => {
      const what = b.dataset.liveSim;
      if (what === "scene") {
        setPanelOpen(true);
        switchPanel("code");
        const res = await runMcpTool("eval", {
          strict: true,
          code: [
            'agent_gear = gear(14, module=0.18, h=0.5, bore=0.2) | mat("kuningan", color=(0.82, 0.66, 0.28), metallic=0.88, roughness=0.28)',
            'agent_torus = torus(0.7, 0.22) | mat("kaca", color=(0.85, 0.95, 1), metallic=0, roughness=0.08, alpha=0.18, transmission=0.85, ior=1.5, double_sided=true) | move(3, 0, 0.22)',
            'agent_blok = box(1.6, 1, 0.4) | bevel(vertical, 0.08, segs=2) | mat("kayu", color=(0.62, 0.45, 0.3), roughness=0.8) | move(-3, 0, 0.2)',
          ].join("\n"),
        });
        logLive("Simulasi agent selesai: " + String(res.text).split("\n")[0]);
      } else if (what === "inspect") {
        const res = await runMcpTool("inspect", {});
        logLive("Simulasi agent inspect: " + String(res.text).split("\n")[0]);
      } else if (what === "export") {
        const res = await runMcpTool("export", { format: "png", scene: true });
        logLive("Simulasi agent export: " + res.text);
      }
    });
  });
  $("btnMcpServer").addEventListener("click", async () => {
    const statusEl = $("mcpServerStatus");
    const label = $("mcpStateLabel");
    const btn = $("btnMcpServer");
    const invoke = window.__TAURI__?.core?.invoke;
    if (!invoke) {
      statusEl.textContent = "Prototipe browser tidak bisa membuka socket. Di APK final tombol ini menjalankan server Rust di 127.0.0.1:38471. Untuk sekarang pakai Live Bridge window.ScultaLive dan tombol simulasi di atas.";
      label.textContent = "prototipe browser";
      logLive("Tombol server MCP ditekan di prototipe browser: socket tidak dibuka, Live Bridge yang aktif.");
      return;
    }
    try {
      if (mcpRunning) {
        await invoke("mcp_stop");
        mcpRunning = false;
        btn.textContent = "Hidupkan server MCP APK";
        btn.setAttribute("aria-pressed", "false");
        label.textContent = "mati";
        statusEl.textContent = "Server MCP APK berhenti. Agent eksternal tidak bisa terhubung.";
        logLive("Server MCP APK berhenti.");
      } else {
        const token = $("mcpToken").value.trim();
        if (!token) {
          statusEl.textContent = "Isi token dulu (tombol Buat token), baru hidupkan server.";
          return;
        }
        await invoke("mcp_start", { port: 38471, token });
        mcpRunning = true;
        btn.textContent = "Matikan server MCP APK";
        btn.setAttribute("aria-pressed", "true");
        label.textContent = "berjalan 127.0.0.1:38471";
        statusEl.textContent = "Server MCP berjalan di 127.0.0.1:38471 dengan token wajib. Agent di laptop atau Termux bisa terhubung sekarang.";
        logLive("Server MCP APK berjalan di 127.0.0.1:38471.");
      }
    } catch (e) {
      statusEl.textContent = "Server MCP gagal: " + (e.message || e);
      logLive("Server MCP gagal: " + (e.message || e));
    }
  });
}

/* ---------- wiring UI ---------- */
$("btnEval").addEventListener("click", () => runEval());
function renderTimeline() {
  const track = $("timelineTrack");
  if (!track) return;
  track.textContent = "";
  if (!checkpoints.length) {
    const s = document.createElement("span");
    s.className = "tl-empty";
    s.textContent = "Belum ada checkpoint";
    track.append(s);
  }
  for (const cp of checkpoints) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tl-dot";
    b.textContent = `${cp.tag} · r${cp.rev}`;
    b.setAttribute("aria-label", `Kembali ke checkpoint ${cp.tag} revisi ${cp.rev}`);
    b.addEventListener("click", () => {
      if (!session) return setConsole("Engine belum siap.", true);
      try {
        const msg = session.tx("rollback", cp.tag);
        if (mode === "manual") {
          mode = "code";
          selectedId = null;
          manualStale = false;
        }
        renderShapeEditor();
        updateModeInfo();
        afterTx(msg);
      } catch (e) { setConsole(String(e.message || e), true); }
    });
    track.append(b);
  }
  const cur = document.createElement("span");
  cur.className = "tl-dot current";
  cur.textContent = "sekarang r" + lastRev;
  track.append(cur);
}
function doCheckpoint() {
  if (!session) return setConsole("Engine belum siap.", true);
  try {
    checkpointSeq++;
    const tag = "titik" + checkpointSeq;
    const msg = session.tx("checkpoint", tag);
    const revNow = session.syncStatus().rev;
    lastRev = revNow;
    checkpoints.push({ tag, rev: revNow });
    renderTimeline();
    setConsole(msg);
    stRev.textContent = "rev r" + revNow;
  } catch (e) { setConsole(String(e.message || e), true); }
}
$("btnCheckpoint").addEventListener("click", doCheckpoint);
$("btnTimelineCheckpoint").addEventListener("click", doCheckpoint);
$("btnUndo").addEventListener("click", () => {
  if (!session) return setConsole("Engine belum siap.", true);
  if (mode === "manual") return undoManual();
  try { const t = session.tx("undo"); afterTx(t); }
  catch (e) { setConsole(String(e.message || e), true); }
});
$("btnReset").addEventListener("click", () => {
  if (!session) return setConsole("Engine belum siap.", true);
  try {
    const t = session.tx("reset");
    checkpoints = [];
    renderTimeline();
    if (mode === "manual") {
      manualParts = [];
      layers = [{ id: 1, name: "Scene Collection", visible: true, locked: false, color: "#f07d1e" }];
      activeLayerId = 1;
      nextLayerId = 2;
      collapsedLayers.clear();
      selectedId = null;
      appliedSnapshots = [];
      settingCode = true;
      codeBox.value = "";
      settingCode = false;
      updateGutter();
      lastPart = null;
      const obs = session.inspect();
      updateStatsFromObs(obs);
      renderImg.hidden = true;
      hasRender = false;
      vpEmpty.hidden = false;
      vpEmpty.textContent = "Scene manual kosong. Tambah bentuk di tab Bentuk untuk mulai lagi.";
      renderShapeEditor();
      setConsole(t + "\nScene manual dikosongkan.");
    } else {
      lastPart = null;
      partNames = [];
      afterTx(t);
    }
  } catch (e) { setConsole(String(e.message || e), true); }
});

codeBox.addEventListener("input", () => {
  markDirty();
  if (!settingCode && mode === "manual") manualStale = true;
});
codeBox.addEventListener("scroll", () => { gutter.scrollTop = codeBox.scrollTop; });

function loadSample(name) {
  const s = SAMPLES[name];
  if (!s) return;
  mode = "code";
  manualParts = [];
  selectedId = null;
  appliedSnapshots = [];
  manualStale = false;
  settingCode = true;
  codeBox.value = s.code;
  settingCode = false;
  $("selUnit").value = s.unit;
  $("fileName").value = name;
  updateGutter();
  renderShapeEditor();
  updateModeInfo();
  runEval({ resetFirst: true });
}
$("selUnit").addEventListener("change", () => {
  if (mode === "manual") scheduleManualApply(); else markDirty();
});
$("chkStrict").addEventListener("change", () => {
  if (mode === "manual") scheduleManualApply(); else markDirty();
});
$("chkScene").addEventListener("change", () => {
  const sel = selectedPart();
  objLabel.textContent = $("chkScene").checked ? (sel ? "Scene · terpilih: " + sel.name : "Scene") : "Part: " + (lastPart ?? "-");
  renderCurrent();
});

document.querySelectorAll(".paneltabs button[data-panel]").forEach((b, i, all) => {
  b.addEventListener("click", () => switchPanel(b.dataset.panel, { toggle: true }));
  b.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const dir = e.key === "ArrowRight" ? 1 : -1;
    const next = all[(i + dir + all.length) % all.length];
    switchPanel(next.dataset.panel);
    next.focus();
  });
});
$("btnPanelToggle").addEventListener("click", () => setPanelOpen(!isPanelOpen()));
$("btnPanelClose").addEventListener("click", () => { setPanelOpen(false); $("btnPanelToggle").focus(); });

const fileMenu = $("fileMenu"), btnFileMenu = $("btnFileMenu");
function setMenuOpen(open) {
  if (!fileMenu || !btnFileMenu) return;
  fileMenu.hidden = !open;
  btnFileMenu.setAttribute("aria-expanded", String(open));
}
if (btnFileMenu) {
  btnFileMenu.addEventListener("click", () => setMenuOpen(fileMenu.hidden));
  document.addEventListener("click", (e) => {
    if (!fileMenu.hidden && !e.target.closest(".filemenu-wrap")) setMenuOpen(false);
  });
  fileMenu.querySelectorAll("[data-menu-sample]").forEach((b) => {
    b.addEventListener("click", () => {
      setMenuOpen(false);
      loadSample(b.dataset.menuSample);
    });
  });
  fileMenu.querySelectorAll("[data-menu-export]").forEach((b) => {
    b.addEventListener("click", () => { setMenuOpen(false); doExport(b.dataset.menuExport); });
  });
  fileMenu.querySelectorAll("[data-menu-import]").forEach((b) => {
    b.addEventListener("click", () => { setMenuOpen(false); $("modelImport").click(); });
  });
}
document.querySelectorAll("[data-workspace]").forEach((b) => {
  b.addEventListener("click", () => {
    const w = b.dataset.workspace;
    const wsOf = (p) => ({ bentuk: "model", material: "model", export: "model", mcp: "model", code: "kode", skill: "skill" })[p];
    if (isPanelOpen() && wsOf(currentPanel) === w) {
      setPanelOpen(false);
      $("btnPanelToggle")?.focus();
      return;
    }
    setPanelOpen(true);
    switchPanel(w === "kode" ? "code" : w === "skill" ? "skill" : (wsOf(currentPanel) === "model" ? currentPanel : "bentuk"));
  });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && fileMenu && !fileMenu.hidden) {
    setMenuOpen(false);
    btnFileMenu.focus();
    return;
  }
  if (e.key !== "Escape" || !isPanelOpen()) return;
  const tag = document.activeElement?.tagName;
  if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
  setPanelOpen(false);
  $("btnPanelToggle").focus();
});

function setView(v) {
  currentView = v;
  document.querySelectorAll(".vpchip").forEach((c) => c.classList.toggle("active", c.dataset.view === v));
  renderCurrent();
  buildGizmo();
}
document.querySelectorAll("[data-view]").forEach((b) => {
  b.addEventListener("click", () => setView(b.dataset.view));
});
$("btnGuides").addEventListener("click", () => {
  const pressed = $("btnGuides").getAttribute("aria-pressed") !== "true";
  $("btnGuides").setAttribute("aria-pressed", String(pressed));
  guides.hidden = !pressed;
});

document.querySelectorAll("[data-shape]").forEach((b) => {
  b.addEventListener("click", () => addPart(b.dataset.shape));
});
document.querySelectorAll("[data-tool]").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll("[data-tool]").forEach((x) => x.classList.toggle("active", x === b));
    const tool = b.dataset.tool;
    if (tool === "focus") { setPanelOpen(true); switchPanel("code"); codeBox.focus(); return; }
    if (tool === "baru") { setPanelOpen(true); switchPanel("bentuk"); return; }
    if (tool === "box" || tool === "cyl" || tool === "gear") { addPart(tool); return; }
    if (tool === "bevel" || tool === "cut") {
      const sel = selectedPart();
      if (mode === "manual" && sel) {
        if (tool === "bevel") sel.bevel = sel.bevel > 0.001 ? 0 : 0.08;
        if (tool === "cut") sel.holeOn = !sel.holeOn;
        renderShapeEditor();
        scheduleManualApply();
        return;
      }
      const target = lastAssignedName();
      if (!target) {
        setPanelOpen(true);
        switchPanel("code");
        setConsole("Belum ada nama part di editor. Tambahkan assignment seperti blok = box(2,2,2) dulu, lalu tekan Eval.", true);
        codeBox.focus();
        return;
      }
      if (tool === "bevel") insertAtCursor(`${target} = ${target}\n  | bevel(vertical, 0.2, segs=2)`);
      if (tool === "cut") insertAtCursor(`${target} = ${target}\n  | cut(cyl(0.5, 10))`);
    }
  });
});

function doExport(fmtName) {
    const info = $("exportInfo");
    if (!session || !partNames.length) {
      setPanelOpen(true);
      switchPanel("code");
      setConsole("Belum ada hasil eval yang bisa diekspor. Tekan Eval dulu sampai viewport menampilkan model.", true);
      info.textContent = "Ekspor ditolak: belum ada part dari eval terakhir. Tekan Eval dulu.";
      return;
    }
    const scene = $("chkScene").checked;
    const base = ($("fileName").value.trim() || "model").replace(/[^\w-]+/g, "_");
    try {
      let bytes, mime = "application/octet-stream";
      if (fmtName === "png") {
        bytes = scene ? session.exportScenePngBytes(640, currentView) : session.exportBytes("png", { part: lastPart ?? "", size: 640, view: currentView });
        mime = "image/png";
      } else if (fmtName === "svg") {
        bytes = new TextEncoder().encode(scene ? session.exportSceneSvg() : new TextDecoder().decode(session.exportBytes("svg", { part: lastPart ?? "" })));
        mime = "image/svg+xml";
      } else if (fmtName === "fbx") {
        const glbBytes = scene ? session.exportSceneBytes("glb") : session.exportBytes("glb", { part: lastPart ?? "" });
        bytes = convertGlbToFbx(glbBytes instanceof Uint8Array ? glbBytes : new Uint8Array(glbBytes));
        mime = "application/octet-stream";
      } else {
        bytes = scene ? session.exportSceneBytes(fmtName) : session.exportBytes(fmtName, { part: lastPart ?? "" });
        mime = fmtName === "glb" ? "model/gltf-binary" : "application/octet-stream";
      }
      const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${base}.${fmtName}`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      info.textContent = `Diunduh ${base}.${fmtName} (${bytes.length} byte, mode ${scene ? "scene" : "part " + lastPart}, pandangan ${currentView}).`;
    } catch (e) {
      info.textContent = `Ekspor .${fmtName} gagal: ${e.message || e}`;
    }
}
document.querySelectorAll("[data-fmt]").forEach((b) => {
  b.addEventListener("click", () => doExport(b.dataset.fmt));
});

$("btnCopyCfg").addEventListener("click", async () => {
  const msg = $("copyMsg");
  try {
    await navigator.clipboard.writeText($("mcpCfg").value);
    msg.textContent = "Tersalin.";
  } catch (_) {
    msg.textContent = "Penyalinan otomatis gagal. Blok teks di kotak konfigurasi lalu salin manual.";
  }
});

function applyInitialPanelState() {
  if (window.matchMedia("(min-width: 700px)").matches) setPanelOpen(false);
}

async function init() {
  bindStaticControls();
  bindImportControls();
  bindLiveControls();
  registerTauriBridge();
  applyInitialPanelState();
  renderTimeline();
  renderShapeEditor();
  updateModeInfo();
  settingCode = true;
  codeBox.value = SAMPLES.flange.code;
  settingCode = false;
  $("selUnit").value = SAMPLES.flange.unit;
  updateGutter();
  try {
    const res = await fetch("./sculta.wasm");
    if (!res.ok) throw new Error("HTTP " + res.status + " saat mengambil sculta.wasm");
    const bytes = await res.arrayBuffer();
    const engine = await loadSculta(bytes);
    engineRef = engine;
    session = engine.createSession();
    if (mode === "manual") applyManual();
    else runEval({ resetFirst: true });
  } catch (e) {
    vpEmpty.hidden = false;
    vpEmpty.textContent = `Engine gagal dimuat: ${e.message || e}. Prototipe ini perlu dibuka lewat server lokal atau dibundel di APK.`;
    stWt.textContent = "ENGINE: error";
    stWt.className = "wt bad";
    setConsole(`Engine gagal dimuat: ${e.message || e}\nDi APK berkas wasm dibundel aplikasi, jadi jalur ini tidak bergantung jaringan.`, true);
  }
}
init();
