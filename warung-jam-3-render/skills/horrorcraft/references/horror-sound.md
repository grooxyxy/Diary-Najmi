# Horror sound: the generator

`assets/lib/dread-sfx.js` makes horror sound effects from code: no samples, no Web Audio needed to synthesise them. Every
voice is a pure function `(params, seed) -> Float32Array`, so the same call sounds the same in the browser, in Node and in the
offline mix under a video. (The older `sound.md` is the paper foley and felt-piano engine; for horror use this file.)

## Voices

| Voice | What it is | Useful params |
|---|---|---|
| `wind` | a bed: noise through a sweeping, gusting band | `gust` 0..1, `tone` |
| `drone` | a low detuned pair that beats, a thin wrong overtone, room tone | `f` (46 Hz), `beat` (3.1 Hz), `dark` |
| `creak` | stick-slip pulses ringing a gliding resonance (door, floor, hinge) | `pitch`, `rasp`, `glide`, `dur` |
| `knock` | knocks on hollow wood, spaced like a hand | `n`, `gap`, `hollow`, `weight` |
| `bell` | a far bell: inharmonic partials, long tail | `f`, `dur`, `soft` |
| `breath` | a breath close to the lens, in then out | `rasp`, `pause`, `dur` |
| `heartbeat` | lub-dub, a falling sine and a puff of noise | `bpm`, `beats`, `depth` |
| `whisper` | whispering that is not words: moving formants in uneven syllables | `syll`, `dur` |
| `musicbox` | a minor motif of struck tines, slowing and sagging | `wind` 0..1 (how far it has run down), `tempo`, `root`, `notes` |
| `stinger` | THE HIT: noise slam + sub boom + dissonant cluster + rising screech | `kind` slam / screech / boom |
| `riser` | tension that climbs and ends in nothing | `from`, `to`, `dur` |
| `suck` | the intake before a hit (reversed, closing swell) | `dur` |
| `thud` | a heavy thing landing | `weight` |
| `scrape` | dragging across stone or boards | `pitch`, `dur` |
| `static` | detuned radio / lost tape, bursts and a mains buzz | `bursts`, `buzz` |
| `whoosh` | a fast pass: the lunge | `dur` |
| `caw` | a crow, a harsh falling call | `n`, `pitch` |
| `step` | one footstep (the kit's own) | `surface`: grass, path, wood, water |

## Make one

```js
import { SFX, toWav } from 'horrorcraft/lib/dread-sfx.js';
const creak = SFX.creak({ seed: 4, pitch: 0.8, sr: 48000 });   // Float32Array, mono, peak ~0.95
const wav = toWav(creak, 48000);                                 // Uint8Array of a 16-bit WAV
```

From a shell (Node 18+): `node skills/horrorcraft/scripts/gen_sfx.mjs creak creak.wav --seed 4 --pitch 0.8`,
`node scripts/gen_sfx.mjs --list`, or a whole timeline: `node scripts/gen_sfx.mjs --timeline film.json out.wav`.
`assets/templates/stage-3d/sfx-lab.html` is a page with a button per voice (live, same code).

## Make a film's sound

```js
const S = createSfx(H, { duration: 22, room: 'chapel' });          // call before H.start(): it mutes the paper foley and
S.bed({ drone: { f: 46 }, wind: { gust: 0.6 }, to: 18 });           // registers the stem capture.py --audio mixes in
S.at(0.35, 'creak', { pan: -0.5, distance: 0.35, pitch: 0.85 });    // t, voice, { pan -1..1, distance 0..1, db, send, rate, ...voice params }
S.steps(13, 5, { every: 0.7, from: 0.7, to: 0.15 });                // five steps walking closer
S.silence(14, 1.2);                                                  // the bed leaves: real silence
S.scare(17.6, { kind: 'slam' });                                     // lull + intake + whoosh + hit + thud
```

Events are mixed with a pan, a distance (quieter, duller, wetter) and a room (`dry | cellar | chapel | hall | forest`, an
algorithmic reverb tuned by RT60). `ducks` (from `S.silence` and `S.scare`) dip only the bed. A soft clip at 0.8 keeps the
hit from clipping. `S.render(seconds, { sampleRate, from })` returns `{ channels: [L, R], sampleRate, ... }` (`encodeWav16`
takes it). In the browser the same buffer plays on the first tap, in step with the harness clock, so what you hear live is what
the video has.

## The mix (what makes it frightening)

1. **A bed you can barely hear** (drone -27 dB, wind -31 dB), so its absence is audible.
2. **Events 10 to 15 dB over the bed**, placed with `pan` and `distance`: far things are duller and wetter.
3. **Sound leads the picture by a beat**: the creak lands 0.02 s before the dark window, the intake 0.55 s before the hit.
4. **Silence is a sound.** `S.silence` and `S.scare` take the bed out. The hit lands on nothing.
5. **One stinger per clip**, after the longest quiet.
6. **Outro**: after the cut to black, a music box running down and two slow heartbeats. The viewer exhales; the loop restarts.

## Levels and delivery

Default levels are in `LEVELS` (dB, reverb send, whether the voice is a bed). `mixSfx(...).peakDb` and `measure(buf)` give peak
and RMS. capture.py brings the music stem (the sfx mix) to `--lufs` with ONE gain and never past -1.5 dBFS, so the dynamics
survive: the loud hit decides the gain; the bed stays quiet. For TikTok keep the default and check on a phone speaker: the hit
must not be painful, and the bed must still be audible on earbuds.

Determinism: pass `seed` to change a voice; with no seed each event is seeded from its name and index, so re-ordering events
changes their seeds. Pin `seed` on events you like.
