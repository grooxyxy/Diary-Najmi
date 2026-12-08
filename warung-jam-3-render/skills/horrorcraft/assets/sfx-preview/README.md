# sfx-preview

One .ogg per voice of `dread-sfx.js` (seed 1, default parameters, no reverb, normalised to peak ~0.95). Listen before you pick
a voice; the real thing is generated at build time (`node scripts/gen_sfx.mjs <voice> out.wav --seed N`), so these files are not
needed by the kit. Regenerate: `node scripts/gen_sfx.mjs --all dir/` then encode.
