#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const useAi = args.includes("--ai");
const positional = args.filter((a) => !a.startsWith("-"));
const bookSlug = positional[0] || "shahnameh";
const volumeSlug = positional[1] || "vol-1";

const outDir = path.resolve("books", bookSlug, "volumes", volumeSlug, "output");
const planPath = path.join(outDir, "master-plan.json");
const bookPath = path.resolve("books", bookSlug, "book.json");
const panelsDir = path.join(outDir, "panels");

if (!fs.existsSync(planPath)) {
  console.error(`Missing master-plan.json at ${planPath}`);
  process.exit(1);
}

const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
const book = fs.existsSync(bookPath) ? JSON.parse(fs.readFileSync(bookPath, "utf8")) : {};

const RATIO_VALUE = {
  "1:1": 1,
  "3:4": 0.75,
  "4:3": 4 / 3,
  "16:9": 16 / 9,
  "9:16": 9 / 16,
};

function readPngDimensions(buf) {
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), format: "png" };
}

function readJpegDimensions(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker === 0xc0 || marker === 0xc2) {
      return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5), format: "jpeg" };
    }
    if (marker === 0xd9 || marker === 0xda) break;
    const len = buf.readUInt16BE(i + 2);
    if (len < 2) break;
    i += 2 + len;
  }
  return null;
}

function readWebpDimensions(buf) {
  if (buf.length < 30 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") {
    return null;
  }
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width: w, height: h, format: "webp" };
  }
  if (chunk === "VP8 " && buf.length >= 30) {
    const w = buf.readUInt16LE(26) & 0x3fff;
    const h = buf.readUInt16LE(28) & 0x3fff;
    return { width: w, height: h, format: "webp" };
  }
  if (chunk === "VP8L" && buf.length >= 25) {
    const b0 = buf[21], b1 = buf[22], b2 = buf[23], b3 = buf[24];
    const w = 1 + (((b1 & 0x3f) << 8) | b0);
    const h = 1 + (((b3 & 0xf) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    return { width: w, height: h, format: "webp" };
  }
  return null;
}

function getImageDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  return readPngDimensions(buf) || readJpegDimensions(buf) || readWebpDimensions(buf);
}

const panelMap = new Map();
for (const pg of plan.pages || []) {
  for (const pan of pg.panels || []) {
    panelMap.set(pan.fileName, { pageNumber: pg.pageNumber, ...pan });
  }
}

let aiClient = null;
if (useAi && process.env.GEMINI_API_KEY) {
  try {
    const { GoogleGenAI } = await import("@google/genai");
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  } catch {
    console.warn("Could not initialize @google/genai; running structural QA only.");
  }
} else if (useAi) {
  console.warn("GEMINI_API_KEY not set; skipping AI vision checks.");
}

const files = fs.existsSync(panelsDir)
  ? fs.readdirSync(panelsDir).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f)).sort()
  : [];

const issues = [];
const results = [];

for (const fileName of files) {
  const fullPath = path.join(panelsDir, fileName);
  const stat = fs.statSync(fullPath);
  const meta = panelMap.get(fileName);
  const dims = getImageDimensions(fullPath);
  const fileIssues = [];

  if (stat.size < 20 * 1024) {
    fileIssues.push(`Suspiciously small file (${(stat.size / 1024).toFixed(1)} KB)`);
  }
  if (!dims) {
    fileIssues.push("Unrecognized or corrupt image header");
  } else {
    const minSide = Math.min(dims.width, dims.height);
    if (minSide < 720) {
      fileIssues.push(`Low resolution for print (${dims.width}x${dims.height})`);
    }
    if (meta?.aspectRatio && RATIO_VALUE[meta.aspectRatio]) {
      const actualRatio = dims.width / dims.height;
      const expectedRatio = RATIO_VALUE[meta.aspectRatio];
      const div = Math.abs(actualRatio - expectedRatio) / Math.max(actualRatio, expectedRatio);
      if (div > 0.3) {
        fileIssues.push(
          `Aspect ratio mismatch: got ${(actualRatio).toFixed(2)} vs expected ${meta.aspectRatio} (${expectedRatio.toFixed(2)})`,
        );
      }
    }
  }

  if (aiClient && stat.size > 0 && meta) {
    try {
      const b64 = fs.readFileSync(fullPath).toString("base64");
      const mimeType = fileName.endsWith(".jpg") || fileName.endsWith(".jpeg") ? "image/jpeg" : fileName.endsWith(".webp") ? "image/webp" : "image/png";
      const qaRes = await aiClient.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { data: b64, mimeType } },
              {
                text: `Inspect this comic panel for QA violations (${JSON.stringify(book.qaRules || {})}). Respond ONLY JSON: {"passed":boolean,"reason":string}. Reject if any text/watermark/speech bubble/panel border appears or characters look deformed.`,
              },
            ],
          },
        ],
      });
      const txt = qaRes.text || "";
      const parsed = JSON.parse(txt.replace(/```json|```/g, "").trim());
      if (parsed && parsed.passed === false) {
        fileIssues.push(`AI Vision QA: ${parsed.reason || "rejected"}`);
      }
    } catch (err) {
      fileIssues.push(`AI QA error: ${err.message}`);
    }
  }

  results.push({
    fileName,
    sizeKb: +(stat.size / 1024).toFixed(1),
    dimensions: dims ? `${dims.width}x${dims.height}` : "unknown",
    expectedAspect: meta?.aspectRatio || "unknown",
    passed: fileIssues.length === 0,
    issues: fileIssues,
  });

  if (fileIssues.length > 0) {
    issues.push({ fileName, issues: fileIssues });
  }
}

const report = {
  volume: `${bookSlug}/${volumeSlug}`,
  checkedAt: new Date().toISOString(),
  totalPanelsChecked: results.length,
  passedCount: results.filter((r) => r.passed).length,
  flaggedCount: issues.length,
  issues,
  panels: results,
};

const reportPath = path.join(outDir, "qa-report.json");
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");

console.log(
  `\nPanel QA Summary (${bookSlug}/${volumeSlug}): ${report.passedCount}/${report.totalPanelsChecked} passed, ${report.flaggedCount} flagged.`,
);
if (issues.length > 0) {
  for (const item of issues) {
    console.log(` - ${item.fileName}: ${item.issues.join("; ")}`);
  }
}
console.log(`Saved report: ${reportPath}\n`);
