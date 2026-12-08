// Turn a dialog file into an .srt subtitle file (upload it to YouTube / TikTok / Facebook as real, searchable subtitles).
//   node scripts/export_srt.mjs [dialog.js] [out.srt]
// default: assets/templates/stage-3d/dialog.js -> captions.srt next to it. The file must export DIALOG (see dialog.js).
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const src = path.resolve(process.argv[2] || path.join(here, '../assets/templates/stage-3d/dialog.js'));
const out = path.resolve(process.argv[3] || path.join(path.dirname(src), 'captions.srt'));
const { toSrt } = await import(pathToFileURL(path.join(here, '../assets/lib/dread-caption.js')));
const { DIALOG } = await import(pathToFileURL(src));
writeFileSync(out, toSrt(DIALOG));
console.log(`${DIALOG.length} lines -> ${out}`);
