import { createHarness } from '../skills/horrorcraft/assets/templates/stage-3d/harness.js';
import { createCameraRig } from 'horrorcraft/lib/dread-camera.js';
import { createCaptions } from 'horrorcraft/lib/dread-caption.js';
import { SHOTS, DIALOG, DURATION, HIT, BLACK } from './timeline.js';

const H = createHarness({ ground: '#252b28', mood: 'moonfog', autoOpen: false, size: [1080, 1920],
  view: { pitch: 20, dist: 20, target: [0, 2, 0] }, bounds: { x0: -40, x1: 40, z0: -50, z1: 30 } });
const T = H.THREE, V = (...a) => new T.Vector3(...a);
H.camera.near = .2; H.camera.updateProjectionMatrix();   // the kit's near plane would clip the close-ups
H.printGround(({ washes, band, torn }) => { washes(['#3a4440', '#2b3330', '#454c3c']); torn(band(() => 0, () => 3.2), '#1b2024', 'rgba(0,0,0,.4)'); });
for (let i = 0; i < 3; i++) H.lamp(0, 5, 0, 1, 30);   // 3 lamps moved per set: the light count never changes

// ---- builders ---------------------------------------------------------------------------------------------------
const mats = {};
const mat = (c, o) => o ? new T.MeshStandardMaterial({ color: c, roughness: .9, ...o }) : (mats[c] ||= new T.MeshStandardMaterial({ color: c, roughness: .9 }));
const add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); p.add(o); return o; };
const box = (p, w, h, d, m, x, y, z) => add(p, new T.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (p, r1, r2, h, m, x, y, z, s = 20) => add(p, new T.CylinderGeometry(r1, r2, h, s), m, x, y, z);
const ball = (p, r, m, x, y, z) => add(p, new T.SphereGeometry(r, 20, 14), m, x, y, z);
const pill = (p, r, l, m, x, y, z) => add(p, new T.CapsuleGeometry(r, l, 6, 14), m, x, y, z);
const group = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
function sign(p, w, h, px, py, draw, x, y, z, glow = .22) {
  const c = document.createElement('canvas'); c.width = px; c.height = py; const g = c.getContext('2d'); g.textAlign = 'center'; draw(g, px, py);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  return add(p, new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: 1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow }), x, y, z);
}
const lines = (g, list, x, y, step, font, fill = '#1d1710') => { g.font = font; g.fillStyle = fill; list.forEach((s, i) => g.fillText(s, x, y + i * step)); };
const planks = (p, w, h, x, y, z, ry, cols) => { const g = group(p, x, y, z); g.rotation.y = ry;
  for (let i = 0, n = Math.ceil(w / .7); i < n; i++) box(g, w / n - .04, h, .16, cols[i % cols.length], -w / 2 + (i + .5) * w / n, h / 2, 0); };

