// Konverter GLB (hasil export engine Sculta) menjadi FBX binary 7.4.
// Porting dari skrip desktop konversi-kos-fbx.mjs ke JavaScript browser:
// tanpa Buffer/zlib, array ditulis mentah (encoding 0) agar tidak butuh
// CompressionStream. Scene statis tanpa animasi dan skin. Satuan FBX
// sentimeter sama seperti konverter desktop, ukuran fisik dipertahankan.

function fail(msg) {
  throw new Error(msg);
}
function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function concatBytes(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}
const enc = new TextEncoder();

export function convertGlbToFbx(sourceInput) {
  const source = sourceInput instanceof Uint8Array ? sourceInput : new Uint8Array(sourceInput);
  const view = new DataView(source.buffer, source.byteOffset, source.byteLength);
  if (source.length < 20 || source[0] !== 0x67 || source[1] !== 0x6c || source[2] !== 0x54 || source[3] !== 0x46) {
    fail("Masukan harus berupa file GLB (magic glTF).");
  }
  if (view.getUint32(4, true) !== 2) fail("Versi GLB harus 2.");
  const jsonLength = view.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(source.subarray(20, 20 + jsonLength)));
  let binStart = null;
  const binChunk = 20 + jsonLength;
  if (source.length >= binChunk + 8) {
    const chunkType = String.fromCharCode(source[binChunk + 4], source[binChunk + 5], source[binChunk + 6], source[binChunk + 7]);
    if (chunkType === "BIN\u0000") binStart = binChunk + 8;
  }
  if (binStart === null && (gltf.meshes?.length ?? 0) > 0) fail("GLB tidak memiliki chunk BIN.");

  function accessor(index) {
    const a = gltf.accessors[index];
    if (!a) fail("Accessor tidak ditemukan: " + index);
    const bv = gltf.bufferViews[a.bufferView];
    if (!bv || (bv.buffer ?? 0) !== 0 || a.sparse) fail("Accessor di luar buffer utama tidak didukung konverter FBX.");
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5126: 4, 5125: 4, 5123: 2, 5121: 1, 5122: 2, 5120: 1 }[a.componentType];
    if (!components || !bytes) fail(`Accessor tidak didukung: ${a.type}/${a.componentType}`);
    const begin = binStart + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const stride = bv.byteStride ?? components * bytes;
    const out = new Array(a.count * components);
    for (let i = 0; i < a.count * components; i++) {
      const elem = Math.floor(i / components);
      const comp = i % components;
      const offset = begin + elem * stride + comp * bytes;
      let v;
      if (a.componentType === 5126) v = view.getFloat32(offset, true);
      else if (a.componentType === 5125) v = view.getUint32(offset, true);
      else if (a.componentType === 5123) v = a.normalized ? view.getUint16(offset, true) / 65535 : view.getUint16(offset, true);
      else if (a.componentType === 5121) v = a.normalized ? view.getUint8(offset) / 255 : view.getUint8(offset);
      else if (a.componentType === 5122) v = a.normalized ? Math.max(-1, view.getInt16(offset, true) / 32767) : view.getInt16(offset, true);
      else v = view.getInt8(offset);
      if (!Number.isFinite(v)) fail("Nilai accessor tidak finite.");
      out[i] = v;
    }
    return out;
  }

  const N = (name, props = [], children = []) => ({ name, props, children });
  const I = (value) => ({ type: "I", value });
  const L = (value) => ({ type: "L", value });
  const D = (value) => ({ type: "D", value });
  const A = (type, value) => ({ type, value });
  const P = (name, type, label, flags, ...values) => N("P", [name, type, label, flags, ...values]);
  const vector = (name, values) => P(name, name, "", "A", ...values.map(D));
  const str = (name, value) => N(name, [value]);
  const num = (name, value) => N(name, [I(value)]);
  const properties = (children) => N("Properties70", [], children);
  const color = (name, values) => P(name, "Color", "", "A", ...values.map(D));
  const scalar = (name, value) => P(name, "Number", "", "A", D(value));
  const objects = [];
  const connections = [];
  const modelID = (i) => 100000 + i;
  const geometryID = (i) => 200000 + i;
  const materialID = (i) => 300000 + i;
  const connect = (from, to) => connections.push(N("C", ["OO", L(from), L(to)]));
  const qualified = (name, type) => `${name}\x00\x01${type}`;
  const toSRGB = (value) => (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055);

  const materialsOut = [...(gltf.materials ?? [])];
  let needsDefault = materialsOut.length === 0;
  for (const mesh of gltf.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) if (prim.material === undefined) needsDefault = true;
  }
  let defaultMatIdx = -1;
  if (needsDefault) {
    materialsOut.push({ name: "Default", pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.6 } });
    defaultMatIdx = materialsOut.length - 1;
  }

  const geometries = [];
  (gltf.meshes ?? []).forEach((mesh, mi) => {
    (mesh.primitives ?? []).forEach((primitive, pi) => {
      if (!(primitive.mode === undefined || primitive.mode === 4)) fail("Primitive non-triangle tidak didukung konverter FBX.");
      if (primitive.attributes?.POSITION === undefined) fail("Primitive tanpa POSITION tidak didukung.");
      if (primitive.attributes?.NORMAL === undefined) fail("Primitive tanpa NORMAL tidak didukung konverter FBX.");
      const gi = geometries.length;
      const vertices = accessor(primitive.attributes.POSITION).map((n) => n * 100);
      const normals = accessor(primitive.attributes.NORMAL);
      const vcount = vertices.length / 3;
      const indices = primitive.indices === undefined ? Array.from({ length: vcount }, (_, i) => i) : accessor(primitive.indices);
      if (indices.length % 3 !== 0) fail("Jumlah indeks tidak habis dibagi 3.");
      if (normals.length !== vertices.length) fail("Normal dan posisi tidak seimbang.");
      if (!indices.every((n) => Number.isInteger(n) && n >= 0 && n < vcount)) fail("Indeks di luar rentang vertex.");
      const polygonIndices = indices.map((n, j) => (j % 3 === 2 ? -n - 1 : n));
      const cornerNormals = [];
      for (const n of indices) cornerNormals.push(normals[n * 3], normals[n * 3 + 1], normals[n * 3 + 2]);
      const geomName = (mesh.primitives.length > 1 ? `${mesh.name ?? `mesh_${mi}`}_${pi}` : mesh.name ?? `mesh_${mi}`);
      objects.push(
        N("Geometry", [L(geometryID(gi)), qualified(geomName, "Geometry"), "Mesh"], [
          num("GeometryVersion", 124),
          N("Vertices", [A("d", vertices)]),
          N("PolygonVertexIndex", [A("i", polygonIndices)]),
          N("LayerElementNormal", [I(0)], [
            num("Version", 101),
            str("Name", ""),
            str("MappingInformationType", "ByPolygonVertex"),
            str("ReferenceInformationType", "Direct"),
            N("Normals", [A("d", cornerNormals)]),
          ]),
          N("LayerElementMaterial", [I(0)], [
            num("Version", 101),
            str("Name", ""),
            str("MappingInformationType", "AllSame"),
            str("ReferenceInformationType", "IndexToDirect"),
            N("Materials", [A("i", [0])]),
          ]),
          N("Layer", [I(0)], [
            num("Version", 100),
            N("LayerElement", [], [str("Type", "LayerElementNormal"), num("TypedIndex", 0)]),
            N("LayerElement", [], [str("Type", "LayerElementMaterial"), num("TypedIndex", 0)]),
          ]),
        ]),
      );
      const materialIndex = primitive.material ?? defaultMatIdx;
      geometries.push({ meshIndex: mi, materialIndex });
    });
  });

  materialsOut.forEach((material, i) => {
    const pbr = material.pbrMetallicRoughness ?? {};
    const rgba = pbr.baseColorFactor ?? [1, 1, 1, 1];
    const shininess = Math.max(1, 100 * (1 - (pbr.roughnessFactor ?? 1)) ** 2);
    objects.push(
      N("Material", [L(materialID(i)), qualified(material.name ?? `material_${i}`, "Material"), ""], [
        num("Version", 102),
        str("ShadingModel", "phong"),
        num("MultiLayer", 0),
        properties([
          color("DiffuseColor", rgba.slice(0, 3).map(toSRGB)),
          scalar("DiffuseFactor", 1),
          color("EmissiveColor", (material.emissiveFactor ?? [0, 0, 0]).map(toSRGB)),
          color("AmbientColor", [0, 0, 0]),
          color("SpecularColor", [0.2, 0.2, 0.2]),
          scalar("SpecularFactor", pbr.metallicFactor ?? 0),
          scalar("Shininess", shininess),
          scalar("ShininessExponent", shininess),
          scalar("Opacity", rgba[3] ?? 1),
          scalar("TransparencyFactor", 1 - (rgba[3] ?? 1)),
        ]),
      ]),
    );
  });

  function quaternionMatrix(q) {
    const length = Math.hypot(...q) || 1;
    const [x, y, z, w] = q.map((n) => n / length);
    return [
      1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
      2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
    ];
  }
  function eulerMatrix(angles) {
    const [x, y, z] = angles.map((n) => (n * Math.PI) / 180);
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
    return [
      cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
      sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
      -sy, cy * sx, cy * cx,
    ];
  }
  function rotationFromQuat(q) {
    const m = quaternionMatrix(q);
    const y = Math.asin(Math.max(-1, Math.min(1, -m[6])));
    const x = Math.abs(m[6]) < 1 - 1e-12 ? Math.atan2(m[7], m[8]) : 0;
    const z = Math.abs(m[6]) < 1 - 1e-12 ? Math.atan2(m[3], m[0]) : Math.atan2(-m[1], m[4]);
    const angles = [x, y, z].map((n) => (n * 180) / Math.PI);
    if (!eulerMatrix(angles).every((v, i) => Math.abs(v - m[i]) < 1e-5)) fail("Rotasi berubah saat dikonversi ke Euler FBX.");
    return angles;
  }
  function nodeTRS(node) {
    if (node.matrix) {
      const m = node.matrix;
      const translation = [m[12], m[13], m[14]];
      let sx = Math.hypot(m[0], m[1], m[2]);
      const sy = Math.hypot(m[4], m[5], m[6]);
      const sz = Math.hypot(m[8], m[9], m[10]);
      const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);
      if (det < 0) sx = -sx;
      const r00 = m[0] / sx, r10 = m[1] / sx, r20 = m[2] / sx;
      const r01 = m[4] / sy, r11 = m[5] / sy, r21 = m[6] / sy;
      const r02 = m[8] / sz, r12 = m[9] / sz, r22 = m[10] / sz;
      const trace = r00 + r11 + r22;
      let q;
      if (trace > 0) {
        const s = Math.sqrt(trace + 1) * 2;
        q = [(r21 - r12) / s, (r02 - r20) / s, (r10 - r01) / s, s / 4];
      } else if (r00 > r11 && r00 > r22) {
        const s = Math.sqrt(1 + r00 - r11 - r22) * 2;
        q = [s / 4, (r01 + r10) / s, (r02 + r20) / s, (r21 - r12) / s];
      } else if (r11 > r22) {
        const s = Math.sqrt(1 + r11 - r00 - r22) * 2;
        q = [(r01 + r10) / s, s / 4, (r12 + r21) / s, (r02 - r20) / s];
      } else {
        const s = Math.sqrt(1 + r22 - r00 - r11) * 2;
        q = [(r02 + r20) / s, (r12 + r21) / s, s / 4, (r10 - r01) / s];
      }
      return { translation, rotation: rotationFromQuat(q), scale: [sx, sy, sz] };
    }
    return {
      translation: node.translation ?? [0, 0, 0],
      rotation: rotationFromQuat(node.rotation ?? [0, 0, 0, 1]),
      scale: node.scale ?? [1, 1, 1],
    };
  }

  const parents = new Map();
  for (const [i, node] of (gltf.nodes ?? []).entries()) {
    for (const child of node.children ?? []) {
      if (parents.has(child)) fail("Node mempunyai lebih dari satu induk.");
      parents.set(child, i);
    }
  }
  (gltf.nodes ?? []).forEach((node, i) => {
    const trs = nodeTRS(node);
    const nodeProperties = [
      vector("Lcl Translation", trs.translation.map((n) => n * 100)),
      vector("Lcl Rotation", trs.rotation),
      vector("Lcl Scaling", trs.scale),
      P("RotationOrder", "enum", "", "", I(0)),
      P("InheritType", "enum", "", "", I(1)),
      P("RotationActive", "bool", "", "", I(1)),
      scalar("Visibility", 1),
    ];
    objects.push(
      N("Model", [L(modelID(i)), qualified(node.name ?? `node_${i}`, "Model"), node.mesh === undefined ? "Null" : "Mesh"], [
        num("Version", 232),
        properties(nodeProperties),
        N("Shading", [{ type: "C", value: 1 }]),
        str("Culling", "CullingOff"),
      ]),
    );
    connect(modelID(i), parents.has(i) ? modelID(parents.get(i)) : 0);
    if (node.mesh !== undefined) {
      geometries.forEach((g, gi) => {
        if (g.meshIndex === node.mesh) {
          connect(geometryID(gi), modelID(i));
          connect(materialID(g.materialIndex), modelID(i));
        }
      });
    }
  });

  const timestamp = [1970, 1, 1, 10, 0, 0, 0];
  const version = 7400;
  const tree = [
    N("FBXHeaderExtension", [], [
      num("FBXHeaderVersion", 1003),
      num("FBXVersion", version),
      num("EncryptionType", 0),
      N("CreationTimeStamp", [], [num("Version", 1000), ...["Year", "Month", "Day", "Hour", "Minute", "Second", "Millisecond"].map((name, idx) => num(name, timestamp[idx]))]),
      str("Creator", "Sculta Studio GLB conversion"),
    ]),
    N("FileId", [{ type: "R", value: hexToBytes("28b32aebb624ccc2bfc8b02aa92bfcf1") }]),
    str("CreationTime", "1970-01-01 10:00:00:000"),
    str("Creator", "Sculta Studio GLB conversion"),
    N("GlobalSettings", [], [
      num("Version", 1000),
      properties([
        P("UpAxis", "int", "Integer", "", I(1)), P("UpAxisSign", "int", "Integer", "", I(1)),
        P("FrontAxis", "int", "Integer", "", I(2)), P("FrontAxisSign", "int", "Integer", "", I(-1)),
        P("CoordAxis", "int", "Integer", "", I(0)), P("CoordAxisSign", "int", "Integer", "", I(1)),
        P("OriginalUpAxis", "int", "Integer", "", I(1)), P("OriginalUpAxisSign", "int", "Integer", "", I(1)),
        scalar("UnitScaleFactor", 1), scalar("OriginalUnitScaleFactor", 1),
        color("AmbientColor", [0, 0, 0]),
      ]),
    ]),
    N("Documents", [], [num("Count", 1), N("Document", [L(90000), "Scene", "Scene"], [properties([]), N("RootNode", [L(0)])])]),
    N("References"),
    N("Definitions", [], [
      num("Version", 100),
      num("Count", objects.length + 1),
      ...[["GlobalSettings", 1], ["Geometry", geometries.length], ["Material", materialsOut.length], ["Model", (gltf.nodes ?? []).length]].map(([type, count]) => N("ObjectType", [type], [num("Count", count)])),
    ]),
    N("Objects", [], objects),
    N("Connections", [], connections),
    N("Takes", [], [str("Current", "")]),
  ];

  function property(p) {
    if (typeof p === "string" || p instanceof Uint8Array || p?.type === "R" || p?.type === "S") {
      const rawValue = p instanceof Uint8Array ? p : typeof p === "string" ? p : p.value;
      const value = rawValue instanceof Uint8Array ? rawValue : enc.encode(String(rawValue));
      const type = p instanceof Uint8Array || p?.type === "R" ? "R" : "S";
      const header = new Uint8Array(5);
      const dv = new DataView(header.buffer);
      header[0] = type.charCodeAt(0);
      dv.setUint32(1, value.length, true);
      return concatBytes([header, value]);
    }
    const { type, value } = p;
    if (type === "d" || type === "i") {
      const width = type === "d" ? 8 : 4;
      const raw = new Uint8Array(value.length * width);
      const dv = new DataView(raw.buffer);
      value.forEach((n, i) => {
        if (type === "d") dv.setFloat64(i * width, n, true);
        else dv.setInt32(i * width, n, true);
      });
      const header = new Uint8Array(13);
      const hv = new DataView(header.buffer);
      header[0] = type.charCodeAt(0);
      hv.setUint32(1, value.length, true);
      hv.setUint32(5, 0, true);
      hv.setUint32(9, raw.length, true);
      return concatBytes([header, raw]);
    }
    const sizes = { I: 4, L: 8, D: 8, C: 1 };
    if (!(type in sizes)) fail("Properti FBX tidak dikenal: " + type);
    const data = new Uint8Array(1 + sizes[type]);
    const dv = new DataView(data.buffer);
    data[0] = type.charCodeAt(0);
    if (type === "I") dv.setInt32(1, value, true);
    else if (type === "L") dv.setBigInt64(1, BigInt(value), true);
    else if (type === "D") dv.setFloat64(1, value, true);
    else data[1] = value;
    return data;
  }
  function element(node, offset) {
    const name = enc.encode(node.name);
    if (name.length >= 256) fail("Nama elemen FBX terlalu panjang.");
    const props = concatBytes(node.props.map(property));
    let end = offset + 13 + name.length + props.length;
    const children = [];
    for (const child of node.children) {
      const dataBytes = element(child, end);
      children.push(dataBytes);
      end += dataBytes.length;
    }
    if (node.children.length || !node.props.length) {
      children.push(new Uint8Array(13));
      end += 13;
    }
    const header = new Uint8Array(13);
    const hv = new DataView(header.buffer);
    hv.setUint32(0, end, true);
    hv.setUint32(4, node.props.length, true);
    hv.setUint32(8, props.length, true);
    header[12] = name.length;
    return concatBytes([header, name, props, ...children]);
  }

  const chunks = [];
  const header = new Uint8Array(27);
  header.set(enc.encode("Kaydara FBX Binary  \u0000\u001a\u0000"), 0);
  new DataView(header.buffer).setUint32(23, version, true);
  chunks.push(header);
  let offset = header.length;
  for (const node of tree) {
    const dataBytes = element(node, offset);
    chunks.push(dataBytes);
    offset += dataBytes.length;
  }
  chunks.push(new Uint8Array(13), hexToBytes("fabcab09d0c8d466b176fb831cf7267e"), new Uint8Array(4));
  offset += 33;
  const pad = (16 - (offset % 16)) % 16;
  chunks.push(new Uint8Array(pad));
  const footerVersion = new Uint8Array(4);
  new DataView(footerVersion.buffer).setUint32(0, version, true);
  chunks.push(footerVersion, new Uint8Array(120), hexToBytes("f85a8c6adef5d97eece90ce3758f290b"));
  return concatBytes(chunks);
}
