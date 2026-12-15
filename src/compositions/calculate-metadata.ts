import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import { staticFile, type CalculateMetadataFunction } from "remotion";
import { END_HOLD_SEC } from "../config";
import sfxData from "../data/sfx-cues.json";
import { resolveSfx } from "../lib/sfx-resolve";
import { buildTimeline } from "../lib/timeline";
import type { MouthCue, MouthCueFile, SfxCueMap, StoryVideoProps } from "../types";

// Reads the real audio length, so the video length is never hardcoded.
const getAudioDuration = async (src: string): Promise<number> => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(src, { getRetryDelay: () => null }),
  });
  return input.computeDuration();
};

const safeAudioDuration = async (file: string, id: string): Promise<number> => {
  try {
    const sec = await getAudioDuration(staticFile(file));
    return Number.isFinite(sec) && sec > 0 ? sec : 0;
  } catch {
    console.warn(`[${id}] audio file not found or unreadable: public/${file}`);
    return 0;
  }
};

const fetchText = async (file: string, signal: AbortSignal): Promise<string | null> => {
  try {
    const res = await fetch(staticFile(file), { signal });
    if (!res.ok) return null;
    const text = await res.text();
    // A dev server can answer a missing file with an HTML page.
    return /^\s*</.test(text) ? null : text;
  } catch {
    return null;
  }
};

export const calculateStoryMetadata: CalculateMetadataFunction<StoryVideoProps> = async ({
  props,
  abortSignal,
}) => {
  const { video } = props;
  const [srt, mouthRaw, audioSec] = await Promise.all([
    fetchText(video.srtFile, abortSignal),
    fetchText(video.mouthFile, abortSignal),
    safeAudioDuration(video.audioFile, video.id),
  ]);

  let mouthCues: MouthCue[] = [];
  if (mouthRaw) {
    try {
      const parsed = JSON.parse(mouthRaw) as MouthCueFile;
      if (Array.isArray(parsed.mouthCues)) mouthCues = parsed.mouthCues;
    } catch {
      console.warn(`[${video.id}] mouth.json is not valid JSON, using the fallback mouth`);
    }
  }
  if (!srt) console.warn(`[${video.id}] SRT missing: public/${video.srtFile}`);

  const hasAudio = audioSec > 0;
  const baseSec = hasAudio ? audioSec : video.script.targetDurationSec;
  const totalSec = baseSec + END_HOLD_SEC;
  const fps = video.format.fps;

  const timeline = buildTimeline(video.script, srt ?? "", totalSec);
  const rawSfx = (sfxData as unknown as SfxCueMap)[video.id] ?? [];

  return {
    durationInFrames: Math.max(1, Math.ceil(totalSec * fps)),
    fps,
    width: video.format.width,
    height: video.format.height,
    props: {
      ...props,
      srtText: srt ?? "",
      mouthCues,
      hasMouthFile: mouthCues.length > 0,
      audioDurationSec: hasAudio ? audioSec : 0,
      sfxCues: resolveSfx(rawSfx, timeline, totalSec),
    },
  };
};