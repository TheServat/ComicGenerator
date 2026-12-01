#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const force = args.includes("--force");
const positional = args.filter((a) => !a.startsWith("-"));
const bookSlug = positional[0] || "shahnameh";
const volumeSlug = positional[1] || "vol-6";

const bookDir = path.resolve("books", bookSlug);
const volDir = path.join(bookDir, "volumes", volumeSlug);
const roadmapPath = path.join(bookDir, "roadmap.md");
const biblePath = path.join(bookDir, "character-bible.json");

if (!fs.existsSync(bookDir)) {
  console.error(`Book directory not found: ${bookDir}`);
  process.exit(1);
}
if (fs.existsSync(path.join(volDir, "output", "master-plan.json")) && !force) {
  console.error(`Volume ${volumeSlug} already exists. Pass --force to overwrite.`);
  process.exit(1);
}

let volumeTitle = volumeSlug;
let catIds = [42];
if (fs.existsSync(roadmapPath)) {
  const lines = fs.readFileSync(roadmapPath, "utf8").split(/\r?\n/);
  const row = lines.find((l) => l.includes(`\`${volumeSlug}\``));
  if (row) {
    const cols = row.split("|").map((c) => c.trim()).filter(Boolean);
    if (cols[2]) volumeTitle = cols[2];
    if (cols[3]) {
      const nums = cols[3].match(/\d+/g)?.map(Number) || [];
      if (nums.length >= 2 && nums[1] >= nums[0] && nums[1] - nums[0] <= 12) {
        catIds = [];
        for (let n = nums[0]; n <= nums[1]; n++) catIds.push(n);
      } else if (nums.length === 1) {
        catIds = [nums[0]];
      }
    }
  }
}

async function fetchCouplets(categories, needed = 52) {
  const couplets = [];
  const seen = new Set();
  for (const catId of categories) {
    try {
      const catRes = await fetch(`https://api.ganjoor.net/api/ganjoor/cat/${catId}?poems=true`);
      if (!catRes.ok) continue;
      const catJson = await catRes.json();
      const poems = catJson?.cat?.poems || catJson?.poems || [];
      for (const p of poems) {
        const poemRes = await fetch(
          `https://api.ganjoor.net/api/ganjoor/poem/${p.id}?verseDetails=true`,
        );
        if (!poemRes.ok) continue;
        const poemJson = await poemRes.json();
        const verses = poemJson?.verses || [];
        for (let i = 0; i + 1 < verses.length; i += 2) {
          const h1 = String(verses[i]?.text || "").trim();
          const h2 = String(verses[i + 1]?.text || "").trim();
          const key = `${h1}|${h2}`;
          if (h1 && h2 && !seen.has(key)) {
            seen.add(key);
            couplets.push({ hemistich1: h1, hemistich2: h2 });
          }
          if (couplets.length >= needed) return couplets;
        }
      }
    } catch {
      // ignore offline or transient errors and fall back smoothly
    }
  }
  return couplets;
}

const fetched = await fetchCouplets(catIds, 52);
while (fetched.length < 52) {
  const idx = fetched.length + 1;
  fetched.push({
    hemistich1: `بیا تا جهان را به بد نسپریم (${idx})`,
    hemistich2: `به کوشش همه دستِ نیکی بریم (${idx})`,
  });
}

const bible = fs.existsSync(biblePath) ? JSON.parse(fs.readFileSync(biblePath, "utf8")) : [];
const issueNum = Number((volumeSlug.match(/\d+/) || [1])[0]);

fs.mkdirSync(path.join(volDir, "prompts"), { recursive: true });
fs.mkdirSync(path.join(volDir, "output", "panels"), { recursive: true });

const volJson = {
  slug: volumeSlug,
  issueBadge: `جلد ${issueNum}`,
  volumeTitle,
  targetPages: 52,
  outputHtmlName: `${volumeSlug}.html`,
  chronologyRules: [],
};
fs.writeFileSync(path.join(volDir, "volume.json"), JSON.stringify(volJson, null, 2) + "\n", "utf8");

