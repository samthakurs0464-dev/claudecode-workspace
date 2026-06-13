import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { captions } from "./captions";
import { Background } from "./Background";
import { Word } from "./Word";

const FONT_SIZE = 66;
// Width of the text column. Narrower = more centered, taller wrapping block.
const MAX_WIDTH = 1080;

const line1Words = captions.words.filter((w) => w.line === 1);
const line2Words = captions.words.filter((w) => w.line === 2);

// Natural pause between the two lines drives the transition timing.
const line1EndMs = Math.max(...line1Words.map((w) => w.endMs));
const line2StartMs = Math.min(...line2Words.map((w) => w.startMs));

export const CinematicHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Line 1 gently drifts down and fades out as Line 2 begins. There is no real
  // pause between the two lines in this recording, so we anchor the fade to
  // start just BEFORE Line 2's first word lands — that way the two lines never
  // sit on screen at full opacity together (it reads as a crossfade). If a
  // recording does have a pause, the fade naturally falls inside it instead.
  const line1EndF = (line1EndMs / 1000) * fps;
  const line2StartF = (line2StartMs / 1000) * fps;
  const transStart = Math.min(line1EndF + fps * 0.15, line2StartF - fps * 0.12);
  const transEnd = line2StartF + fps * 0.5;
  const out1 = interpolate(frame, [transStart, transEnd], [0, 1], {
    easing: Easing.bezier(0.4, 0, 0.2, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const line1Opacity = 1 - out1;
  const line1Y = out1 * 30;

  // Whole-scene soft fade-out in the last half second (clean close).
  const endFade = interpolate(
    frame,
    [durationInFrames - fps * 0.5, durationInFrames - 1],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  // The text box: a centered, wrapping paragraph. NOT absolutely positioned —
  // it sits inside a full-size centered layer so it always centers on screen,
  // even when only a word or two is visible.
  const textBox: React.CSSProperties = {
    maxWidth: MAX_WIDTH,
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "baseline",
    rowGap: FONT_SIZE * 0.28,
    columnGap: "0.32em",
    fontSize: FONT_SIZE,
    lineHeight: 1.2,
    letterSpacing: "-0.02em",
    textAlign: "center",
  };
  const centerLayer: React.CSSProperties = {
    justifyContent: "center",
    alignItems: "center",
    padding: "0 9%",
  };

  return (
    <AbsoluteFill>
      <Background />
      <Audio src={staticFile("narration.mp3")} />

      <AbsoluteFill style={{ opacity: endFade }}>
        {/* Line 1 layer */}
        <AbsoluteFill style={centerLayer}>
          <div
            style={{
              ...textBox,
              opacity: line1Opacity,
              transform: `translateY(${line1Y}px)`,
            }}
          >
            {line1Words.map((w, i) => (
              <Word key={`l1-${i}`} word={w} index={i} />
            ))}
          </div>
        </AbsoluteFill>

        {/* Line 2 layer — builds in word-by-word on its own timestamps */}
        <AbsoluteFill style={centerLayer}>
          <div style={textBox}>
            {line2Words.map((w, i) => (
              <Word key={`l2-${i}`} word={w} index={i} />
            ))}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
