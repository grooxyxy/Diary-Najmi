// horrorcraft / examples / graveyard.js: the WORKED EXAMPLE pieces: one moonlit graveyard (dead trees, stones, an iron fence,
// a crooked chapel, a lantern, a tall figure). Read it to see how a recipe becomes code; never assemble another subject
// from these parts: a hospital, a school or a forest takes its own silhouettes and its own decay (SKILL.md section 3).
// Every piece is [outline, paint]: an outline cut by P2.fromDrawing (y up, base on y = 0) and a paint(P) that draws in
// shape units. Decay is printed in layers: a base tone, a gradient from damp ground up, a few big readable marks
// (cracks, moss, rust runs, boards), then P.innerShade to push the side away from the moon into the dark.
import * as P2 from 'horrorcraft/lib/horrorkit-2d.js';

const D = P2.draw2, shade = P2.shade, mix = P2.mix;

// ---- ink: the example's only colours (derive your own from your brief: references/palettes.md section 3) -------------
export const C = {
  ground: '#1d221f', mud: '#2a2d26', gravel: '#6d6f68', leaves: '#3b2f22',
  stone: '#8f9892', stoneDark: '#4f5753', moss: '#4a5a36', mossDark: '#2c3822',
  bark: '#605847', barkDark: '#1b1a16', bone: '#cdc6ad',
  plaster: '#767a7c', timber: '#2b241f', slate: '#2b3036', slateLight: '#4a525a', doorDark: '#07090b',
  iron: '#566066', rust: '#7a3b22', lamp: '#ffb347', lampCore: '#fff0c2', blood: '#5a1c17',
  coat: '#15171a', face: '#d9d4c4', ink: '#050607',
};

