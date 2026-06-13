// Transcribes narration-16k.wav with whisper.cpp (v1.5.5, model medium.en)
// at the word/token level, then writes the raw output and the postprocessed
// word-level captions to JSON for inspection.
import path from "path";
import fs from "fs";
import {
  downloadWhisperModel,
  installWhisperCpp,
  transcribe,
  toCaptions,
} from "@remotion/install-whisper-cpp";

const to = path.join(process.cwd(), "whisper.cpp");
const inputPath = path.join(process.cwd(), "narration-16k.wav");

console.log("1/4  Installing whisper.cpp 1.5.5 ...");
await installWhisperCpp({ to, version: "1.5.5" });

console.log("2/4  Downloading model medium.en (this can take a while) ...");
await downloadWhisperModel({ model: "medium.en", folder: to });

console.log("3/4  Transcribing (token-level timestamps) ...");
const whisperCppOutput = await transcribe({
  model: "medium.en",
  whisperPath: to,
  whisperCppVersion: "1.5.5",
  inputPath,
  tokenLevelTimestamps: true,
});

console.log("4/4  Postprocessing to word-level captions ...");
const { captions } = toCaptions({ whisperCppOutput });

fs.writeFileSync(
  path.join(process.cwd(), "whisper-raw.json"),
  JSON.stringify(whisperCppOutput, null, 2),
);
fs.writeFileSync(
  path.join(process.cwd(), "whisper-captions.json"),
  JSON.stringify(captions, null, 2),
);

// Print a compact preview: full transcript text + first/last word timings.
const fullText = captions.map((c) => c.text).join("");
console.log("\n=== TRANSCRIPT TEXT ===\n" + fullText.trim() + "\n");
console.log(`Word count: ${captions.length}`);
if (captions.length) {
  console.log(
    `First word "${captions[0].text.trim()}" @ ${captions[0].startMs}ms`,
  );
  const last = captions[captions.length - 1];
  console.log(`Last word "${last.text.trim()}" ends @ ${last.endMs}ms`);
}
console.log("\nWrote whisper-raw.json and whisper-captions.json");
