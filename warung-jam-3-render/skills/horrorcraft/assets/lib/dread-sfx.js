// horrorcraft / dread-sfx.js
// Horror sound effects, GENERATED: no samples, no Web Audio needed to make them. Every voice is a pure function
// (name, params, seed) -> Float32Array, so the same call sounds the same in the browser, in Node (the CLI,
// scripts/gen_sfx.mjs) and in the offline mix capture.py puts under a video.
//
//   Voices (SFX): wind drone creak knock bell breath heartbeat whisper musicbox stinger riser suck thud scrape
//                 static whoosh caw step
//   Mixer:  mixSfx(events, seconds, { room, ducks, masterDb }) -> { channels: [L, R], sampleRate, ... } (encodeWav16 takes it)
//   Film:   const S = createSfx(H, { duration: 24, room: 'chapel' });  // wires the harness: live playback + capture.py --audio
//           S.bed({ drone: {}, wind: {} }); S.at(3.2, 'creak', { pan: -0.4, distance: 0.5 }); S.silence(14, 1.2);
//           S.scare(19, { kind: 'slam' });   // lull + intake + hit; one per clip
//
// Taste (references/sound.md "Horror sound"): a bed you can barely hear, events 10 to 15 dB above it, real silence, and one
// hard hit per clip after a long quiet. Everything is seeded: pass { seed } to get a different creak, the same one every time.
import { hashSeed, synthStep, encodeWav16 } from './dread-sound.js';
export { encodeWav16 };

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dbToLin = (db) => 10 ** (db / 20);
const linToDb = (v) => 20 * Math.log10(Math.max(1e-9, v));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Chamberlin state-variable filter: lowpass / bandpass / highpass at a frequency that may change every sample. */
class SVF {
  constructor(sr) { this.sr = sr; this.lp = 0; this.bp = 0; this.hp = 0; }
  run(x, f, q = 0.7) {
    const F = 2 * Math.sin(Math.PI * Math.min(f, this.sr / 6) / this.sr), Q = 1 / q;
    this.lp += F * this.bp; this.hp = x - this.lp - Q * this.bp; this.bp += F * this.hp;
    return this.bp;
  }
}
const lp1 = (fc, sr) => { const k = 1 - Math.exp(-TAU * fc / sr); let y = 0; return (x) => (y += k * (x - y)); };   // a one-pole lowpass: takes the hiss off
const alloc = (sec, sr) => new Float32Array(Math.max(1, Math.round(sec * sr)));
function norm(buf, peak = 0.95) { let m = 1e-9; for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i])); const g = peak / m; for (let i = 0; i < buf.length; i++) buf[i] *= g; return buf; }
function fade(buf, sr, a = 0.004, r = 0.02) {
  const na = Math.min(buf.length >> 1, Math.round(a * sr)), nr = Math.min(buf.length >> 1, Math.round(r * sr));
  for (let i = 0; i < na; i++) buf[i] *= i / na;
  for (let i = 0; i < nr; i++) buf[buf.length - 1 - i] *= i / nr;
  return buf;
}
// slow noise in -1..1 (a value that wanders, sampled at `hz` knots, smoothly interpolated)
function wander(r, sec, hz) { const k = Math.ceil(sec * hz) + 3, v = Array.from({ length: k }, () => r() * 2 - 1); return (t) => { const x = t * hz, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return lerp(v[i], v[i + 1], s); }; }

