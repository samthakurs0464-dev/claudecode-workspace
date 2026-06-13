import captionsData from "./captions.json";

// One animated word on screen. Timings are in milliseconds, RELATIVE TO THE
// START OF THE VIDEO (i.e. relative to the trimmed narration.mp3 in public/).
export type CaptionWord = {
  text: string; // exact display text incl. punctuation (e.g. "ago.", "—")
  startMs: number; // when the word is spoken / animates in
  endMs: number; // when the word finishes being spoken
  line: 1 | 2; // which sentence it belongs to
  emphasis: boolean; // gets brighter glow, bigger scale, longer hold
};

export type CaptionsFile = {
  fps: number;
  words: CaptionWord[];
};

export const captions = captionsData as CaptionsFile;
