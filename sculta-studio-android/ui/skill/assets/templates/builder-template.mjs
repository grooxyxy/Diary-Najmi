import assert from 'node:assert/strict';

// TEMPLATE builder module (varian B) — pola bangunan-seberang.mjs.
// Bangunan dibangun menghadap -Y di asal lokal, mengembalikan {source, placements}
// untuk digabung generator lokasi dengan fungsi place() (lihat references/03).
// File ini bukan program mandiri: impor fungsi buat* dari generator lokasi.

const f = value => Number(value.toFixed(6));
const vec = values => `(${values.map(f).join(',')})`;
const list = values => `[${values.map(vec).join(',')}]`;
const palette = {
  white: [0.95, 0.95, 0.89], ivory: [0.89, 0.87, 0.75], blue: [0.08, 0.29, 0.59],
  red: [0.85, 0.12, 0.15], yellow: [1, 0.77, 0.13], concrete: [0.62, 0.63, 0.58],
  paving: [0.75, 0.72, 0.63], steel: [0.22, 0.29, 0.29], chrome: [0.71, 0.77, 0.75],
  glass: [0.58, 0.80, 0.80], wood: [0.46, 0.29, 0.17], roof: [0.65, 0.30, 0.19],
  roofDark: [0.52, 0.24, 0.17], lamp: [1, 0.93, 0.73], pot: [0.65, 0.32, 0.21],
  soil: [0.32, 0.26, 0.18], leaf: [0.26, 0.44, 0.22],
};

function builder(root) {
  const lines = ['units("m")'], names = new Set();
  let placements = 0;
  function finish(material, group) {
    assert(palette[material], `Material tidak dikenal: ${material}`);
    const metal = ['steel', 'chrome'].includes(material);
    return ` | mat("${material}",color=${vec(palette[material])},roughness=${material === 'glass' ? 0.18 : metal ? 0.43 : 0.83},metallic=${metal ? 0.4 : 0}${material === 'glass' ? ',alpha=.18,double_sided=true' : ''}${material === 'lamp' ? ',emissive=(1,.9,.68),emissive_strength=.5' : ''}) | group("${root}/${group}")`;
  }
  function part(name, expression, material, group) {
    assert(!names.has(name), `Bagian berulang: ${name}`);
    names.add(name); placements++;
    lines.push(`${name} = ${expression}${finish(material, group)}`);
  }
  function box(name, size, at, material, group, operations = '') {
    assert(size.every(n => Number.isFinite(n) && n > 0), `Ukuran tidak valid: ${name}`);
    part(name, `box${vec(size)}${operations} | move${vec(at)}`, material, group);
  }
  function tube(name, points, r, material, group) {
    part(name, `tube(${list(points)},r=${r})`, material, group);
  }
  function repeat(name, expression, positions, material, group, rotations) {
    assert(!names.has(name) && positions.length > 0);
    assert(!rotations || rotations.length === positions.length);
    names.add(name); placements += positions.length;
    lines.push(`_${name} = ${expression}${finish(material, group)}`);
    lines.push(`inst(_${name},at=${list(positions)}${rotations ? `,rot=${list(rotations)}` : ''},group="${root}/${group}",name="${name}")`);
  }
  function text(name, label, height, at, material, group) {
    assert(/^[A-Z0-9 ._:+-]+$/.test(label), `Label teks tidak valid: ${label}`);
    part(name, `text3d("${label}",height=${height},depth=.01) | rot(90,0,0) | align(x,center,${at[0]}) | align(y,min,${at[1]}) | align(z,center,${at[2]})`, material, group);
  }
  function plant(id, at, scale = 1) {
    const [x, y, z] = at;
    part(`pot_${id}`, `cone(${f(.14 * scale)},${f(.20 * scale)},${f(.29 * scale)},segs=16) | move${vec([x, y, z + .145 * scale])}`, 'pot', 'Tanaman');
    part(`tanah_pot_${id}`, `cyl(${f(.181 * scale)},.015,segs=16) | move${vec([x, y, z + .28 * scale])}`, 'soil', 'Tanaman');
    const leaf = `extrude2d([(-.015,0),(.09,.20),(.075,.48),(0,.71),(-.075,.48),(-.09,.20)],-.008,.008) | rot(90,0,0) | scale(${scale},${scale},${scale})`;
    repeat(`daun_${id}`, leaf, Array.from({ length: 7 }, () => [x, y, z + .26 * scale]), 'leaf', 'Tanaman', Array.from({ length: 7 }, (_, i) => [i % 2 ? 29 : 12, 0, i * 137.5]));
  }
  return { part, box, tube, repeat, text, plant, result: () => ({ source: lines.join('\n') + '\n', placements }) };
}

// Contoh modul terkecil yang bisa digabung: kios 3 x 2,5 m menghadap -Y.
export function buatKiosContoh() {
  const b = builder('Kios_Contoh'), { part, box, tube, repeat, text, plant } = b;
  box('pelataran', [4.4, 3.4, 0.10], [0, -0.4, 0.07], 'paving', 'Halaman');
  box('pondasi', [3.2, 2.7, 0.20], [0, 0, 0.18], 'concrete', 'Struktur');
  box('dinding_belakang', [3.0, 0.16, 2.6], [0, 1.20, 1.58], 'ivory', 'Dinding');
  for (const [i, x] of [-1.42, 1.42].entries()) {
    box(`dinding_samping_${i}`, [0.16, 2.24, 2.6], [x, 0, 1.58], 'ivory', 'Dinding');
  }
  part('dinding_depan', 'box(3.0,0.16,2.6) | move(0,-1.20,1.58) | cut(box(2.2,0.60,1.5),at=(-0.2,-1.20,1.15)) | cut(box(0.85,0.60,2.05),at=(1.05,-1.20,1.30))', 'ivory', 'Dinding');
  box('etalase_kaca', [2.2, 0.025, 1.5], [-0.2, -1.22, 1.15], 'glass', 'Fasad/Kaca');
  box('kusen_etalase', [2.3, 0.06, 0.07], [-0.2, -1.24, 0.42], 'chrome', 'Fasad/Kaca');
  box('daun_pintu_kios', [0.78, 0.045, 2.0], [1.05, -1.18, 1.28], 'wood', 'Fasad/Pintu');
  box('papan_nama_kios', [2.6, 0.05, 0.42], [0, -1.48, 2.82], 'red', 'Papan');
  text('nama_kios', 'KIOS CONTOH', 0.26, [0, -1.52, 2.82], 'white', 'Papan');
  box('atap_dak', [3.3, 2.9, 0.10], [0, 0, 2.95], 'white', 'Atap');
  box('kanopi', [3.0, 0.9, 0.05], [0, -1.75, 2.55], 'roofDark', 'Kanopi', ' | rot(8,0,0)');
  tube('pipa_hujan_kios', [[1.58, 1.30, 2.90], [1.58, 1.30, 0.20], [1.80, 1.30, 0.12]], 0.03, 'steel', 'Utilitas');
  repeat('nat_pelataran', 'box(.012,3.3,.003)', Array.from({ length: 8 }, (_, i) => [-1.95 + i * 0.56, -0.4, 0.122]), 'concrete', 'Halaman');
  plant('depan_kios', [-1.85, -1.9, 0.12], 1.0);
  return b.result();
}
