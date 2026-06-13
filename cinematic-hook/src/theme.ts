// ============================================================================
//  THEME — central place for the cinematic look.
// ============================================================================
//
//  >>> TO SWAP THE BACKGROUND TONE <<<
//  Change the ACTIVE_TONE line below to either TONE_PRESETS.cool or .warm.
//  - cool  = faint blue-grey  → nostalgic, melancholic   (default)
//  - warm  = warm ember       → intimate, aching
//
export const TONE_PRESETS = {
  cool: { r: 122, g: 150, b: 200 }, // cool blue-grey
  warm: { r: 196, g: 122, b: 74 }, // warm ember
} as const;

// ↓↓↓ THIS ONE LINE controls the whole scene's color temperature ↓↓↓
export const ACTIVE_TONE = TONE_PRESETS.cool;
// ↑↑↑ change to TONE_PRESETS.warm for the ember look ↑↑↑

export const BG_COLOR = "#0a0a0a";

// rgba() string for the active tone at a given alpha (used by glow + gradient).
export const toneRgba = (alpha: number) =>
  `rgba(${ACTIVE_TONE.r}, ${ACTIVE_TONE.g}, ${ACTIVE_TONE.b}, ${alpha})`;