// a jointed person, ~3.6 units tall, facing +z
function person(p, { shirt, pants, hair = '#0d0b0a', skin = '#a8775a', woman = false }) {
  const root = group(p), body = group(root, 0, 1.7, 0);
  if (woman) cyl(body, .34, .56, 1.0, pants, 0, -.25, 0);
  pill(body, .38, .65, shirt, 0, .62, 0).scale.z = .72;
  cyl(body, .13, .15, .25, skin, 0, 1.32, 0);
  const head = group(body, 0, 1.68, 0);
  ball(head, .33, skin, 0, 0, 0).scale.set(.92, 1.08, .95);
  ball(head, .34, hair, 0, .1, -.08);
  if (woman) ball(head, .2, hair, 0, .08, -.42);
  const eyes = [-.11, .11].map((x) => ball(head, .035, '#120c0a', x, .02, .3));
  box(head, .13, .025, .03, '#5a302a', 0, -.15, .3);
  const limb = (x, y, r, len, m, end) => { const j = group(body, x, y, 0), k = group(j, 0, -len, 0);
    pill(j, r, len - r, m, 0, -len / 2, 0); pill(k, r * .85, len - r, m, 0, -len / 2, 0); ball(k, r, end, 0, -len, 0); return [j, k]; };
  const arms = [-1, 1].map((s) => limb(s * .48, 1.05, .12, .62, shirt, skin));
  const legs = [-1, 1].map((s) => limb(s * .2, 0, .16, .82, pants, '#171210'));
  const pose = ({ x, z, ry = 0, sit = 0, walk = null, reach = 0, t = 0 }) => {
    root.position.set(x, 0, z); root.rotation.y = ry;
    const w = walk ?? 0, on = walk === null ? 0 : 1;
    body.position.y = 1.7 - .55 * sit + Math.sin(t * 1.7) * .012 + on * Math.abs(Math.sin(w)) * .08;
    legs.forEach(([a, b], i) => { const s = on * Math.sin(w + i * Math.PI) * .55; a.rotation.x = -1.5 * sit + s; b.rotation.x = 1.5 * sit + Math.max(0, -s); });
    arms.forEach(([a, b], i) => { const s = on * Math.sin(w + (1 - i) * Math.PI) * .4, r = i ? reach : 0; a.rotation.set(s - .9 * r - .15 * sit, 0, (i ? 1 : -1) * .08); b.rotation.x = -.15 - .6 * r - .5 * sit; });
    head.rotation.set(0, 0, 0);
  };
  return { root, body, head, eyes, pose };
}
const DIMAS = { shirt: '#44627a', pants: '#252a31' }, SARI = { shirt: '#7d6452', pants: '#4a3030', hair: '#77736d', skin: '#a98470', woman: true };
function cup(p, liquid) { const g = group(p);
  cyl(g, .27, .22, .4, mat('#d8d2c2', { roughness: .35 }), 0, .2, 0); cyl(g, .235, .235, .02, mat(liquid, { roughness: .15 }), 0, .405, 0);
  add(g, new T.TorusGeometry(.12, .035, 8, 20), '#d8d2c2', .29, .21, 0); cyl(g, .42, .36, .05, '#9a9284', 0, .025, 0); return g; }
function table(p, x, z) { box(p, 3, .18, 1.9, '#5a3b25', x, 1.75, z); for (const a of [-1.3, 1.3]) for (const b of [-.75, .75]) box(p, .16, 1.7, .16, '#3b2618', x + a, .85, z + b); }
function chair(p) { const g = group(p); box(g, .95, .12, .95, '#4d321f', 0, 1.05, 0); box(g, .95, 1.2, .12, '#4d321f', 0, 1.75, -.46);
  for (const a of [-.4, .4]) for (const b of [-.4, .4]) box(g, .11, 1, .11, '#33200f', a, .5, b); return g; }
function bulb(p, x, y, z) { cyl(p, .015, .015, 1.4, '#111111', x, y + .8, z); return ball(p, .14, mat('#ffd28a', { emissive: '#ffb352', emissiveIntensity: 2.6 }), x, y, z); }
function jars(p, x0, y, z, n) { for (let i = 0; i < n; i++) { cyl(p, .3, .3, .7, mat('#c8b27a', { transparent: true, opacity: .6 }), x0 + i * .75, y, z); cyl(p, .32, .32, .1, '#7a2c22', x0 + i * .75, y + .4, z); } }
const BOTTLE = ['#24402a', '#5b2f1a', '#1d3140'];

