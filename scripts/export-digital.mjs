import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [, , bookSlug = "shahnameh", volumeSlug = "vol-1"] = process.argv;
const outDir = path.resolve("books", bookSlug, "volumes", volumeSlug, "output");
const planPath = path.join(outDir, "master-plan.json");
const bookPath = path.resolve("books", bookSlug, "book.json");
const panelsDir = path.join(outDir, "panels");

if (!fs.existsSync(planPath) || !fs.existsSync(bookPath)) {
  console.error(`Missing master-plan.json or book.json for ${bookSlug}/${volumeSlug}`);
  process.exit(1);
}

const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
const book = JSON.parse(fs.readFileSync(bookPath, "utf8"));
const esc = (s = "") => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

let availablePanels = 0;
const sections = [];

for (const pg of plan.pages) {
  const beatsHtml = pg.panels
    .map((pan) => {
      const exists = fs.existsSync(path.join(panelsDir, pan.fileName));
      if (exists) availablePanels++;
      const media = exists
        ? `<img src="./panels/${pan.fileName}" alt="${esc(pan.fileName)}" loading="lazy" />`
        : `<div class="ph">${esc(pan.fileName)} (${esc(pan.aspectRatio)})</div>`;
      const nar = pan.narrationBox ? `<p class="nar">${esc(pan.narrationBox)}</p>` : "";
      const bubs = (pan.speechBubbles || [])
        .map((b) => `<div class="bub"><b>${esc(b.speaker)}:</b> ${esc(b.text)}</div>`)
        .join("");
      const sfx = pan.sfx ? `<span class="sfx">${esc(pan.sfx)}</span>` : "";
      return `<article class="beat">${media}${nar}${bubs}${sfx}</article>`;
    })
    .join("\n");
  const poem = pg.shahnamehPoem
    ? `<footer class="poem">${esc(pg.shahnamehPoem.hemistich1)} ❖ ${esc(pg.shahnamehPoem.hemistich2)}</footer>`
    : "";
  sections.push(`<section class="pg" id="p${pg.pageNumber}">${beatsHtml}${poem}</section>`);
}

