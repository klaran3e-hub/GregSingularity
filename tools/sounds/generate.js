// Procedural sound effects for GregSingularity. Every sound is synthesized from seeded noise and
// oscillators, so running this script again writes the same audio (libsndfile picks a random Ogg stream
// serial number, so the bytes of the files still differ between runs).
//
// Run with Bun (needs bun:ffi to reach libsndfile, which encodes Ogg Vorbis):
//   bun tools/sounds/generate.js
// SNDFILE may point at any libsndfile 1.x DLL with Vorbis support; the default is the copy that ships
// with the python-soundfile package in the local toolchain.
import { dlopen, FFIType, ptr } from "bun:ffi";
import path from "node:path";
import fs from "node:fs";

const RATE = 44100;
const root = path.resolve(import.meta.dir, "../..");
const out = path.join(root, "pack/overrides/kubejs/assets/kubejs/sounds");
const sndfile = process.env.SNDFILE
    || path.resolve(root, "../.tools/modding/python-packages/_soundfile_data/libsndfile_x64.dll");

// ---------- small DSP toolkit ----------

function random(seed) {
    // mulberry32
    return () => {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

const buffer = seconds => new Float64Array(Math.round(seconds * RATE));
const white = (n, rnd) => Float64Array.from({ length: n }, () => rnd() * 2 - 1);

function lowpass(signal, cutoff) {
    const a = 1 - Math.exp(-2 * Math.PI * cutoff / RATE);
    const result = new Float64Array(signal.length);
    let y = 0;
    for (let i = 0; i < signal.length; i++) result[i] = y += a * (signal[i] - y);
    return result;
}

function highpass(signal, cutoff) {
    const low = lowpass(signal, cutoff);
    return signal.map((v, i) => v - low[i]);
}

// Two-pole resonator (band-pass), used for crackles and metallic ringing.
function resonator(signal, frequency, q) {
    const w = 2 * Math.PI * frequency / RATE, r = Math.exp(-w / (2 * q));
    const b1 = 2 * r * Math.cos(w), b2 = -r * r, gain = 1 - r;
    const result = new Float64Array(signal.length);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < signal.length; i++) {
        const y = gain * signal[i] + b1 * y1 + b2 * y2;
        result[i] = y; y2 = y1; y1 = y;
    }
    return result;
}

function brown(n, rnd) {
    const result = new Float64Array(n);
    let y = 0;
    for (let i = 0; i < n; i++) result[i] = y = (y + (rnd() * 2 - 1) * .02) * .998;
    return normalize(result, 1);
}

function normalize(signal, peak) {
    let max = 0;
    for (const v of signal) max = Math.max(max, Math.abs(v));
    return max === 0 ? signal : signal.map(v => v * peak / max);
}

const mix = (...layers) => {
    const result = new Float64Array(Math.max(...layers.map(l => l.length)));
    for (const layer of layers) layer.forEach((v, i) => result[i] += v);
    return result;
};

const shape = (signal, envelope) => signal.map((v, i) => v * envelope(i / RATE));
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const fade = (signal, inSeconds, outSeconds) => {
    const total = signal.length / RATE;
    return shape(signal, t => smooth(t / inSeconds) * smooth((total - t) / outSeconds));
};

function tone(seconds, frequency, wave = Math.sin) {
    const result = buffer(seconds);
    let phase = 0;
    for (let i = 0; i < result.length; i++) {
        const f = typeof frequency === "function" ? frequency(i / RATE) : frequency;
        phase += 2 * Math.PI * f / RATE;
        result[i] = wave(phase);
    }
    return result;
}

// Band-limited square from the first odd harmonics, so the klaxon does not alias.
const square = phase => [1, 3, 5, 7, 9].reduce((sum, k) => sum + Math.sin(k * phase) / k, 0) * 4 / Math.PI;
const triangle = phase => [1, 3, 5].reduce((sum, k, j) => sum + (j % 2 ? -1 : 1) * Math.sin(k * phase) / (k * k), 0) * 8 / (Math.PI * Math.PI);

// Sparse random impulses, then rung through a resonator: a crackle bed.
function crackles(seconds, rnd, perSecond, frequency, q, density = () => 1) {
    const impulses = buffer(seconds);
    for (let i = 0; i < impulses.length; i++) {
        if (rnd() < perSecond * density(i / RATE) / RATE) impulses[i] = (rnd() * 2 - 1);
    }
    return resonator(impulses, frequency, q);
}

// ---------- the sounds ----------

const sounds = {
    // Turbopumps spin up and the first combustion catches: a low swell with sputtering pops.
    "spaceport/ignition": () => {
        const rnd = random(11), seconds = 2.6, n = Math.round(seconds * RATE);
        const body = lowpass(brown(n, rnd), 220);
        const hum = tone(seconds, t => 34 + 22 * smooth(t / 2.2));
        const pops = crackles(seconds, rnd, 55, 140, 3, t => smooth(t / 1.4));
        const hiss = lowpass(highpass(white(n, rnd), 900), 3200);
        return fade(mix(
            shape(body, t => .25 + .75 * smooth(t / 2.1)),
            shape(hum, t => .35 * smooth(t / 1.6)),
            shape(normalize(pops, 1), t => .45),
            shape(hiss, t => .18 * smooth((t - .9) / 1.4))), .08, .25);
    },
    // Full-thrust exhaust: dense low roar with crackle, slowly receding as the ship climbs.
    "spaceport/launch_roar": () => {
        const rnd = random(23), seconds = 8, n = Math.round(seconds * RATE);
        const low = lowpass(brown(n, rnd), 160);
        const mid = lowpass(highpass(white(n, rnd), 120), 1100);
        const crack = normalize(crackles(seconds, rnd, 140, 520, 2), 1);
        const flutter = t => .85 + .15 * Math.sin(2 * Math.PI * 3.1 * t + Math.sin(2 * Math.PI * .7 * t));
        const recede = t => 1 - .75 * smooth((t - 2.5) / 5.5);
        return fade(mix(
            shape(normalize(low, 1), t => .9 * flutter(t)),
            shape(normalize(mid, 1), t => .45 * flutter(t) * recede(t)),
            shape(crack, t => .35 * recede(t))), .18, 2.2);
    },
    // Hydraulic clamp lets go: a metal knock followed by vented air.
    "spaceport/clamp_release": () => {
        const rnd = random(37), seconds = 1.1, n = Math.round(seconds * RATE);
        const air = highpass(lowpass(white(n, rnd), 7000), 1500);
        const knock = mix(shape(tone(seconds, 176), t => Math.exp(-t * 30)),
            shape(tone(seconds, 431), t => .6 * Math.exp(-t * 45)));
        return fade(mix(
            shape(normalize(air, 1), t => .55 * smooth(t / .04) * Math.exp(-Math.max(0, t - .05) * 3.4)),
            shape(knock, t => .7)), .002, .15);
    },
    // Two-tone pad klaxon. Exactly one second long, replayed every 20 ticks during the countdown.
    "spaceport/pad_alarm": () => {
        const half = .5;
        const high = fade(tone(half, 660, square), .015, .03);
        const low = fade(tone(half, 523, square), .015, .03);
        const result = buffer(1);
        result.set(lowpass(high, 3500).map(v => v * .5), 0);
        result.set(lowpass(low, 3500).map(v => v * .5), Math.round(half * RATE));
        return result;
    },
    "ui/click": () => {
        const rnd = random(41), seconds = .07;
        const tick = shape(tone(seconds, 2100), t => Math.exp(-t * 110));
        const grit = shape(highpass(white(Math.round(seconds * RATE), rnd), 2500), t => .35 * Math.exp(-t * 300));
        return fade(mix(tick, grit), .0008, .01);
    },
    "ui/confirm": () => {
        const blip = frequency => fade(shape(tone(.13, frequency, triangle), t => Math.exp(-t * 14)), .004, .03);
        const result = buffer(.36);
        result.set(blip(880), 0);
        const second = blip(1320);
        second.forEach((v, i) => result[i + Math.round(.12 * RATE)] += v);
        return result;
    },
    // Suit warning: two short triangle beeps.
    "suit/oxygen_low": () => {
        const beep = fade(tone(.12, 1046, triangle), .006, .02);
        const result = buffer(.42);
        result.set(beep, 0);
        result.set(beep, Math.round(.2 * RATE));
        return result;
    },
    // A finished bloom drops into the basin: a bright clink and a short sizzle.
    "fieldwork/bloom_done": () => {
        const rnd = random(53), seconds = 1.2, n = Math.round(seconds * RATE);
        const clink = mix(...[[1210, 1, 9], [2790, .6, 14], [4130, .35, 20]]
            .map(([f, a, d]) => shape(tone(seconds, f), t => a * Math.exp(-t * d))));
        const sizzle = resonator(white(n, rnd), 4200, 1.2);
        const crack = normalize(crackles(seconds, rnd, 90, 2600, 4), 1);
        return fade(mix(
            shape(clink, t => .5),
            shape(normalize(sizzle, 1), t => .35 * smooth((t - .04) / .08) * Math.exp(-t * 2.6)),
            shape(crack, t => .25 * Math.exp(-t * 3))), .001, .2);
    },
};

// ---------- Ogg Vorbis output through libsndfile ----------

const SF_FORMAT_OGG = 0x200000, SF_FORMAT_VORBIS = 0x0060, SFM_WRITE = 0x20;
const SFC_SET_VBR_ENCODING_QUALITY = 0x1300;
const lib = dlopen(sndfile, {
    sf_wchar_open: { args: [FFIType.ptr, FFIType.i32, FFIType.ptr], returns: FFIType.ptr },
    sf_command: { args: [FFIType.ptr, FFIType.i32, FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
    sf_writef_float: { args: [FFIType.ptr, FFIType.ptr, FFIType.i64], returns: FFIType.i64 },
    sf_close: { args: [FFIType.ptr], returns: FFIType.i32 },
    sf_strerror: { args: [FFIType.ptr], returns: FFIType.cstring },
});

function writeOgg(file, samples) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const info = new DataView(new ArrayBuffer(32));
    info.setInt32(8, RATE, true);
    info.setInt32(12, 1, true);
    info.setInt32(16, SF_FORMAT_OGG | SF_FORMAT_VORBIS, true);
    const name = Buffer.from(file + "\0", "utf16le");
    const handle = lib.symbols.sf_wchar_open(ptr(name), SFM_WRITE, ptr(info.buffer));
    if (!handle) throw Error(file + ": " + lib.symbols.sf_strerror(null));
    const quality = new Float64Array([.5]);
    lib.symbols.sf_command(handle, SFC_SET_VBR_ENCODING_QUALITY, ptr(quality), 8);
    const pcm = Float32Array.from(samples);
    lib.symbols.sf_writef_float(handle, ptr(pcm), pcm.length);
    lib.symbols.sf_close(handle);
}

for (const [name, make] of Object.entries(sounds)) {
    const samples = normalize(make(), .89);
    const file = path.join(out, name + ".ogg");
    writeOgg(file, samples);
    console.log(name, (samples.length / RATE).toFixed(2) + " s");
}