// ===================================================================================================================
// VOICES. Each takes ({ dur?, seed, sr, ...params }) and returns a mono Float32Array at peak ~0.95 (the mixer sets level).
// ===================================================================================================================
export const SFX = {
  /** A bed of wind: noise through a sweeping band, gusting. gust 0..1. */
  wind({ dur = 8, seed = 1, sr = 48000, gust = 0.55, tone = 1 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), f1 = new SVF(sr), f2 = new SVF(sr), g = wander(r, dur, 0.22), h = wander(r, dur, 0.9);
    for (let i = 0; i < o.length; i++) {
      const t = i / sr, env = clamp(0.45 + gust * 0.55 * g(t), 0.05, 1), x = r() * 2 - 1;
      f1.run(x, (170 + 520 * env) * tone, 1.3 + 2 * env); f2.run(x, (900 + 1400 * env) * tone * (1 + 0.2 * h(t)), 4);
      o[i] = (f1.bp * 1.0 + f2.bp * 0.22 * env) * env * (0.8 + 0.2 * h(t));
    }
    return fade(norm(o), sr, 0.6, 0.8);
  },
  /** A low drone: a detuned pair a few Hz apart (it beats), a thin wrong overtone, room tone underneath. */
  drone({ dur = 10, seed = 2, sr = 48000, f = 46, beat = 3.1, dark = 0.5 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), lf = new SVF(sr), ph = [r() * TAU, r() * TAU, r() * TAU, r() * TAU], m = wander(r, dur, 0.07);
    for (let i = 0; i < o.length; i++) {
      const t = i / sr, swell = 0.75 + 0.25 * m(t);
      let s = Math.sin(TAU * f * t + ph[0]) + 0.9 * Math.sin(TAU * (f + beat) * t + ph[1]) + 0.35 * Math.sin(TAU * f * 2.01 * t + ph[2]) * (0.6 + 0.4 * dark);
      s += 0.05 * Math.sin(TAU * f * 29.7 * t + ph[3]) * (0.5 + 0.5 * Math.sin(TAU * 0.31 * t));           // a thin, wrong overtone
      lf.run(r() * 2 - 1, 140, 0.6);
      o[i] = (s * 0.5 + lf.lp * 3.0) * swell;
    }
    return fade(norm(o), sr, 1.2, 1.5);
  },
  /** A creak: stick-slip pulses (irregular) ringing a resonance that glides. wood: door, floor, hinge. */
  creak({ dur = 1.3, seed = 3, sr = 48000, pitch = 1, rasp = 0.5, glide = 0.35 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), f1 = new SVF(sr), f2 = new SVF(sr), sw = wander(r, dur, 3);
    let next = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / sr, u = t / dur, env = Math.sin(Math.PI * Math.min(1, u)) ** 0.8 * (0.6 + 0.4 * (0.5 + 0.5 * sw(t)));
      const rate = (34 + 52 * (0.5 + 0.5 * Math.sin(u * 3.1 + seed)) + 38 * glide * u) * pitch;                 // pulses per second
      let x = 0;
      if (i >= next) { x = 0.6 + r() * 0.8; next = i + sr / (rate * (0.75 + 0.5 * r())); }                        // irregular: it grabs and lets go
      const fr = (620 + 520 * Math.sin(u * 2.4 + seed) + 700 * glide * u) * pitch;
      f1.run(x + (r() * 2 - 1) * 0.05 * rasp, fr, 14); f2.run(x, fr * 2.31, 9);
      o[i] = (f1.bp + 0.4 * f2.bp) * env;
    }
    return fade(norm(o), sr, 0.03, 0.08);
  },
  /** Knocks on wood, n of them, spaced like a hand (not a metronome). */
  knock({ n = 3, gap = 0.42, seed = 4, sr = 48000, hollow = 1, weight = 1 } = {}) {
    const r = rng(seed), dur = gap * n + 0.5, o = alloc(dur, sr), f = new SVF(sr);
    let at = 0.02;
    for (let k = 0; k < n; k++) {
      const amp = 0.8 + 0.2 * r(), i0 = Math.round(at * sr), fo = (110 + 25 * r()) * (1 / weight) ** 0.2, fb = (240 + 60 * r()) * hollow;
      for (let i = 0; i < Math.round(0.3 * sr) && i0 + i < o.length; i++) {
        const t = i / sr, click = (i < 0.004 * sr ? (r() * 2 - 1) : 0) * 0.5;
        f.run(click, 1800, 1);
        o[i0 + i] += amp * (Math.sin(TAU * fo * t * (1 - 0.25 * Math.min(1, t * 8))) * Math.exp(-t / 0.055) + 0.5 * Math.sin(TAU * fb * t) * Math.exp(-t / 0.09) + f.bp * 0.6 * Math.exp(-t / 0.006));
      }
      at += gap * (0.88 + 0.24 * r());
    }
    return fade(norm(o), sr, 0.001, 0.05);
  },
  /** A bell, far off: inharmonic partials with long tails and a slow beat. */
  bell({ f = 174.6, dur = 7, seed = 5, sr = 48000, soft = 0.5 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), ratios = [0.5, 1, 1.183, 1.506, 2.0, 2.514, 2.662, 3.011, 4.166, 5.433], amps = [0.5, 1, 0.75, 0.5, 0.5, 0.28, 0.22, 0.2, 0.12, 0.08];
    const ph = ratios.map(() => r() * TAU), det = ratios.map(() => 1 + (r() - 0.5) * 0.004);
    for (let i = 0; i < o.length; i++) {
      const t = i / sr; let s = 0;
      for (let p = 0; p < ratios.length; p++) { const tau = (3.4 / (1 + p * 0.55)) * (dur / 7) ** 0.3; s += amps[p] * Math.sin(TAU * f * ratios[p] * det[p] * t + ph[p]) * Math.exp(-t / tau) * (p > 3 ? 1 - soft * 0.7 : 1); }
      const strike = i < 0.012 * sr ? (r() * 2 - 1) * (1 - i / (0.012 * sr)) * 0.5 * (1 - soft * 0.8) : 0;
      o[i] = s + strike;
    }
    return fade(norm(o), sr, 0.002, 0.4);
  },
  /** A breath close to the lens: noise shaped like a mouth, in then out. rasp 0..1. */
  breath({ dur = 2.6, seed = 6, sr = 48000, rasp = 0.5, pause = 0.25 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), f1 = new SVF(sr), f2 = new SVF(sr), tr = wander(r, dur, 7), soft = lp1(2800, sr);
    const inh = (1 - pause) * 0.42, ex = (1 - pause) * 0.58;
    for (let i = 0; i < o.length; i++) {
      const u = i / sr / dur; let env = 0, fc = 1100;
      if (u < inh) { const k = u / inh; env = Math.sin(Math.PI * k) ** 1.6 * (0.55 + 0.45 * k); fc = 900 + 900 * k; }
      else if (u > inh + pause) { const k = (u - inh - pause) / ex; env = Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 1.3 * (1 - 0.5 * k); fc = 1500 - 700 * k; }
      const x = r() * 2 - 1;
      f1.run(x, fc * 0.8, 2.2); f2.run(x, 2200 + 600 * rasp, 2);
      o[i] = soft((f1.bp + 0.3 * rasp * f2.bp) * env * (0.88 + 0.12 * tr(i / sr)));
    }
    return fade(norm(o), sr, 0.05, 0.2);
  },
  /** A heartbeat: lub-dub, a sine that falls in pitch and a puff of lowpassed noise. Quiet; felt more than heard. */
  heartbeat({ bpm = 62, beats = 6, seed = 7, sr = 48000, depth = 1 } = {}) {
    const r = rng(seed), per = 60 / bpm, dur = per * beats + 0.4, o = alloc(dur, sr), f = new SVF(sr);
    for (let b = 0; b < beats; b++) {
      const t0 = b * per * (1 + (r() - 0.5) * 0.02);
      for (const [off, amp, f0, f1] of [[0, 1, 68, 38], [per * 0.28, 0.62, 78, 44]]) {
        const i0 = Math.round((t0 + off) * sr);
        for (let i = 0; i < Math.round(0.3 * sr) && i0 + i < o.length; i++) {
          const t = i / sr, fr = lerp(f0, f1, 1 - Math.exp(-t / 0.05)) * depth ** 0.2;
          f.run(i < 0.01 * sr ? r() * 2 - 1 : 0, 220, 0.8);
          o[i0 + i] += amp * (Math.sin(TAU * fr * t) * Math.exp(-t / 0.075) + 0.35 * f.lp * Math.exp(-t / 0.02)) * (i < 60 ? i / 60 : 1);
        }
      }
    }
    return fade(norm(o), sr, 0.002, 0.15);
  },
  /** Whispering that is not words: noise through two moving vowel formants, in uneven syllables. */
  whisper({ dur = 2.6, seed = 8, sr = 48000, syll = 7 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), a = new SVF(sr), b = new SVF(sr), hp = new SVF(sr);
    const S = []; let t = 0.1; for (let k = 0; k < syll; k++) { const d = 0.12 + r() * 0.2; S.push({ t0: t, t1: t + d, f1: 350 + r() * 450, f2: 1100 + r() * 1500 }); t += d + 0.03 + r() * 0.16; }
    for (let i = 0; i < o.length; i++) {
      const tt = i / sr; let env = 0, f1 = 500, f2 = 1600;
      for (const s of S) if (tt >= s.t0 && tt < s.t1) { const k = (tt - s.t0) / (s.t1 - s.t0); env = Math.sin(Math.PI * k) ** 0.7; f1 = s.f1 * (1 + 0.15 * k); f2 = s.f2 * (1 - 0.1 * k); }
      const x = r() * 2 - 1; a.run(x, f1, 5); b.run(x, f2, 6); hp.run(x, 5200, 1.2);
      o[i] = (a.bp + 0.7 * b.bp + 0.12 * hp.bp) * env;
    }
    return fade(norm(o), sr, 0.02, 0.2);
  },
  /** A music box that is running down: a minor motif of struck tines, slowing and sagging in pitch. wind: how far it has run down (0..1). */
  musicbox({ dur = 9, seed = 9, sr = 48000, tempo = 108, root = 440, wind = 0.6, notes = null } = {}) {
    const r = rng(seed), o = alloc(dur, sr);
    const motif = notes || [0, 3, 7, 3, 12, 10, 7, 3, 0, -2, 0, 3, 7, 5, 3, 0];            // semitones from the root (A minor)
    let t = 0.1, k = 0;
    while (t < dur - 0.5) {
      const prog = t / dur, slow = 1 + wind * prog * prog * 1.4, sag = 2 ** (-(wind * prog * prog * 0.9) / 12 * 3);
      const semi = motif[k % motif.length], f = root * 2 ** (semi / 12) * sag * (1 + (r() - 0.5) * 0.004), amp = 0.55 + 0.45 * r(), i0 = Math.round(t * sr);
      for (let i = 0; i < Math.round(1.4 * sr) && i0 + i < o.length; i++) {
        const tt = i / sr;
        o[i0 + i] += amp * (Math.sin(TAU * f * tt) * Math.exp(-tt / 0.5) + 0.35 * Math.sin(TAU * f * 2.76 * tt) * Math.exp(-tt / 0.16) + 0.18 * Math.sin(TAU * f * 5.4 * tt) * Math.exp(-tt / 0.07)) * (i < 30 ? i / 30 : 1);
      }
      t += (60 / tempo) * 0.5 * slow * (k % 8 === 7 ? 1.6 : 1) * (1 + (r() - 0.5) * 0.04); k++;
    }
    return fade(norm(o), sr, 0.002, 0.6);
  },
  /** THE HIT (jumpscare): a noise slam, a sub boom, a dissonant cluster, a rising screech. kind: slam | screech | boom. One per clip. */
  stinger({ dur = 2.4, seed = 10, sr = 48000, kind = 'slam', cluster = [233.1, 246.9, 311.1, 329.6, 466.2] } = {}) {
    const r = rng(seed), o = alloc(dur, sr), nf = new SVF(sr), lp = new SVF(sr), sc = new SVF(sr);
    const k = { slam: { noise: 1, boom: 1, clu: 0.8, scr: 0.55 }, screech: { noise: 0.7, boom: 0.5, clu: 0.5, scr: 1 }, boom: { noise: 0.8, boom: 1.2, clu: 0.35, scr: 0.2 } }[kind] || { noise: 1, boom: 1, clu: 0.8, scr: 0.5 };
    const ph = cluster.map(() => r() * TAU);
    let sph = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / sr; let s = 0;
      nf.run(r() * 2 - 1, lerp(9000, 260, 1 - Math.exp(-t / 0.07)), 0.9);                                       // the slam: broadband, closing fast
      s += k.noise * nf.lp * 1.3 * Math.exp(-t / 0.16) * (t < 0.0015 ? t / 0.0015 : 1);
      const fb = 28 + 44 * Math.exp(-t / 0.12);                                                                  // the boom: a sine that drops to the floor
      s += k.boom * 1.1 * Math.sin(TAU * (fb * t + 44 * 0.12 * (1 - Math.exp(-t / 0.12)) * 0)) * Math.exp(-t / 0.55);
      let c = 0; for (let h = 0; h < cluster.length; h++) for (let n = 1; n <= 6; n++) c += Math.sin(TAU * cluster[h] * n * t + ph[h] * n) / n ** 1.2;
      lp.run(c, 3200, 0.7); s += k.clu * 0.22 * lp.lp * Math.exp(-t / 0.5) * (t < 0.002 ? t / 0.002 : 1);          // the cluster: close notes that fight
      const sf = lerp(850, 3100, Math.min(1, t / 0.45)) * (1 + 0.04 * Math.sin(TAU * 31 * t));                    // the screech: FM, rising
      sph += TAU * sf / sr; s += k.scr * 0.5 * Math.sin(sph + 2.4 * Math.sin(sph * 0.5 + t * 90)) * Math.exp(-t / 0.5) * (t < 0.003 ? t / 0.003 : 1);
      sc.run(r() * 2 - 1, 5200, 3); s += k.scr * 0.16 * sc.bp * Math.exp(-t / 0.35);
      o[i] = s;
    }
    return fade(norm(o), sr, 0.0005, 0.5);
  },
  /** A riser: tension that climbs and ends in nothing. Cut it (or follow it with silence) where the hit goes. */
  riser({ dur = 3.2, seed = 11, sr = 48000, from = 90, to = 1500 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), f = new SVF(sr), g = new SVF(sr); let p1 = 0, p2 = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / sr, u = t / dur, e = u ** 2.2, fc = from * (to / from) ** u;
      const x = r() * 2 - 1; f.run(x, fc * 2.2, 2 + 6 * u); g.run(x, fc * 4, 3);
      p1 += TAU * fc * 0.5 / sr; p2 += TAU * fc * 0.503 / sr;                                                    // two tones a hair apart, climbing
      const trem = 1 - 0.5 * (0.5 + 0.5 * Math.sin(TAU * (2 + 14 * u * u) * t));
      o[i] = (f.bp * 0.8 + g.bp * 0.25 * u + (Math.sin(p1) + Math.sin(p2)) * 0.25 * u) * e * trem;
    }
    return fade(norm(o), sr, 0.05, 0.004);
  },
  /** An intake: the sound of the room holding its breath, a swell that ends before the hit (reversed noise, closing). */
  suck({ dur = 0.7, seed = 12, sr = 48000 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), f = new SVF(sr), soft = lp1(3000, sr);
    for (let i = 0; i < o.length; i++) { const u = i / (dur * sr); f.run(r() * 2 - 1, 220 + 2200 * u * u, 1.3); o[i] = soft(f.bp * u ** 2.5 * (1 - u ** 12)); }
    return fade(norm(o), sr, 0.01, 0.003);
  },
  /** A heavy thing landing: a body, a door, a fall. weight 0.5..2. */
  thud({ dur = 1.1, seed = 13, sr = 48000, weight = 1 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), f = new SVF(sr), f2 = new SVF(sr);
    for (let i = 0; i < o.length; i++) {
      const t = i / sr; f.run(r() * 2 - 1, 420 / weight ** 0.3, 0.8); f2.run(i < 0.006 * sr ? r() * 2 - 1 : 0, 1900, 1);
      o[i] = Math.sin(TAU * (52 / weight ** 0.25 + 26 * Math.exp(-t / 0.04)) * t) * Math.exp(-t / (0.18 * weight ** 0.5)) + 0.5 * f.lp * Math.exp(-t / 0.05) + 0.35 * f2.bp * Math.exp(-t / 0.01);
    }
    return fade(norm(o), sr, 0.0008, 0.15);
  },
  /** Something dragged across stone or boards: noise with a slip-stick pulse, never quite steady. */
  scrape({ dur = 2.2, seed = 14, sr = 48000, pitch = 1 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), f = new SVF(sr), g = new SVF(sr), w = wander(r, dur, 5), m = wander(r, dur, 1.2);
    for (let i = 0; i < o.length; i++) {
      const t = i / sr, u = t / dur, env = Math.sin(Math.PI * u) ** 0.7, slip = 0.55 + 0.45 * Math.sin(TAU * (9 + 7 * w(t)) * t) ** 2, x = r() * 2 - 1;
      f.run(x, (380 + 260 * m(t)) * pitch, 2.4); g.run(x, 2300 * pitch, 1.4);
      o[i] = (f.bp + 0.2 * g.bp) * env * slip;
    }
    return fade(norm(o), sr, 0.05, 0.1);
  },
  /** Static: a detuned radio / a tape that has lost the signal, bursts and a mains buzz. */
  static({ dur = 2, seed = 15, sr = 48000, bursts = 0.7, buzz = 0.25 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), f = new SVF(sr), g = wander(r, dur, 11), soft = lp1(6500, sr);
    for (let i = 0; i < o.length; i++) {
      const t = i / sr, on = g(t) > (1 - 2 * bursts) * 0.9 ? 1 : 0.12;
      f.run(r() * 2 - 1, 3400 + 1800 * g(t * 0.7), 0.8);
      o[i] = soft((f.bp * 0.9 + (r() * 2 - 1) * 0.2) * on) + buzz * 0.35 * Math.sin(TAU * 60 * t) * (0.5 + 0.5 * on);
    }
    return fade(norm(o), sr, 0.005, 0.03);
  },
  /** A fast pass: a thing rushing the lens. Noise whooshes up and past (use it on the lunge). */
  whoosh({ dur = 0.55, seed = 16, sr = 48000 } = {}) {
    const r = rng(seed), o = alloc(dur, sr), f = new SVF(sr), soft = lp1(3600, sr);
    for (let i = 0; i < o.length; i++) { const u = i / (dur * sr), fc = 220 + 2600 * Math.sin(Math.PI * u) ** 2; f.run(r() * 2 - 1, fc, 1.4); o[i] = soft(f.bp * Math.sin(Math.PI * u) ** 1.6 * (u < 0.75 ? 1 : 1 - (u - 0.75) * 2)); }
    return fade(norm(o), sr, 0.01, 0.02);
  },
  /** A crow: a harsh falling call. n caws in a row. */
  caw({ n = 2, dur = 0.5, seed = 17, sr = 48000, pitch = 1 } = {}) {
    const r = rng(seed), total = dur * n + 0.25, o = alloc(total, sr), f = new SVF(sr);
    for (let k = 0; k < n; k++) {
      const i0 = Math.round(k * dur * 1.05 * sr), amp = 0.85 + 0.15 * r(), f0 = (640 + 120 * r()) * pitch; let ph = 0;
      for (let i = 0; i < Math.round(dur * 0.8 * sr) && i0 + i < o.length; i++) {
        const t = i / sr, u = t / (dur * 0.8), fr = f0 * (1.15 - 0.45 * u) * (1 + 0.05 * Math.sin(TAU * 38 * t)); ph += TAU * fr / sr;
        let s = 0; for (let h = 1; h <= 7; h++) s += Math.sin(ph * h) / h ** 0.9;
        f.run(s + (r() * 2 - 1) * 0.5, 1100 + 700 * (1 - u), 1.4);
        o[i0 + i] += amp * (f.bp + 0.1 * s) * Math.sin(Math.PI * Math.min(1, u)) ** 0.5 * (u > 0.85 ? (1 - u) / 0.15 : 1);
      }
    }
    return fade(norm(o), sr, 0.005, 0.06);
  },
  /** One footstep (the kit's own, dread-sound.js): surface grass | path | wood | water. */
  step({ surface = 'path', foot = 0, seed = 18, sr = 48000 } = {}) { return norm(Float32Array.from(synthStep({ surface, foot, seed, sr }).buf), 0.9); },
};
export const SFX_NAMES = Object.keys(SFX);

