import fs from "node:fs";
import path from "node:path";

const [, , bookSlug = "shahnameh", volumeSlug = "vol-1"] = process.argv;
const outDir = path.resolve("books", bookSlug, "volumes", volumeSlug, "output");
const bundlePath = path.join(outDir, "flow-bundle.json");
const panelsDir = path.join(outDir, "panels");

if (!fs.existsSync(bundlePath)) {
  console.error(`Missing flow-bundle.json at ${bundlePath}. Run --build first.`);
  process.exit(1);
}

const bundle = JSON.parse(fs.readFileSync(bundlePath, "utf8"));
const allPanels = bundle.panels || [];
const missing = [];
let generated = 0;

for (const p of allPanels) {
  const filePath = path.join(panelsDir, p.fileName);
  if (fs.existsSync(filePath)) {
    generated++;
  } else {
    missing.push({
      id: p.id,
      fileName: p.fileName,
      pageNumber: p.pageNumber,
      aspectRatio: p.aspectRatio,
      charactersToUse: p.charactersToUse || [],
      locationId: p.locationId || null,
      prompt: p.prompt,
    });
  }
}

const reportPath = path.join(outDir, "missing-panels.json");
fs.writeFileSync(
  reportPath,
  JSON.stringify(
    {
      volume: `${bookSlug}/${volumeSlug}`,
      total: allPanels.length,
      generated,
      missingCount: missing.length,
      missing,
    },
    null,
    2,
  ) + "\n",
  "utf8",
);

console.log(`Panels ready (${bookSlug}/${volumeSlug}): ${generated}/${allPanels.length} (${missing.length} missing)`);
if (missing.length > 0) {
  for (const item of missing.slice(0, 12)) {
    const chars = item.charactersToUse.length ? ` [${item.charactersToUse.join(", ")}]` : "";
    console.log(`  - ${item.fileName} (p.${item.pageNumber}, ${item.aspectRatio})${chars}: ${item.prompt.slice(0, 120)}...`);
  }
  if (missing.length > 12) {
    console.log(`  ... and ${missing.length - 12} more in ${reportPath}`);
  }
} else {
  console.log("All panels generated!");
}
