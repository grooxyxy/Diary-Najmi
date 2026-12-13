import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadSculta } from './node_modules/sculta-3d/lib/index.mjs';

// TEMPLATE generator Sculta standalone (varian A).
// Cara pakai: salin file ini ke root folder sculta/ (di samping node_modules/),
// ganti ROOT, output, palette, dan isi bangunannya, lalu jalankan:
//   node sculta/buat-<model>.mjs
// Semua ukuran meter. Sumber Sculta Z-up; GLB hasil ekspor Y-up.

const output = new URL('./template_model', import.meta.url); // -> template_model.{sculta,glb,png,svg}
const ROOT = 'Template_Rumah';
const code = ['units("m")'];
const names = new Set();
const f = value => Number(value.toFixed(6));
const vec = values => `(${values.map(f).join(',')})`;
const list = values => `[${values.map(vec).join(',')}]`;
let uid = 0;
const uniq = stem => `${stem}_${++uid}`;

const palette = {
  cream: [0.90, 0.86, 0.76], white: [0.96, 0.94, 0.88], sage: [0.38, 0.53, 0.44],
  concrete: [0.66, 0.66, 0.61], darkConcrete: [0.44, 0.48, 0.45], paving: [0.70, 0.68, 0.61],
  road: [0.36, 0.39, 0.38], grass: [0.45, 0.60, 0.34], leaf: [0.26, 0.43, 0.25],
  soil: [0.32, 0.26, 0.19], wood: [0.50, 0.33, 0.19], woodDark: [0.34, 0.21, 0.12],
  glass: [0.20, 0.34, 0.36], steel: [0.20, 0.24, 0.23], zinc: [0.60, 0.67, 0.63],
  chrome: [0.70, 0.74, 0.72], brass: [0.72, 0.55, 0.28],
  roof: [0.65, 0.30, 0.19], roofLight: [0.75, 0.38, 0.25], roofDark: [0.56, 0.26, 0.18],
  terracotta: [0.68, 0.37, 0.24], rubber: [0.10, 0.12, 0.12],
};
function finish(material, group) {
  const metal = ['steel', 'zinc', 'chrome', 'brass'].includes(material);
  const rough = material === 'glass' ? 0.35 : metal ? 0.44 : 0.82;
  return ` | mat("${material}",color=${vec(palette[material])},roughness=${rough},metallic=${metal ? 0.4 : 0}) | group("${ROOT}/${group}")`;
}
function part(name, expression, material, group) {
  assert(!names.has(name), `Nama bagian berulang: ${name}`);
  names.add(name);
  code.push(`${name} = ${expression}${finish(material, group)}`);
}
function box(name, size, at, material, group, operations = '') {
  assert(size.every(n => n > 0), `Ukuran tidak valid: ${name}`);
  part(name, `box${vec(size)}${operations} | move${vec(at)}`, material, group);
}
function cylinder(name, radius, height, at, material, group, axis = 'z', segs = 16) {
  part(name, `cyl(${f(radius)},${f(height)},segs=${segs},axis=${axis}) | move${vec(at)}`, material, group);
}
function tube(name, points, radius, material, group) {
  part(name, `tube(${list(points)},r=${radius})`, material, group);
}
function repeat(name, expression, positions, material, group, rotations) {
  assert(positions.length > 0 && !names.has(name), `Repeat tidak valid: ${name}`);
  names.add(name);
  code.push(`_${name} = ${expression}${finish(material, group)}`);
  code.push(`inst(_${name},at=${list(positions)}${rotations ? `,rot=${list(rotations)}` : ''},group="${ROOT}/${group}",name="${name}")`);
}
function plant(id, at, scale = 1) {
  const g = `Tanaman/Pot_${id}`;
  const [x, y, z] = at;
  part(`pot_${id}`, `cone(${f(0.16 * scale)},${f(0.23 * scale)},${f(0.35 * scale)},segs=16) | move${vec([x, y, z + 0.175 * scale])}`, 'terracotta', g);
  cylinder(`tanah_pot_${id}`, 0.21 * scale, 0.02, [x, y, z + 0.34 * scale], 'soil', g, 'z', 16);
  const leaf = `extrude2d([(-0.02,0),(0.11,0.25),(0.10,0.52),(0,0.82),(-0.10,0.52),(-0.11,0.25)],-0.012,0.012) | rot(90,0,0) | scale(${scale},${scale},${scale})`;
  const rotations = Array.from({ length: 7 }, (_, i) => [i % 2 ? 34 : 16, 0, i * 137.5]);
  repeat(`daun_${id}`, leaf, rotations.map(() => [x, y, z + 0.31 * scale]), 'leaf', g, rotations);
}

