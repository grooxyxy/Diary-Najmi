# Gallery

Frames from the shipped template (`assets/templates/stage-3d`), rendered with the kit's own lens. Open the images in
`assets/gallery/` and compare against your first frame (`look.md` 7).

| file | what it shows | how to reproduce |
|---|---|---|
| `moonfog-wide.jpg` | the default: cold moon, fog, lane, chapel, lantern, the figure at the lane's end | `index.html?mood=moonfog` (default) |
| `sodium.jpg` | the failing streetlight mood | `?mood=sodium` |
| `embers.jpg` | red emergency light | `?mood=embers` |
| `dawn.jpg` | the grey hour | `?mood=dawn` |
| `vhs.jpg` | tape lens: scanlines, a tracking tear, static, hard fringing | `?vhs` |
| `moonfog-portrait.jpg` | 9:16 framing (540 x 960) of the same world | `?capture&size=540x960` |

All frames are single captures at a settled time (6 s, 9 s for the tape one). The template runs live in a browser; for
video use `scripts/capture.py` (needs Chrome, Playwright and ffmpeg; see `formats.md`).

## The film (9:16, 540x960 stills of the directed short)

| File | Time | What it shows |
|---|---|---|
| `film-hook.jpg` | 0.3 s | the hook: the lit window failing, the figure beside it, a creak at 0.35 s |
| `film-creep.jpg` | 9 s | the wide, mid creep: the lane, the chapel, the figure small and far |
| `film-hit.jpg` | 17.75 s | the lunge: the figure fills the frame, flash and chroma burst; black follows at 18.4 s |
