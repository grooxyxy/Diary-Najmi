# 03 — Pola generator JS

Semua model proyek ini lahir dari generator Node yang menulis string
Sculta-Pipe. Ada 4 varian; pilih yang paling kecil yang menyelesaikan tugas.

## Varian A — Standalone (`buat-kos.mjs`, `buat-rumah.mjs`, `buat-dapur.mjs`, warung)

Satu file = satu model. Kerangka lengkap ada di
`assets/templates/generator-template.mjs` (salin ke root `sculta/`, ganti
`ROOT`, `output`, palet, lalu isi bangunannya).

Helper inti (dipertahankan apa adanya di semua generator proyek):

```js
const f = v => Number(v.toFixed(6));
const vec = a => `(${a.map(f).join(',')})`;
const list = a => `[${a.map(vec).join(',')}]`;
const names = new Set();
function finish(material, group) {           // satu pintu material+grup
  const metal = ['steel','zinc','chrome','brass'].includes(material);
  const rough = material === 'glass' ? 0.35 : metal ? 0.44 : 0.82;
  return ` | mat("${material}",color=${vec(palette[material])},roughness=${rough},metallic=${metal?0.4:0}) | group("${ROOT}/${group}")`;
}
function part(name, expr, material, group) {
  assert(!names.has(name), `Nama berulang: ${name}`); names.add(name);
  code.push(`${name} = ${expr}${finish(material, group)}`);
}
function box(name, size, at, material, group, ops = '') {
  assert(size.every(n => n > 0));
  part(name, `box${vec(size)}${ops} | move${vec(at)}`, material, group);
}
function cylinder(name, r, h, at, material, group, axis = 'z', segs = 20) {
  part(name, `cyl(${f(r)},${f(h)},segs=${segs},axis=${axis}) | move${vec(at)}`, material, group);
}
function tube(name, points, r, material, group) {
  part(name, `tube(${list(points)},r=${r})`, material, group);
}
function repeat(name, expr, positions, material, group, rotations) {
  assert(positions.length > 0 && !names.has(name));
  names.add(name);
  code.push(`_${name} = ${expr}${finish(material, group)}`);
  code.push(`inst(_${name},at=${list(positions)}${rotations?`,rot=${list(rotations)}`:''},group="${ROOT}/${group}",name="${name}")`);
}
let uid = 0; const uniq = stem => `${stem}_${++uid}`;  // nama massal aman
```

Catatan:

- `box(..., ops)` menaruh `ops` **sebelum** `| move` — di sinilah `| bevel(...)`,
  `| rot(...)` lokal ditaruh. Baca urutan op di `02-sculta-language.md`.
- Nama massal (kaki kursi, jeruji, anak tangga) memakai `uniq(prefix)` supaya
  tidak pernah duplikat; bagian penting yang diasertakan memakai nama tetap.
- `text(name,label,height,at,material,group)` = pola `text3d|rot(90,0,0)|align`
  untuk fasad −Y (lihat 02).
- Asembler fasad (`jendelaDepan`, `pintu`, `dindingDepan` dsb.) adalah fungsi
  lokal di generator tipe bangunan itu — salin dari `buat-rumah.mjs` bila
  fasadnya mirip; jangan abstraksi berlebihan sebelum ada 2 pemakai nyata.

## Varian B — Builder module (`bangunan-seberang.mjs`: Indomaret, Rumah Warga)

Bila bangunan akan **digabung lokasi lain** atau dipakai ulang, bungkus
helper dalam `builder(root)` yang mengembalikan source string + jumlah
penempatan, tanpa mengekspor apa pun sendiri:

```js
export function buatIndomaret() {
  const b = builder('Indomaret'), {part,box,tube,repeat,text,plant} = b;
  // ... bangun menghadap -Y di asal lokal ...
  return b.result(); // { source: lines.join('\n')+'\n', placements }
}
```

Keuntungan yang terbukti: penggabung (`place()`, varian D) tinggal
mem-prefiks hasil builder; `placements` builder dipakai asersi jumlah
penempatan gabungan agar tidak ada instance hilang diam-diam.
Template: `assets/templates/builder-template.mjs`.

Perbedaan halus dari varian A: `finish()` di builder meng-asertakan
material ada di palet, mendukung material khusus per nama
(`glass` → alpha+double_sided, `lamp` → emissive), dan `text()` meng-asertakan
label hanya `[A-Z0-9 ._:-]`.

