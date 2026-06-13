import { loadFont } from "@remotion/google-fonts/Inter";

// Inter, loaded via @remotion/google-fonts so rendering blocks until the font
// is ready (no flash of fallback font in the render).
export const { fontFamily: interFont } = loadFont("normal", {
  weights: ["600", "700", "800"],
  subsets: ["latin"],
});
