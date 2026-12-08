# Portrait mode (TikTok, Reels, Shorts)

The Hollow Lane template is a 1080x1920 (9:16) film by default. `?format=wide` gives 16:9. Everything vertical lives in
the harness (`size`, `view.closer`, `subject`, `?safe=`), the camera rig (`subjectY`) and the capture script.

## What changes in a vertical frame

- The 16:9 lens turns upright (`view.closer`, default 1.33): the frame sees more above and below and less to the sides.
  Compose in depth, not width: the lane runs top to bottom, the wrong thing sits at the top of the lane, the lamp near.
- **The subject rides above the middle** (`createCameraRig({ subjectY: 0.1..0.2 })`): the bottom third is covered by the
  caption, the username and the buttons. The `?safe=tiktok` overlay outlines the unsafe area (top 12.5 %, right 11 %, bottom
  34 %); `?safe=all` adds Meta and Shorts and the 4:5 / 3:4 / 1:1 feed crops.
- **A hook in the first second.** Not an establishing wide: the first frame is the wrong thing, in focus, in the safe area
  (the template opens on the lit window with the figure standing beside it and a creak at 0.35 s). A cold open on fog loses
  the swipe.
- **Short beats.** 15 to 30 s (the template is 22 s). One idea, one reveal, one hit. The cut to black is the end card.
- **Loop.** End on black and a quiet outro; the first frame is the lit window again. A clip that loops cleanly gets watched
  twice.
- **Size of the thing.** On a phone the figure must read at ~7 % of the frame height from far away: use `fill` in `createScare`
  and `height`, and keep the far figure large enough that its head is a readable shape.
- **Captions**: burned dialog (`dread-caption.js`) sits just above the unsafe bottom (34 % on TikTok) and inside the side margins;
  nothing else goes in the lower third or the right edge. The watermark goes top left, small and at ~60 % opacity.

## Make it

```bash
python skills/horrorcraft/scripts/capture.py . --preset tiktok --page skills/horrorcraft/assets/templates/stage-3d/index.html
#   -> frames/film.mp4: 1080x1920, 30 fps, H.264 High + AAC 48 kHz, the generated sound mixed in
python skills/horrorcraft/scripts/capture.py . "time=17.8" --size tiktok --safe tiktok --page ...   # a still with the safe area drawn
```

`--preset tiktok` sets `--size tiktok`, `--audio`, and the page's own `film` shot (the page sets
`window.__horrorcraft.film = { duration, fps }`). Any other `--size` (`reel-hd` 1440x2560, `feed` 1080x1350, `square`) works the
same; `?size=WxH` previews it live. The render is deterministic: the same film every run.

## Checks

1. First frame: is the wrong thing in the safe area and in focus?
2. `time=` stills at the hook, mid-film and the hit with `--safe tiktok`: nothing important under the caption.
3. The hit: the thing fills the frame (not cropped at the face), the flash is one frame-pair, the bed is gone before it.
4. Loudness on a phone speaker and earbuds; the last frame is true black.
5. The first and last seconds loop: the outro is quiet, the opening has a sound at 0.3 s.
