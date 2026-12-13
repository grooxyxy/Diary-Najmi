// Smoke test engine untuk GitHub Actions: memastikan WASM yang dibundel
// di ui/ benar-benar bisa mengeval skrip strict dan menghasilkan PNG + GLB.
import { readFileSync } from "node:fs";
import { loadSculta } from "../ui/sculta-edge.mjs";
import { convertGlbToFbx } from "../ui/fbx.mjs";

const wasm = new Uint8Array(readFileSync(new URL("../ui/sculta.wasm", import.meta.url)));
const engine = await loadSculta(wasm);
const session = engine.createSession();
const code = `flange = box(4, 2, 0.4)
  | mat("brushed_steel", color=(0.55, 0.68, 0.85), metallic=0.9, roughness=0.25)
  | cut(cyl(0.5, 1.0))
  | cut(cyl(0.25, 1.0), at=[(-1.4,-0.5,0), (-1.4,0.5,0), (1.4,-0.5,0), (1.4,0.5,0)])
section(flange, 0.0)`;
const obs = session.eval(code, { strict: true });
if (!obs.ok || !obs.parts.flange) {
  console.error("SMOKE FAIL: eval tidak ok:", obs.text);
  process.exit(1);
}
const png = session.exportScenePngBytes(256, "quad");
const glb = session.exportSceneBytes("glb");
if (png.length < 1000 || glb.length < 100) {
  console.error(`SMOKE FAIL: keluaran terlalu kecil PNG=${png.length} GLB=${glb.length}`);
  process.exit(1);
}
const obj = session.exportSceneBytes("obj");
const objText = new TextDecoder().decode(obj);
if (!objText.includes("flange") && !objText.includes("v ")) {
  console.error("SMOKE FAIL: OBJ tidak berisi geometri yang dikenal.");
  process.exit(1);
}
const fbx = convertGlbToFbx(glb);
const magic = new TextDecoder().decode(fbx.subarray(0, 18));
const fbxVersion = new DataView(fbx.buffer, fbx.byteOffset).getUint32(23, true);
if (magic !== "Kaydara FBX Binary" || fbxVersion !== 7400 || fbx.length < 1000) {
  console.error(`SMOKE FAIL: FBX tidak valid magic="${magic}" version=${fbxVersion} bytes=${fbx.length}`);
  process.exit(1);
}
console.log(`SMOKE OK parts=${Object.keys(obs.parts).length} png=${png.length}Byte glb=${glb.length}Byte obj=${obj.length}Byte fbx=${fbx.length}Byte`);
session.free();
