# Palettes for horror

How to derive colour for a horror world from the brief: roles, the rules that keep it frightening instead of merely
dark, and the light sets in `assets/lights.json`. There are no stock palettes: each world gets its own (the four
shipped moods are starting points, not answers).

Read this when: choosing colours for a new piece, restyling the template for a new place, or when a frame looks
muddy, black, "videogame spooky" or flat.

## 1. Roles, not swatches

| Role | What it is | Rule |
|---|---|---|
| ground | the printed floor (earth, tile, carpet, asphalt) | mid-dark and DESATURATED, but never near black: albedo about 0.25 to 0.4 in sRGB value. Night is exposed for the moon, so a ground at `#1d221f` renders black; `#566058` renders as dark wet earth |
| path / light patch | the one pale surface that leads the eye | the palest ground tone (gravel, a rug, a corridor line); it is the leading line into the dark |
| pieces (2 to 4 families) | stone, wood, plaster, metal, cloth | mid tones that the dark reads off; moss, rust and damp are printed marks (`look.md` 4), not base hues |
| the wrong note | one thing that does not belong (a pale face, a red door, a child's shoe) | under 2 % of the frame; the only saturated or pale colour that is not light |
| practical light | lamps, windows, a candle | warm and tiny against a cold world (amber `#ffb347`, core `#fff0c2`); the only comfort, so it is the only warm thing |
| ink | cracks, carvings, linework | the darkest piece hue, never `#000`; used sparingly |
| leak | the colour shadows let through | a deep tint of the world's cold (navy, bottle green, oxblood); shadows are never neutral grey or black |
| haze (fog) | distance colour, applied in display space | LIGHTER than the near ground: a mid blue-grey (`#2f414d`). Dark pieces silhouette against it. A black fog erases the set instead of hiding it |
| key / fill | light colours | cold key from behind or the side, a weaker cold fill from the front; warmth belongs only to practicals |

## 2. Rules that keep it dread, not dark

1. **Darkness is a budget.** About a quarter of the frame is near black, a quarter is the readable mid-dark of the
   world, a quarter is fog, and the rest is the few lit things. If the bottom half is black the viewer sees nothing and
   fears nothing: raise the ground, not the exposure alone.
2. **One light the world is built around.** Cold moon, one failing lamp, one red bulb. A second hue of key light turns
   it into a party. Practical lights (windows, lanterns) are warm accents, small and flickering.
3. **Desaturate, then place one colour.** Saturation 0.45 to 0.75 over the whole frame; the single saturated thing is
   the wrong note or the practical light.
4. **Fog separates planes.** Near pieces dark and sharp, mid pieces mid, far pieces fading to the haze colour. This is
   what the lens `haze*` options do; do not paint fog into the pieces.
5. **No cream, no tan, no paper.** A warm off-white anywhere (stock, bleed, rims, back faces, edge strips) reads as
   card. The kit's own defaults are already dark (`stock` `#d9d5c9` multiplied under grime, bleed `#15181a`, sides near
   black); keep it that way when you override them.
6. **Muted hues from the place.** Hospital: sick green-white, grey-teal, linoleum yellow. Forest: black-green, bone,
   wet bark. Suburb: sodium yellow, wet asphalt, lawn grey. Take them from the references, not from "horror".

## 3. Deriving a palette (the procedure)

1. Name the place and the single light. 2. Pick the ground and path from the place's own matter (section 1 ranges).
3. Pick the 2 to 4 piece families; give each one mid tone and one dark. 4. Pick the wrong note and the practical.
5. Choose the closest mood in `lights.json` and override only what the brief changes (`createHarness({ mood, light, lens })`).
6. Render one frame at t of a settled scene and check `look.md` section 7 before adding pieces.
