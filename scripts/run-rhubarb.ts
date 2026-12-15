// Generates public/videos/<story>/mouth.json for every voice.wav or voice.mp3.
//   1. Rhubarb Lip Sync in phonetic mode (needs no English dictionary).
//   2. If Rhubarb is missing or fails: a loudness based fallback made with ffmpeg,
//      written in the same JSON shape.
//
// Run from the project root:
//   npm run lipsync
//   npm run lipsync -- --force                 (rebuild files that already exist)
//   npm run lipsync -- --only=story_01,story_02

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PATHS } from "../src/config";
import type { MouthCue, MouthCueFile, MouthShape } from "../src/types";

const ROOT = process.cwd();
const IS_WIN = process.platform === "win32";
const FORCE = process.argv.includes("--force");
const onlyArg = process.argv.find((a) => a.startsWith("--only="));
const ONLY = onlyArg
  ? onlyArg
      .slice("--only=".length)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  : null;

const works = (cmd: string, args: string[]) => {
  const r = spawnSync(cmd, args, { windowsHide: true });
  return !r.error && r.status === 0;
};

// Looks at RHUBARB_PATH, then tools/rhubarb/, then the system PATH.
const findRhubarb = (): string | null => {
  const candidates = [
    process.env.RHUBARB_PATH,
    path.join(ROOT, "tools", "rhubarb", IS_WIN ? "rhubarb.exe" : "rhubarb"),
    "rhubarb",
  ].filter((x): x is string => Boolean(x));
  return candidates.find((c) => works(c, ["--version"])) ?? null;
};

const findFfmpeg = (): string | null => (works("ffmpeg", ["-version"]) ? "ffmpeg" : null);

// ---------------------------------------------------------------------------
// Rhubarb (phonetic recognizer, language independent but approximate for Bangla)
// ---------------------------------------------------------------------------
const runRhubarb = (rhubarb: string, ffmpeg: string | null, audio: string): MouthCue[] => {
  let input = audio;
  let tempWav: string | null = null;
  const stamp = `${process.pid}-${Date.now()}`;
  const outJson = path.join(os.tmpdir(), `rhubarb-${stamp}.json`);

  try {
    // Rhubarb reads WAV and OGG only, so convert mp3 first.
    if (!/\.wav$/i.test(audio)) {
      if (!ffmpeg) throw new Error("mp3 input needs ffmpeg to convert to wav");
      tempWav = path.join(os.tmpdir(), `rhubarb-${stamp}.wav`);
      const c = spawnSync(ffmpeg, ["-y", "-v", "error", "-i", audio, "-ac", "1", "-ar", "22050", tempWav], {
        windowsHide: true,
      });
      if (c.status !== 0) throw new Error("ffmpeg conversion to wav failed");
      input = tempWav;
    }

    const r = spawnSync(rhubarb, ["-f", "json", "-r", "phonetic", "--quiet", "-o", outJson, input], {
      windowsHide: true,
      encoding: "utf8",
    });
    if (r.error || r.status !== 0) {
      throw new Error(`rhubarb exited with ${r.status}: ${String(r.stderr ?? "").trim().slice(0, 300)}`);
    }
    const data = JSON.parse(fs.readFileSync(outJson, "utf8")) as MouthCueFile;
    if (!Array.isArray(data.mouthCues) || data.mouthCues.length === 0) {
      throw new Error("rhubarb returned no cues");
    }
    return data.mouthCues;
  } finally {
    for (const f of [tempWav, outJson]) {
      if (f && fs.existsSync(f)) fs.rmSync(f);
    }
  }
};

// ---------------------------------------------------------------------------
// Fallback: mouth shape from loudness, 25 windows per second
// ---------------------------------------------------------------------------
const WINDOW_SEC = 0.04;
const RATE = 8000;

const shapeFor = (ratio: number, i: number): MouthShape => {
  if (ratio < 0.08) return "X";
  if (ratio < 0.22) return "B";
  if (ratio < 0.45) return "C";
  return i % 4 < 2 ? "D" : "E";
};

