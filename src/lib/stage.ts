import type { CharacterDef, Emotion, MouthCue } from "../types";
import { CLOSED, flapMouth, mouthAt, type MouthBlend } from "./lipsync";
import { lineAt, speakersAt, type Timeline } from "./timeline";

// Everything the character layer needs to know about one moment of the video.
export type StageState = {
  timeSec: number;
  lineIndex: number; // 1 based
  emotion: Emotion;
  speakers: string[]; // character ids speaking right now
  mouths: Record<string, MouthBlend>; // mouth shape per character id
};

export const buildStageState = (
  tl: Timeline,
  characters: CharacterDef[],
  mouthCues: MouthCue[],
  hasMouthFile: boolean,
  t: number,
  seed: string,
): StageState => {
  const line = lineAt(tl, t);
  const speakers = speakersAt(tl, t);
  const mouths: Record<string, MouthBlend> = {};
  for (const c of characters) mouths[c.id] = CLOSED;

  const useCues = hasMouthFile && mouthCues.length > 0;
  for (const id of speakers) {
    // Only the speaking character gets a moving mouth.
    mouths[id] = useCues ? mouthAt(mouthCues, t) : flapMouth(tl.words, t, `${seed}:${id}`);
  }

  return { timeSec: t, lineIndex: line.index, emotion: line.emotion, speakers, mouths };
};