// ---------- Denah (angka dulu, baru kode) ----------
// Rumah 7,0 x 5,4 m, pusat x=-0,5: x -4..3, depan y=-1,2, belakang y=4,2.
// Fasad depan menghadap -Y. Satu lantai sebagai contoh minimal.
const F = 0.50;                       // lantai jadi
const H = 2.90;                       // tinggi dinding
const HX = -0.5, HY = 1.5;
const FRONT_Y = -1.2, BACK_Y = 4.2, WEST_X = -4.0, EAST_X = 3.0;
const doors = [], windows = [];

// ---------- Tapak ----------
box('alas_diorama', [12, 10, 0.30], [0, 0, -0.15], 'darkConcrete', 'Tapak');
box('rumput', [11.6, 9.6, 0.08], [0, 0.2, 0.02], 'grass', 'Tapak');
box('jalan', [12, 1.3, 0.08], [0, -4.35, 0.0], 'road', 'Tapak/Jalan');
box('jalur_setapak', [1.4, 2.7, 0.05], [-1.8, -3.05, 0.085], 'paving', 'Tapak/Paving');

// ---------- Struktur ----------
box('pondasi', [7.3, 5.7, 0.40], [HX, HY, 0.26], 'darkConcrete', 'Bangunan/Struktur');
box('lantai_dasar', [7.0, 5.4, 0.08], [HX, HY, F - 0.04], 'white', 'Bangunan/Struktur');
box('ring_balok', [7.0, 5.4, 0.15], [HX, HY, F + H + 0.075], 'white', 'Bangunan/Struktur');
box('pijakan_teras_atas', [1.4, 0.30, 0.30], [-1.8, FRONT_Y - 0.32, 0.21], 'concrete', 'Bangunan/Teras');
box('pijakan_teras_bawah', [1.4, 0.28, 0.16], [-1.8, FRONT_Y - 0.60, 0.14], 'concrete', 'Bangunan/Teras');

// ---------- Dinding berlubang ----------
// openings: {x|y, w, h, z0} ; z0 = tinggi ambang bukaan dari lantai ('F').
function dindingMenghadapX(name, yWall, floor, height, openings, group) { // depan/belakang
  const cuts = openings.map(o => ` | cut(box(${f(o.w + 0.04)},0.60,${f(o.h + 0.04)}),at=${vec([o.x, yWall, floor + o.z0 + o.h / 2])})`).join('');
  part(name, `box(7.0,0.18,${height}) | move${vec([HX, yWall, floor + height / 2])}${cuts}`, 'cream', group);
}
function dindingSamping(name, sideX, floor, height, openings, group) {
  const cuts = openings.map(o => ` | cut(box(0.60,${f(o.w + 0.04)},${f(o.h + 0.04)}),at=${vec([sideX, o.y, floor + o.z0 + o.h / 2])})`).join('');
  part(name, `box(0.18,5.04,${height}) | move${vec([sideX, HY, floor + height / 2])}${cuts}`, 'cream', group);
}
const WIN = (x, w, h, sill) => ({ x, w, h, z0: sill });
const PINTU = (x, w = 0.95, h = 2.15) => ({ x, w, h, z0: 0 });

dindingMenghadapX('dinding_depan', FRONT_Y, F, H, [
  PINTU(-1.8), WIN(0.8, 1.3, 1.2, 0.95), WIN(2.2, 0.7, 1.0, 1.05),
], 'Bangunan/Dinding');
dindingMenghadapX('dinding_belakang', BACK_Y, F, H, [
  WIN(-1.6, 1.1, 1.2, 0.95), PINTU(1.7, 0.9, 2.1),
], 'Bangunan/Dinding');
for (const [name, sideX] of [['dinding_barat', WEST_X], ['dinding_timur', EAST_X]]) {
  dindingSamping(name, sideX, F, H, [
    { y: 0.5, w: 1.0, h: 1.1, z0: 1.0 }, { y: 2.7, w: 1.0, h: 1.1, z0: 1.0 },
  ], 'Bangunan/Dinding');
}