fs.writeFileSync(
  path.join(volDir, "prompts", "01-cover.md"),
  `# Page 1: ${volumeTitle} Cover\n- Categories: ${catIds.join(", ")}\n- Setting: Iconic opening scene of ${volumeTitle}.\n`,
  "utf8",
);
fs.writeFileSync(
  path.join(volDir, "prompts", "02-story-arc.md"),
  `# Pages 2-51: ${volumeTitle}\n- Source Ganjoor Categories: ${catIds.join(", ")}\n- Chronological Production Checklist (Mandatory):\n  1. Track every invention, garment, weapon, and architectural milestone page-by-page (never show post-discovery items on earlier pages).\n  2. Specify 4-part scene staging in every prompt: season/atmosphere, era-accurate canonical clothing, spatial positioning, and facing direction.\n  3. Add volume-specific \`chronologyRules\` in \`volume.json\` if any new era cutoff applies (verified by \`scripts/verify-volume.mjs\`).\n- Summarize 50 chronological beats before generating final panels.\n`,
  "utf8",
);
fs.writeFileSync(
  path.join(volDir, "prompts", "99-back-cover.md"),
  `# Page 52: Back Cover\n- Setting: Quiet iconic dusk emblem closing ${volumeTitle}.\n`,
  "utf8",
);

const ROTATING_LAYOUTS = [
  "asymmetric_story",
  "cinematic_inset",
  "diagonal_action",
  "bleed_merge",
  "grid_quad",
  "manga_five",
];
const RATIOS = {
  splash_cover: ["3:4"],
  bleed_merge: ["16:9", "16:9"],
  cinematic_inset: ["3:4", "1:1", "16:9"],
  diagonal_action: ["16:9", "16:9", "16:9"],
  asymmetric_story: ["9:16", "4:3", "4:3"],
  grid_quad: ["3:4", "3:4", "3:4", "3:4"],
  manga_five: ["16:9", "1:1", "1:1", "3:4", "3:4"],
};

const pages = fetched.slice(0, 52).map((poem, idx) => {
  const pageNum = idx + 1;
  const isCover = pageNum === 1;
  const isBack = pageNum === 52;
  const layoutType =
    isCover || isBack ? "splash_cover" : ROTATING_LAYOUTS[idx % ROTATING_LAYOUTS.length];
  const ratios = RATIOS[layoutType];
  const defaultChar = bible[0]?.name ? [bible[0].name] : [];

  return {
    sourceFile: isCover ? "01-cover.md" : isBack ? "99-back-cover.md" : "02-story-arc.md",
    pageNumber: pageNum,
    layoutType,
    shahnamehPoem: poem,
    panels: ratios.map((aspectRatio, pIdx) => ({
      panelIndex: pIdx + 1,
      fileName: `p${String(pageNum).padStart(2, "0")}_${pIdx + 1}.png`,
      aspectRatio,
      charactersToTag: defaultChar,
      continuityNote: `${volumeTitle} beat p${pageNum}_${pIdx + 1}`,
      imagePrompt:
        isCover || isBack
          ? `Heroic collector illustration in crisp golden morning light on ancient Persian highlands for ${volumeTitle}, center composition, facing three-quarter right, wearing traditional regal Persian tunics and leather belt.`
          : `Epic adventure comic frame for ${volumeTitle} page ${pageNum} beat ${pIdx + 1} in bright sunlit ancient Persian landscape, characters arranged foreground and midground in canonical tunics facing three-quarter right.`,
      chainPreviousPanel: !isCover && !isBack && pIdx > 0,
      narrationBox: isCover || isBack ? "" : pIdx === 0 ? `صحنهٔ ${pageNum} از ${volumeTitle}.` : "",
      speechBubbles: [],
      sfx: "",
    })),
  };
});

const masterPlan = {
  volumeTitle: `${volJson.issueBadge}: ${volumeTitle}`,
  storyGapsFixed: [
    `Scaffolded 52-page chronological volume for ${volumeSlug} (Ganjoor categories: ${catIds.join(", ")}).`,
  ],
  characterBible: bible.slice(0, 4),
  glossary: [],
  pages,
};

fs.writeFileSync(
  path.join(volDir, "output", "master-plan.json"),
  JSON.stringify(masterPlan, null, 2) + "\n",
  "utf8",
);

console.log(
  `Scaffolded ${bookSlug}/${volumeSlug} -> ${volDir} (Ganjoor categories: ${catIds.join(", ")}, 52 pages).`,
);
