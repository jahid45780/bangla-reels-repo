import { SKIN_TONES } from "../config";
import { hashString, pick } from "../lib/random";
import type { Accessory, AgeGroup, CharacterDef, CharacterRole, HairStyle, Outfit } from "../types";

// A character plus the Bangla words that refer to it inside voice-over lines.
export type RosterEntry = CharacterDef & { aliases: string[] };

const BLACK = "#1a1412";
const BROWN = "#2b1d16";
const GREY = "#8c8a88";
const SALT = "#6d6866";
const DHOTI = "#e9e4d4";

type Spec = {
  id: string;
  bn: string;
  en: string;
  role: CharacterRole;
  gender: "male" | "female";
  group: AgeGroup;
  age: number;
  look: string;
  skin: number; // index into SKIN_TONES
  hair: string;
  style: HairStyle;
  kind: Outfit["kind"];
  top: string;
  bottom: string;
  shoes?: string;
  acc?: Accessory;
  aliases: string[];
};

const c = (s: Spec): RosterEntry => ({
  id: s.id,
  nameBn: s.bn,
  nameEn: s.en,
  role: s.role,
  gender: s.gender,
  ageGroup: s.group,
  ageYears: s.age,
  look: s.look,
  skin: SKIN_TONES[s.skin],
  hair: s.hair,
  hairStyle: s.style,
  outfit: { kind: s.kind, top: s.top, bottom: s.bottom, shoes: s.shoes ?? "#3a2a20" },
  accessory: s.acc ?? "none",
  aliases: s.aliases,
});

