// The Short's soundtrack: effects on the scene's own cues, and music that is one man's held note (no words, no instruments).
//   node make-sound.mjs <silent.mp4> <voice.mp3> <out.mp4>      needs ffmpeg; never overwrites <out.mp4>
// <voice.mp3> is licensed, so it is not in the repo: Epidemic Sound d3c60b66-417f-4678-91f1-575dbf09d4d5, one download per video.
// Pours, glass and cap are the recordings already in public/media/bench-sound.m4a; everything else is generated.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const [silent, voice, output] = process.argv.slice(2);
if (!output) throw new Error("Usage: node make-sound.mjs <silent.mp4> <voice.mp3> <out.mp4>");
const ffmpeg = (...args) => execFileSync("ffmpeg", ["-hide_banner", "-v", "error", ...args], { maxBuffer: 1e9 });

// Easing and cues come out of the scene file, so sound and picture cannot drift apart.
const scene = readFileSync(here("./Kyphira-Grams-Short_v1.html"), "utf8");
const timing = scene.slice(scene.indexOf("function bezier"), scene.indexOf("// ----", scene.indexOf("const at = ")));
const BEAT = 90, DUR = 7, SR = 48000, N = SR * DUR, TAU = 2 * Math.PI;
const { CUES: C, at } = new Function("BEAT", `${timing}; return { CUES, at };`)(BEAT);
const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, p) => a + (b - a) * p;
const beat = (b) => (b * BEAT) / 1000;
/** Seconds at which a settling plate touches down: 95 % of the way there. */
const lands = ([b, n]) => { let t = b * BEAT; while (at(t, [b, n]) < 0.95) t++; return t / 1000; };
/** The scene's own stream width, 0..1. */
const flow = (s, k) => clamp((at(s * 1000 + 8, k) - at(s * 1000 - 8, k)) / 16 * k[1] * BEAT / 4.4);