// default level (dB re the mix), reverb send, bed? (ducks with `silence`) and stereo hint for the film mixer
export const LEVELS = {
  wind: { db: -31, send: 0.2, bed: true }, drone: { db: -27, send: 0.08, bed: true }, creak: { db: -17, send: 0.3 }, knock: { db: -13, send: 0.35 },
  bell: { db: -22, send: 0.5 }, breath: { db: -24, send: 0.2 }, heartbeat: { db: -17, send: 0.04 }, whisper: { db: -28, send: 0.5 }, musicbox: { db: -26, send: 0.4 },
  stinger: { db: -1.5, send: 0.3 }, riser: { db: -17, send: 0.25 }, suck: { db: -16, send: 0.15 }, thud: { db: -10, send: 0.35 }, scrape: { db: -22, send: 0.3 },
  static: { db: -29, send: 0.05 }, whoosh: { db: -15, send: 0.2 }, caw: { db: -24, send: 0.4 }, step: { db: -26, send: 0.15 },
};

// ===================================================================================================================
// ROOM: a small algorithmic reverb (parallel damped combs into two allpasses), tuned by RT60 so the tail is exact.
// ===================================================================================================================
export const ROOMS = { dry: { rt60: 0.3, wet: 0.0 }, cellar: { rt60: 1.3, wet: 0.55 }, chapel: { rt60: 2.6, wet: 0.6 }, hall: { rt60: 3.8, wet: 0.65 }, forest: { rt60: 1.6, wet: 0.4 } };
function reverb(mono, sr, { rt60 = 2.4 } = {}) {
  const n = mono.length, out = [new Float32Array(n), new Float32Array(n)], K = sr / 44100;
  const combs = [1116, 1188, 1277, 1356, 1422, 1491], aps = [556, 441, 341];
  for (let ch = 0; ch < 2; ch++) {
    const spread = ch ? 23 : 0, lines = combs.map((d) => { const len = Math.round((d + spread) * K); return { buf: new Float32Array(len), i: 0, len, fb: 10 ** (-3 * len / (rt60 * sr)), lp: 0 }; });
    const al = aps.map((d) => { const len = Math.round((d + spread) * K); return { buf: new Float32Array(len), i: 0, len }; });
    const o = out[ch];
    for (let i = 0; i < n; i++) {
      const x = mono[i]; let s = 0;
      for (const c of lines) { const y = c.buf[c.i]; c.lp += 0.62 * (y - c.lp); c.buf[c.i] = x + c.lp * c.fb; if (++c.i >= c.len) c.i = 0; s += y; }
      s *= 0.2;
      for (const a of al) { const y = a.buf[a.i], v = s + 0.5 * y; a.buf[a.i] = v; s = y - 0.5 * v; if (++a.i >= a.len) a.i = 0; }
      o[i] = s;
    }
  }
  return out;
}