// ---- set 1: road and warung -------------------------------------------------------------------------------------
const OUT = group(H.scene);
const shop = group(OUT, .8, 0, -8);
planks(shop, 7, 4.2, 0, 0, -2, 0, ['#4a3120', '#3f2a1b', '#533825']);
for (const s of [-1, 1]) planks(shop, 3, 4.2, s * 3.5, 0, -.5, Math.PI / 2, ['#38241a', '#432c1e']);
box(shop, 7, 1.4, .5, '#4c3322', 0, .7, 1);
for (const x of [-3.4, 3.4]) box(shop, .22, 4.3, .22, '#2c1c10', x, 2.15, 1.4);
const roof = box(shop, 8.4, .12, 4.8, mat('#55595c', { metalness: .5, roughness: .55 }), 0, 4.55, .1); roof.rotation.x = .12;
for (let i = -16; i <= 16; i++) box(roof, .08, .08, 4.8, '#474b4e', i * .25, .08, 0);
sign(shop, 5, .85, 1000, 170, (g, w, h) => { g.fillStyle = '#6d5a38'; g.fillRect(0, 0, w, h); lines(g, ['WARUNG BU SARI'], w / 2, 118, 0, 'bold 92px serif'); }, 0, 3.85, 1.7);
jars(shop, -2.4, 1.75, 1, 5);
for (let i = 0; i < 9; i++) cyl(shop, .1, .12, .75, BOTTLE[i % 3], .2 + i * .33, 2.6, -1.7);
const shopBulb = bulb(shop, -.4, 3.3, .6);
const outSari = person(shop, SARI);
const R = H.P2.rng(31);
for (let i = 0; i < 46; i++) { const x = (i % 2 ? 1 : -1) * (6 + R() * 12), z = 12 - R() * 40, h = 3 + R() * 4;
  cyl(OUT, .14, .26, h, '#171411', x, h / 2, z, 7); for (let k = 0; k < 4; k++) add(OUT, new T.IcosahedronGeometry(.8 + R(), 0), '#16231b', x + R() * 2 - 1, h + R() * 1.5 - .4, z + R() * 2 - 1); }
for (let i = 0; i < 12; i++) add(OUT, new T.CircleGeometry(.4 + R() * .9, 24), mat('#10171d', { roughness: .08, metalness: .7 }), R() * 6 - 3, .06 + i * .001, 10 - R() * 16).rotation.x = -Math.PI / 2;
const drips = Array.from({ length: 14 }, (_, i) => ball(shop, .035, mat('#a8c4d8', { emissive: '#52707f' }), -4 + i * .6, 4, 2.45));
const bike = group(OUT);
const wheels = [-1, 1].map((s) => { const w = group(bike, 0, .55, s * .85); add(w, new T.TorusGeometry(.45, .13, 10, 24), '#0c0c0d').rotation.y = Math.PI / 2; box(w, .05, .8, .05, '#777777'); return w; });
box(bike, .5, .45, 1.5, '#61231f', 0, .95, 0); box(bike, .42, .16, .9, '#111111', 0, 1.25, .3); box(bike, .12, .9, .12, '#555555', 0, 1.2, -.75); box(bike, 1, .08, .08, '#222222', 0, 1.65, -.7);
ball(bike, .16, mat('#fff1c8', { emissive: '#fff1c8', emissiveIntensity: 2 }), 0, 1.4, -.95);
const outDimas = person(OUT, DIMAS);
const helmet = ball(OUT, .44, mat('#20252b', { roughness: .25 }), 0, 0, 0);

// ---- set 2: inside the warung -----------------------------------------------------------------------------------
const IN = group(H.scene);
for (let i = 0; i < 24; i++) box(IN, .68, .1, 20, ['#33231a', '#2b1d15'][i % 2], -8 + i * .7, .05, 2);
planks(IN, 15, 8, 0, 0, -5.2, 0, ['#4b3424', '#412d1f', '#523a28']);
planks(IN, 14, 8, -5.6, 0, 1.5, Math.PI / 2, ['#3a281c', '#443022']);
box(IN, .3, 4.6, 2.2, '#05070a', -5.45, 2.3, 1);
const door = group(IN, -5.25, 0, -.1); box(door, .14, 4.4, 2.1, '#5c3f28', 0, 2.2, 1.05);
table(IN, 0, 0);
for (let s = 0; s < 2; s++) { box(IN, 4, .1, .8, '#33200f', 2.8, 3 + s, -4.75); for (let i = 0; i < 10; i++) cyl(IN, .12, .14, .6, BOTTLE[(i + s) % 3], 1.1 + i * .38, 3.35 + s, -4.75); }
box(IN, 4, 1.6, 1, '#3b2618', 2.8, .85, -4.5);
jars(IN, 2.4, 2.1, -4.4, 3);
box(IN, 2.12, 1.62, .08, '#1f140c', -1.9, 4.1, -5.08);
sign(IN, 1.9, 1.4, 760, 560, (g, w, h) => { g.fillStyle = '#b79c70'; g.fillRect(0, 0, w, h);
  const who = (x, y, s) => { g.fillStyle = '#3d2d1d'; g.beginPath(); g.arc(x, y, 55 * s, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + 175 * s, 100 * s, 120 * s, 0, Math.PI, 2 * Math.PI); g.fill(); };
  who(270, 170, 1.3); who(510, 285, .85); g.fillStyle = '#5a4128'; g.fillRect(40, 390, 680, 40); lines(g, ['Dimas & Bapak'], w / 2, 520, 0, 'italic 54px serif'); }, -1.9, 4.1, -5.02);
