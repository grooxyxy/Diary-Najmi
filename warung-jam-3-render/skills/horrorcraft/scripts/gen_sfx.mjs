#!/usr/bin/env node
// Generate horror sound effects to WAV files, no browser needed (Node 18+).
//   node scripts/gen_sfx.mjs --list
//   node scripts/gen_sfx.mjs creak out/creak.wav [--seed 4] [--dur 1.4] [--sr 48000] [--pitch 0.8 ...any voice param]
//   node scripts/gen_sfx.mjs --all out/sfx/                 one WAV per voice (seed 1)
//   node scripts/gen_sfx.mjs --timeline film.json out.wav   a mixed film track
//       film.json: { "duration": 22, "room": "chapel", "masterDb": 0, "ducks": [{ "t": 14, "dur": 2, "depth": -45 }],
//                    "events": [{ "t": 0.35, "name": "creak", "pan": -0.5, "distance": 0.35 }, ...] }
import fs from 'node:fs';
import path from 'node:path';
import { SFX, SFX_NAMES, LEVELS, mixSfx, measure, toWav, encodeWav16 } from '../assets/lib/dread-sfx.js';

const argv = process.argv.slice(2);
const opt = {}; const pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) { const k = a.slice(2), v = argv[i + 1]; if (v === undefined || v.startsWith('--')) opt[k] = true; else { opt[k] = isNaN(Number(v)) ? v : Number(v); i++; } } else pos.push(a);
}
const sr = opt.sr || 48000;
const params = Object.fromEntries(Object.entries(opt).filter(([k]) => !['list', 'all', 'timeline', 'sr'].includes(k)));
const write = (file, bytes) => { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, bytes); };

if (opt.list || (!pos.length && !opt.all && !opt.timeline)) {
  console.log('voices: name (default level dB)\n' + SFX_NAMES.map((n) => `  ${n.padEnd(10)} ${LEVELS[n]?.db ?? ''} dB`).join('\n'));
  console.log('\nusage: gen_sfx.mjs <voice> <out.wav> [--seed N --dur S --pitch X ...] | --all <dir> | --timeline film.json out.wav');
  process.exit(0);
}
if (opt.timeline) {
  const spec = JSON.parse(fs.readFileSync(opt.timeline, 'utf8')), out = pos[0] || 'film.wav';
  const m = mixSfx(spec.events || [], spec.duration || 20, { sampleRate: sr, room: spec.room || 'chapel', ducks: spec.ducks || [], masterDb: spec.masterDb || 0 });
  write(out, encodeWav16(m)); const s = measure(m);
  console.log(`${out}: ${s.seconds.toFixed(1)} s, peak ${s.peakDb.toFixed(1)} dBFS, rms ${s.rmsDb.toFixed(1)} dBFS`);
} else if (opt.all) {
  const dir = typeof opt.all === 'string' ? opt.all : pos[0] || 'sfx';
  for (const n of SFX_NAMES) { const b = SFX[n]({ seed: 1, sr }); write(path.join(dir, n + '.wav'), toWav(b, sr)); console.log(`${n}.wav  ${(b.length / sr).toFixed(2)} s`); }
} else {
  const [name, out = pos[0] + '.wav'] = pos;
  if (!SFX[name]) { console.error(`no voice "${name}". try --list`); process.exit(1); }
  const { seed, ...rest } = params;
  const b = SFX[name]({ seed: seed ?? 1, sr, ...rest }); write(out, toWav(b, sr));
  console.log(`${out}: ${name}, ${(b.length / sr).toFixed(2)} s, seed ${seed ?? 1}`);
}