// ===================================================================================================================
// MIXER
// ===================================================================================================================
const cache = new Map();
/** Synthesise one event's mono buffer (cached by name + params + sample rate). */
export function voice(name, params = {}, sr = 48000, seed = 1) {
  if (!SFX[name]) throw new Error(`dread-sfx: no voice "${name}" (have: ${SFX_NAMES.join(', ')})`);
  const p = { seed, ...params, sr }, key = name + '|' + JSON.stringify(p);
  let b = cache.get(key); if (!b) { b = SFX[name](p); if (cache.size > 200) cache.clear(); cache.set(key, b); }
  return b;
}

/**
 * Mix a timeline to stereo. events: [{ t, name, db?, pan?, distance?, send?, rate?, seed?, ...voice params }];
 * ducks: [{ t, dur, depth = -40 (dB), attack = 0.25, release = 0.6 }] dip the BED (wind, drone) so silence is real.
 * distance 0 near .. 1 far: quieter, duller, wetter. Returns { numberOfChannels: 2, length, sampleRate, channels: [L, R], peakDb }.
 */
export function mixSfx(events, duration, { sampleRate: sr = 48000, room = 'chapel', ducks = [], masterDb = 0, seed = 1, softClip = 0.8 } = {}) {
  const n = Math.ceil(duration * sr), L = new Float32Array(n), R = new Float32Array(n), bedL = new Float32Array(n), bedR = new Float32Array(n), send = new Float32Array(n);
  const room_ = typeof room === 'string' ? (ROOMS[room] || ROOMS.chapel) : room;
  let idx = 0;
  for (const e of [...events].sort((a, b) => a.t - b.t)) {
    const lv = LEVELS[e.name] || { db: -20, send: 0.2 }, { t, name, db, pan = 0, distance = 0, send: sendOv, rate = 1, seed: sd, ...params } = e;
    let buf = voice(name, params, sr, sd ?? hashSeed(name, idx++, seed));
    if (rate !== 1) { const m = Math.max(1, Math.floor(buf.length / rate)), q = new Float32Array(m); for (let i = 0; i < m; i++) { const x = i * rate, j = Math.floor(x), f = x - j; q[i] = lerp(buf[j] || 0, buf[j + 1] || 0, f); } buf = q; }
    const gain = dbToLin((db ?? lv.db) + 3 * 0) * (1 - 0.55 * distance), a = Math.PI * (clamp(pan, -1, 1) * 0.5 + 0.5) / 2, gl = Math.cos(a) * gain, gr = Math.sin(a) * gain;
    const s = (sendOv ?? lv.send) + 0.5 * distance, k = 1 - Math.exp(-TAU * lerp(14000, 1400, distance) / sr);
    const i0 = Math.round(t * sr), tL = lv.bed ? bedL : L, tR = lv.bed ? bedR : R;
    let lpf = 0;
    for (let i = 0; i < buf.length; i++) {
      const j = i0 + i; if (j < 0) continue; if (j >= n) break;
      lpf += k * (buf[i] - lpf); const v = distance > 0 ? lpf : buf[i];
      tL[j] += v * gl; tR[j] += v * gr; send[j] += v * gain * s;
    }
  }
  // ducking: the bed leaves, so the silence is real (and the hit lands on nothing)
  if (ducks.length) {
    const g = new Float32Array(n).fill(1);
    for (const d of ducks) {
      const depth = dbToLin(d.depth ?? -40), at = d.attack ?? 0.25, rl = d.release ?? 0.6, a0 = Math.round((d.t - at) * sr), a1 = Math.round(d.t * sr), r0 = Math.round((d.t + d.dur) * sr), r1 = Math.round((d.t + d.dur + rl) * sr);
      for (let i = Math.max(0, a0); i < Math.min(n, r1); i++) { const v = i < a1 ? lerp(1, depth, (i - a0) / Math.max(1, a1 - a0)) : i < r0 ? depth : lerp(depth, 1, (i - r0) / Math.max(1, r1 - r0)); g[i] = Math.min(g[i], v); }
    }
    for (let i = 0; i < n; i++) { bedL[i] *= g[i]; bedR[i] *= g[i]; }
  }
  const wet = room_.wet > 0 ? reverb(send, sr, room_) : [new Float32Array(n), new Float32Array(n)], w = dbToLin(masterDb);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    let l = (L[i] + bedL[i] + wet[0][i] * room_.wet) * w, r = (R[i] + bedR[i] + wet[1][i] * room_.wet) * w;
    const sc = (x) => { const a = Math.abs(x); return a <= softClip ? x : Math.sign(x) * (softClip + (1 - softClip) * Math.tanh((a - softClip) / (1 - softClip))); };
    l = sc(l); r = sc(r); L[i] = l; R[i] = r; peak = Math.max(peak, Math.abs(l), Math.abs(r));
  }
  return { numberOfChannels: 2, length: n, sampleRate: sr, channels: [L, R], duration, peakDb: linToDb(peak) };
}

