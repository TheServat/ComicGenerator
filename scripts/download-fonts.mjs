#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const FONTS_DIR = path.resolve("assets", "fonts");
fs.mkdirSync(FONTS_DIR, { recursive: true });

const TARGETS = [
  {
    name: "Vazirmatn (Arabic/Persian)",
    outFile: "vazirmatn.woff2",
    cssUrl: "https://fonts.googleapis.com/css2?family=Vazirmatn:wght@700&display=swap",
    unicodeHint: "arabic",
  },
  {
    name: "Lalezar (Arabic/Persian Display)",
    outFile: "lalezar.woff2",
    cssUrl: "https://fonts.googleapis.com/css2?family=Lalezar&display=swap",
    unicodeHint: "arabic",
  },
  {
    name: "Amiri (Classical Poetry Serif)",
    outFile: "amiri.woff2",
    cssUrl: "https://fonts.googleapis.com/css2?family=Amiri:wght@700&display=swap",
    unicodeHint: "arabic",
  },
];

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function extractArabicWoff2Url(cssText) {
  const blocks = cssText.split("@font-face");
  for (const blk of blocks) {
    if (blk.includes("/* arabic */") || blk.includes("U+0600-06FF")) {
      const m = blk.match(/url\((https:\/\/[^)]+\.woff2)\)/);
      if (m) return m[1];
    }
  }
  const fallback = cssText.match(/url\((https:\/\/[^)]+\.woff2)\)/);
  return fallback ? fallback[1] : null;
}

for (const item of TARGETS) {
  try {
    const cssRes = await fetch(item.cssUrl, { headers: { "User-Agent": UA } });
    if (!cssRes.ok) throw new Error(`CSS HTTP ${cssRes.status}`);
    const css = await cssRes.text();
    const woff2Url = extractArabicWoff2Url(css);
    if (!woff2Url) throw new Error("No WOFF2 URL found in Google Fonts CSS");

    const fontRes = await fetch(woff2Url, { headers: { "User-Agent": UA } });
    if (!fontRes.ok) throw new Error(`Font HTTP ${fontRes.status}`);
    const buf = Buffer.from(await fontRes.arrayBuffer());
    const dest = path.join(FONTS_DIR, item.outFile);
    fs.writeFileSync(dest, buf);
    console.log(`Downloaded ${item.name} -> ${dest} (${(buf.length / 1024).toFixed(1)} KB)`);
  } catch (err) {
    console.error(`Failed to download ${item.name}: ${err.message}`);
    process.exitCode = 1;
  }
}
