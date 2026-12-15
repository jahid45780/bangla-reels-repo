// Copies the voice files made by the Python project into public/videos/<story>/.
//   npx tsx scripts/import-voice.ts --list
//   npx tsx scripts/import-voice.ts --voice=voice_name
//   npx tsx scripts/import-voice.ts --voice=voice_name --from=..\cartesia-voice\output
// Without --voice, the first voice folder of each story is used.
// mouth.json is deleted on import, because lip sync belongs to one voice file.

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const arg = (name: string): string | undefined =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

const from = path.resolve(ROOT, arg("from") ?? path.join("..", "cartesia-voice", "output"));
const wanted = arg("voice");

if (!fs.existsSync(from)) {
  console.error(`ERROR: folder not found: ${from}`);
  console.error("Use --from=<path to cartesia-voice\\output>");
  process.exit(1);
}

const dirs = (p: string) =>
  fs
    .readdirSync(p, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

const stories = dirs(from).filter((n) => /^story_\d+$/.test(n));
if (stories.length === 0) {
  console.error(`ERROR: no story_XX folders inside ${from}`);
  process.exit(1);
}

if (process.argv.includes("--list")) {
  const all = new Set<string>();
  stories.forEach((s) => dirs(path.join(from, s)).forEach((v) => all.add(v)));
  console.log("Voices found:");
  [...all].sort().forEach((v) => console.log(`  ${v}`));
  process.exit(0);
}

let copied = 0;
let skipped = 0;

for (const story of stories) {
  const voices = dirs(path.join(from, story));
  const voice = wanted ?? voices[0];
  if (!voice || !voices.includes(voice)) {
    console.log(`${story}  skipped (voice "${voice ?? "?"}" not found)`);
    skipped++;
    continue;
  }
  const src = path.join(from, story, voice);
  const files = fs.readdirSync(src);
  const audio = files.find((f) => /\.wav$/i.test(f)) ?? files.find((f) => /\.mp3$/i.test(f));
  const srt = files.find((f) => /\.srt$/i.test(f));
  if (!audio || !srt) {
    console.log(`${story}  skipped (needs one audio file and one .srt in ${src})`);
    skipped++;
    continue;
  }

  const dest = path.join(ROOT, "public", "videos", story);
  fs.mkdirSync(dest, { recursive: true });
  for (const old of ["voice.wav", "voice.mp3", "mouth.json"]) {
    const p = path.join(dest, old);
    if (fs.existsSync(p)) fs.rmSync(p);
  }
  const ext = path.extname(audio).toLowerCase();
  fs.copyFileSync(path.join(src, audio), path.join(dest, `voice${ext}`));
  fs.copyFileSync(path.join(src, srt), path.join(dest, "voice.srt"));
  console.log(`${story}  ${voice}  copied ${ext.slice(1)} + srt (old mouth.json removed)`);
  copied++;
}

console.log(`Done: ${copied} copied, ${skipped} skipped`);
if (copied > 0) {
  console.log("Next: npm run manifest, then npm run lipsync");
}