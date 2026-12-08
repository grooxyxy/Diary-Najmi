import assert from 'node:assert/strict';
import { SHOTS, DIALOG, DURATION, BLACK } from './film/timeline.js';
SHOTS.forEach((s, i) => { assert.equal(s.length, 7, `shot ${i}`); assert(s[0] < (SHOTS[i + 1]?.[0] ?? DURATION), `shot order ${i}`); });
DIALOG.forEach((d, i) => { assert(d.dur > 0, d.text); assert(d.at + d.dur <= (DIALOG[i + 1]?.at ?? DURATION), `overlap: ${d.text}`); });
assert(BLACK < DURATION && SHOTS[0][0] === 0);
console.log(`ok: ${SHOTS.length} shot, ${DIALOG.length} caption, ${DURATION} s`);
