import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [, , bookSlug = "shahnameh", volumeSlug = "vol-1"] = process.argv;
const outDir = path.resolve("books", bookSlug, "volumes", volumeSlug, "output");
const bundlePath = path.join(outDir, "flow-bundle.json");
const trailerDir = path.join(outDir, "trailer");

if (!fs.existsSync(bundlePath)) {
  console.error(`Missing flow-bundle.json at ${bundlePath}.`);
  process.exit(1);
}

fs.mkdirSync(trailerDir, { recursive: true });
const clipCount = JSON.parse(fs.readFileSync(bundlePath, "utf8")).trailer?.clips?.length || 8;
const missing = [];
const clipPaths = [];

for (let i = 1; i <= clipCount; i++) {
  const p = path.join(trailerDir, `clip${i}.mp4`);
  if (!fs.existsSync(p)) missing.push(`clip${i}.mp4`);
  else clipPaths.push(p);
}

const findAudio = (base) => {
  for (const ext of [".mp3", ".wav", ".m4a"]) {
    const p = path.join(trailerDir, `${base}${ext}`);
    if (fs.existsSync(p)) return p;
  }
  return null;
};

const musicPath = findAudio("master_music");
const voPath = findAudio("master_vo");
if (!musicPath) missing.push("master_music.{mp3|wav|m4a}");
if (!voPath) missing.push("master_vo.{mp3|wav|m4a}");

if (missing.length > 0) {
  console.log(`Trailer assembly checklist for ${bookSlug}/${volumeSlug}`);
  console.log(`Folder: ${trailerDir}`);
  console.log(`Missing (${missing.length}): ${missing.join(", ")}`);
  console.log("Place clip1.mp4..clip8.mp4, master_music.mp3, and master_vo.mp3 into output/trailer/ and re-run `npm run trailer`.");
  process.exit(0);
}

try {
  execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
} catch {
  console.error("ffmpeg is not installed or not on PATH. Install ffmpeg to run automated assembly.");
  process.exit(1);
}

const args = [];
for (const cp of clipPaths) args.push("-i", cp);
args.push("-i", musicPath, "-i", voPath);

const fadeDur = 0.4;
const clipDur = 8.0;
const filterParts = [];
let prevLabel = "0:v";
for (let i = 1; i < clipPaths.length; i++) {
  const offset = +(i * (clipDur - fadeDur)).toFixed(2);
  const outLabel = i === clipPaths.length - 1 ? "vout" : `v${i}`;
  filterParts.push(`[${prevLabel}][${i}:v]xfade=transition=fade:duration=${fadeDur}:offset=${offset}[${outLabel}]`);
  prevLabel = outLabel;
}
const mIdx = clipPaths.length;
const vIdx = clipPaths.length + 1;
filterParts.push(`[${mIdx}:a]volume=0.38[bgm]`);
filterParts.push(`[${vIdx}:a]volume=1.0[vo]`);
filterParts.push("[bgm][vo]amix=inputs=2:duration=longest:normalize=0[aout]");

const outputMp4 = path.join(trailerDir, "trailer_64s_master.mp4");
args.push(
  "-filter_complex",
  filterParts.join(";"),
  "-map",
  "[vout]",
  "-map",
  "[aout]",
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-crf",
  "18",
  "-c:a",
  "aac",
  "-b:a",
  "192k",
  "-y",
  outputMp4,
);

execFileSync("ffmpeg", args, { stdio: "inherit" });
console.log(`Assembled seamless 64s trailer: ${outputMp4}`);