// Characters per story number, taken from the Characters lists in script.md.
export const ROSTER: Record<number, RosterEntry[]> = {
  1: [
    c({ id: "rahat", bn: "রাহাত", en: "Rahat", role: "lead", gender: "male", group: "young-adult", age: 24, look: "Slim young man, side-parted black hair, hopeful romantic smile", skin: 1, hair: BLACK, style: "side-part", kind: "tshirt", top: "#8d949b", bottom: "#2d3a52", aliases: ["রাহাত"] }),
    c({ id: "mita", bn: "মিতা", en: "Mita", role: "support", gender: "female", group: "young-adult", age: 22, look: "Expressive young woman, long black hair, quick witty smile", skin: 2, hair: BLACK, style: "long", kind: "salwar", top: "#1f8a8a", bottom: DHOTI, shoes: "#7a4a28", aliases: ["মিতা"] }),
    c({ id: "mother", bn: "রাহাতের মা", en: "Rahat's mother", role: "offscreen", gender: "female", group: "middle-aged", age: 50, look: "Warm but stern mother, hair bun with a grey streak", skin: 3, hair: SALT, style: "bun", kind: "sari", top: "#b4533c", bottom: "#b4533c", aliases: ["মা"] }),
  ],
  2: [
    c({ id: "sajib", bn: "সজীব", en: "Sajib", role: "lead", gender: "male", group: "teen", age: 16, look: "Teenage gamer, messy hair, headphones around the neck", skin: 2, hair: BLACK, style: "messy", kind: "tshirt", top: "#c23b3b", bottom: "#33415c", acc: "headphones", aliases: ["সজীব"] }),
    c({ id: "mother", bn: "মা", en: "Mother", role: "support", gender: "female", group: "middle-aged", age: 42, look: "Firm, quick-reacting mother with a chappal in hand", skin: 3, hair: "#241a16", style: "bun", kind: "sari", top: "#2f7a4f", bottom: "#2f7a4f", aliases: ["মা"] }),
    c({ id: "teammate", bn: "গেমের সতীর্থ", en: "Game teammate", role: "voice-only", gender: "male", group: "teen", age: 16, look: "Voice from the phone only, shown as a headset icon", skin: 1, hair: BLACK, style: "short", kind: "tshirt", top: "#444444", bottom: "#333333", aliases: ["ফোন", "টিমমেট", "সতীর্থ"] }),
  ],
  3: [
    c({ id: "nabil", bn: "নাবিল", en: "Nabil", role: "lead", gender: "male", group: "young-adult", age: 19, look: "Exam-panicked student, messy hair, books everywhere", skin: 1, hair: BLACK, style: "messy", kind: "tshirt", top: "#e8e8e8", bottom: "#3a3f4a", aliases: ["নাবিল", "নাবিলও"] }),
    c({ id: "friend", bn: "বন্ধু", en: "Friend", role: "support", gender: "male", group: "young-adult", age: 19, look: "Calm friend who finished studying early, neat hair", skin: 0, hair: BLACK, style: "short", kind: "shirt", top: "#5b7fb5", bottom: "#2d3a52", aliases: ["বন্ধু"] }),
    c({ id: "mother", bn: "মা", en: "Mother", role: "support", gender: "female", group: "middle-aged", age: 48, look: "Caring mother who keeps nagging about sleep", skin: 3, hair: "#2a2220", style: "bun", kind: "sari", top: "#8c2f4a", bottom: "#8c2f4a", aliases: ["মা"] }),
  ],
  4: [
    c({ id: "arif", bn: "আরিফ", en: "Arif", role: "lead", gender: "male", group: "young-adult", age: 22, look: "Food lover with a round face, eyes always on the leg piece", skin: 1, hair: BLACK, style: "short", kind: "tshirt", top: "#2f6fa8", bottom: "#3a3a3a", aliases: ["আরিফ"] }),
    c({ id: "babu", bn: "বাবু", en: "Babu", role: "lead", gender: "male", group: "teen", age: 17, look: "Younger, equally greedy brother in a check shirt", skin: 2, hair: BLACK, style: "messy", kind: "shirt", top: "#b5532f", bottom: "#2d3a52", aliases: ["বাবু"] }),
    c({ id: "mother", bn: "মা", en: "Mother", role: "support", gender: "female", group: "middle-aged", age: 46, look: "Calm boss of the dining table, serving spoon in hand", skin: 3, hair: "#2a2220", style: "bun", kind: "sari", top: "#d9822b", bottom: "#d9822b", aliases: ["মা"] }),
  ],
  5: [
    c({ id: "tanmoy", bn: "তন্ময়", en: "Tanmoy", role: "lead", gender: "male", group: "young-adult", age: 22, look: "Bargaining passenger with a backpack", skin: 1, hair: BLACK, style: "side-part", kind: "shirt", top: "#4a7c59", bottom: "#2d3a52", acc: "backpack", aliases: ["তন্ময়"] }),
    c({ id: "puller", bn: "রিকশাওয়ালা", en: "Rickshaw puller", role: "lead", gender: "male", group: "middle-aged", age: 50, look: "Thin, wise puller with grey stubble, vest, checked lungi and a gamchha", skin: 4, hair: GREY, style: "short", kind: "vest", top: "#d8d3c4", bottom: "#3f6b8c", shoes: "#6b4a2b", acc: "gamchha", aliases: ["রিকশাওয়ালা"] }),
  ],
  6: [
    c({ id: "shuvo", bn: "শুভ", en: "Shuvo", role: "lead", gender: "male", group: "young-adult", age: 25, look: "Food-loving wedding guest in a maroon panjabi", skin: 1, hair: BLACK, style: "side-part", kind: "panjabi", top: "#7a1f3d", bottom: DHOTI, aliases: ["শুভ", "শুভর"] }),
    c({ id: "friend", bn: "বন্ধু", en: "Friend", role: "support", gender: "male", group: "young-adult", age: 25, look: "Rival friend in a blue panjabi", skin: 2, hair: BLACK, style: "short", kind: "panjabi", top: "#1f4e8c", bottom: DHOTI, aliases: ["বন্ধু"] }),
    c({ id: "staff", bn: "বুফে কর্মী", en: "Buffet staff", role: "support", gender: "male", group: "adult", age: 30, look: "Polite server in a white apron and cap", skin: 4, hair: BLACK, style: "short", kind: "shirt", top: "#f2f2f2", bottom: "#2b2b2b", acc: "cap", aliases: ["কর্মী"] }),
  ],
  7: [
    c({ id: "roni", bn: "রনি", en: "Roni", role: "lead", gender: "male", group: "young-adult", age: 21, look: "Phone-addicted young man in a hoodie", skin: 1, hair: BLACK, style: "messy", kind: "hoodie", top: "#5b4b8a", bottom: "#2b2b2b", aliases: ["রনি"] }),
    c({ id: "friend", bn: "বন্ধু", en: "Friend", role: "support", gender: "male", group: "young-adult", age: 21, look: "Grinning friend in a denim jacket", skin: 2, hair: BLACK, style: "short", kind: "shirt", top: "#3b6ea5", bottom: "#33415c", aliases: ["বন্ধু"] }),
    c({ id: "shopkeeper", bn: "দোকানদার", en: "Shopkeeper", role: "extra", gender: "male", group: "middle-aged", age: 45, look: "Optional cameo, mustache and shop apron", skin: 3, hair: BROWN, style: "short", kind: "shirt", top: "#8a8f3a", bottom: "#3a3a3a", acc: "mustache", aliases: ["দোকানদার"] }),
  ],
  8: [
    c({ id: "palash", bn: "পলাশ", en: "Palash", role: "lead", gender: "male", group: "teen", age: 14, look: "Confused but witty student in a school uniform", skin: 1, hair: BLACK, style: "short", kind: "uniform", top: "#e9eef5", bottom: "#2d3a52", aliases: ["পলাশ"] }),
    c({ id: "sir", bn: "টিউশন স্যার", en: "Tuition sir", role: "lead", gender: "male", group: "middle-aged", age: 45, look: "Confident tutor with glasses, tucked shirt and chalk dust", skin: 2, hair: BROWN, style: "short", kind: "shirt", top: "#6f8fb5", bottom: "#3a3a3a", acc: "glasses", aliases: ["স্যার"] }),
    c({ id: "mother", bn: "পলাশের মা", en: "Palash's mother", role: "offscreen", gender: "female", group: "middle-aged", age: 40, look: "Listens from behind the door", skin: 3, hair: "#241a16", style: "bun", kind: "sari", top: "#7a5aa6", bottom: "#7a5aa6", aliases: ["মা"] }),
  ],
  9: [
    c({ id: "sakib", bn: "সাকিব", en: "Sakib", role: "lead", gender: "male", group: "teen", age: 15, look: "Self-declared star batsman, hero pose, no helmet", skin: 1, hair: BLACK, style: "messy", kind: "jersey", top: "#1f7a4d", bottom: "#33415c", aliases: ["সাকিব"] }),
    c({ id: "rifat", bn: "রিফাত", en: "Rifat", role: "support", gender: "male", group: "teen", age: 15, look: "Overconfident bowler in a striped tee", skin: 2, hair: BLACK, style: "short", kind: "tshirt", top: "#c9a227", bottom: "#2b2b2b", aliases: ["রিফাত"] }),
    c({ id: "aunty", bn: "পাশের বাড়ির আন্টি", en: "Neighbor aunty", role: "support", gender: "female", group: "middle-aged", age: 50, look: "Annoyed aunty at the window in a floral sari", skin: 3, hair: "#4a4443", style: "bun", kind: "sari", top: "#c05a8a", bottom: "#c05a8a", aliases: ["আন্টি"] }),
    c({ id: "friends", bn: "বন্ধুরা", en: "Street cricket friends", role: "extra", gender: "male", group: "teen", age: 14, look: "Three kid extras from the lane team", skin: 4, hair: BLACK, style: "short", kind: "tshirt", top: "#d97b3a", bottom: "#2d3a52", aliases: ["বন্ধুরা"] }),
  ],
  10: [
    c({ id: "emon", bn: "ইমন", en: "Emon", role: "lead", gender: "male", group: "young-adult", age: 22, look: "Sleepy young man in striped pyjamas, messy hair", skin: 2, hair: BLACK, style: "messy", kind: "pyjama", top: "#5a7fb0", bottom: "#5a7fb0", aliases: ["ইমন"] }),
    c({ id: "mother", bn: "মা", en: "Mother", role: "support", gender: "female", group: "middle-aged", age: 50, look: "Patient but firm mother who wakes the house", skin: 3, hair: SALT, style: "bun", kind: "sari", top: "#4f7d6a", bottom: "#4f7d6a", aliases: ["মা"] }),
  ],
};