// ---------- Modul jendela & pintu ----------
// dir: -1 untuk fasad depan (-Y), +1 untuk belakang (+Y).
function jendelaMenghadap(id, x, floor, yWall, dir, w = 1.2, h = 1.2, sill = 0.95) {
  const cz = floor + sill + h / 2;
  box(uniq(`ambang_${id}`), [w + 0.2, 0.30, 0.07], [x, yWall + dir * 0.06, floor + sill - 0.035], 'concrete', 'Bangunan/Jendela');
  part(uniq(`kusen_${id}`), `box(${f(w + 0.06)},0.14,${f(h + 0.06)}) | cut(box(${f(w - 0.16)},0.40,${f(h - 0.16)})) | move${vec([x, yWall, cz])}`, 'wood', 'Bangunan/Jendela');
  box(uniq(`kaca_${id}`), [w - 0.12, 0.03, h - 0.12], [x, yWall - dir * 0.02, cz], 'glass', 'Bangunan/Jendela');
  box(uniq(`mullion_${id}`), [0.045, 0.07, h - 0.1], [x, yWall + dir * 0.07, cz], 'woodDark', 'Bangunan/Jendela');
  windows.push(id);
}
function jendelaSamping(id, sideX, y, floor, w = 1.0, h = 1.1, sill = 1.0) {
  const dir = sideX > HX ? 1 : -1;
  const cz = floor + sill + h / 2;
  box(uniq(`ambang_${id}`), [0.30, w + 0.2, 0.07], [sideX + dir * 0.06, y, floor + sill - 0.035], 'concrete', 'Bangunan/Jendela');
  part(uniq(`kusen_${id}`), `box(0.14,${f(w + 0.06)},${f(h + 0.06)}) | cut(box(0.40,${f(w - 0.16)},${f(h - 0.16)})) | move${vec([sideX, y, cz])}`, 'wood', 'Bangunan/Jendela');
  box(uniq(`kaca_${id}`), [0.03, w - 0.12, h - 0.12], [sideX - dir * 0.02, y, cz], 'glass', 'Bangunan/Jendela');
  windows.push(id);
}
function pintuMenghadap(id, x, floor, yWall, dir, w = 0.95, h = 2.15) {
  for (const s of [-1, 1]) box(uniq(`kusen_${id}_${s < 0 ? 'k' : 'n'}`), [0.07, 0.17, h + 0.04], [x + s * (w / 2 + 0.015), yWall, floor + (h + 0.04) / 2], 'woodDark', 'Bangunan/Pintu');
  box(uniq(`ambangatas_${id}`), [w + 0.1, 0.17, 0.07], [x, yWall, floor + h + 0.035], 'woodDark', 'Bangunan/Pintu');
  const slabY = yWall - dir * 0.025;
  part(id, `box${vec([w - 0.08, 0.055, h - 0.06])} | move${vec([x, slabY, floor + (h - 0.06) / 2 + 0.01])}`, 'wood', 'Bangunan/Pintu');
  const outY = slabY + dir * 0.042;
  box(uniq(`panelbawah_${id}`), [0.62, 0.02, 0.80], [x, outY, floor + 0.64], 'woodDark', 'Bangunan/Pintu');
  box(uniq(`panelatas_${id}`), [0.62, 0.02, 0.50], [x, outY, floor + h - 0.52], 'woodDark', 'Bangunan/Pintu');
  cylinder(uniq(`gagang_${id}`), 0.022, 0.16, [x + w / 2 - 0.13, slabY + dir * 0.07, floor + 1.03], 'brass', 'Bangunan/Pintu', 'y', 12);
  doors.push(id);
}
jendelaMenghadap('jendela_depan_utama', 0.8, F, FRONT_Y, -1, 1.3, 1.2, 0.95);
jendelaMenghadap('jendela_depan_kecil', 2.2, F, FRONT_Y, -1, 0.7, 1.0, 1.05);
jendelaMenghadap('jendela_belakang', -1.6, F, BACK_Y, 1, 1.1, 1.2, 0.95);
jendelaSamping('jendela_barat_a', WEST_X, 0.5, F);
jendelaSamping('jendela_barat_b', WEST_X, 2.7, F);
jendelaSamping('jendela_timur_a', EAST_X, 0.5, F);
jendelaSamping('jendela_timur_b', EAST_X, 2.7, F);
pintuMenghadap('pintu_utama', -1.8, F, FRONT_Y, -1);
pintuMenghadap('pintu_belakang', 1.7, F, BACK_Y, 1, 0.9, 2.1);

