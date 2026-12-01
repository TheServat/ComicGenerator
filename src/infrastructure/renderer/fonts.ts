import * as fs from "fs";
import * as path from "path";

const FONT_DEFINITIONS = [
  { file: "vazirmatn.woff2", family: "Vazirmatn", weight: "500 900" },
  { file: "lalezar.woff2", family: "Lalezar", weight: "400" },
  { file: "amiri.woff2", family: "Amiri", weight: "700" },
];

export const GOOGLE_FONTS_LINK =
  '<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Lalezar&family=Vazirmatn:wght@500;700;900&display=swap" rel="stylesheet">';

/**
 * Bundles local WOFF2 fonts as offline data URIs when present under assets/fonts/,
 * falling back cleanly to the Google Fonts stylesheet if any file is absent.
 */
export function getComicFontStyles(assetsFontsDir?: string): string {
  const dir = assetsFontsDir || path.join(process.cwd(), "assets", "fonts");
  const faceRules: string[] = [];

  for (const def of FONT_DEFINITIONS) {
    const filePath = path.join(dir, def.file);
    if (!fs.existsSync(filePath)) continue;
    try {
      const b64 = fs.readFileSync(filePath).toString("base64");
      faceRules.push(
        `@font-face { font-family: '${def.family}'; font-style: normal; font-weight: ${def.weight}; font-display: swap; src: url('data:font/woff2;base64,${b64}') format('woff2'); }`,
      );
    } catch {
      // ignore unreadable font file
    }
  }

  if (faceRules.length === FONT_DEFINITIONS.length) {
    return `<style data-offline-fonts="true">${faceRules.join("\n")}</style>`;
  }
  if (faceRules.length > 0) {
    return `${GOOGLE_FONTS_LINK}\n  <style data-partial-offline-fonts="true">${faceRules.join("\n")}</style>`;
  }
  return GOOGLE_FONTS_LINK;
}