sign(IN, 2.1, 1.5, 840, 600, (g, w, h) => { g.fillStyle = '#cfc4a4'; g.fillRect(0, 0, w, h); lines(g, ['KABAR DESA'], w / 2, 60, 0, 'bold 40px serif');
  g.fillRect(40, 80, 760, 5); lines(g, ['WARUNG BU SARI', 'TUTUP'], w / 2, 180, 92, 'bold 78px serif'); lines(g, ['Pemilik meninggal dunia', '10 tahun lalu'], w / 2, 360, 56, '46px serif');
  g.fillStyle = '#8c8470'; for (let i = 0; i < 7; i++) { g.fillRect(50, 460 + i * 19, 350, 7); g.fillRect(440, 460 + i * 19, 350, 7); } }, -1.9, 2.35, -5.02);
bulb(IN, .3, 5.4, -.6);
const coffee = cup(IN, '#140a05'), milk = cup(IN, '#6b3f24');
const dimas = person(IN, DIMAS), sari = person(IN, SARI);
const dadChair = chair(IN), seatD = chair(IN); seatD.position.set(-1.9, 0, 2.1); seatD.rotation.y = 2.4;
const hand = group(IN);   // the old hand: sleeve, palm, fingers
pill(hand, .17, 1.6, SARI.shirt, 1.25, .14, -.1).rotation.z = Math.PI / 2 - .12;
ball(hand, .17, SARI.skin, .28, 0, 0).scale.set(1.2, .7, 1);
for (let i = 0; i < 4; i++) pill(hand, .035, .24, SARI.skin, .08, -.04, -.12 + i * .08).rotation.z = Math.PI / 2 + .3;
// the one face: pale, hollow eyes, no gore
const ghost = person(IN, { ...SARI, skin: '#d6d2c6' });
ghost.eyes.forEach((e) => { e.scale.set(2.2, 1.7, 1); e.material = mat('#000000', { roughness: 1 }); });

// ---- set 3: home ------------------------------------------------------------------------------------------------
const HOME = group(H.scene);
box(HOME, 20, .1, 18, '#4a4038', 0, .05, 1);
box(HOME, 16, 9, .2, '#5f7068', 0, 4.5, -3.5);
box(HOME, 2.6, 2.2, .1, mat('#38506c', { emissive: '#1c3048' }), -2.6, 4.2, -3.35);
for (const [w, h] of [[.1, 2.3], [2.7, .1]]) box(HOME, w, h, .14, '#2e2016', -2.6, 4.2, -3.3);
table(HOME, 0, .4);
const homeDimas = person(HOME, DIMAS), ibu = person(HOME, { shirt: '#6e4a63', pants: '#38303f', woman: true });
const struk = sign(HOME, 1.1, 1.75, 660, 1050, (g, w, h) => { g.fillStyle = '#d8d2c0'; g.fillRect(0, 0, w, h);
  lines(g, ['WARUNG BU SARI', '- - - - - - - - -', '1  KOPI HITAM', '1  SUSU COKELAT', '- - - - - - - - -'], w / 2, 110, 82, 'bold 52px monospace');
  lines(g, ['Dimas sudah pulang.', 'Terima kasih', 'sudah menemani', 'Bapak.'], w / 2, 640, 94, 'italic bold 62px serif', '#14264d'); }, 0, 1.87, .55, .12);