// ---- shapes ---------------------------------------------------------------------------------------------------------
/** A dead tree: a trunk and forking limbs that reach, every limb at least ~1.3 % of the height so it survives the lens. */
export function deadTree(r, { h = 9, lean = 0.12 } = {}) {
  return P2.fromDrawing((g) => {
    const limb = (x, y, a, len, w, depth) => {
      const mid = a + (r() - 0.5) * 0.5, x1 = x + Math.sin(a) * len, y1 = y + Math.cos(a) * len;
      P2.fillLimb(g, x, y, x + Math.sin(mid) * len * 0.55, y + Math.cos(mid) * len * 0.55, x1, y1, w, Math.max(0.11, w * 0.58));
      if (depth <= 0) return;
      const n = depth > 2 ? 2 : 2 + (r() < 0.45 ? 1 : 0);
      for (let i = 0; i < n; i++) limb(x1, y1, a + (i - (n - 1) / 2) * (0.7 + r() * 0.5) + (r() - 0.5) * 0.35, len * (0.62 + r() * 0.16), Math.max(0.12, w * 0.6), depth - 1);
    };
    limb(0, -0.1, lean * (r() - 0.5) * 2, h * 0.34, h * 0.055, 4);                  // the trunk, with the main fork on top
    limb(-0.05, h * 0.2, -0.9 - r() * 0.3, h * 0.26, h * 0.028, 3);                  // a low limb reaching left ...
    limb(0.05, h * 0.26, 0.85 + r() * 0.3, h * 0.24, h * 0.026, 3);                  // ... and one reaching right
  }, { w: h * 1.5, h: h * 1.3, name: 'dead tree' });
}
/** A gravestone: 'slab' (round top), 'cross', 'obelisk', 'broken' (a snapped, jagged top). Chunky: nothing thinner than ~12 % of its width. */
export function stone(kind = 'slab', { w = 1.8, h = 2.6 } = {}) {
  return P2.fromDrawing((g) => {
    if (kind === 'cross') { D.rect(g, -w * 0.17, 0, w * 0.34, h, 0.04); D.rect(g, -w * 0.5, h * 0.58, w, w * 0.3, 0.04); D.rect(g, -w * 0.4, 0, w * 0.8, h * 0.09, 0.03); }
    else if (kind === 'obelisk') { D.poly(g, [[-w * 0.4, h * 0.1], [-w * 0.26, h * 0.9], [0, h], [w * 0.26, h * 0.9], [w * 0.4, h * 0.1]]); D.rect(g, -w * 0.5, 0, w, h * 0.12, 0.03); }
    else if (kind === 'broken') D.poly(g, [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.5], [w * 0.22, h * 0.62], [w * 0.1, h * 0.5], [-w * 0.12, h * 0.78], [-w * 0.3, h * 0.6], [-w / 2, h * 0.7]]);
    else { D.rect(g, -w / 2, 0, w, h * 0.72, 0.03); D.ell(g, 0, h * 0.72, w / 2, h * 0.28); }
  }, { w: w * 1.1, h, name: `stone ${kind}` });
}
/** An iron fence: rails and spear-topped pickets, a missing one and a bent one. */
export function fence(r, { w = 6, h = 2.6 } = {}) {
  return P2.fromDrawing((g) => {
    const n = Math.round(w / 0.62), gap = w / n;
    D.rect(g, -w / 2, h * 0.22, w, 0.14); D.rect(g, -w / 2, h * 0.62, w, 0.14);
    for (let i = 0; i <= n; i++) {
      if (i === 3 || i === n - 2) continue;                                            // gaps: someone, or something, went through
      const x = -w / 2 + i * gap, bend = i === 5 ? 0.14 : 0, top = h * (0.92 + r() * 0.08);
      D.poly(g, [[x - 0.09, 0], [x + 0.09, 0], [x + 0.09 + bend, top - 0.34], [x + 0.2 + bend, top - 0.34], [x + bend, top + 0.12], [x - 0.2 + bend, top - 0.34], [x - 0.09 + bend, top - 0.34]]);
    }
  }, { w: w + 0.5, h: h + 0.2, name: 'fence' });
}
/** A lamp post with a lantern box on a hook. */
export function lantern(h = 4.4) {
  return P2.fromDrawing((g) => {
    D.rect(g, -0.1, 0, 0.2, h); D.rect(g, -0.32, 0, 0.64, 0.22, 0.05);
    D.rect(g, 0, h * 0.9, 0.9, 0.12); D.rect(g, 0.7, h * 0.9 - 0.82, 0.5, 0.7, 0.05); D.poly(g, [[0.62, h * 0.9 - 0.14], [0.95, h * 0.9 + 0.02], [1.28, h * 0.9 - 0.14]]);
  }, { w: 1.6, h: h + 0.3, name: 'lantern' });
}
/** A wooden grave marker, leaning. */
export function marker(h = 2.4) {
  return P2.fromDrawing((g) => { D.rect(g, -0.13, 0, 0.26, h, 0.03); D.rect(g, -0.62, h * 0.62, 1.24, 0.24, 0.03); }, { w: 1.5, h, name: 'marker' });
}
/** The figure: far too tall, narrow, in a long coat, with the head slightly too small. Two crossed planes read from every side. */
export function figure(h = 7.4) {
  return P2.fromDrawing((g) => {
    D.ell(g, 0, h * 0.9, h * 0.062, h * 0.082);                                         // head
    D.rect(g, -h * 0.018, h * 0.78, h * 0.036, h * 0.08, 0.01);                          // neck
    D.poly(g, [[-h * 0.1, h * 0.8], [h * 0.1, h * 0.8], [h * 0.13, h * 0.3], [h * 0.17, 0], [-h * 0.17, 0], [-h * 0.13, h * 0.3]]);   // coat
    P2.fillLimb(g, -h * 0.09, h * 0.78, -h * 0.17, h * 0.55, -h * 0.15, h * 0.2, h * 0.032, h * 0.02);                                  // arms hang past the knees
    P2.fillLimb(g, h * 0.09, h * 0.78, h * 0.17, h * 0.55, h * 0.15, h * 0.2, h * 0.032, h * 0.02);
  }, { w: h * 0.5, h, name: 'figure' });
}

// ---- paints ---------------------------------------------------------------------------------------------------------
const crack = (P, x, y, len, a) => { const { g } = P; g.strokeStyle = 'rgba(5,6,6,0.8)'; g.lineWidth = Math.max(P.px * 1.6, 0.03); g.beginPath(); g.moveTo(x, y);
  for (let i = 0; i < 6; i++) { a += (P.r() - 0.5) * 1.1; x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6; g.lineTo(x, y); } g.stroke(); };