const webtoonHtml = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(book.seriesTitle)} — ${esc(plan.volumeTitle)} (Webtoon)</title>
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Lalezar&family=Vazirmatn:wght@500;700;900&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:#090b10;color:#f8fafc;font-family:'Vazirmatn',sans-serif;display:flex;flex-direction:column;align-items:center}
  header{width:100%;max-width:680px;padding:22px 16px;text-align:center;border-bottom:1px solid rgba(255,255,255,.1)}
  header h1{font-family:'Lalezar',cursive;font-size:38px;color:#f5c542}
  header p{color:#cbd5e1;font-size:14px;margin-top:4px}
  main{width:100%;max-width:680px;display:flex;flex-direction:column;gap:28px;padding:16px 0 48px}
  .pg{display:flex;flex-direction:column;gap:14px}
  .beat{display:flex;flex-direction:column;gap:8px;background:#11141e}
  .beat img{width:100%;height:auto;display:block}
  .ph{min-height:220px;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-family:monospace;border:1px dashed #334155;margin:0 12px;border-radius:8px}
  .nar{margin:0 14px;padding:10px 14px;background:#fefce8;color:#18181b;border-right:4px solid #d97706;border-radius:6px;font-size:14px;line-height:1.8;font-weight:700}
  .bub{margin:0 14px;padding:10px 14px;background:#1e293b;color:#f8fafc;border:1px solid rgba(255,255,255,.14);border-radius:12px;font-size:13.5px;line-height:1.75}
  .bub b{color:#fbbf24;margin-left:4px}
  .sfx{align-self:flex-start;margin:0 16px;font-family:'Lalezar',cursive;font-size:28px;color:#fb923c}
  .poem{margin:4px 14px 0;padding:8px 14px;text-align:center;background:#0f172a;border:1px solid rgba(217,179,82,.45);border-radius:999px;color:#fde68a;font-family:'Amiri',serif;font-size:16px}
</style>
</head>
<body>
  <header><h1>${esc(book.seriesTitle)}</h1><p>${esc(plan.volumeTitle)} — نسخه وب‌تون عمودی</p></header>
  <main>${sections.join("\n")}</main>
</body>
</html>`;

const webtoonPath = path.join(outDir, "webtoon.html");
fs.writeFileSync(webtoonPath, webtoonHtml, "utf8");

// Build 10-slide Instagram / Social Carousel plan
const pickSlide = (idx, role) => {
  const pg = plan.pages[Math.min(plan.pages.length - 1, idx)];
  const pan = pg?.panels?.[0];
  return {
    slide: role.slide,
    role: role.title,
    pageNumber: pg.pageNumber,
    panelFile: pan?.fileName,
    headlineFa: role.headline,
    captionFa: pan?.narrationBox || pan?.speechBubbles?.[0]?.text || plan.volumeTitle,
    poemFa: `${pg.shahnamehPoem.hemistich1} ❖ ${pg.shahnamehPoem.hemistich2}`,
    visualPrompt: pan?.imagePrompt,
  };
};

const total = plan.pages.length;
const socialSlides = [
  pickSlide(0, { slide: 1, title: "Cover Hook", headline: `${book.seriesTitle}: ${plan.volumeTitle}` }),
  pickSlide(1, { slide: 2, title: "Meet the Heroes", headline: "قهرمانان این حماسه را بشناسید" }),
  pickSlide(2, { slide: 3, title: "The Shadow Awakens", headline: "تاریکی و دشمنان البرز" }),
  pickSlide(Math.floor(total * 0.16), { slide: 4, title: "Golden Age", headline: "سپیده‌دمِ داد و دوستی" }),
  pickSlide(Math.floor(total * 0.34), { slide: 5, title: "Conflict Rising", headline: "توطئه در دلِ سایه‌ها" }),
  pickSlide(Math.floor(total * 0.5), { slide: 6, title: "Turning Point", headline: "ندای سروش و عزمِ نبرد" }),
  pickSlide(Math.floor(total * 0.68), { slide: 7, title: "Epic Clash", headline: "نبردِ سرنوشت در البرز" }),
  pickSlide(Math.floor(total * 0.8), { slide: 8, title: "Birth of Fire", headline: "جرقهٔ پیدایشِ آتش و جشن سده" }),
  pickSlide(Math.floor(total * 0.92), { slide: 9, title: "Legacy", headline: "انتقالِ تاج و خرد به نسلِ آینده" }),
  pickSlide(total - 1, { slide: 10, title: "Collector's CTA", headline: "نسخه کامل این جلد هم‌اکنون آماده است" }),
];

const socialPath = path.join(outDir, "social-slides.json");
fs.writeFileSync(socialPath, JSON.stringify({ volume: `${bookSlug}/${volumeSlug}`, slides: socialSlides }, null, 2) + "\n", "utf8");

let cbzNote = "no panels generated yet (skipped .cbz)";
if (availablePanels > 0 && fs.existsSync(panelsDir)) {
  const pngs = fs.readdirSync(panelsDir).filter((f) => /\.(png|jpg|webp)$/i.test(f)).sort();
  if (pngs.length > 0) {
    const cbzPath = path.join(outDir, `${volumeSlug}.cbz`);
    const zipTmp = path.join(outDir, `${volumeSlug}.zip`);
    try {
      if (process.platform === "win32") {
        execFileSync(
          "powershell.exe",
          ["-NoProfile", "-Command", `Compress-Archive -Path '${path.join(panelsDir, "*.*")}' -DestinationPath '${zipTmp}' -Force; Move-Item -Force '${zipTmp}' '${cbzPath}'`],
          { stdio: "ignore" },
        );
      } else {
        execFileSync("zip", ["-j", "-q", cbzPath, ...pngs.map((f) => path.join(panelsDir, f))]);
      }
      cbzNote = `created ${cbzPath} (${pngs.length} images)`;
    } catch {
      cbzNote = "cbz archive helper unavailable";
    }
  }
}

console.log(`Digital export ready: webtoon=${webtoonPath}, social=${socialPath}, panelsFound=${availablePanels}, cbz=${cbzNote}`);
