import React from "react";
import { AbsoluteFill, Composition } from "remotion";
import { StoryVideo } from "./compositions/StoryVideo";
import { calculateStoryMetadata } from "./compositions/calculate-metadata";
import { END_HOLD_SEC } from "./config";
import manifestJson from "./data/manifest.generated.json";
import type { Manifest, StoryVideoProps } from "./types";

// One Composition per manifest entry. Add a video by adding its audio, SRT and script
// section, then run: npm run manifest
const manifest = manifestJson as unknown as Manifest;

const SetupHelp: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: "#14213d",
      color: "#fff",
      fontFamily: "sans-serif",
      fontSize: 44,
      padding: 80,
      justifyContent: "center",
    }}
  >
    No videos in the manifest yet. Copy script.md into the project root and run: npm run manifest
  </AbsoluteFill>
);

export const RemotionRoot: React.FC = () => {
  if (manifest.videos.length === 0) {
    return (
      <Composition
        id="setup-help"
        component={SetupHelp}
        width={1080}
        height={1920}
        fps={60}
        durationInFrames={120}
      />
    );
  }

  return (
    <>
      {manifest.videos.map((video) => {
        const defaultProps: StoryVideoProps = {
          video,
          srtText: "",
          mouthCues: [],
          hasMouthFile: false,
          audioDurationSec: 0,
          sfxCues: [],
        };
        return (
          <Composition
            key={video.id}
            id={video.id}
            component={StoryVideo}
            width={video.format.width}
            height={video.format.height}
            fps={video.format.fps}
            // Placeholder length. calculateMetadata replaces it with the real audio length.
            durationInFrames={Math.ceil(
              (video.script.targetDurationSec + END_HOLD_SEC) * video.format.fps,
            )}
            defaultProps={defaultProps}
            calculateMetadata={calculateStoryMetadata}
          />
        );
      })}
    </>
  );
};