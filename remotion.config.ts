import { Config } from "@remotion/cli/config";

// Entry point of the project.
Config.setEntryPoint("./src/index.ts");

// Final quality: H.264, yuv420p, high quality. Audio is muxed separately in CI,
// but local renders use these defaults too.
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setCrf(18);

// JPEG frames are much faster than PNG for flat vector art. Quality 95 keeps lines crisp.
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);

Config.setOverwriteOutput(true);

// Fonts, SRT and JSON are loaded before the first frame, so give slow CI machines room.
Config.setDelayRenderTimeoutInMilliseconds(90000);