// teralis besi di jendela utama depan (di luar kaca)
repeat('jeruji_jendela_depan', 'box(0.028,0.028,1.30)', [0.37, 0.80, 1.23].map(x => [x, FRONT_Y - 0.17, F + 1.55]), 'steel', 'Bangunan/Jendela');

// ---------- Atap pelana genteng ----------
{
  const pitch = 30, slope = Math.tan(pitch * Math.PI / 180);
  const ridgeY = HY, eaveRun = 3.5, eaveZ = F + H + 0.15, ridgeZ = eaveZ + eaveRun * slope;
  const roofLength = eaveRun / Math.cos(pitch * Math.PI / 180);
  for (const side of [-1, 1]) {
    const front = side < 0;
    const angle = front ? pitch : -pitch;
    const cy = ridgeY + side * eaveRun / 2;
    const cz = ridgeZ - eaveRun / 2 * slope;
    const group = `Atap/${front ? 'Depan' : 'Belakang'}`;
    part(`bidang_atap_${front ? 'depan' : 'belakang'}`, `box(8.2,${f(roofLength)},0.095) | rot(${angle},0,0) | move${vec([HX, cy, cz])}`, 'roofDark', group);
    const tileProfile = [[-0.184, 0], [0.184, 0], [0.184, 0.024], [0.125, 0.050], [0, 0.072], [-0.125, 0.050], [-0.184, 0.024]];
    const tile = `extrude2d(${list(tileProfile)},-0.235,0.235) | rot(90,0,0) | rot(${angle},0,0)`;
    const batches = [[], [], []];
    for (let row = 0; row < 9; row++) {
      const y = ridgeY + side * (0.18 + row * 0.379);
      for (let col = 0; col < 22; col++) batches[(col * 7 + row * 11) % 3].push([-4.35 + col * 0.37, y, ridgeZ - Math.abs(y - ridgeY) * slope + 0.052]);
    }
    batches.forEach((positions, i) => repeat(`genteng_${front ? 'depan' : 'belakang'}_${i}`, tile, positions, ['roof', 'roofLight', 'roofDark'][i], group));
    const edgeY = ridgeY + side * eaveRun, edgeZ = ridgeZ - eaveRun * slope;
    box(`lisplang_${front ? 'depan' : 'belakang'}`, [8.3, 0.12, 0.20], [HX, edgeY, edgeZ - 0.06], 'wood', group);
    tube(`talang_${front ? 'depan' : 'belakang'}`, [[HX - 4.05, edgeY - side * 0.07, edgeZ - 0.17], [HX + 4.05, edgeY - side * 0.07, edgeZ - 0.17]], 0.05, 'zinc', group);
  }
  repeat('genteng_nok', 'cyl(0.11,0.38,segs=12,axis=x)', Array.from({ length: 22 }, (_, i) => [-4.35 + i * 0.37, ridgeY, ridgeZ + 0.10]), 'roofLight', 'Atap/Nok');
  for (const [label, x] of [['barat', WEST_X + 0.08], ['timur', EAST_X - 0.08]]) {
    part(`gunungan_${label}`, `extrude2d(${list([[ridgeY - eaveRun, eaveZ], [ridgeY + eaveRun, eaveZ], [ridgeY, ridgeZ - 0.08]])},-0.08,0.08) | rot(90,0,0) | rot(0,0,90) | move(${x},0,0)`, 'cream', 'Atap/Gunungan');
  }
  for (const x of [-4.45, 3.45]) {
    tube(uniq('pipa_hujan_depan'), [[x, -1.93, eaveZ - 0.25], [x, FRONT_Y - 0.16, eaveZ - 0.45], [x, FRONT_Y - 0.16, 0.28], [x, FRONT_Y - 0.42, 0.15]], 0.035, 'white', 'Utilitas/Drainase');
  }
}

