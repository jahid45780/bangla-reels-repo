import type { VideoFormat, VideoKind } from "./types";

// ---------------------------------------------------------------------------
// Video formats. Decided per video from the script, never asked.
// ---------------------------------------------------------------------------
export const FPS = 60;

export const FORMATS: Record<VideoKind, VideoFormat> = {
  reel: { id: "9:16", width: 1080, height: 1920, fps: FPS },
  long: { id: "16:9", width: 1920, height: 1080, fps: FPS },
};

// Words that decide the format when found in the script header or story title.
export const REEL_KEYWORDS = ["reel", "reels", "short", "shorts", "tiktok", "vertical", "9:16"];
export const LONG_KEYWORDS = ["long video", "documentary", "explainer", "16:9", "horizontal", "landscape"];

// If no keyword is found, a story up to this length is a reel, longer is a long video.
export const REEL_MAX_SEC = 90;

// Silence held after the last spoken word so the punchline reaction can land.
// Total video length = real audio length + this hold.
export const END_HOLD_SEC = 0.8;

// ---------------------------------------------------------------------------
// File locations (all relative to public/).
// ---------------------------------------------------------------------------
export const PATHS = {
  videosDir: "videos",
  voiceFile: "voice.wav",
  voiceFileAlt: "voice.mp3",
  srtFile: "voice.srt",
  mouthFile: "mouth.json",
  sfxDir: "sfx",
  ambienceDir: "ambience",
  scriptFile: "script.md",
} as const;

// ---------------------------------------------------------------------------
// Audio mix. Voice is king: ambience and effects duck under it.
// ---------------------------------------------------------------------------
export const MIX = {
  voice: 1.0,
  ambience: 0.2,
  ambienceDucked: 0.08,
  sfx: 0.6,
  sfxDuckedFactor: 0.7,
  fadeInSec: 0.25,
  fadeOutSec: 0.6,
  duckAttackSec: 0.08,
  duckReleaseSec: 0.35,
} as const;

// ---------------------------------------------------------------------------
// Palette sampled from the reference video, plus extra tones for variety.
// ---------------------------------------------------------------------------
export const PALETTE = {
  wall: "#efe6d2",
  wallShade: "#e1d6bd",
  floor: "#aebfc9",
  floorLine: "#97aab6",
  wood: "#a8693a",
  woodDark: "#7a4a28",
  navy: "#1d3a66",
  outline: "#1b1b1f",
  blanket: "#8f9496",
  night: "#14213d",
  warmLamp: "#ffcf70",
  white: "#ffffff",
} as const;

// Bangladeshi skin tones, light to deep. Characters pick from this list.
export const SKIN_TONES = ["#d9a273", "#c68a5a", "#b07548", "#a56a43", "#8d5a3b", "#74472d"] as const;

// ---------------------------------------------------------------------------
// Captions
// ---------------------------------------------------------------------------
export type CaptionLayout = {
  fontSize: number;
  strokeWidth: number;
  lineHeight: number;
  bottomPx: number; // distance from the bottom edge, keeps captions above app UI
  sideMarginPx: number;
  maxWidthPx: number;
};

export const CAPTIONS = {
  fontFamily: "Hind Siliguri",
  textColor: "#FFFFFF",
  activeColor: "#FFD23F",
  strokeColor: "#111111",
  // How many milliseconds of speech go on one caption page.
  pageSwitchMs: 900,
  layout: {
    reel: {
      fontSize: 80,
      strokeWidth: 14,
      lineHeight: 1.25,
      bottomPx: 430,
      sideMarginPx: 90,
      maxWidthPx: 900,
    },
    long: {
      fontSize: 58,
      strokeWidth: 10,
      lineHeight: 1.25,
      bottomPx: 110,
      sideMarginPx: 160,
      maxWidthPx: 1500,
    },
  } satisfies Record<VideoKind, CaptionLayout>,
} as const;

// ---------------------------------------------------------------------------
// Camera and comedy timing constants (frame based, used by the camera rig).
// ---------------------------------------------------------------------------
export const CAMERA = {
  // Slow push in on emotional beats, as a scale multiplier over the length of one line.
  emotionalPush: 0.06,
  // Punch zoom on comedy beats.
  punchZoom: 0.12,
  punchFrames: 10,
  shakePx: 14,
} as const;