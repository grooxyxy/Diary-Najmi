# The horror look: numbers, knobs and the failures that cost us hours

The look in one sentence: **cold light, deep fog, silhouettes of decayed matter, one warm failing light, and a lens that
is slightly wrong** (grain, vignette, flicker, optional tape artefacts). It is a lit diorama seen from inside, not paper
and not a game screenshot. This file is the numeric side. The direction is in `SKILL.md`, the timing in `dread.md`.

Read this when: setting up a frame, debugging a frame that is black / flat / "sticker-like", or tuning a mood.

## 1. What the kit renders

Pieces are thin standing cutouts (cards, crossed planes, folded boxes) printed with decay and lit by a key, a fill, a sky
and point lamps. Fog and the grade happen in the lens (`LensPost`), in display space. The surface is dead matte
(`surfaceMaterial`): there is no sheen to hide a bad print, so the print carries everything: tone, damp, cracks, moss.

## 2. The four moods (`createHarness({ mood })`, `?mood=`)

| mood | key | fill | haze (fog) | exposure | use |
|---|---|---|---|---|---|
| `moonfog` | `#9db4ee` x2.3 from behind-left | `#3a527c` x1.0 | `#2f414d` | 1.38 | the default: cold moon, deep fog, warm lamps |
| `sodium` | `#d6cf6a` x2.4 | `#3a4a2c` | `#12130a` | 1.3 | a failing streetlight, static |
| `embers` | `#e0442a` x2.4 | `#3a1010` | `#12040a` | 1.3 | red emergency light, one hard colour |
| `dawn` | `#c3ccd6` x1.4 | `#7b8894` | `#6b757d` | 0.98 | the grey hour, flat and cold |

A mood bundles lights and lens (`post:` overrides). Add your own by passing `moods: { mine: { key, ki, dir, fill, fi,
sky, skyG, si, leak, wrap, glow, lamp, post: {...} } }` (see `MOODS` at the top of `harness.js`).

## 3. Lens knobs (`createHarness({ lens })`, or at run time `H.post.o.<name> = v`)

| knob | default | what it does |
|---|---|---|
| `haze`, `hazeStart`, `hazeEnd`, `hazeAmount` | `#2f414d`, 8, 42, 0.95 | the fog: colour, where it starts and ends (world units from the focus), how much it swallows |
| `exposure`, `contrast`, `saturation`, `tint` | 1.38, 1.2, 0.72, cold | the grade. Raise exposure before you raise light intensity |
| `vignette`, `vignetteColor` | 0.38, near black | the lens closing in. 0.3 to 0.55; above 0.6 it reads as a mask |
| `grain`, `grainSize` | 0.05, 1.6 | film grain. 0.04 to 0.08 |
| `chroma` | 1.1 | colour fringing toward the corners. 2 to 3 for a tape look |
| `maxBlur`, `focusBand` | 9, 0.45 | depth of field. Lower `maxBlur` for a sharper, colder image |
| `scan` | 0 | scanline strength (0.08 to 0.2) |
| `tear` | 0 | a tracking band that slides up and shears the rows (0.3 to 1) |
| `noise` | 0 | static over the grain, heavier in the dark (0.03 to 0.12) |

Run-time handles, set every frame in `H.onStep`: `H.post.flicker` (exposure multiplier, 1 = steady) and `H.post.pulse`
(0..1 heartbeat darkening of the edges). `?vhs` in the template switches on `scan`, `tear`, `noise` and a hard `chroma`.

## 4. Print marks that read as decay (not as paper)

`grimeSheet` (`horrorkit-2d.js`) is the default surface: cloudy stains, damp streaks running down, hairline cracks with a
pale lip, mould clusters, grit and scratches. On top of it, each piece's `paint(P)` should add, in this order: a base
tone; a gradient darker toward the side away from the light; ONE or two big readable marks (a crack across the stone, rust
runs from the top of iron, moss on the lowest 40 %, a carved cross nobody can read); then `P.innerShade('#050607', ...)`.
Never `P.layer` with a pale `lip` or `rim` (that is the cut-paper look), never `P.rim` on dark pieces (`edgeWidth: 0`).

## 5. Light plan

One cold key (behind-left or side) that rim-lights silhouettes; a weaker frontal fill so shapes survive; warm practicals
(`H.lamp(x, y, z, k, range)`) as the only comfort, kept alive by the flicker hook (`dread.md` 2). The key's shadows fall
toward the lens and are long and hard: use them (a tombstone's shadow across the lane) as composition.

## 6. Failures we hit building the template (and the fix)

| symptom | cause | fix |
|---|---|---|
| the bottom half is black | ground albedo far too dark for exposure | ground washes 0.25 to 0.4 value (`#566058`), not `#1d221f` |
| a hard horizontal band across the frame | `life.mist` sprites are sized in hero heights: `size: [9, 14]` with `heroHeight 3.6` is 30 to 50 units wide | `size: [2.2, 3.6]`, `alpha` about 0.13, `count` about 16 |
| a thin pale/orange outline around every piece | the print bleed colour and side strips were paper tan | the kit now bleeds `#15181a` and darkens sides (`edgeColorFor`); do not override with warm colours; pass `edgeWidth: 0` |
| dark pieces vanish into the ground | albedo too low against a dark ground | pieces at mid tone (iron `#566066`, bark `#605847`), fog lighter than the ground |
| a piece's limbs are cut off | `fromDrawing` box smaller than the drawing | enlarge `w`/`h` (a tree: `w: 1.5h`, `h: 1.3h`) |
| the figure's face shows from every side | a crossed pair of planes prints both | intended; use a single card with `yaw` if it must be seen from one side only |

Bisect any artefact with the template's switches: `?nomist`, `?nofg`, `?nochroma`, `?nosharpen`, `?noedgeLine`, `?noao`,
`?nomaxBlur` (each zeroes that part), and compare.

## 7. Look gates (check every first frame)

1. Histogram: no more than about 35 % of pixels below 4 % luminance; the brightest lit thing is a practical light.
2. The leading line (path, corridor, rail) is readable at thumbnail size.
3. Every piece's silhouette separates from what is behind it (fog behind dark, dark in front of fog).
4. No pale outline, no cream, no visible fibre. Crop a piece at 4x and look at its edge.
5. One warm thing, one wrong thing, and nothing else competing with them.
