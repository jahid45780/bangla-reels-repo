// Reads script.md and writes src/data/manifest.generated.json (one entry per video)
// plus src/data/sfx-cues.json (created once, then yours to edit).
//
// Run from the project root:
//   npm run manifest
//   npm run manifest -- --lines        (also prints speaker detection per line)
//   npm run manifest -- --regen-sfx    (overwrite sfx-cues.json from the script)

import fs from "node:fs";
import path from "node:path";
import { FORMATS, PATHS } from "../src/config";
import { parseScript } from "../src/lib/parse-script";
import { buildSfxCues } from "../src/lib/sfx-map";
import type { Manifest, SfxCueMap, VideoManifestEntry } from "../src/types";

const ROOT = process.cwd();
const SHOW_LINES = process.argv.includes("--lines");
const REGEN_SFX = process.argv.includes("--regen-sfx");

const pad = (n: number) => String(n).padStart(2, "0");
const exists = (p: string) => fs.existsSync(p);

const writeJson = (file: string, data: unknown) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
};

const findScript = (): string | null => {
  const arg = process.argv.slice(2).find((a) => !a.startsWith("--"));
  const names = arg ? [arg] : [PATHS.scriptFile, "Scripts.md", "scripts.md"];
  for (const n of names) {
    const p = path.resolve(ROOT, n);
    if (exists(p)) return p;
  }
  return null;
};

const main = () => {
  const scriptPath = findScript();
  if (!scriptPath) {
    console.error("ERROR: script.md not found in the project root.");
    process.exit(1);
  }
  console.log(`Reading ${path.basename(scriptPath)}`);

  const parsed = parseScript(fs.readFileSync(scriptPath, "utf8"));
  if (parsed.length === 0) {
    console.error(
      "ERROR: no stories found. Expected headings like '# 1. Title' with a Timestamped Voice-Over table.",
    );
    process.exit(1);
  }
  console.log(`Found ${parsed.length} stories`);

  const videos: VideoManifestEntry[] = [];
  const seen = new Set<number>();
  let reels = 0;
  let longs = 0;
  let missing = 0;

  for (const p of parsed) {
    const s = p.script;
    if (seen.has(s.number)) {
      console.warn(`WARNING: story number ${s.number} appears twice, the second one is ignored.`);
      continue;
    }
    seen.add(s.number);

    const id = `story-${pad(s.number)}`;
    const folder = `story_${pad(s.number)}`;
    const dir = path.join(ROOT, "public", PATHS.videosDir, folder);
    const wav = path.join(dir, PATHS.voiceFile);
    const mp3 = path.join(dir, PATHS.voiceFileAlt);
    const audioName = exists(wav) ? PATHS.voiceFile : exists(mp3) ? PATHS.voiceFileAlt : null;
    const assets = {
      audio: audioName !== null,
      srt: exists(path.join(dir, PATHS.srtFile)),
      mouth: exists(path.join(dir, PATHS.mouthFile)),
    };
    if (!assets.audio || !assets.srt) missing++;

    const rel = (name: string) => `${PATHS.videosDir}/${folder}/${name}`;
    videos.push({
      id,
      folder,
      number: s.number,
      title: s.title,
      kind: p.kind,
      format: FORMATS[p.kind],
      background: p.background,
      audioFile: rel(audioName ?? PATHS.voiceFile),
      srtFile: rel(PATHS.srtFile),
      mouthFile: rel(PATHS.mouthFile),
      assets,
      script: s,
    });
    if (p.kind === "reel") reels++;
    else longs++;

    const f = FORMATS[p.kind];
    console.log(
      `${id}  ${p.kind} ${f.id} ${f.width}x${f.height}@${f.fps}  bg=${p.background}  lines=${s.lines.length}  ` +
        `audio=${assets.audio ? "ok" : "missing"} srt=${assets.srt ? "ok" : "missing"} mouth=${assets.mouth ? "ok" : "missing"}`,
    );
    if (SHOW_LINES) {
      for (const l of s.lines) {
        const who = l.speakerIds.length ? l.speakerIds.join("+") : "-";
        const quote = l.quoteStartWord === null ? "-" : `[${l.quoteStartWord},${l.quoteEndWord})`;
        console.log(`  L${pad(l.index)} speakers=${who} quote=${quote} emotion=${l.emotion}`);
      }
    }
  }

  videos.sort((a, b) => a.number - b.number);
  const manifest: Manifest = { videos };
  writeJson(path.join(ROOT, "src", "data", "manifest.generated.json"), manifest);
  console.log("Wrote src/data/manifest.generated.json");

  // SFX cues: keep anything you already edited, only add stories that are new.
  const sfxPath = path.join(ROOT, "src", "data", "sfx-cues.json");
  let existing: SfxCueMap = {};
  if (!REGEN_SFX && exists(sfxPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(sfxPath, "utf8")) as SfxCueMap;
    } catch {
      console.warn("WARNING: sfx-cues.json is not valid JSON, it will be regenerated.");
    }
  }
  const merged: SfxCueMap = {};
  let added = 0;
  let kept = 0;
  for (const v of videos) {
    if (existing[v.id]) {
      merged[v.id] = existing[v.id];
      kept++;
    } else {
      merged[v.id] = buildSfxCues(v.id, v.script.scenes);
      added++;
    }
  }
  writeJson(sfxPath, merged);
  console.log(`Wrote src/data/sfx-cues.json (${added} stories added, ${kept} kept)`);

  console.log(`Done: ${reels} reels, ${longs} long videos`);
  if (missing > 0) {
    console.log(
      `NOTE: ${missing} video(s) have no audio or SRT yet. Add public/videos/<story_xx>/voice.wav and voice.srt, then run this command again.`,
    );
  }
};

main();