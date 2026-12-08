// horrorcraft / lib / dread-caption.js: captions per dialog line + a corner watermark, drawn INTO the frame.
//
//   const C = createCaptions(H, { lines: [{ at: 2.6, dur: 2.4, text: '...', who: '???', style: 'whisper' }], watermark: { src } });
//   await C.ready;      // the watermark image is loaded (so frame 0 already has it)
//
// Why in the frame and not in HTML: capture.py records the canvas alone (WebCodecs, the fast path); a <div> over the canvas
// would be missing from the MP4 or force the slow PNG path. The overlay is a 2D canvas used as a texture on a quad, rendered
// AFTER the lens (H.overlays), so it is never touched by grain, flicker, blur, the vignette or the cut to black.
//
// A line is { at, dur, text, who?, style? }:  at / dur in seconds on the film clock, style 'say' (default) | 'thought' |
// 'whisper' | 'shout'. who is a small label above the text ('???'). Everything is a pure function of the clock, so the same
// film comes out every render. Pure helpers (no THREE, no DOM) are exported for tests and for the .srt export.

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const FADE_IN = 0.16, FADE_OUT = 0.28;

// ---- pure helpers -----------------------------------------------------------------------------------------------------
/** The line showing at time t: { line, i, u (0..1 through the line), a (alpha 0..1) } or null. */
export function lineAt(lines, t) {
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i], dur = L.dur ?? 2, e = t - L.at;
    if (e < 0 || e > dur + FADE_OUT) continue;
    const a = Math.min(clamp01(e / FADE_IN), clamp01((dur + FADE_OUT - e) / FADE_OUT));
    if (a > 0) return { line: L, i, u: clamp01(e / dur), a };
  }
  return null;
}
/** Word-wrap text to a width with a measure(text) function; returns the lines. A word wider than the box stays whole. */
export function wrap(text, maxW, measure) {
  const out = []; let cur = '';
  for (const w of String(text).split(/\s+/).filter(Boolean)) {
    const next = cur ? cur + ' ' + w : w;
    if (cur && measure(next) > maxW) { out.push(cur); cur = w; } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}
const pad = (n, w = 2) => String(n).padStart(w, '0');
const stamp = (s) => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${pad(h)}:${pad(m)}:${pad(sec)},${pad(ms % 1000, 3)}`; };
/** The same dialog as an .srt subtitle file (upload it to YouTube / TikTok / Facebook as real subtitles). */
export function toSrt(lines) {
  return lines.map((L, i) => `${i + 1}\n${stamp(L.at)} --> ${stamp(L.at + (L.dur ?? 2))}\n${L.who ? '[' + L.who + '] ' : ''}${L.text}\n`).join('\n');
}
/** Where the caption block sits: [bottomY, maxWidth] as fractions of the frame, for a frame of aspect a (w/h). A vertical
 *  frame keeps the block above the platform's unsafe bottom (34 % on TikTok) and inside its side margins. */
export function captionBox(aspect, safe = 'tiktok') {
  if (aspect >= 1) return { bottom: 0.9, width: 0.7 };
  const s = { tiktok: [0.344, 0.111], meta: [0.35, 0.06], shorts: [0.35, 0.178], none: [0.1, 0.06] }[safe] || [0.344, 0.111];
  return { bottom: 1 - s[0] - 0.025, width: 1 - 2 * s[1] };
}

// ---- the overlay ------------------------------------------------------------------------------------------------------
const STYLES = {
  say:     { font: '600', italic: false, fill: '#f3f0e6', stroke: '#050709', alpha: 1.0, spacing: 0 },
  thought: { font: '600', italic: true,  fill: '#e8e5da', stroke: '#050709', alpha: 0.97, spacing: 0 },
  whisper: { font: '600', italic: true,  fill: '#cfe0ea', stroke: '#04080b', alpha: 0.95, spacing: 0.06, jitter: 1 },
  shout:   { font: '800', italic: false, fill: '#f6efe6', stroke: '#1a0505', alpha: 1.0, spacing: 0.02, jitter: 2 },
};
/**
 * createCaptions(H, { lines, watermark, safe, fontFamily })
 *   watermark: { src (URL), x: 0.04, y: 0.035 (fractions of the frame, its top-left corner), width: 0.30 (of the frame
 *              width), opacity: 0.6, crop?: [x, y, w, h] in image px } or null
 *   safe:      'tiktok' | 'meta' | 'shorts' | 'none': which bottom margin the captions stay above
 * Returns { ready, lines, state(t), srt(), setLines(l), watermark(on) }.
 */
export function createCaptions(H, { lines = [], watermark = null, safe = 'tiktok', fontFamily = 'Georgia, "Times New Roman", "DejaVu Serif", serif' } = {}) {
  const THREE = H.THREE, R = H.renderer;
  let L = lines.slice().sort((a, b) => a.at - b.at), wmOn = !!watermark;
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const size = new THREE.Vector2();
  let sig = '', img = null;

  const ready = !watermark ? Promise.resolve() : new Promise((res) => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { img = im; sig = ''; res(); };
    im.onerror = () => { console.warn('horrorcraft: the watermark did not load: ' + watermark.src); res(); };
    im.src = String(watermark.src);
  });

  function drawWatermark(W, Hh) {
    if (!wmOn || !img) return;
    const o = { x: 0.04, y: 0.035, width: 0.3, opacity: 0.6, ...watermark };
    const [sx, sy, sw, sh] = o.crop || [0, 0, img.naturalWidth, img.naturalHeight];
    const w = o.width * W, h = w * sh / sw, x = o.x * W, y = o.y * Hh;
    g.save();
    g.globalAlpha = o.opacity;
    g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 0.014 * W; g.shadowOffsetY = 0.002 * W;   // a dark halo keeps a white mark readable on pale fog
    g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    g.shadowColor = 'transparent';
    g.drawImage(img, sx, sy, sw, sh, x, y, w, h);                                              // second pass: the mark itself, without the dimming the halo takes
    g.restore();
  }

  function drawCaption(W, Hh, s, t) {
    const st = STYLES[s.line.style] || STYLES.say, box = captionBox(W / Hh, safe);
    const px = Math.round(Math.min(W, Hh) * (W < Hh ? 0.056 : 0.056)), lh = px * 1.22, maxW = box.width * W;
    const font = `${st.italic ? 'italic ' : ''}${st.font} ${px}px ${fontFamily}`;
    g.save();
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    if ('letterSpacing' in g) g.letterSpacing = (st.spacing * px).toFixed(2) + 'px';
    const rows = wrap(s.line.text, maxW, (txt) => g.measureText(txt).width);
    const frame30 = Math.floor(t * 30);
    // deterministic unease: whispers tremble on twos, a shout shakes harder; the text drifts up a few px as it appears
    const j = (st.jitter || 0) * px * 0.012, h1 = Math.sin(frame30 * 12.9898) * 43758.5453, h2 = Math.sin(frame30 * 78.233) * 12543.123;
    const jx = (h1 - Math.floor(h1) - 0.5) * 2 * j * (frame30 % 2 ? 1 : 0.4), jy = (h2 - Math.floor(h2) - 0.5) * 2 * j;
    const rise = (1 - clamp01(s.u * (s.line.dur ?? 2) / FADE_IN)) * px * 0.18;
    const cx = W / 2 + jx, bottom = box.bottom * Hh + rise + jy, top = bottom - (rows.length - 1) * lh;
    const a = s.a * st.alpha * (s.line.style === 'whisper' ? 0.82 + 0.18 * Math.sin(t * 9 + s.i) : 1);
    // a soft dark pad behind the block so light text holds on pale fog without a box: an ellipse, feathered to nothing
    const bw = Math.max(...rows.map((r) => g.measureText(r).width)) + px * 1.8, bh = rows.length * lh + px * (s.line.who ? 1.5 : 0.9);
    const pcy = top - lh * 0.3 + ((rows.length - 1) * lh) / 2 - (s.line.who ? lh * 0.25 : 0);
    g.save(); g.translate(cx, pcy); g.scale(1, bh / bw);
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, bw * 0.62);
    grd.addColorStop(0, `rgba(2,4,6,${0.5 * a})`); grd.addColorStop(0.6, `rgba(2,4,6,${0.28 * a})`); grd.addColorStop(1, 'rgba(2,4,6,0)');
    g.fillStyle = grd; g.fillRect(-bw, -bw, bw * 2, bw * 2); g.restore();
    g.font = font; g.textAlign = 'center'; g.lineJoin = 'round';
    if ('letterSpacing' in g) g.letterSpacing = (st.spacing * px).toFixed(2) + 'px';
    g.globalAlpha = a;
    rows.forEach((row, n) => {
      const y = top + n * lh;
      g.lineWidth = px * 0.2; g.strokeStyle = st.stroke; g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = px * 0.25; g.strokeText(row, cx, y);
      g.shadowColor = 'transparent'; g.fillStyle = st.fill; g.fillText(row, cx, y);
    });
    if (s.line.who) {                                                                                // the speaker label: small, spaced, dim
      const tp = Math.round(px * 0.5);
      g.font = `600 ${tp}px ${fontFamily}`; if ('letterSpacing' in g) g.letterSpacing = (tp * 0.28).toFixed(1) + 'px';
      g.globalAlpha = a * 0.92; g.lineWidth = tp * 0.3; g.strokeStyle = '#04080b'; g.fillStyle = s.line.whoColor || '#d69a92';
      g.strokeText(String(s.line.who).toUpperCase(), cx, top - lh * 1.02); g.fillText(String(s.line.who).toUpperCase(), cx, top - lh * 1.02);
    }
    g.restore();
  }

  function draw(renderer, time) {
    renderer.getDrawingBufferSize(size);
    const W = Math.max(2, Math.round(size.x)), Hh = Math.max(2, Math.round(size.y));
    const s = lineAt(L, time);
    const key = `${W}x${Hh}|${wmOn ? 1 : 0}${img ? 1 : 0}|` + (s ? `${s.i}|${Math.round(s.a * 60)}|${Math.round(s.u * 120)}|${Math.floor(time * 30)}` : '-');
    if (key !== sig) {
      sig = key;
      if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
      g.clearRect(0, 0, W, Hh);
      drawWatermark(W, Hh);
      if (s) drawCaption(W, Hh, s, time);
      tex.needsUpdate = true;
    }
    if (!wmOn && !s) return;                                                                         // nothing to draw this frame
    const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null);
    renderer.render(scene, cam); renderer.autoClear = ac;
  }
  (H.overlays || (H.overlays = [])).push(draw);

  return {
    ready, get lines() { return L; },
    state: (t) => lineAt(L, t),
    srt: () => toSrt(L),
    setLines(next) { L = next.slice().sort((a, b) => a.at - b.at); sig = ''; },
    watermark(on) { wmOn = !!on && !!watermark; sig = ''; },
  };
}
