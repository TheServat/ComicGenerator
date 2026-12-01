import fs from "node:fs";
import path from "node:path";

const LAYOUT_SPECS = {
  splash_cover: ["3:4"],
  bleed_merge: ["16:9", "16:9"],
  cinematic_inset: ["3:4", "1:1", "16:9"],
  diagonal_action: ["16:9", "16:9", "16:9"],
  asymmetric_story: ["9:16", "4:3", "4:3"],
  grid_quad: ["3:4", "3:4", "3:4", "3:4"],
  manga_five: ["16:9", "1:1", "1:1", "3:4", "3:4"],
};

const NEGATIVE_LEAK_RE = /\b(blood|gore|gory|corpse|severed|decapitat\w*|nude|nudity)\b/i;
const BORDER_TEXT_LEAK_RE = /\b(border|no text)\b/i;
const ZWNJ_SPACE_RE = /(?:^|\s)(می|نمی)\s+[آ-ی]{2,}|[آ-ی]{2,}\s+ها(?:ی|یی)?(?=\s|[.،!؟]|$)/u;
const SEASON_RE = /\b(spring|summer|autumn|fall|winter|subterranean|volcanic|dawn|snow)\b/i;
const CLOTHING_RE = /\b(robes?|armor|cape|cloak|tunic|crown|pelts?|apron|scale-mail|sash|garments?)\b/i;
const POSITION_RE = /\b(foreground|midground|background|left|right|center|flanked|semicircle)\b/i;
const FACING_RE = /\b(facing|profile|gaze|three-quarter|looking|viewed from)\b/i;