/** Plain measurements for a mixed buffer: peak, rms (dBFS), and the share of energy under 1.5 kHz. */
export function measure(buf) {
  let pk = 0, ss = 0, n = 0; const ch = buf.channels;
  for (const c of ch) for (let i = 0; i < c.length; i++) { const v = c[i]; pk = Math.max(pk, Math.abs(v)); ss += v * v; n++; }
  return { peakDb: linToDb(pk), rmsDb: linToDb(Math.sqrt(ss / Math.max(1, n))), seconds: buf.length / buf.sampleRate };
}

/** One voice as a mono buffer you can encode: toWav(SFX.creak({ seed: 4, sr: 48000 }), 48000). */
export function toWav(mono, sr = 48000) { return encodeWav16({ numberOfChannels: 1, length: mono.length, sampleRate: sr, channels: [mono] }); }

// ===================================================================================================================
// FILM: the timeline bound to a harness. Live playback, and the stem capture.py --audio puts under the video.
// ===================================================================================================================
export function createSfx(H, { duration = 24, room = 'chapel', masterDb = 0, mutePaper = true, seed = 1, autoplay = true } = {}) {
  const events = [], ducks = [];
  const S = { events, ducks, duration, room, masterDb, seed };
  /** One event at t seconds. Any voice param goes in the options (creak: { pitch }, knock: { n }, ...). */
  S.at = (t, name, o = {}) => { events.push({ t, name, ...o }); return S; };
  /** The bed: continuous wind and drone from `from` to `to` (a quiet floor you stop noticing, then notice when it stops). */
  S.bed = ({ drone = {}, wind = {}, from = 0, to = duration, db = {} } = {}) => {
    if (drone) S.at(from, 'drone', { dur: to - from + 0.1, ...(db.drone != null ? { db: db.drone } : {}), ...drone });
    if (wind) S.at(from, 'wind', { dur: to - from + 0.1, ...(db.wind != null ? { db: db.wind } : {}), ...wind });
    return S;
  };
  /** Real silence: the bed drops away from t for dur seconds (events still sound). */
  S.silence = (t, dur, depth = -45) => { ducks.push({ t, dur, depth }); return S; };
  /** Footsteps: n steps from t, every `every` s, walking toward (distance 1 -> 0) or away. */
  S.steps = (t, n, { every = 0.62, surface = 'path', pan = 0, from = 0.6, to = 0.2, db } = {}) => { for (let k = 0; k < n; k++) S.at(t + k * every, 'step', { surface, foot: k & 1, pan, distance: lerp(from, to, k / Math.max(1, n - 1)), ...(db != null ? { db } : {}), seed: hashSeed('step', t, k) }); return S; };
  /** The scare: the bed leaves, a held breath of silence, an intake, then THE HIT at t. kind: slam | screech | boom. */
  S.scare = (t, { kind = 'slam', lull = 1.6, intake = 0.55, pan = 0, whoosh = true } = {}) => {
    S.silence(t - lull, lull + 0.5, -50);
    S.at(t - intake, 'suck', { dur: intake });
    if (whoosh) S.at(t - 0.16, 'whoosh', { dur: 0.3, pan });
    S.at(t, 'stinger', { kind, pan });
    S.at(t + 0.02, 'thud', { weight: 1.3, db: -12 });
    return S;
  };
  /** The whole timeline as a stereo buffer: render(seconds, { sampleRate, from }) (what capture.py asks for). */
  S.render = (sec = duration, { sampleRate = 48000, from = 0 } = {}) => {
    const full = mixSfx(events, from + sec, { sampleRate, room: S.room, ducks, masterDb: S.masterDb, seed: S.seed });
    if (!from) return full;
    const a = Math.round(from * sampleRate), ch = full.channels.map((c) => c.subarray(a));
    return { ...full, channels: ch, length: ch[0].length, duration: sec };
  };
  if (H) {
    H.sfx = S;
    H.setMusicRenderer?.((sec, sampleRate, from) => S.render(sec, { sampleRate, from }));   // capture.py --audio mixes this stem
    // paper foley is wrong for horror: mute the harness's rise / step sounds (after H.start() they are re-bound, so do it there too)
    S.muteHarness = () => { if (mutePaper) { H.recordFlap = () => {}; H.recordStep = () => {}; } };
    S.muteHarness();
    if (H.start && !H.start.__sfx) { const s0 = H.start; H.start = (...a) => { const r = s0(...a); S.muteHarness(); return r; }; H.start.__sfx = true; }   // start() re-binds them
    // live playback: the same render, started on the first gesture and kept on the harness clock
    let ctx = null, src = null, buf = null, building = false;
    const nowT = () => (typeof window !== 'undefined' && window.__horrorcraft ? window.__horrorcraft.time : 0) || 0;
    S.stop = () => { try { src?.stop(); } catch { /* not started */ } src = null; };
    S.play = async (from = nowT()) => {
      if (typeof window === 'undefined') return false;
      if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC({ sampleRate: 48000 }); }
      if (ctx.state === 'suspended') await ctx.resume();
      if (!buf && !building) { building = true; const m = S.render(duration, { sampleRate: ctx.sampleRate }); buf = ctx.createBuffer(2, m.length, ctx.sampleRate); buf.getChannelData(0).set(m.channels[0]); buf.getChannelData(1).set(m.channels[1]); building = false; }
      S.stop(); src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start(0, clamp(from, 0, duration - 0.01));
      return true;
    };
    S.invalidate = () => { buf = null; };
    S.restart = () => { if (src) S.play(0); };
    if (autoplay && typeof window !== 'undefined') {
      const go = () => { S.play(); removeEventListener('pointerdown', go); removeEventListener('keydown', go); };
      addEventListener('pointerdown', go); addEventListener('keydown', go);
    }
    H.onRestart?.(() => S.restart());
  }
  return S;
}
