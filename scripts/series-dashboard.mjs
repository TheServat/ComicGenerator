#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const bookSlug = args.find((a) => !a.startsWith("-")) || "shahnameh";

const rootDir = process.cwd();
const volumesDir = path.join(rootDir, "books", bookSlug, "volumes");

if (!fs.existsSync(volumesDir)) {
  console.error(`Book "${bookSlug}" volumes directory not found: ${volumesDir}`);
  process.exit(1);
}

const dirs = fs
  .readdirSync(volumesDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const rows = [];
let sumPages = 0;
let sumExpectedPanels = 0;
let sumGeneratedPanels = 0;

for (const volSlug of dirs) {
  const volRoot = path.join(volumesDir, volSlug);
  const volJsonPath = path.join(volRoot, "volume.json");
  const planPath = path.join(volRoot, "output", "master-plan.json");
  const bundlePath = path.join(volRoot, "output", "flow-bundle.json");
  const panelsDir = path.join(volRoot, "output", "panels");
  const promptsDir = path.join(volRoot, "prompts");

  const meta = fs.existsSync(volJsonPath)
    ? JSON.parse(fs.readFileSync(volJsonPath, "utf-8"))
    : {};
  const htmlName = meta.outputHtmlName || `${volSlug}.html`;
  const htmlPath = path.join(volRoot, "output", htmlName);

  let totalPages = 0;
  let expectedPanels = 0;
  let glossaryEntries = 0;
  if (fs.existsSync(planPath)) {
    const plan = JSON.parse(fs.readFileSync(planPath, "utf-8"));
    totalPages = Array.isArray(plan.pages) ? plan.pages.length : 0;
    glossaryEntries = Array.isArray(plan.glossary) ? plan.glossary.length : 0;
    for (const pg of plan.pages || []) {
      expectedPanels += Array.isArray(pg.panels) ? pg.panels.length : 0;
    }
  }

  const promptFiles = fs.existsSync(promptsDir)
    ? fs.readdirSync(promptsDir).filter((f) => f.endsWith(".md")).length
    : 0;

  const existingPanels = fs.existsSync(panelsDir)
    ? fs.readdirSync(panelsDir).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f)).length
    : 0;

  const cappedGenerated = Math.min(existingPanels, expectedPanels || existingPanels);
  const completionPct = expectedPanels > 0 ? Math.round((cappedGenerated / expectedPanels) * 100) : 0;

  sumPages += totalPages;
  sumExpectedPanels += expectedPanels;
  sumGeneratedPanels += cappedGenerated;

  rows.push({
    slug: volSlug,
    issueBadge: meta.issueBadge || volSlug,
    volumeTitle: meta.volumeTitle || volSlug,
    promptFiles,
    totalPages,
    glossaryEntries,
    expectedPanels,
    generatedPanels: cappedGenerated,
    completionPct,
    hasPlan: fs.existsSync(planPath),
    hasBundle: fs.existsSync(bundlePath),
    hasHtml: fs.existsSync(htmlPath),
  });
}

if (asJson) {
  console.log(
    JSON.stringify(
      {
        bookSlug,
        totalVolumes: rows.length,
        totals: {
          pages: sumPages,
          expectedPanels: sumExpectedPanels,
          generatedPanels: sumGeneratedPanels,
          completionPct:
            sumExpectedPanels > 0 ? Math.round((sumGeneratedPanels / sumExpectedPanels) * 100) : 0,
        },
        volumes: rows,
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

console.log(`\n=== Comic Studio Series Dashboard: "${bookSlug}" (${rows.length} volume(s)) ===\n`);
const pad = (v, n) => String(v).padEnd(n, " ");
console.log(
  `${pad("Volume", 10)} | ${pad("Pages", 6)} | ${pad("Panels", 13)} | ${pad("Glossary", 8)} | ${pad("Artifacts", 13)} | Title`,
);
console.log("-".repeat(92));

for (const r of rows) {
  const panelCell = `${r.generatedPanels}/${r.expectedPanels} (${r.completionPct}%)`;
  const artFlags = [
    r.hasPlan ? "plan" : "-",
    r.hasBundle ? "flow" : "-",
    r.hasHtml ? "html" : "-",
  ].join("/");
  console.log(
    `${pad(r.slug, 10)} | ${pad(r.totalPages, 6)} | ${pad(panelCell, 13)} | ${pad(r.glossaryEntries, 8)} | ${pad(artFlags, 13)} | ${r.volumeTitle}`,
  );
}

const totalPct =
  sumExpectedPanels > 0 ? Math.round((sumGeneratedPanels / sumExpectedPanels) * 100) : 0;
console.log("-".repeat(92));
console.log(
  `TOTAL: ${rows.length} volume(s) | ${sumPages} pages | ${sumGeneratedPanels}/${sumExpectedPanels} panels (${totalPct}%)\n`,
);