// Words that mean several characters at once, per story number.
export const GROUP_ALIASES: Record<number, Record<string, string[]>> = {
  4: { "দুজন": ["arif", "babu"] },
  9: { "সবাই": ["friends"] },
};

const FALLBACK_TOPS = ["#c0504d", "#4f81bd", "#6b8f71", "#e0b040", "#8064a2", "#4bacc6", "#d9822b"];
const FALLBACK_BOTTOMS = ["#2d3a52", "#3b3b3f", "#5a4636", "#27374d"];
const FEMALE_WORDS = ["মা", "আন্টি", "মেয়ে", "বোন", "দিদি", "খালা", "ফুফু", "চাচি", "প্রেমিকা"];

const cleanWord = (w: string) => w.replace(/[\s,.;:!?\u0964\u2026"'()]+/g, "").normalize("NFC");

// For stories that are not in the roster (new scripts), build characters from the
// Characters list in the story header. Looks are picked by a stable hash of the name.
const fallbackCharacter = (name: string, desc: string, story: number, index: number): RosterEntry => {
  const seed = `${story}:${name}`;
  const words = name.split(/\s+/).map(cleanWord).filter(Boolean);
  const female = FEMALE_WORDS.some((f) => words.includes(f.normalize("NFC")) || desc.includes(f));
  const offscreen = /অফ[-\u2010]?স্ক্রিন|off[- ]?screen/i.test(desc);
  const aliases = Array.from(new Set([words[words.length - 1], words[0]].filter(Boolean)));
  return {
    id: `char-${story}-${index + 1}`,
    nameBn: name,
    nameEn: name,
    role: offscreen ? "offscreen" : index === 0 ? "lead" : "support",
    gender: female ? "female" : "male",
    ageGroup: "adult",
    ageYears: 30,
    look: desc || "Generated from the character list",
    skin: pick(SKIN_TONES, seed),
    hair: pick([BLACK, BROWN, GREY], seed + "h"),
    hairStyle: female ? "bun" : "short",
    outfit: {
      kind: female ? "sari" : "shirt",
      top: pick(FALLBACK_TOPS, seed + "t"),
      bottom: female ? pick(FALLBACK_TOPS, seed + "t") : pick(FALLBACK_BOTTOMS, seed + "b"),
      shoes: "#3a2a20",
    },
    accessory: "none",
    aliases: aliases.length > 0 ? aliases : [name],
  };
};

export const rosterForStory = (
  story: number,
  bullets: { name: string; desc: string }[],
): RosterEntry[] => {
  const known = ROSTER[story];
  if (known) return known;
  const entries = bullets.map((b, i) => fallbackCharacter(b.name, b.desc, story, i));
  // Make sure ids are unique inside the story.
  const seen = new Set<string>();
  return entries.map((e, i) => {
    if (seen.has(e.id)) e.id = `${e.id}-${hashString(e.nameBn + i) % 1000}`;
    seen.add(e.id);
    return e;
  });
};