// ---------- Pagar depan (menyisakan gerbang di jalur setapak) ----------
function pagarSegmen(id, x0, x1) {
  const w = x1 - x0, cx = (x0 + x1) / 2, y = -4.15;
  box(uniq(`tembok_${id}`), [w, 0.18, 0.50], [cx, y, 0.31], 'cream', 'Pagar');
  box(uniq(`coping_${id}`), [w, 0.26, 0.06], [cx, y, 0.59], 'white', 'Pagar');
  box(uniq(`relatas_${id}`), [w, 0.045, 0.045], [cx, y, 1.22], 'steel', 'Pagar');
  box(uniq(`relbawah_${id}`), [w, 0.04, 0.04], [cx, y, 0.80], 'steel', 'Pagar');
  repeat(uniq(`jeruji_${id}`), 'box(0.026,0.026,0.58)', Array.from({ length: Math.floor(w / 0.14) }, (_, j) => [x0 + 0.09 + j * 0.14, y, 0.93]), 'steel', 'Pagar');
}
pagarSegmen('kiri', -5.8, -3.1);
pagarSegmen('kanan', -0.5, 5.8);
for (const [i, x] of [-5.8, -3.1, -0.5, 5.8].entries()) {
  box(`pilar_pagar_${i}`, [0.24, 0.28, 1.32], [x, -4.15, 0.72], 'cream', 'Pagar');
  box(`topi_pilar_pagar_${i}`, [0.32, 0.36, 0.07], [x, -4.15, 1.42], 'white', 'Pagar');
}
plant('teras_kiri', [-2.75, FRONT_Y - 0.42, F], 0.95);
plant('teras_kanan', [-0.85, FRONT_Y - 0.42, F], 0.8);
plant('gerbang', [-3.55, -3.75, 0.06], 1.1);

// ---------- Validasi & ekspor (ekor wajib — jangan diubah urutannya) ----------
assert.equal(doors.length, 2, 'Harus ada 2 pintu.');
assert(windows.length >= 7, `Jendela kurang: ${windows.length}`);
const source = code.join('\n') + '\n';
await writeFile(new URL(`${output.href}.sculta`), source);
const engine = await loadSculta();
const session = engine.createSession();
try {
  const result = session.eval(source, { strict: true });
  assert(result.ok, result.text);
  const parts = Object.entries(result.parts);
  assert(parts.length > 50, `Bagian terlalu sedikit: ${parts.length}`);
  for (const [name, invariant] of parts) {
    assert(invariant.watertight && invariant.non_manifold_edges === 0 && invariant.boundary_edges === 0, `Mesh tidak tertutup: ${name}`);
    assert(invariant.volume > 0 && invariant.nan_verts === 0, `Mesh tidak valid: ${name}`);
  }
  for (const id of ['pintu_utama', 'pintu_belakang', 'dinding_depan']) assert(parts.some(([n]) => n === id), `Bagian wajib hilang: ${id}`);
  const glb = Buffer.from(session.exportSceneBytes('glb'));
  assert.equal(glb.toString('ascii', 0, 4), 'glTF');
  assert.equal(glb.readUInt32LE(4), 2);
  assert.equal(glb.readUInt32LE(8), glb.length);
  const document = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  let triangles = 0, placements = 0;
  for (const node of document.nodes) if (node.mesh !== undefined) {
    placements++;
    for (const primitive of document.meshes[node.mesh].primitives) {
      assert(primitive.mode === undefined || primitive.mode === 4);
      triangles += document.accessors[primitive.indices].count / 3;
    }
  }
  assert(placements > parts.length, 'Instansi harus ikut diekspor.');
  assert(glb.length < 6 * 1024 * 1024, 'GLB terlalu besar.');
  await writeFile(new URL(`${output.href}.glb`), glb);
  console.log(`OK strict: ${parts.length} bagian tertutup; ${placements} penempatan; ${Math.round(triangles)} segitiga; GLB ${(glb.length / 1024 / 1024).toFixed(2)} MB.`);
  for (const [suffix, view, size] of [['', 'iso', 1200], ['_depan', 'front', 1200], ['_empat_tampak', 'quad', 1200]]) {
    const png = session.exportScenePngBytes(size, view);
    assert(png.length > 1000, `Render ${view} kosong.`);
    await writeFile(new URL(`${output.href}${suffix}.png`), png);
    console.log(`PNG ${view}: ${(png.length / 1024).toFixed(0)} KB`);
  }
  await writeFile(new URL(`${output.href}.svg`), session.exportSceneSvg());
  console.log(`Selesai: ${fileURLToPath(output)}.{sculta,glb,png,svg}`);
} finally {
  session.free();
}