function verifyVolume(bookSlug, volumeSlug) {
  const outDir = path.resolve("books", bookSlug, "volumes", volumeSlug, "output");
  const planPath = path.join(outDir, "master-plan.json");
  const bundlePath = path.join(outDir, "flow-bundle.json");
  const volJsonPath = path.resolve("books", bookSlug, "volumes", volumeSlug, "volume.json");

  const volMeta = JSON.parse(fs.readFileSync(volJsonPath, "utf8"));
  const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
  const bundle = JSON.parse(fs.readFileSync(bundlePath, "utf8"));
  const htmlExists = fs.existsSync(path.join(outDir, volMeta.outputHtmlName));

  const issues = [];
  const validChars = new Set(plan.characterBible.map((c) => c.name));
  const poems = new Set();
  const prompts = new Set();
  const nars = new Set();
  const bubs = new Set();

  let totalPanels = 0;
  let totalNar = 0;
  let totalBub = 0;
  let consecutiveSameLayout = 0;
  let zwnjIssues = 0;
  let seasonHits = 0;
  let clothingHits = 0;
  let positionHits = 0;
  let facingHits = 0;

  if (plan.pages.length < 52) {
    issues.push(`Expected at least 52 pages (50 story + cover + back-cover), got ${plan.pages.length}`);
  }

  const lastPageNum = plan.pages.length;
  const chronoRules = Array.isArray(volMeta.chronologyRules) ? volMeta.chronologyRules : [];
  const bundleByFile = new Map((bundle.panels || []).map((bp) => [bp.fileName, bp]));

  for (let i = 0; i < plan.pages.length; i++) {
    const pg = plan.pages[i];
    const expectedNum = i + 1;
    if (pg.pageNumber !== expectedNum) {
      issues.push(`Page index ${i} has pageNumber ${pg.pageNumber} (expected ${expectedNum})`);
    }
    if ((expectedNum === 1 || expectedNum === lastPageNum) && pg.layoutType !== "splash_cover") {
      issues.push(`Page ${expectedNum} must be splash_cover, got ${pg.layoutType}`);
    }
    if (i > 0 && pg.layoutType === plan.pages[i - 1].layoutType && pg.layoutType !== "splash_cover") {
      consecutiveSameLayout++;
    }

    const poemKey = `${pg.shahnamehPoem?.hemistich1 || ""}|${pg.shahnamehPoem?.hemistich2 || ""}`;
    if (!pg.shahnamehPoem?.hemistich1 || !pg.shahnamehPoem?.hemistich2) {
      issues.push(`Page ${expectedNum} missing couplet`);
    }
    poems.add(poemKey);

    const spec = LAYOUT_SPECS[pg.layoutType];
    if (!spec || pg.panels.length !== spec.length) {
      issues.push(`Page ${expectedNum} (${pg.layoutType}) panel count mismatch: ${pg.panels.length}`);
    }

    pg.panels.forEach((pan, pIdx) => {
      totalPanels++;
      const expectedFile = `p${String(expectedNum).padStart(2, "0")}_${pIdx + 1}.png`;
      if (pan.fileName !== expectedFile) {
        issues.push(`Page ${expectedNum} panel ${pIdx + 1} fileName ${pan.fileName} != ${expectedFile}`);
      }
      if (spec && pan.aspectRatio !== spec[pIdx]) {
        issues.push(`Page ${expectedNum} panel ${pIdx + 1} ratio ${pan.aspectRatio} != ${spec[pIdx]}`);
      }
      if ((expectedNum === 1 || expectedNum === lastPageNum) && (pan.narrationBox || pan.speechBubbles?.length || pan.sfx)) {
        issues.push(`Cover/Back-cover Page ${expectedNum} must have empty narration/bubbles/sfx`);
      }

      if (expectedNum > 3 && expectedNum < lastPageNum && chronoRules.length > 0) {
        const bpPrompt = bundleByFile.get(pan.fileName)?.prompt || "";
        const combinedPrompt = `${pan.imagePrompt} ${pan.continuityNote || ""} ${bpPrompt}`;
        for (const rule of chronoRules) {
          if (expectedNum >= rule.beforePage) continue;
          const excludeRe = rule.excludePattern ? new RegExp(rule.excludePattern, "i") : null;
          const sanitized = excludeRe ? combinedPrompt.replace(excludeRe, "") : combinedPrompt;
          const m = sanitized.match(new RegExp(rule.pattern, "i"));
          if (m) {
            issues.push(`Chronology violation Pg ${expectedNum} (${pan.fileName}): "${m[0]}" — ${rule.reason}`);
          }
        }
      }

      prompts.add(pan.imagePrompt);
      if (SEASON_RE.test(pan.imagePrompt)) seasonHits++;
      if (CLOTHING_RE.test(pan.imagePrompt)) clothingHits++;
      if (POSITION_RE.test(pan.imagePrompt)) positionHits++;
      if (FACING_RE.test(pan.imagePrompt)) facingHits++;
      if (NEGATIVE_LEAK_RE.test(pan.imagePrompt)) {
        issues.push(`Negative-word leakage in ${pan.fileName}`);
      }
      if (BORDER_TEXT_LEAK_RE.test(pan.imagePrompt)) {
        issues.push(`Border/no-text risk phrase in ${pan.fileName}`);
      }
      if (/\b(Visual beat \d|Scene focus:)/i.test(pan.imagePrompt)) {
        issues.push(`Generic template/fallback prompt in ${pan.fileName}`);
      }

      if (pan.narrationBox) {
        totalNar++;
        nars.add(pan.narrationBox);
        if (ZWNJ_SPACE_RE.test(pan.narrationBox)) zwnjIssues++;
      }
      for (const b of pan.speechBubbles || []) {
        totalBub++;
        bubs.add(b.text);
        if (ZWNJ_SPACE_RE.test(b.text)) zwnjIssues++;
      }
      for (const ch of pan.charactersToTag || []) {
        if (!validChars.has(ch)) {
          issues.push(`Unknown character "${ch}" in ${pan.fileName}`);
        }
      }
    });
  }

  let adjacentDupCam = 0;
  let prevCam = null;
  for (const bp of bundle.panels || []) {
    if (prevCam && bp.cameraAngle === prevCam) adjacentDupCam++;
    prevCam = bp.cameraAngle;
    if (NEGATIVE_LEAK_RE.test(bp.prompt || "")) {
      issues.push(`Negative-word leakage in bundle panel ${bp.id}`);
    }
    if (bp.layoutType === "splash_cover" && (!bp.isStarred || !bp.isVariantPicker || !bp.variantCount)) {
      issues.push(`Missing A/B variant picker flags on cover panel ${bp.id}`);
    }
  }

  const fragCounts = new Map();
  for (const txt of [...nars, ...bubs]) {
    for (const part of txt.split(/[.!؟…]+/).map((s) => s.trim()).filter((s) => s.length > 20)) {
      fragCounts.set(part, (fragCounts.get(part) || 0) + 1);
    }
  }
  const repeatedClauses = [...fragCounts.entries()].filter(([, cnt]) => cnt > 1).map(([s]) => s);
  if (repeatedClauses.length > 0) {
    issues.push(`Repeated Persian sentence clauses (${repeatedClauses.length}): ${repeatedClauses[0]}`);
  }

  if (poems.size !== plan.pages.length) issues.push(`Duplicate poems: ${poems.size}/${plan.pages.length}`);
  if (prompts.size !== totalPanels) issues.push(`Duplicate prompts: ${prompts.size}/${totalPanels}`);
  if (nars.size !== totalNar) issues.push(`Duplicate narrations: ${nars.size}/${totalNar}`);
  if (bubs.size !== totalBub) issues.push(`Duplicate bubbles: ${bubs.size}/${totalBub}`);
  if (consecutiveSameLayout > 0) issues.push(`Consecutive identical layouts: ${consecutiveSameLayout}`);
  if (adjacentDupCam > 0) issues.push(`Adjacent duplicate camera angles: ${adjacentDupCam}`);
  if (!bundle.creditAccount || typeof bundle.creditAccount.userCredits !== "number") {
    issues.push("Missing creditAccount in flow-bundle.json");
  }
  if (!bundle.globalStyle?.sourceName) {
    issues.push("Missing globalStyle.sourceName in flow-bundle.json");
  }
  if (!bundle.characters?.every((c) => c.portraitPrompt && c.fullBodyPrompt)) {
    issues.push("Missing portraitPrompt/fullBodyPrompt in flow-bundle.json");
  }
  if (!bundle.locations?.length) issues.push("Missing locations[] in flow-bundle.json");
  if ((bundle.trailer?.clips?.length || 0) < 2) issues.push("Trailer must have at least 2 linked clips");
  if (!htmlExists) issues.push(`Missing built HTML: ${volMeta.outputHtmlName}`);

  const summary = {
    volume: `${bookSlug}/${volumeSlug}`,
    pages: plan.pages.length,
    panels: `${prompts.size}/${totalPanels}`,
    poems: `${poems.size}/${plan.pages.length}`,
    narrations: `${nars.size}/${totalNar}`,
    bubbles: `${bubs.size}/${totalBub}`,
    glossary: Array.isArray(plan.glossary) ? plan.glossary.length : 0,
    zwnjIssues,
    stagingPct: {
      season: totalPanels > 0 ? Math.round((seasonHits / totalPanels) * 100) : 0,
      clothing: totalPanels > 0 ? Math.round((clothingHits / totalPanels) * 100) : 0,
      position: totalPanels > 0 ? Math.round((positionHits / totalPanels) * 100) : 0,
      facing: totalPanels > 0 ? Math.round((facingHits / totalPanels) * 100) : 0,
    },
    chars2Part: `${bundle.characters.length}/${bundle.characters.length}`,
    locations: bundle.locations.length,
    trailerClips: bundle.trailer?.clips?.length || 0,
    passed: issues.length === 0,
  };

  console.log(JSON.stringify(summary));
  if (issues.length > 0) {
    console.error("ISSUES:", issues);
    process.exitCode = 1;
  }
}

const [, , book = "shahnameh", ...volumes] = process.argv;
const targets = volumes.length > 0 ? volumes : ["vol-1"];
for (const v of targets) {
  verifyVolume(book, v);
}
