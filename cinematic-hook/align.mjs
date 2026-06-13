// Aligns the user's EXACT script (source of truth for wording + punctuation)
// to whisper's word-level timestamps, then writes src/captions.json and prints
// the recommended audio trim window for the hook.
//
// Whisper's transcript differs slightly from the written script (the recording
// says "grocery store, standing two feet AWAY from him" while the script says
// "grocery store AISLE, standing two feet from him"). We KEEP the script's
// words and borrow whisper's timings via sequence alignment:
//   - script words with no spoken counterpart (the em-dash, "aisle,") get a
//     timestamp interpolated into the natural pause where they belong.
//   - spoken words not in the script ("away") are simply ignored.
import fs from "fs";
import path from "path";

const root = process.cwd();
const whisper = JSON.parse(
  fs.readFileSync(path.join(root, "whisper-captions.json"), "utf8"),
);

// [text, line, emphasis]
const SCRIPT = [
  ["She", 1, false], ["ran", 1, false], ["into", 1, false], ["her", 1, false],
  ["ex", 1, true], ["yesterday.", 1, false], ["Not", 1, false], ["the", 1, false],
  ["most", 1, false], ["recent", 1, false], ["one", 1, false], ["—", 1, false],
  ["the", 1, false], ["one", 1, false], ["from", 1, false], ["three", 1, true],
  ["years", 1, true], ["ago.", 1, true],
  ["And", 2, false], ["for", 2, false], ["forty", 2, true], ["seconds", 2, true],
  ["in", 2, false], ["that", 2, false], ["grocery", 2, false], ["store", 2, false],
  ["aisle,", 2, false], ["standing", 2, false], ["two", 2, true], ["feet", 2, true],
  ["from", 2, true], ["him,", 2, true], ["she", 2, false], ["forgot", 2, true],
  ["she", 2, false], ["had", 2, false], ["moved", 2, true], ["on.", 2, true],
].map(([text, line, emphasis]) => ({ text, line, emphasis }));

const NUM = { "40": "forty", "3": "three", "2": "two", "1": "one" };
const norm = (s) => {
  const x = s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return NUM[x] ?? x;
};
SCRIPT.forEach((t) => (t.n = norm(t.text)));

// Whisper words, normalized, dropping pure-punctuation tokens.
const allW = whisper
  .map((c) => ({ text: c.text.trim(), startMs: c.startMs, endMs: c.endMs, n: norm(c.text) }))
  .filter((c) => c.n.length > 0);

// Bound to the hook region (first ~14s) so word repeats later in the long
// recording can't steal the alignment.
const HOOK_MAX_MS = 14000;
const W = allW.filter((c) => c.startMs < HOOK_MAX_MS);

// ---- Needleman-Wunsch global alignment ----
const m = SCRIPT.length, n = W.length;
const MATCH = 3, MISS = -2, GAP = -1;
const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
for (let i = 1; i <= m; i++) dp[i][0] = i * GAP;
for (let j = 1; j <= n; j++) dp[0][j] = j * GAP;
const isMatch = (si, wj) =>
  SCRIPT[si].n.length > 0 && SCRIPT[si].n === W[wj].n;
for (let i = 1; i <= m; i++) {
  for (let j = 1; j <= n; j++) {
    const diag = dp[i - 1][j - 1] + (isMatch(i - 1, j - 1) ? MATCH : MISS);
    dp[i][j] = Math.max(diag, dp[i - 1][j] + GAP, dp[i][j - 1] + GAP);
  }
}
// Traceback
const pairs = [];
let i = m, j = n;
while (i > 0 || j > 0) {
  if (
    i > 0 && j > 0 &&
    dp[i][j] === dp[i - 1][j - 1] + (isMatch(i - 1, j - 1) ? MATCH : MISS)
  ) {
    pairs.push({ si: i - 1, wj: isMatch(i - 1, j - 1) ? j - 1 : null });
    i--; j--;
  } else if (i > 0 && dp[i][j] === dp[i - 1][j] + GAP) {
    pairs.push({ si: i - 1, wj: null }); i--;
  } else {
    pairs.push({ si: null, wj: j - 1 }); j--;
  }
}
pairs.reverse();

// Assign timings to matched script tokens; collect spoken-but-unscripted words.
const assigned = new Array(m).fill(null);
const dropped = [];
let lastMatchedW = -1;
for (const p of pairs) {
  if (p.si != null && p.wj != null) {
    assigned[p.si] = { startMs: W[p.wj].startMs, endMs: W[p.wj].endMs };
    lastMatchedW = Math.max(lastMatchedW, p.wj);
  } else if (p.si == null && p.wj != null && p.wj <= lastMatchedW + 1) {
    dropped.push(W[p.wj].text);
  }
}

// Fill unmatched script tokens (no spoken counterpart) by spreading them across
// the pause between the surrounding matched words.
const unscripted = [];
for (let k = 0; k < m; k++) {
  if (assigned[k]) continue;
  unscripted.push(SCRIPT[k].text);
  // find run [k..k2] of consecutive unassigned
  let k2 = k;
  while (k2 + 1 < m && !assigned[k2 + 1]) k2++;
  const prevEnd = k > 0 && assigned[k - 1] ? assigned[k - 1].endMs : 0;
  const nextStart =
    k2 + 1 < m && assigned[k2 + 1] ? assigned[k2 + 1].startMs : prevEnd + 400;
  const count = k2 - k + 1;
  const span = Math.max(nextStart - prevEnd, 120);
  const slot = span / (count + 1);
  for (let q = 0; q < count; q++) {
    const s = Math.round(prevEnd + slot * (q + 1));
    assigned[k + q] = { startMs: s, endMs: Math.round(s + slot * 0.9) };
  }
  k = k2;
}

// Build output words.
const words = SCRIPT.map((t, idx) => ({
  text: t.text,
  startMs: assigned[idx].startMs,
  endMs: assigned[idx].endMs,
  line: t.line,
  emphasis: t.emphasis,
}));

// Recommended audio trim end: just after the last spoken word, but before the
// next sentence in the long recording begins.
const lastWord = W[lastMatchedW];
const nextWord = allW[allW.indexOf(lastWord) + 1];
let trimEndMs = lastWord.endMs + 350;
if (nextWord) trimEndMs = Math.min(trimEndMs, nextWord.startMs - 60);

const out = { fps: 30, words };
fs.writeFileSync(
  path.join(root, "src", "captions.json"),
  JSON.stringify(out, null, 2) + "\n",
);

console.log("Wrote src/captions.json with", words.length, "words.");
console.log("First word:", words[0].text, "@", words[0].startMs, "ms");
console.log("Last word:", words[words.length - 1].text, "ends @", words[words.length - 1].endMs, "ms");
console.log("\nAudio trim window: 0 ms ->", Math.round(trimEndMs), "ms");
console.log("TRIM_END_SECONDS=" + (trimEndMs / 1000).toFixed(3));
console.log("\nScript words with NO spoken audio (interpolated):", unscripted);
console.log("Spoken words NOT in your script (ignored):", dropped);
