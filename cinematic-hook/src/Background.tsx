import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { BG_COLOR, toneRgba } from "./theme";

// Subtle, slowly drifting radial gradient on a near-black base, plus a soft
// vignette and a very light film-grain overlay. Alive but quiet.
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Very slow drift of the primary glow's center (percent of the frame).
  const cx = 50 + Math.sin(t * 0.07) * 7;
  const cy = 44 + Math.cos(t * 0.05) * 6;

  // A second, fainter counter-drifting glow keeps it feeling alive.
  const cx2 = 50 - Math.sin(t * 0.045) * 9;
  const cy2 = 58 + Math.sin(t * 0.035) * 5;

  const primaryGlow = `radial-gradient(58% 54% at ${cx}% ${cy}%, ${toneRgba(
    0.22,
  )}, ${toneRgba(0.06)} 45%, transparent 72%)`;
  const secondaryGlow = `radial-gradient(46% 42% at ${cx2}% ${cy2}%, ${toneRgba(
    0.1,
  )}, transparent 70%)`;
  const vignette = `radial-gradient(120% 120% at 50% 50%, transparent 48%, rgba(0,0,0,0.55) 100%)`;

  return (
    <AbsoluteFill style={{ backgroundColor: BG_COLOR }}>
      <AbsoluteFill style={{ backgroundImage: secondaryGlow }} />
      <AbsoluteFill style={{ backgroundImage: primaryGlow }} />
      <AbsoluteFill style={{ backgroundImage: vignette }} />
      <Grain />
    </AbsoluteFill>
  );
};

// SVG fractal-noise film grain. Re-seeds slowly so it flickers like real grain
// without looking like it's sliding around.
const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2) % 64;

  return (
    <AbsoluteFill
      style={{
        opacity: 0.07,
        mixBlendMode: "overlay",
        pointerEvents: "none",
      }}
    >
      <svg width="100%" height="100%" preserveAspectRatio="none">
        <filter id="grain-filter">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves={2}
            seed={seed}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain-filter)" />
      </svg>
    </AbsoluteFill>
  );
};