struk.rotation.x = -Math.PI / 2;

// ---- the film: a pure function of the clock ---------------------------------------------------------------------
const k = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;
const LIGHTS = { out: [[.4, 3.2, -6.8, 7], [.8, 3, -9, 4], [-3, 5, 6, 1.2]], in: [[.3, 5.1, -.2, 5.5], [-2, 4, -3.4, 2.2], [-3.5, 4, 4, 1.6]],
  door: [[.3, 5.1, -.2, 3], [-1.5, 4, 3, 3.5], [-4.5, 5, 2.5, 1]], home: [[0, 5.5, 1.5, 4], [-3, 4, -2, 1.5], [3, 3.5, 3, 1.5]] };
function stage(t) {
  const set = (SHOTS.findLast((s) => t >= s[0]) || SHOTS[0])[1];
  OUT.visible = set === 'out'; IN.visible = set === 'in' || set === 'door'; HOME.visible = set === 'home';
  const arrive = k(t, 4.5, 21.5), ran = t >= 142, off = k(t, 22, 24);
  bike.position.set(-.9, 0, mix(13, -1.5, arrive)); wheels.forEach((w) => { w.rotation.x = -(13 - bike.position.z) / .55; });
  if (ran) { const u = k(t, 142, 147.5); outDimas.pose({ x: mix(.2, -1, u), z: mix(-4.5, 9, u), walk: t * 11, t }); }
  else outDimas.pose({ x: mix(-.9, .4, off), z: bike.position.z + .3 - off, ry: Math.PI - .3 * off, sit: 1 - off, reach: Math.max(1 - off, k(t, 23.5, 24.5) * (1 - k(t, 25.5, 26.5))), t });
  helmet.visible = !ran;
  helmet.position.set(outDimas.root.position.x + .55 * k(t, 24, 25.5), mix(outDimas.body.position.y + 1.82, 1.9, k(t, 24, 25.5)), outDimas.root.position.z);
  outSari.pose({ x: 1.6, z: -.6, ry: Math.PI, sit: .4, t }); outSari.root.visible = !ran;
  drips.forEach((d, i) => { const u = (t * .55 + i * .37) % 1; d.position.y = 4.2 - 4.1 * u * u; });
  // inside: Dimas walks in, sits, later goes to the door
  const enter = k(t, 27, 30), leave = k(t, 133, 137.5);
  door.rotation.y = -1.7 * k(t, 27, 28.5) * (1 - k(t, 29.5, 31));
  dimas.pose({ x: mix(mix(-4.4, -1.6, enter), -3.1, leave), z: mix(mix(1.2, 2.1, enter), .8, leave), sit: k(t, 42, 45) * (1 - k(t, 130, 132)),
    walk: (t > 27 && t < 30) || (t > 133 && t < 137.5) ? t * 7 : null, ry: t < 30 ? 1.6 : leave > 0 ? (t >= 140 ? .9 : -1.9) : 2.4, t });
  if (t >= 130 && t < 133) dimas.head.rotation.y = -.45;
  if (t >= 75 && t < 78) dimas.pose({ x: -.7, z: -1.2, ry: Math.PI, t });
  dimas.root.visible = !(t >= 78 && t < 86) && !(t >= 89 && t < 105);     // keep photo and headline clear
  sari.pose({ x: 1.1, z: -1.6, ry: Math.PI - .25, sit: .85, reach: k(t, 50, 51) * (1 - k(t, 52, 53)), t });
  sari.root.visible = t >= 4.5 && t < 137 && !(t >= 105 && t < 110);
  const slide = k(t, 126.3, 128.8);
  dadChair.position.set(mix(1.9, 2.5, slide), 0, mix(.5, 1.1, slide)); dadChair.rotation.y = -1.57 + .35 * slide;
  // cups are set down by the hand at 0 s, 50 s, 105 s and 108 s
  const place = (c, x, z, at) => { const u = 1 - k(t, at, at + .5); c.position.set(x + u * .9, 1.84 + u * .45, z); };
  place(coffee, t >= 105 ? .8 : .5, .3, t >= 105 ? 105 : t >= 50 ? 50 : 0);
  place(milk, -.6, .5, 108); milk.visible = t >= 108;
  if (t > 126.3 && t < 130) coffee.position.x += Math.sin(t * 60) * .012;
  const held = t < 4.5 || (t >= 50 && t < 53) || (t >= 105 && t < 108) ? coffee : t >= 108 && t < 110 ? milk : null;
  hand.visible = !!held;
  if (held) hand.position.set(held.position.x + .3 + (t < 4.5 ? k(t, 1.6, 2.6) * .55 : 0), held.position.y + .22, held.position.z);
  ghost.pose({ x: -4, z: .1, ry: .4 }); ghost.root.visible = t >= HIT && t < 142;
  // home
  homeDimas.pose({ x: -1.5, z: -.2, ry: 1.1, reach: k(t, 163.5, 165), t: t * (t < 157 ? 2.6 : 1) });
  ibu.pose({ x: 1.35, z: -.1, ry: -.9, reach: .5 * k(t, 168, 170), t });
  ibu.head.rotation.x = .38 * k(t, 165, 167) * (1 - k(t, 171, 172));
  struk.visible = t >= 168;
  // light per set; the warung lamps die at 145 s
  const warm = set === 'out' ? 1 - k(t, 145, 145.4) : 1, flick = .94 + .06 * Math.sin(t * 13) * Math.sin(t * 3.1);
  H.lampLights.forEach((l, i) => { const [x, y, z, p] = LIGHTS[set][i]; l.position.set(x, y, z); l.intensity = p * 1.6 * flick * (i < 2 ? warm : 1); });
  shopBulb.visible = warm > .5;
  Object.assign(H.post.o, set === 'out' ? { hazeStart: 14, hazeEnd: 55, hazeAmount: .85, maxBlur: 7 } : { hazeStart: 25, hazeEnd: 70, hazeAmount: .4, maxBlur: 6 });
  H.lights.key.intensity = set === 'out' ? 2.3 : .8;
  H.post.flicker = t >= BLACK || (t >= 147.6 && t < 148.2) ? 0 : 1;
  H.post.pulse = t > 126 && t < HIT - 1 ? Math.max(0, Math.sin(t * 6.9)) ** 6 * .6 : 0;
}