const mossAt = (P, region, amount = 1) => { const { g, r } = P;
  for (let i = 0, n = Math.round(60 * amount); i < n; i++) { const x = region.x0 + r() * (region.x1 - region.x0), y = region.y0 + Math.pow(r(), 2.2) * (region.y1 - region.y0), s = 0.05 + r() * 0.16;
    g.fillStyle = P2.rgba(mix(C.moss, C.mossDark, r()), 0.3 + r() * 0.5); g.beginPath(); g.ellipse(x, y, s * 1.4, s, r() * 3, 0, 7); g.fill(); } };
export const paintTree = (col = C.bark) => (P) => {
  const { box } = P;
  P.gradient(shade(col, 0.1), shade(col, -0.2), 0.0);
  P.marks('tick', { color: C.barkDark, alpha: 0.5, size: 0.035, angle: 1.4 });
  mossAt(P, { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.22 }, 0.5);
  P.innerShade(C.ink, { alpha: 0.55, blurPx: 7, dx: 0.04, dy: -0.01 });
};
export const paintStone = (col = C.stone, { carve = 'cross', moss = 1, cracks = 1 } = {}) => (P) => {
  const { box, g } = P, cx = (box.x0 + box.x1) / 2;
  P.gradient(shade(col, 0.1), shade(col, -0.22), 0.0);
  P.marks('dot', { color: C.ink, alpha: 0.3, size: 0.02, density: 0.5 });
  P.marks('dot', { color: '#e8efe9', alpha: 0.18, size: 0.015, density: 0.4 });
  if (cracks) crack(P, cx + box.w * 0.1, box.y1 * 0.9, box.h * 0.4, -1.9 + (P.r() - 0.5));
  P.draw(() => {                                                                          // the carving: a cross or a name that nobody can read
    g.strokeStyle = 'rgba(8,10,10,0.7)'; g.lineWidth = box.w * 0.045; g.lineCap = 'round';
    if (carve === 'cross') { g.beginPath(); g.moveTo(cx, box.y0 + box.h * 0.45); g.lineTo(cx, box.y0 + box.h * 0.82); g.moveTo(cx - box.w * 0.17, box.y0 + box.h * 0.7); g.lineTo(cx + box.w * 0.17, box.y0 + box.h * 0.7); g.stroke(); }
    else if (carve === 'lines') for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - box.w * (0.28 - i * 0.02), box.y0 + box.h * (0.7 - i * 0.07)); g.lineTo(cx + box.w * (0.28 - r2(P, i) * 0.12), box.y0 + box.h * (0.7 - i * 0.07)); g.stroke(); }
  });
  mossAt(P, { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.4 }, moss);
  P.innerShade(C.ink, { alpha: 0.5, blurPx: 8 });
};
const r2 = (P, i) => P.r() * (0.5 + i * 0.1);
export const paintIron = () => (P) => {
  const { box, g } = P;
  P.gradient('#6a757c', C.iron, 0.0);
  P.draw(() => { for (let i = 0; i < 26; i++) { const x = box.x0 + P.r() * box.w; g.fillStyle = P2.rgba(C.rust, 0.25 + P.r() * 0.35); g.fillRect(x, box.y0, 0.05 + P.r() * 0.08, box.h * (0.15 + P.r() * 0.45)); } });   // rust runs from the top
  P.innerShade(C.ink, { alpha: 0.5, blurPx: 5 });
};
export const paintMarker = () => (P) => { P.gradient('#5a5143', '#2d271f', 0.0); P.marks('tick', { color: '#0d0b09', alpha: 0.5, size: 0.06, angle: 1.55 }); P.innerShade(C.ink, { alpha: 0.5, blurPx: 5 }); };
export const paintLantern = () => (P) => {
  const { box, g } = P;
  P.fill('#454a4e'); P.innerShade(C.ink, { alpha: 0.5, blurPx: 5 });
  const lx = box.x0 + box.w * 0.62, lw = box.w * 0.34, ly = box.y1 - box.h * 0.22, lh = box.h * 0.15;   // the pane: glows by itself, a warm core and a halo of lit board
  P.draw(() => { const gr = g.createRadialGradient(lx + lw / 2, ly + lh / 2, 0, lx + lw / 2, ly + lh / 2, lw); gr.addColorStop(0, C.lampCore); gr.addColorStop(0.5, C.lamp); gr.addColorStop(1, 'rgba(255,179,71,0.0)'); g.fillStyle = gr; g.fillRect(lx - lw * 0.4, ly - lh * 0.5, lw * 1.8, lh * 2); });
  P.glow((gc) => { gc.fillStyle = '#fff'; gc.fillRect(lx + lw * 0.1, ly + lh * 0.1, lw * 0.8, lh * 0.8); });
};
/** The chapel's three paints (front, gable, roof) for boxFold: plaster gone grey-green, black timber, a door standing open on nothing, one lit window. */
export const chapelPaints = ({ wallH = 5.5, lit = true } = {}) => {
  const plaster = (P) => { const { box } = P; P.gradient(shade(C.plaster, 0.06), shade(C.plaster, -0.22), 0.0); P.marks('dot', { color: C.ink, alpha: 0.28, size: 0.02, density: 0.5 });
    mossAt(P, { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + wallH * 0.45 }, 2.2); };
  const timber = (P, x0, x1) => { const { g, box } = P; P.draw(() => { g.fillStyle = C.timber; g.fillRect(x0, box.y0, 0.28, wallH); g.fillRect(x1 - 0.28, box.y0, 0.28, wallH); g.fillRect(x0, wallH * 0.62, x1 - x0, 0.26); }); };
  const window_ = (P, x, y, w, h, glow) => { const { g } = P;
    P.draw(() => { g.fillStyle = C.timber; g.fillRect(x - w / 2 - 0.2, y - 0.2, w + 0.4, h + 0.4); g.fillStyle = glow ? C.lamp : C.doorDark; g.fillRect(x - w / 2, y, w, h);
      g.fillStyle = C.timber; g.fillRect(x - 0.07, y, 0.14, h); g.fillRect(x - w / 2, y + h * 0.5 - 0.07, w, 0.14); });
    if (glow) P.glow((gc) => { gc.fillStyle = '#fff'; gc.fillRect(x - w / 2, y, w / 2 - 0.07, h / 2 - 0.07); gc.fillRect(x + 0.07, y, w / 2 - 0.07, h / 2 - 0.07); gc.fillRect(x - w / 2, y + h / 2 + 0.07, w / 2 - 0.07, h / 2 - 0.07); }); };
  return {
    front: (P) => { const { box } = P, cx = (box.x0 + box.x1) / 2; plaster(P); timber(P, box.x0, box.x1);
      const dw = box.w * 0.22, dh = wallH * 0.52;
      P.draw((g) => { g.fillStyle = C.doorDark; g.beginPath(); g.moveTo(cx - dw / 2, 0); g.lineTo(cx - dw / 2, dh); g.arc(cx, dh, dw / 2, Math.PI, 0); g.lineTo(cx + dw / 2, 0); g.closePath(); g.fill(); });
      window_(P, cx - box.w * 0.32, wallH * 0.52, box.w * 0.11, wallH * 0.3, false); window_(P, cx + box.w * 0.32, wallH * 0.52, box.w * 0.11, wallH * 0.3, lit);
      P.innerShade(C.ink, { alpha: 0.45, blurPx: 10 }); },
    gable: (P) => { const { box } = P; plaster(P); window_(P, (box.x0 + box.x1) / 2, wallH * 0.35, box.w * 0.14, wallH * 0.22, false); P.innerShade(C.ink, { alpha: 0.5, blurPx: 10 }); },
    roof: (P) => { P.gradient(C.slateLight, C.slate, 0.0); P.marks('brick', { color: C.ink, alpha: 0.5, size: 0.07 }); mossAt(P, { x0: P.box.x0, x1: P.box.x1, y0: P.box.y0, y1: P.box.y1 }, 1.4); P.innerShade(C.ink, { alpha: 0.4, blurPx: 10 }); },
  };
};
/** The figure's print: a coat that is a hole in the night, a pale blank face, and nothing else. */
export const paintFigure = () => (P) => {
  const { box, g } = P, h = box.h, cx = (box.x0 + box.x1) / 2;
  P.gradient('#16181b', C.coat, 0.0);
  P.draw(() => { g.fillStyle = C.face; g.beginPath(); g.ellipse(cx, box.y0 + h * 0.9, h * 0.052, h * 0.072, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(5,6,6,0.9)'; g.beginPath(); g.ellipse(cx - h * 0.02, box.y0 + h * 0.91, h * 0.009, h * 0.016, 0, 0, 7); g.ellipse(cx + h * 0.02, box.y0 + h * 0.91, h * 0.009, h * 0.016, 0, 0, 7); g.fill(); });   // two dark eyes, no mouth
};
