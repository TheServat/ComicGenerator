#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [, , bookSlug = "shahnameh", volumeSlug = "vol-1", pdfArg] = process.argv;
const outDir = path.resolve("books", bookSlug, "volumes", volumeSlug, "output");

if (!fs.existsSync(outDir)) {
  console.error(`Output directory not found: ${outDir}`);
  process.exit(1);
}

let inputPdf = pdfArg ? path.resolve(pdfArg) : null;
if (!inputPdf) {
  const candidates = fs
    .readdirSync(outDir)
    .filter((f) => f.endsWith(".pdf") && !f.endsWith("-cmyk.pdf"))
    .sort((a, b) => (a.includes("-bleed") ? -1 : b.includes("-bleed") ? 1 : a.localeCompare(b)));
  if (candidates.length > 0) inputPdf = path.join(outDir, candidates[0]);
}

if (!inputPdf || !fs.existsSync(inputPdf)) {
  console.error(`No source PDF found in ${outDir}. Export PDF first (npm run pdf).`);
  process.exit(1);
}

const gsBinary = ["gswin64c", "gswin32c", "gs"].find((bin) => {
  try {
    execFileSync(bin, ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
});

if (!gsBinary) {
  console.error(
    "Ghostscript (gswin64c / gs) is not installed on PATH. Install Ghostscript to convert RGB PDFs to press-ready DeviceCMYK.",
  );
  process.exit(1);
}

const base = path.basename(inputPdf, ".pdf");
const outPdf = path.join(path.dirname(inputPdf), `${base}-cmyk.pdf`);

execFileSync(
  gsBinary,
  [
    "-dSAFER",
    "-dBATCH",
    "-dNOPAUSE",
    "-sDEVICE=pdfwrite",
    "-sProcessColorModel=DeviceCMYK",
    "-sColorConversionStrategy=CMYK",
    "-sColorConversionStrategyForImages=CMYK",
    "-dPDFSETTINGS=/prepress",
    "-dOverrideICC=true",
    `-sOutputFile=${outPdf}`,
    inputPdf,
  ],
  { stdio: "inherit" },
);

console.log(`Converted CMYK Press PDF: ${outPdf}`);
