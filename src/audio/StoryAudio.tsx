import { Audio } from "@remotion/media";
import React from "react";
import { staticFile } from "remotion";
import type { ResolvedSfxCue, VideoManifestEntry } from "../types";

// PLACEHOLDER. Plays the voice only. Batch 7 adds ambience, sound effects and ducking.
type Props = {
  video: VideoManifestEntry;
  audioDurationSec: number;
  sfxCues: ResolvedSfxCue[];
};

export const StoryAudio: React.FC<Props> = ({ video, audioDurationSec }) => {
  if (audioDurationSec <= 0) return null; // missing file: the notice in StoryVideo explains it
  return <Audio src={staticFile(video.audioFile)} />;
};