const rig = createCameraRig(H, { subjectY: .08, handheld: .12 });
const camPose = (cam, aim, fov) => { const d = V(...cam).sub(V(...aim)), r = d.length();
  return { target: aim, dist: r, yaw: Math.atan2(d.x, d.z) * 180 / Math.PI, pitch: Math.asin(d.y / r) * 180 / Math.PI, fov: fov / H.frame.fovY, roll: 0 }; };
SHOTS.forEach(([t0, , c0, a0, c1, a1, fov], i) => rig.shot({ t0, t1: SHOTS[i + 1]?.[0] ?? DURATION, from: camPose(c0, a0, fov), to: camPose(c1, a1, fov), ease: 'inOutSine',
  handheld: t0 === 142 ? 1.2 : t0 === 126 || t0 === 174 ? 0 : null }));
rig.shake(HIT, { amp: 2, dur: .7 });
rig.install();
H.onStep(stage);
H.film = { duration: DURATION, fps: 30 };
await createCaptions(H, { lines: DIALOG, safe: 'tiktok',
  watermark: { src: new URL('../skills/horrorcraft/assets/brand/pukul-tiga-watermark.png', import.meta.url), x: .04, y: .035, width: .3, opacity: .6 } }).ready;
H.start();
window.__horrorcraft.film = H.film;
