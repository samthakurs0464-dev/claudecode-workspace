import "./index.css";
import { Composition, staticFile } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { CinematicHook } from "./CinematicHook";

const FPS = 30;
// Breathing room held at the end after the last word (seconds).
const TAIL_SECONDS = 0.75;

// === FORMAT ===
// 1920x1080 landscape (YouTube). For a vertical Short, swap to 1080 x 1920.
const WIDTH = 1920;
const HEIGHT = 1080;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="CinematicHook"
      component={CinematicHook}
      durationInFrames={Math.ceil(15 * FPS)} // fallback; real value from audio
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      calculateMetadata={async () => {
        // Duration is derived from the actual (trimmed) narration length.
        const audioSeconds = await getAudioDurationInSeconds(
          staticFile("narration.mp3"),
        );
        return {
          durationInFrames: Math.ceil((audioSeconds + TAIL_SECONDS) * FPS),
        };
      }}
    />
  );
};