## Varian C — Prefab massal (`kampung/buat-kampung.mjs`)

Untuk puluhan–ratusan unit sejenis (deret rumah kampung):

- `prefab(name, expr, color, group)` menulis prototipe `_kampung_<name>` sekali.
- `use(name, home, dx, dy, dz, group, rotation, semantic)` mengumpulkan
  penempatan ke batch per (prefab, grup, rotasi lokal) dan me-rotasi posisi
  lokal `(dx,dy)` mengikuti sudut rumah: `pos = home + R(angle)·(dx,dy)`,
  rotasi total = sudut rumah + rotasi lokal (z).
- `emitBatches()` menulis satu `inst` per batch di akhir.
- Denah rumah dihasilkan prosedural ber-seed (PRNG LCG `rnd(seed)` di
  generator) dengan cek tabrakan SAT antar-jajajar rumah (`collisions()`)
  dan asersi jumlah minimum rumah.
- Hasil kampung lalu **digabung per material** dengan `gabung-material.mjs`
  (`gabungMaterial(glb)`) yang memanggang transformasi node GLB dan
  menggabung mesh segrup-semantik+material — file drastis lebih kecil
  untuk scene sangat repetitif. Asersi bounds & jumlah segitiga dipertahankan
  oleh fungsi itu sendiri; pakai hanya bila instancing saja belum cukup.

## Varian D — Gabungan lokasi (`gabung-kos-warung.mjs`)

Menggabung beberapa `.sculta` yang sudah jadi (termasuk builder module)
tanpa mengubah sumber aslinya:

```js
place(source, prefix, root, offset, yaw = 0) // yaw hanya 0 | 180
```

Yang dilakukan `place()` (salin polanya, jangan tulis ulang dari nol):

1. Petakan setiap simbol `nama =` → `<prefix>_nama`, `_nama` → `_<prefix>_nama`.
2. Ganti nama di badan baris hanya di luar string literal (regex token),
   lalu prefiks material `mat("<prefix>_...")` dan grup
   `group("Root|<Bangunan>/...")`.
3. Baris `units(...)` dibuang; bagian tapak lama (`alas_diorama` dst) dibuang
   dan diganti tapak bersama.
4. Baris `inst(...)`: koordinat `at` ditransformasi manual
   (yaw 180 → negasi x/y lalu + offset), `name=` diprefiks; ada/tidak adanya
   `rot=[...]` ditangani (ditambah daftar rotasi 180 bila belum ada).
5. Baris biasa: tambahkan `| rot(0,0,180)? | move(offset)` di akhir baris.

Asersi gabungan yang khas dan layak ditiru: jumlah penempatan total =
jumlah asal − tapak lama + tapak baru + placements builder baru;
material asal tidak berubah warna/alpha; bbox tiap bangunan tidak masuk
jalan/gang; arah hadap dibuktikan dari bbox (fasad/pintu harus di sisi gang);
hash SHA-256 input dicatat agar perubahan sumber terdeteksi.

## Ekor validasi & ekspor (semua varian standalone)

Urutan ini identik di Kos/Warung/Rumah/Dapur — jangan diubah urutannya:

1. Asersi lokal generator (jumlah pintu/jendela, geometri tangga, lebar lorong).
2. `writeFile(<model>.sculta, source)`.
3. `loadSculta()` → `createSession()` → `eval(source,{strict:true})`, `assert(result.ok)`.
4. Untuk setiap part: `watertight && non_manifold_edges===0 && boundary_edges===0
   && volume>0 && nan_verts===0` (+ `consistent_winding` di model baru).
5. Asersi bagian wajib ada. Asersi arsitektur berbasis `result.parts[name].bbox_*`
   bila ada relasi spasial penting (pintu ≥ lebar X, pot tidak melayang:
   `bbox_min[2]` ≈ atas lantai ±1e-4).
6. Ekspor GLB: cek magic `glTF`, versi 2, panjang file; parse JSON chunk;
   hitung penempatan (`placements > parts.length`) dan segitiga;
   asersi material khusus (mis. `glass.alphaMode==='BLEND'`) bila dipakai;
   asersi ukuran GLB < batas.
7. Render PNG iso/depan/quad 1400–2200px (+ view tambahan) — `assert(png.length>1000)`.
8. Tulis SVG. Opsional: JSON pemeriksaan + sesi cutaway (filter baris
   berdasarkan grup, eval di session kedua, render `_interior.png`).
9. `session.free()` di `finally`. Log satu baris ringkasan.