let seed = 1001;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const noise = () => rnd() * 2 - 1;
/** RBJ biquad; `f` can move while it runs. */
function filter(type, q = 0.707) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x, f) => {
    const w = (TAU * f) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
    const b = type === "lp" ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === "hp" ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
    const y = (b[0] * x + b[1] * x1 + b[2] * x2 + 2 * c * y1 - (1 - al) * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

const bus = () => [new Float32Array(N), new Float32Array(N)];
const fx = bus(), voices = bus(), room = bus();                  // room: what goes to the reverb
/** Render `fn(seconds since start)` at `t`, equal-power panned (-1 left, 1 right); `send` feeds the reverb. */
function put(dest, t, len, pan, send, fn) {
  const i0 = Math.round(t * SR), a = typeof pan === "function" ? pan : () => pan;
  for (let i = 0; i < len * SR && i0 + i < N; i++) {
    const s = i / SR, v = fn(s) * Math.min(1, (len - s) / 0.01), th = ((a(s) + 1) * Math.PI) / 4;
    if (i0 + i < 0) continue;
    dest[0][i0 + i] += v * Math.cos(th); dest[1][i0 + i] += v * Math.sin(th);
    room[0][i0 + i] += v * Math.cos(th) * send; room[1][i0 + i] += v * Math.sin(th) * send;
  }
}

// ---------------------------------------------------------------- effects
const pcm = (file, channels) => new Float32Array(new Uint8Array(ffmpeg("-i", file, "-ac", String(channels), "-ar", String(SR), "-f", "f32le", "-")).buffer);
const tape = pcm(here("../../../public/media/bench-sound.m4a"), 1);
/** A tape head: each call returns the next sample, `rate` 1 = as recorded. */
function head(from) { let p = from * SR; return (rate) => { const i = p | 0, v = mix(tape[i] ?? 0, tape[i + 1] ?? 0, p - i); p += rate; return v; }; }
const BOTTLE = -0.35, PANEL = 0.3;

// headline and slab: air, then stone settling on the bench
{ const f = filter("bp", 0.8); put(fx, 0, 0.8, 0, 0.3, (s) => 0.10 * f(noise(), 380 + 900 * s) * Math.sin(Math.PI * clamp(s / 0.8)) ** 2); }
{ const t = lands(C.slab), f = filter("bp", 0.9), g = filter("lp"); let grit = 0;
  put(fx, beat(C.slab[0]), t - beat(C.slab[0]) + 0.05, 0, 0.3, (s) => { grit += 0.004 * (Math.abs(noise()) - grit); return 0.9 * f(noise(), 620) * (grit - 0.42) * Math.sin(Math.PI * clamp(s / 0.4)); });
  put(fx, t, 0.35, 0, 0.35, (s) => Math.exp(-s * 17) * Math.min(1, s * 400) * (0.23 * Math.sin(TAU * (62 * s + 1.1 * (1 - Math.exp(-s * 40)))) + 0.9 * g(noise(), 260))); }

/** The recorded glass knock, one hit; a lower rate is a bigger bottle. */
function glass(t, rate, gain, pan, bright) {
  const h = head(10.476), f = filter("lp");
  put(fx, t, 0.14 / rate, pan, 0.35, (s) => gain * f(h(rate), bright) * Math.exp(-s * 9));
}
/** Felt and wood: a soft landing with no pitch of its own. */
function tap(t, gain, pan, hz = 190) {
  const f = filter("bp", 0.7);
  put(fx, t, 0.09, pan, 0.25, (s) => gain * (0.55 * Math.sin(TAU * hz * s) * Math.exp(-s * 70) + 1.5 * f(noise(), 1500) * Math.exp(-s * 190)) * Math.min(1, s * 2500));
}
/** The scale's own confirmation, as on the site (scripts/make-bench-sound.mjs). */
function scaleTick(t, gain) {
  let contact = 0;
  put(fx, t, 0.024, PANEL, 0.2, (s) => { contact += 0.18 * (noise() - contact); return gain * contact * Math.min(s * 1800, 1) * Math.exp(-s * 145); });
  put(fx, t + 0.027, 0.046, PANEL, 0.2, (s) => gain * 0.37 * Math.max(0, Math.min(s / 0.003, (0.046 - s) / 0.012, 1)) * Math.sin(TAU * 2080 * s));
}

glass(lands(C.flacon), 0.8, 1.5, BOTTLE, 5200); tap(lands(C.flacon), 0.42, BOTTLE, 105);        // the flask meets the pan
for (const k of [C.oilRow, C.alcRow, C.totRow]) tap(beat(k[0]) + 0.12, 0.05, PANEL, 320);
C.pick.forEach((k, i) => { glass(beat(k[0]) + 0.06, [1.7, 1.45, 1.15][i], 0.42, 0.12 + 0.18 * i, 6500); tap(beat(k[0]) + 0.06, 0.14, 0.12 + 0.18 * i, 260); });
tap(beat(C.badge[0]) + 0.05, 0.26, 0.4, 130);
scaleTick(beat(C.tare[0]) + 0.02, 0.26);

// the pours: the stream's own width is the loudness, and the note climbs as the flask fills
function pour(k, from, rates, gain, shape) {
  const h = head(from), t = beat(k[0]), len = beat(k[1]);
  let level = 0;
  put(fx, t, len, BOTTLE, 0.22, (s) => { level += 0.002 * (Math.sqrt(flow(t + s, k)) - level); return 0.3 * level * Math.tanh(gain * shape(h(mix(...rates, at((t + s) * 1000, k))))); });   // tanh: single splashes must not jump out
  let last = 0;                                                  // then the last drops, when the scene draws them
  for (let ms = t * 1000; ms < (t + len) * 1000 - BEAT; ms++) {
    const f = flow(ms / 1000, k), p = (ms / (2 * BEAT)) % 1;
    if (f > 0 && f < 0.1 && p < last) put(fx, ms / 1000, 0.07, BOTTLE, 0.4, (s) => 0.075 * Math.sin(TAU * (rates[1] * 900 * s + 5200 * s * s)) * Math.exp(-s * 62) * Math.min(1, s * 900));
    last = p;
  }
}
{ const f = filter("lp"), g = filter("lp"); pour(C.oil, 6.04, [0.62, 0.74], 22, (x) => g(f(x, 1700), 2600)); }          // thick and low
for (const [d, g] of [[0.10, 0.10], [0.24, 0.08], [0.41, 0.05]]) put(fx, beat(C.oil[0]) + d, 0.09, BOTTLE, 0.2, (s) => g * Math.sin(TAU * (210 * s + 900 * s * s)) * Math.sin(Math.PI * clamp(s / 0.09)));
{ const f = filter("hp"); pour(C.alcohol, 2.66, [0.92, 1.22], 13, (x) => f(x, 420)); }                                  // thin and bright

scaleTick(beat(C.lock), 0.38); tap(beat(C.lock), 0.2, PANEL, 120);                                // 84.50 g, locked
glass(lands(C.cap), 1.3, 1.1, BOTTLE, 9000); tap(lands(C.cap), 0.45, BOTTLE, 150);               // the cap closes

// ninety days: a pencil draws the line, a soft tap for every note
{ const f = filter("bp", 0.9), g = filter("lp"), t0 = beat(C.rest[0][0]), t1 = beat(C.rest[3][0] + C.rest[3][1]), across = (s) => C.rest.reduce((a, k) => a + at((t0 + s) * 1000, k), 0) / 4; let grain = 0, press = 0;
  put(fx, t0, t1 - t0, (s) => mix(-0.5, 0.5, across(s)), 0.15, (s) => {
    grain += 0.03 * (Math.abs(noise()) - grain); press += 0.0015 * (Math.min(1, C.rest.reduce((a, k) => a + flow(t0 + s, k), 0)) ** 0.7 - press);
    return 0.42 * g(f(noise(), 1900), 3800) * grain * press; }); }
[C.rest[0][0] - 1, ...C.rest.map((k) => k[0] + 1)].forEach((b, i) => tap(beat(b) + 0.03, i === 4 ? 0.34 : 0.17, mix(-0.5, 0.5, i / 4), i === 4 ? 110 : 170));

// the candle: room air and a few small embers, all the way through
for (const pan of [-0.8, 0.8]) { let a = 0; put(fx, 0, DUR, pan, 0, () => { a += 0.03 * (noise() - a); return 0.012 * a; }); }
for (let t = 0.2; t < 6.6; t += 0.05 + 0.3 * rnd()) { const f = filter("bp", 2), hz = 1800 + 3600 * rnd(), g = 0.05 * rnd() ** 2; put(fx, t, 0.02, noise() * 0.7, 0.2, (s) => g * f(noise(), hz) * 4 * Math.exp(-s * 420)); }

// ---------------------------------------------------------------- music: one recorded voice, nothing else
// From 5.2 s in, the singer lifts a tone just as the oil starts to pour (1.9 s) and again as the curve climbs (5.1 s).
{ const song = pcm(voice, 2), from = Math.round(5.2 * SR), cut = [filter("hp"), filter("hp")];
  for (let i = 0; i < N; i++) for (const c of [0, 1]) voices[c][i] = mix(0.62, 0.42, clamp((i / SR - 3.8) / 1.4)) * cut[c](song[(from + i) * 2 + c], 90) * Math.sin((Math.PI / 2) * clamp(i / SR / 0.9)); }

// ---------------------------------------------------------------- mix
const pan2 = [new Float32Array(N * 2), new Float32Array(N * 2)];
for (let i = 0; i < N; i++) {
  const s = i / SR, duck = 1 - 0.3 * Math.max(Math.sqrt(flow(s, C.oil)), Math.sqrt(flow(s, C.alcohol)));   // the voices lean back while it pours
  for (const c of [0, 1]) { pan2[0][i * 2 + c] = fx[c][i] + voices[c][i] * duck; pan2[1][i * 2 + c] = room[c][i]; }
}
assert(pan2.every((b) => b.every(Number.isFinite)), "a filter blew up");
const RT = 1.9, ir = new Float32Array(SR * RT * 2);              // a small stone room, dark at the end
for (const c of [0, 1]) { let a = 0; for (let i = 0; i < SR * RT; i++) { const s = i / SR; a += mix(0.55, 0.08, clamp(s / 1.1)) * (noise() - a); ir[i * 2 + c] = s < 0.012 ? 0 : a * Math.exp(-6.9 * s / RT); } }
{ const e = Math.sqrt(ir.reduce((x, v) => x + v * v, 0) / 2); for (let i = 0; i < ir.length; i++) ir[i] /= e; }                   // unit energy: ffmpeg must not rescale it

const tmp = mkdtempSync(join(tmpdir(), "short-")), raw = (name, data) => { const p = join(tmp, name); writeFileSync(p, new Uint8Array(data.buffer)); return ["-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", p]; };
try {
  ffmpeg("-n", "-i", silent, ...raw("dry", pan2[0]), ...raw("send", pan2[1]), ...raw("ir", ir), "-filter_complex",
    `[2][3]afir=gtype=none[w];[w]atrim=0:${DUR},volume=0.7[wet];[1][wet]amix=inputs=2:normalize=0,highpass=f=45,volume=11.6dB,alimiter=limit=0.74:attack=3:release=60:level=false:latency=1,afade=t=in:d=0.03,afade=t=out:st=6.1:d=0.9,atrim=0:${DUR}[a]`,
    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", String(SR), "-t", String(DUR), "-movflags", "+faststart", output);
} finally { rmSync(tmp, { recursive: true, force: true }); }
