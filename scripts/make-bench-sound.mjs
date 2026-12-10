// Build the homepage loop with Node and FFmpeg.
// Pass the supplied MP3s in this order: spray, glass knock, glass taps, pour.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rate = 44100;
const duration = 14;
const samples = new Float32Array(rate * duration);
let seed = 127;
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 0x80000000 - 1;
}

function add(at, length, render) {
  const start = Math.round(at * rate);
  for (let i = 0; i < length * rate && start + i < samples.length; i++) {
    samples[start + i] += render(i / rate);
  }
}

// A short switch contact followed by the scale's confirmation tick.
function scaleTick(at, volume) {
  let contact = 0;
  add(at, 0.024, (t) => {
    contact += 0.18 * (noise() - contact);
    return volume * contact * Math.min(t * 1800, 1) * Math.exp(-t * 145);
  });
  add(at + 0.027, 0.046, (t) => {
    const gate = Math.min(t / 0.003, (0.046 - t) / 0.012, 1);
    return volume * 0.37 * gate * Math.sin(2 * Math.PI * 2080 * t);
  });
}

// A capped bottle rolls the liquid back and forth in three short swirls.
// Each pass has a low slosh and a short splash against the glass wall.
function mix(at, volume) {
  const passes = [
    { offset: 0.00, length: 0.67, strength: 1 },
    { offset: 0.76, length: 0.57, strength: 0.85 },
    { offset: 1.41, length: 0.51, strength: 0.68 },
  ];
  for (const { offset, length, strength } of passes) {
    let body = 0;
    let splash = 0;
    add(at + offset, length, (t) => {
      const input = noise();
      body += 0.043 * (input - body);
      splash += 0.18 * (input - splash);
      const flow = Math.sin(Math.PI * t / length) ** 1.5;
      const wall = Math.exp(-((t / length - 0.68) ** 2) / 0.014);
      return volume * strength * flow * (body * 0.9 + (splash - body) * wall * 0.8);
    });
  }
}

let room = 0;
add(0, duration, (t) => {
  room += 0.028 * (noise() - room);
  return room * 0.013 * Math.min(1, t * 8, (duration - t) * 8);
});

const [spray, glassKnock, glassTaps, pour] = process.argv.slice(2);
if (!spray || !glassKnock || !glassTaps || !pour) {
  throw new Error("Usage: node scripts/make-bench-sound.mjs <spray.mp3> <glass-knock.mp3> <glass-taps.mp3> <pour.mp3>");
}

async function ffmpeg(args) {
  const encoder = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
  const [code] = await once(encoder, "exit");
  if (code !== 0) throw new Error("FFmpeg could not process the bench sound");
}

async function clip(scratch, source, offset, length, at, peak) {
  const decoded = join(scratch, "excerpt.f32");
  await ffmpeg([
    "-ss", String(offset), "-i", source, "-t", String(length),
    "-af", "highpass=f=100", "-ac", "1", "-ar", String(rate), "-f", "f32le", decoded,
  ]);
  const bytes = readFileSync(decoded);
  const input = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
  let maximum = 0;
  for (const value of input) maximum = Math.max(maximum, Math.abs(value));
  if (maximum === 0) throw new Error(`Silent source excerpt at ${offset}s: ${source}`);
  const gain = peak / maximum;
  const fadeIn = Math.round(rate * 0.007);
  const fadeOut = Math.round(rate * 0.045);
  const start = Math.round(at * rate);
  for (let i = 0; i < input.length && start + i < samples.length; i++) {
    const fade = Math.min(i / fadeIn, (input.length - 1 - i) / fadeOut, 1);
    samples[start + i] += input[i] * gain * fade;
  }
}

const output = fileURLToPath(new URL("../public/media/bench-sound.m4a", import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), "kyphira-bench-"));
try {
  scaleTick(0.3, 0.27);
  scaleTick(0.92, 0.16);
  await clip(scratch, pour, 8.88, 2.29, 1.73, 0.30);
  scaleTick(4.86, 0.19);
  await clip(scratch, pour, 16.53, 1.32, 5.57, 0.25);
  scaleTick(7.54, 0.24);
  mix(8.02, 0.43);
  await clip(scratch, glassTaps, 1.48, 0.89, 8.48, 0.12);
  await clip(scratch, glassKnock, 14.96, 0.43, 10.25, 0.15);
  await clip(scratch, spray, 0.44, 0.46, 11.05, 0.34);
  await clip(scratch, spray, 0.44, 0.46, 12.35, 0.27);

  const input = join(scratch, "bench.f32");
  writeFileSync(input, Buffer.from(samples.buffer));
  await ffmpeg([
    "-f", "f32le", "-ar", String(rate), "-ac", "1", "-i", input,
    "-af", "highpass=f=80,lowpass=f=10000,volume=2dB,alimiter=limit=0.48:level=false:latency=1",
    "-c:a", "aac", "-b:a", "112k", "-movflags", "+faststart", output,
  ]);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
