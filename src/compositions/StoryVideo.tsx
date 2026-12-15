import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { StoryAudio } from "../audio/StoryAudio";
import { SceneBackground } from "../backgrounds/SceneBackground";
import { Captions } from "../captions/Captions";
import { CastStage } from "../characters/CastStage";
import { PALETTE } from "../config";
import { CameraRig } from "../effects/CameraRig";
import { shotFor } from "../lib/shots";
import { buildStageState } from "../lib/stage";
import { buildTimeline, lineAt } from "../lib/timeline";
import type { StoryVideoProps } from "../types";

// One video. Every value below is computed from the current frame, so parallel render
// chunks give identical results.
export const StoryVideo: React.FC<StoryVideoProps> = ({
  video,
  srtText,
  mouthCues,
  hasMouthFile,
  audioDurationSec,
  sfxCues,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const totalSec = durationInFrames / fps;
  const script = video.script;

  const timeline = useMemo(
    () => buildTimeline(script, srtText, totalSec),
    [script, srtText, totalSec],
  );

  // Which scene is on screen, and how far into it we are.
  const line = lineAt(timeline, t);
  const sceneStartFrame = Math.round(line.sceneStart * fps);
  const sceneEndFrame = Math.max(sceneStartFrame + 1, Math.round(line.sceneEnd * fps));
  const beat = script.scenes.find((s) => s.index === line.index);
  const shot = shotFor(line, beat);

  const stage = buildStageState(timeline, script.characters, mouthCues, hasMouthFile, t, video.id);

  const missing: string[] = [];
  if (audioDurationSec <= 0) missing.push(`audio: public/${video.audioFile}`);
  if (!srtText.trim()) missing.push(`srt: public/${video.srtFile}`);

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.night }}>
      <CameraRig
        shot={shot}
        localFrame={frame - sceneStartFrame}
        durationFrames={sceneEndFrame - sceneStartFrame}
        seed={`${video.id}:${line.index}`}
      >
        <SceneBackground kind={video.background} />
        <CastStage characters={script.characters} stage={stage} timeline={timeline} seed={video.id} />
      </CameraRig>

      <Captions srtText={srtText} kind={video.kind} />
      <StoryAudio video={video} audioDurationSec={audioDurationSec} sfxCues={sfxCues} />

      {missing.length > 0 ? (
        <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 80 }}>
          <div
            style={{
              background: "#b3261e",
              color: "#fff",
              padding: "16px 24px",
              borderRadius: 12,
              fontFamily: "sans-serif",
              fontSize: 30,
              maxWidth: video.format.width - 120,
              whiteSpace: "pre-wrap",
            }}
          >
            {`Missing input file(s) for ${video.id}:\n${missing.join("\n")}`}
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};