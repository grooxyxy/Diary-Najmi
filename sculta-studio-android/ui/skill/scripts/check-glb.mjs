import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

// Audit cepat file GLB hasil Sculta tanpa menjalankan engine.
// Pakai: node scripts/check-glb.mjs <model.glb> [<model2.glb> ...]
// Ini TIDAK menggantikan validasi strict generator (watertight per part);
// skrip ini hanya memeriksa struktur GLB: header, penempatan, segitiga, material.

const paths = process.argv.slice(2);
assert(paths.length > 0, 'Pakai: node scripts/check-glb.mjs <model.glb> [...]');

for (const path of paths) {
  const bytes = await readFile(path);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', `${path}: magic bukan glTF`);
  assert.equal(bytes.readUInt32LE(4), 2, `${path}: versi GLB bukan 2`);
  assert.equal(bytes.readUInt32LE(8), bytes.length, `${path}: panjang header GLB tidak cocok ukuran file`);
  const jsonLength = bytes.readUInt32LE(12);
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a, `${path}: chunk JSON tidak ditemukan`);
  const doc = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));

  let placements = 0, triangles = 0;
  for (const node of doc.nodes ?? []) {
    if (node.mesh === undefined) continue;
    placements++;
    for (const primitive of doc.meshes[node.mesh].primitives) {
      assert(primitive.mode === undefined || primitive.mode === 4, `${path}: primitive mode tidak segitiga`);
      triangles += doc.accessors[primitive.indices].count / 3;
    }
  }
  const blend = (doc.materials ?? []).filter(m => m.alphaMode === 'BLEND').map(m => m.name);
  console.log(
    `${basename(path)}: ${(bytes.length / 1024 / 1024).toFixed(2)} MB | ` +
    `${placements} penempatan mesh | ${Math.round(triangles)} segitiga | ` +
    `${doc.meshes?.length ?? 0} geometri | ${doc.materials?.length ?? 0} material` +
    (blend.length ? ` | BLEND: ${blend.join(', ')}` : ''),
  );
}
