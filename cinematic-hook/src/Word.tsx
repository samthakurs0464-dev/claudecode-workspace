import React from "react";
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { CaptionWord } from "./captions";
import { interFont } from "./fonts";
import { toneRgba } from "./theme";

const TEXT_COLOR = "#eef1f6";
const EMPHASIS_COLOR = "#ffffff";

// Calm entrance variants, rotated for variety. Emphasis words use their own
// punchier treatment regardless of this rotation.
type Variant = "fadeUp" | "blurIn" | "scaleIn";
// Weighted toward fadeUp so most words stay calm; blur/scale sprinkled in.
const VARIANT_CYCLE: Variant[] = [
  "fadeUp",
  "fadeUp",
  "blurIn",
  "fadeUp",
  "scaleIn",
  "fadeUp",
];

export const Word: React.FC<{ word: CaptionWord; index: number }> = ({
  word,
  index,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const appear = (word.startMs / 1000) * fps;
  const spokenEnd = (word.endMs / 1000) * fps;
  const local = frame - appear;
  const emph = word.emphasis;

  // Master entrance progress: heavily damped spring, overshoot clamped → no
  // bounce. Emphasis words rise a touch slower for weight.
  const enter = spring({
    frame: local,
    fps,
    config: {
      damping: 200,
      mass: emph ? 0.9 : 0.65,
      stiffness: 100,
      overshootClamping: true,
    },
    durationInFrames: emph ? 26 : 18,
  });

  // Buttery bezier fade for opacity (separate from the spring for control).
  const fadeIn = interpolate(local, [0, emph ? 20 : 14], [0, 1], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Lead-the-eye: the word is brightest while/just-after it's spoken, then
  // settles to a dimmer resting state so the current word leads. Emphasis
  // words hold the beat longer and rest brighter.
  const holdAfter = fps * (emph ? 0.55 : 0.18);
  const dimStart = spokenEnd + holdAfter;
  const dimEnd = dimStart + fps * 0.55;
  const rest = emph ? 0.82 : 0.52;
  const brightness = interpolate(frame, [dimStart, dimEnd], [1, rest], {
    easing: Easing.bezier(0.4, 0, 0.2, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Pick entrance variant.
  const variant: Variant | "emphasis" = emph
    ? "emphasis"
    : VARIANT_CYCLE[index % VARIANT_CYCLE.length];

  // Derive transform/blur from the shared entrance progress.
  let translateY = 0;
  let scale = 1;
  let blurPx = 0;
  switch (variant) {
    case "fadeUp":
      translateY = (1 - enter) * 14;
      break;
    case "blurIn":
      translateY = (1 - enter) * 6;
      blurPx = (1 - fadeIn) * 7;
      break;
    case "scaleIn":
      translateY = (1 - enter) * 4;
      scale = 0.92 + enter * 0.08;
      break;
    case "emphasis":
      translateY = (1 - enter) * 8;
      // settles slightly larger than 1 for weight
      scale = 0.9 + enter * 0.16;
      break;
  }

  const opacity = fadeIn * brightness;

  // Layered, tasteful glow. Brighter + wider for emphasis.
  const g = brightness * (emph ? 1.7 : 1);
  const textShadow = [
    `0 0 ${8 * g}px rgba(255,255,255,${0.3 * g})`,
    `0 0 ${22 * g}px ${toneRgba(0.18 * g)}`,
    emph ? `0 0 ${44 * g}px ${toneRgba(0.16 * g)}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <span
      style={{
        display: "inline-block",
        fontFamily: interFont,
        fontWeight: emph ? 800 : 700,
        color: emph ? EMPHASIS_COLOR : TEXT_COLOR,
        opacity,
        transform: `translateY(${translateY}px) scale(${scale})`,
        filter: blurPx > 0.01 ? `blur(${blurPx}px)` : "none",
        textShadow,
        willChange: "transform, opacity, filter",
      }}
    >
      {word.text}
    </span>
  );
};
