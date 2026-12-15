import { GROUP_ALIASES, rosterForStory } from "../characters/roster";
import { LONG_KEYWORDS, REEL_KEYWORDS, REEL_MAX_SEC } from "../config";
import type {
  BackgroundKind,
  Emotion,
  SceneBeat,
  ScriptLine,
  StoryScript,
  VideoKind,
} from "../types";

// Pure parsing code. It runs in Node (build-manifest) and never touches the file system.

export type ParsedStory = {
  script: StoryScript;
  kind: VideoKind;
  background: BackgroundKind;
};

// ---------------------------------------------------------------------------
// Small text helpers
// ---------------------------------------------------------------------------
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const asciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));

// Matching key: Unicode NFC, no joiners, lower case. Fixes look-alike Bangla spellings.
const key = (s: string) => s.normalize("NFC").replace(/[\u200c\u200d]/g, "").toLowerCase();

const EDGE_PUNCT =
  /^[\s,.;:!?\u0964\u2026"'\u201c\u201d\u2018\u2019()\-]+|[\s,.;:!?\u0964\u2026"'\u201c\u201d\u2018\u2019()\-]+$/g;
const token = (w: string) => key(w.replace(EDGE_PUNCT, ""));

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hasKeyword = (text: string, words: string[]) =>
  words.some((w) => new RegExp(`(^|[^a-z0-9])${escapeRe(w)}([^a-z0-9]|$)`).test(text));

const TIME_RE = /(\d+):(\d+(?:\.\d+)?)\s*[-\u2013\u2014]\s*(\d+):(\d+(?:\.\d+)?)/;
const parseTime = (cell: string): { start: number; end: number } | null => {
  const m = TIME_RE.exec(asciiDigits(cell));
  if (!m) return null;
  return {
    start: Number(m[1]) * 60 + Number(m[2]),
    end: Number(m[3]) * 60 + Number(m[4]),
  };
};

// "# 12. Title", "# Story 3: Title", "# Reel 4 - Title"
const STORY_RE = /^#\s+(?:(?:story|reel|video|part)\s*)?([0-9০-৯]+)\s*[.):\-]\s*(.+?)\s*$/i;
const KV_RE = /^\*\*(.+?):\*\*\s*(.*)$/;
const BULLET_RE = /^-\s+\*\*(.+?):\*\*\s*(.*)$/;
const TAG_RE = /\[([^\[\]]+)\]/g;

// ---------------------------------------------------------------------------
// Audio tags to emotions
// ---------------------------------------------------------------------------
const EMOTION_BY_TAG: Record<string, Emotion> = {};
const addEmotion = (emotion: Emotion, tags: string[]) => tags.forEach((t) => (EMOTION_BY_TAG[t] = emotion));
addEmotion("happy", ["excited", "energetic", "competitive", "announcer", "heroic", "confident", "proud", "sweet", "romantic", "dreamy", "innocent", "hopeful", "helpful", "clever", "teasing", "comedic", "bargaining", "fake confidence"]);
addEmotion("laugh", ["laughing"]);
addEmotion("scared", ["scared", "panicked", "sudden panic", "worried", "desperate", "rushed"]);
addEmotion("shocked", ["shocked", "surprised", "dramatic", "suspense", "confused"]);
addEmotion("angry", ["shouting", "angry", "irritated", "strict", "arguing", "annoying alarm"]);
addEmotion("sad", ["sad", "disappointed", "betrayed", "pleading"]);
addEmotion("cry", ["crying comic"]);
addEmotion("sleepy", ["sleepy", "mumbling"]);
addEmotion("sneaky", ["sneaky", "suspicious", "whispering", "whispers", "greedy"]);

const normTag = (t: string) => t.trim().toLowerCase().replace(/[-_]/g, " ").replace(/\s+/g, " ");

// ---------------------------------------------------------------------------
// Speaker detection
// ---------------------------------------------------------------------------
// A speech verb followed by a comma starts the character's own words:
// "মিতা বলল, একটা সুন্দর কথা বলো তো!"  (before the comma: narrator, after: Mita)
const VERB_PHRASES: string[][] = [
  ["বলে", "উঠল"], ["বলে", "উঠলেন"], ["চেঁচিয়ে", "উঠল"], ["চেঁচিয়ে", "বলল"], ["হেসে", "বলল"],
  ["চিৎকার", "করল"], ["চিৎকার", "করে"], ["চিৎকার", "করলেন"],
  ["জিজ্ঞেস", "করল"], ["জিজ্ঞেস", "করলেন"], ["জিজ্ঞাসা", "করল"], ["জিজ্ঞাসা", "করলেন"],
  ["ডাক", "দিলেন"], ["ডাক", "দিল"],
  ["ফিসফিস", "করল"], ["ফিসফিস", "করে"], ["ফিসফিস", "করলেন"],
  ["বলল"], ["বললেন"], ["বলে"], ["বলেন"], ["চেঁচায়"], ["চেঁচাল"], ["চেঁচালেন"],
]
  .map((p) => p.map(token))
  .sort((a, b) => b.length - a.length);

const SHE_HE = token("সে");
const FIRST_PERSON = new Set(["আমি", "আমার", "আমরা"].map(token));
const CONTINUATION_STOP = new Set(["কিন্তু", "তারপর", "তখন", "ঠিক", "এরপর", "শেষে", "তবে"].map(token));

const isTerminal = (w: string) => /[!?\u0964.\u2026]["'\u201d\u2019)]*$/.test(w);

const findVerb = (words: string[], toks: string[]) => {
  for (let k = 0; k < words.length; k++) {
    for (const v of VERB_PHRASES) {
      if (k + v.length > words.length) continue;
      let ok = true;
      for (let i = 0; i < v.length; i++) {
        if (toks[k + i] !== v[i]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      if (!/,$/.test(words[k + v.length - 1])) continue;
      return { verbStart: k, quoteStart: k + v.length };
    }
  }
  return null;
};

// End of the character's speech: the first sentence, plus one short follow-up sentence
// ("আশি টাকা! এত দূর নাকি?") unless it names a character or starts like narration.
const quoteEnd = (words: string[], toks: string[], start: number, names: Set<string>) => {
  let i = start;
  while (i < words.length && !isTerminal(words[i])) i++;
  if (i >= words.length) return words.length;
  let end = i + 1;
  let j = end;
  while (j < words.length && !isTerminal(words[j])) j++;
  if (j < words.length) {
    const len = j - end + 1;
    const sentence = toks.slice(end, j + 1);
    const hasName = sentence.some((t) => names.has(t));
    if (len <= 4 && !hasName && !CONTINUATION_STOP.has(toks[end])) end = j + 1;
  }
  return end;
};

// ---------------------------------------------------------------------------
// Format and background detection
// ---------------------------------------------------------------------------
export const detectKind = (storyText: string, headerText: string, durationSec: number): VideoKind => {
  const decide = (t: string): VideoKind | null => {
    const reel = hasKeyword(t, REEL_KEYWORDS);
    const long = hasKeyword(t, LONG_KEYWORDS);
    if (reel && !long) return "reel";
    if (long && !reel) return "long";
    return null;
  };
  return decide(storyText) ?? decide(headerText) ?? (durationSec > REEL_MAX_SEC ? "long" : "reel");
};

export const detectBackground = (text: string): BackgroundKind => {
  const t = text.toLowerCase();
  const has = (re: RegExp) => re.test(t);
  if (has(/wedding|buffet/)) return "wedding-hall";
  if (has(/chalkboard|tutor|tuition/)) return "tuition-room";
  if (has(/neighbou?rhood|\blane\b|alley/)) return "alley";
  if (has(/city street|modern city/)) return "city-street";
  if (has(/rickshaw|street|footpath/)) return "street";
  if (has(/gaming|neon|monitor/)) return "bedroom-gamer";
  if (has(/exam|study desk|late-night/)) return "study-night";
  if (has(/biryani|dining/)) return "dining-room";
  if (has(/alarm|sunrise|morning/)) return "bedroom-morning";
  return "living-room";
};

// ---------------------------------------------------------------------------
// Main parser
// ---------------------------------------------------------------------------
type Draft = {
  number: number;
  title: string;
  kv: Record<string, string>;
  bullets: { name: string; desc: string }[];
  scenes: SceneBeat[];
  voice: { start: number; end: number; raw: string }[];
  section: "meta" | "storyboard" | "voice" | "other";
  inChars: boolean;
};

export const parseScript = (rawText: string): ParsedStory[] => {
  const lines = rawText.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header: string[] = [];
  const drafts: Draft[] = [];
  let draft: Draft | null = null;
  let seenStory = false;
  let inFence = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const storyMatch = STORY_RE.exec(line);
    if (storyMatch) {
      seenStory = true;
      draft = {
        number: Number(asciiDigits(storyMatch[1])),
        title: storyMatch[2].trim(),
        kv: {},
        bullets: [],
        scenes: [],
        voice: [],
        section: "meta",
        inChars: false,
      };
      drafts.push(draft);
      continue;
    }

    // Any other top level heading ends the current story (for example production notes).
    if (/^#\s/.test(line)) {
      draft = null;
      continue;
    }
    if (!draft) {
      if (!seenStory) header.push(line);
      continue;
    }

    if (/^#{2,6}\s/.test(line)) {
      const h = line.toLowerCase();
      draft.section = h.includes("storyboard") ? "storyboard" : h.includes("voice") ? "voice" : "other";
      draft.inChars = false;
      continue;
    }

    if (line.startsWith("|")) {
      const cells = line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());
      if (draft.section === "voice" && cells.length >= 2) {
        const t = parseTime(cells[0]);
        const spoken = cells.slice(1).join(" | ").trim();
        if (t && spoken) draft.voice.push({ start: t.start, end: t.end, raw: spoken });
      } else if (draft.section === "storyboard" && cells.length >= 5) {
        const t = parseTime(cells[1]);
        const index = parseInt(asciiDigits(cells[0]), 10);
        if (t && Number.isFinite(index)) {
          const cap = cells[4];
          const sfx = /^SFX:\s*(.+)$/i.exec(cap);
          draft.scenes.push({
            index,
            startSec: t.start,
            endSec: t.end,
            visual: cells[2],
            camera: cells[3],
            caption: sfx ? null : cap.replace(/^[\u201c"]+|[\u201d"]+$/g, "") || null,
            sfx: sfx ? sfx[1].trim() : null,
          });
        }
      }
      continue;
    }

    const bullet = BULLET_RE.exec(line);
    if (bullet && draft.inChars) {
      draft.bullets.push({ name: bullet[1].trim(), desc: bullet[2].trim() });
      continue;
    }

    const kv = KV_RE.exec(line);
    if (kv) {
      const k = kv[1].trim().toLowerCase();
      draft.kv[k] = kv[2].trim();
      draft.inChars = k === "characters";
    }
  }

  const headerText = header.join(" ").toLowerCase();
  const result: ParsedStory[] = [];

  for (const d of drafts) {
    if (d.voice.length === 0) continue;

    const roster = rosterForStory(d.number, d.bullets);
    const aliasMap = new Map<string, string>();
    roster.forEach((r) => r.aliases.forEach((a) => aliasMap.set(token(a), r.id)));
    const groupMap = new Map<string, string[]>();
    Object.entries(GROUP_ALIASES[d.number] ?? {}).forEach(([a, ids]) => groupMap.set(token(a), ids));
    const names = new Set<string>([...aliasMap.keys(), ...groupMap.keys()]);

    let lastNamed: string | null = null;
    let prevSpeakers: string[] = [];
    const scriptLines: ScriptLine[] = [];

    d.voice.forEach((v, i) => {
      const tags: string[] = [];
      for (const m of v.raw.matchAll(TAG_RE)) tags.push(normTag(m[1]));

      // Same cleanup as the Python voice project, so word counts line up with the SRT.
      const spokenText = v.raw
        .replace(TAG_RE, " ")
        .replace(/\s*[\u2013\u2014]\s*/g, ", ")
        .replace(/\s+/g, " ")
        .trim()
        .normalize("NFC");
      const words = spokenText.split(" ").filter(Boolean);
      const toks = words.map(token);

      let speakerIds: string[] = [];
      let qStart: number | null = null;
      let qEnd: number | null = null;

      const verb = findVerb(words, toks);
      if (verb) {
        let found: string[] | null = null;
        for (let k = verb.verbStart - 1; k >= 0; k--) {
          const group = groupMap.get(toks[k]);
          if (group) {
            found = group;
            break;
          }
          const id = aliasMap.get(toks[k]);
          if (id) {
            found = [id];
            break;
          }
          if (toks[k] === SHE_HE && lastNamed) {
            found = [lastNamed];
            break;
          }
        }
        if (!found && lastNamed) found = [lastNamed];
        if (found) {
          speakerIds = found;
          qStart = verb.quoteStart;
          qEnd = quoteEnd(words, toks, verb.quoteStart, names);
        }
      } else if (prevSpeakers.length > 0 && FIRST_PERSON.has(toks[0])) {
        // A first person sentence right after a speaker keeps that speaker.
        speakerIds = prevSpeakers;
        qStart = 0;
        qEnd = words.length;
      }

      // Remember the last character named in the narration part (used for "সে").
      const narrationEnd = qStart ?? words.length;
      for (let k = 0; k < narrationEnd; k++) {
        const id = aliasMap.get(toks[k]);
        if (id) lastNamed = id;
      }
      prevSpeakers = speakerIds;

      let emotion: Emotion = "neutral";
      for (const t of tags) {
        if (EMOTION_BY_TAG[t]) {
          emotion = EMOTION_BY_TAG[t];
          break;
        }
      }

      scriptLines.push({
        index: i + 1,
        startSec: v.start,
        endSec: v.end,
        rawText: v.raw,
        spokenText,
        tags,
        emotion,
        speakerIds,
        quoteStartWord: qStart,
        quoteEndWord: qEnd,
        wordCount: words.length,
      });
    });

    const topic = d.kv["topic"] ?? "";
    const styleKey = Object.keys(d.kv).find((k) => k.startsWith("visual style"));
    const visualStyle = styleKey ? d.kv[styleKey] : "";
    const durationCell = d.kv["duration"] ? parseTime(d.kv["duration"]) : null;
    const lastEnd = scriptLines[scriptLines.length - 1].endSec;
    const target = durationCell ? durationCell.end - durationCell.start : lastEnd;

    const storyText = `${d.title} ${topic} ${d.kv["format"] ?? ""} ${d.kv["video format"] ?? ""}`.toLowerCase();
    const kind = detectKind(storyText, headerText, target);
    const background = detectBackground(`${d.title} ${topic} ${visualStyle}`);

    result.push({
      kind,
      background,
      script: {
        number: d.number,
        title: d.title,
        topic,
        visualStyle,
        targetDurationSec: target,
        characters: roster.map(({ aliases: _aliases, ...def }) => def),
        lines: scriptLines,
        scenes: d.scenes.sort((a, b) => a.index - b.index),
      },
    });
  }

  return result;
};