const envelopeCues = (ffmpeg: string, audio: string): MouthCue[] => {
  const r = spawnSync(ffmpeg, ["-v", "error", "-i", audio, "-ac", "1", "-ar", String(RATE), "-f", "s16le", "-"], {
    windowsHide: true,
    maxBuffer: 1024 * 1024 * 256,
  });
  if (r.error || r.status !== 0) throw new Error("ffmpeg could not decode the audio");

  const buf = r.stdout as Buffer;
  const samples = Math.floor(buf.length / 2);
  const win = Math.round(RATE * WINDOW_SEC);
  const count = Math.max(1, Math.ceil(samples / win));

  const rms: number[] = [];
  for (let w = 0; w < count; w++) {
    let sum = 0;
    let n = 0;
    for (let i = w * win; i < Math.min(samples, (w + 1) * win); i++) {
      const v = buf.readInt16LE(i * 2) / 32768;
      sum += v * v;
      n++;
    }
    rms.push(n > 0 ? Math.sqrt(sum / n) : 0);
  }

  const sorted = [...rms].sort((a, b) => a - b);
  const p95 = Math.max(sorted[Math.floor(sorted.length * 0.95)] || 0, 1e-6);

  // Three window moving average so the mouth does not flicker.
  const smooth = rms.map((_, i) => {
    const a = rms[Math.max(0, i - 1)];
    const b = rms[i];
    const c = rms[Math.min(rms.length - 1, i + 1)];
    return (a + b + c) / 3 / p95;
  });

  const cues: MouthCue[] = [];
  smooth.forEach((ratio, i) => {
    const value = shapeFor(ratio, i);
    const start = i * WINDOW_SEC;
    const end = (i + 1) * WINDOW_SEC;
    const last = cues[cues.length - 1];
    if (last && last.value === value) last.end = end;
    else cues.push({ start, end, value });
  });
  return cues;
};

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
type Generated = { cues: MouthCue[]; generator: string };

const main = () => {
  const dir = path.join(ROOT, "public", PATHS.videosDir);
  if (!fs.existsSync(dir)) {
    console.log("No public/videos folder yet. Copy your voice.wav files there first.");
    return;
  }

  const rhubarb = findRhubarb();
  const ffmpeg = findFfmpeg();
  console.log(rhubarb ? `Rhubarb: ${rhubarb}` : "Rhubarb: not found (the loudness fallback will be used)");
  console.log(ffmpeg ? "ffmpeg: found" : "ffmpeg: not found");

  const generate = (name: string, audio: string): Generated | null => {
    try {
      if (!rhubarb) throw new Error("rhubarb not installed");
      return { cues: runRhubarb(rhubarb, ffmpeg, audio), generator: "rhubarb-phonetic" };
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      try {
        if (!ffmpeg) throw new Error("ffmpeg not installed");
        console.log(`${name}  rhubarb unavailable (${reason}), using loudness fallback`);
        return { cues: envelopeCues(ffmpeg, audio), generator: "envelope-fallback" };
      } catch (err2) {
        const reason2 = err2 instanceof Error ? err2.message : String(err2);
        console.log(`${name}  FAILED: ${reason2}`);
        return null;
      }
    }
  };

  const folders = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((n) => !ONLY || ONLY.includes(n))
    .sort();

  const counts = { rhubarb: 0, fallback: 0, skipped: 0, failed: 0 };
  let found = 0;

  for (const name of folders) {
    const audio = [PATHS.voiceFile, PATHS.voiceFileAlt]
      .map((f) => path.join(dir, name, f))
      .find((p) => fs.existsSync(p));
    if (!audio) continue;
    found++;

    const outFile = path.join(dir, name, PATHS.mouthFile);
    if (!FORCE && fs.existsSync(outFile)) {
      counts.skipped++;
      console.log(`${name}  skipped (mouth.json exists)`);
      continue;
    }

    const result = generate(name, audio);
    if (!result) {
      counts.failed++;
      continue;
    }
    const file: MouthCueFile = {
      metadata: { generator: result.generator },
      mouthCues: result.cues,
    };
    fs.writeFileSync(outFile, JSON.stringify(file), "utf8");
    if (result.generator === "rhubarb-phonetic") counts.rhubarb++;
    else counts.fallback++;
    console.log(`${name}  ${result.generator}  ok (${result.cues.length} cues)`);
  }

  if (found === 0) {
    console.log("No audio found. Expected public/videos/story_01/voice.wav and so on.");
  }
  console.log(
    `Done. rhubarb: ${counts.rhubarb}, fallback: ${counts.fallback}, skipped: ${counts.skipped}, failed: ${counts.failed}`,
  );
};

main();