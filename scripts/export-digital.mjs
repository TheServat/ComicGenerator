#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const positional = args.filter((a) => !a.startsWith("-"));
const rawMode = args.includes("--raw");
const bookSlug = positional[0] || "shahnameh";
const volumeSlug = positional[1] || "vol-1";

const outDir = path.resolve("books", bookSlug, "volumes", volumeSlug, "output");
const volJsonPath = path.resolve("books", bookSlug, "volumes", volumeSlug, "volume.json");
const planPath = path.join(outDir, "master-plan.json");
const bookPath = path.resolve("books", bookSlug, "book.json");
const panelsDir = path.join(outDir, "panels");

if (!fs.existsSync(planPath) || !fs.existsSync(bookPath)) {
  console.error(`Missing master-plan.json or book.json for ${bookSlug}/${volumeSlug}`);
  process.exit(1);
}

const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
const book = JSON.parse(fs.readFileSync(bookPath, "utf8"));
const volMeta = fs.existsSync(volJsonPath) ? JSON.parse(fs.readFileSync(volJsonPath, "utf8")) : {};
const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function buildOfflineFontCss() {
  const fontsDir = path.resolve("assets", "fonts");
  const defs = [
    { file: "vazirmatn.woff2", family: "Vazirmatn", weight: "500 900" },
    { file: "lalezar.woff2", family: "Lalezar", weight: "400" },
    { file: "amiri.woff2", family: "Amiri", weight: "700" },
  ];
  const rules = [];
  for (const d of defs) {
    const p = path.join(fontsDir, d.file);
    if (!fs.existsSync(p)) continue;
    const b64 = fs.readFileSync(p).toString("base64");
    rules.push(
      `@font-face{font-family:'${d.family}';font-style:normal;font-weight:${d.weight};src:url('data:font/woff2;base64,${b64}') format('woff2')}`,
    );
  }
  return rules.length === defs.length
    ? `<style>${rules.join("\n")}</style>`
    : '<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Lalezar&family=Vazirmatn:wght@500;700;900&display=swap" rel="stylesheet">';
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Pure-Node uncompressed STORE ZIP builder (required for EPUB3 `mimetype` header).
 */
function writeStoreZip(entries, outPath) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, "/"), "utf8");
    const dataBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, "utf8");
    const crc = crc32(dataBuf);

    const localHdr = Buffer.alloc(30);
    localHdr.writeUInt32LE(0x04034b50, 0);
    localHdr.writeUInt16LE(20, 4);
    localHdr.writeUInt16LE(0x0800, 6);
    localHdr.writeUInt16LE(0, 8);
    localHdr.writeUInt16LE(0, 10);
    localHdr.writeUInt16LE(0, 12);
    localHdr.writeUInt32LE(crc, 14);
    localHdr.writeUInt32LE(dataBuf.length, 18);
    localHdr.writeUInt32LE(dataBuf.length, 22);
    localHdr.writeUInt16LE(nameBuf.length, 26);
    localHdr.writeUInt16LE(0, 28);

    localParts.push(localHdr, nameBuf, dataBuf);

    const centralHdr = Buffer.alloc(46);
    centralHdr.writeUInt32LE(0x02014b50, 0);
    centralHdr.writeUInt16LE(20, 4);
    centralHdr.writeUInt16LE(20, 6);
    centralHdr.writeUInt16LE(0x0800, 8);
    centralHdr.writeUInt16LE(0, 10);
    centralHdr.writeUInt16LE(0, 12);
    centralHdr.writeUInt16LE(0, 14);
    centralHdr.writeUInt32LE(crc, 16);
    centralHdr.writeUInt32LE(dataBuf.length, 20);
    centralHdr.writeUInt32LE(dataBuf.length, 24);
    centralHdr.writeUInt16LE(nameBuf.length, 28);
    centralHdr.writeUInt16LE(0, 30);
    centralHdr.writeUInt16LE(0, 32);
    centralHdr.writeUInt16LE(0, 34);
    centralHdr.writeUInt16LE(0, 36);
    centralHdr.writeUInt32LE(0, 38);
    centralHdr.writeUInt32LE(offset, 42);

    centralParts.push(centralHdr, nameBuf);
    offset += 30 + nameBuf.length + dataBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  fs.writeFileSync(outPath, Buffer.concat([...localParts, centralBuf, eocd]));
}

const fontStyles = buildOfflineFontCss();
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
${fontStyles}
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
  pickSlide(2, { slide: 3, title: "Conflict Awakens", headline: "آغازِ کشمکشِ نور و سایه" }),
  pickSlide(Math.floor(total * 0.16), { slide: 4, title: "Golden Age", headline: "سپیده‌دمِ داد و دوستی" }),
  pickSlide(Math.floor(total * 0.34), { slide: 5, title: "Conflict Rising", headline: "چالش و تصمیمِ سرنوشت‌ساز" }),
  pickSlide(Math.floor(total * 0.5), { slide: 6, title: "Turning Point", headline: "نقطهٔ عطفِ داستان" }),
  pickSlide(Math.floor(total * 0.68), { slide: 7, title: "Epic Clash", headline: "رویاروییِ بزرگ و قهرمانانه" }),
  pickSlide(Math.floor(total * 0.8), { slide: 8, title: "Climax", headline: "اوجِ حماسه و پیروزیِ خرد" }),
  pickSlide(Math.floor(total * 0.92), { slide: 9, title: "Legacy", headline: "میراثی برای نسلِ آینده" }),
  pickSlide(total - 1, { slide: 10, title: "Collector's CTA", headline: "نسخهٔ کامل این جلد آمادهٔ مطالعه است" }),
];

const socialPath = path.join(outDir, "social-slides.json");
fs.writeFileSync(socialPath, JSON.stringify({ volume: `${bookSlug}/${volumeSlug}`, slides: socialSlides }, null, 2) + "\n", "utf8");

function buildEpubEntries(pageImages) {
  const w = 1191;
  const h = 1684;
  const entries = [
    { name: "mimetype", data: "application/epub+zip" },
    {
      name: "META-INF/container.xml",
      data: `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/xhtml+xml" />
  </rootfiles>
</container>`.replace('media-type="application/xhtml+xml"', 'media-type="application/oebps-package+xml"'),
    },
  ];

  const manifestItems = [
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav" />`,
  ];
  const spineItems = [];
  const navLis = [];

  pageImages.forEach((p, idx) => {
    const num = String(idx + 1).padStart(3, "0");
    const imgHref = `images/page_${num}.png`;
    const xhtmlHref = `page_${num}.xhtml`;
    manifestItems.push(`<item id="img_${num}" href="${imgHref}" media-type="image/png" />`);
    manifestItems.push(`<item id="page_${num}" href="${xhtmlHref}" media-type="application/xhtml+xml" />`);
    spineItems.push(`<itemref idref="page_${num}" />`);
    navLis.push(`<li><a href="${xhtmlHref}">صفحه ${idx + 1}</a></li>`);

    entries.push({ name: `OEBPS/${imgHref}`, data: p.buf });
    entries.push({
      name: `OEBPS/${xhtmlHref}`,
      data: `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=${w}, height=${h}" />
  <title>${esc(book.seriesTitle)} - ${idx + 1}</title>
  <style>html,body{margin:0;padding:0;width:${w}px;height:${h}px;background:#07080d;overflow:hidden}img{width:100%;height:100%;display:block;object-fit:contain}</style>
</head>
<body><img src="${imgHref}" alt="Page ${idx + 1}" /></body>
</html>`,
    });
  });

  entries.push({
    name: "OEBPS/nav.xhtml",
    data: `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="fa" dir="rtl">
<head><meta charset="utf-8"/><title>${esc(plan.volumeTitle)}</title></head>
<body><nav epub:type="toc"><h1>${esc(plan.volumeTitle)}</h1><ol>${navLis.join("")}</ol></nav></body>
</html>`,
  });

  const bookUuid = `urn:uuid:comic-${bookSlug}-${volumeSlug}`;
  entries.push({
    name: "OEBPS/content.opf",
    data: `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" prefix="rendition: http://www.idpf.org/vocab/rendition/#">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">${bookUuid}</dc:identifier>
    <dc:title>${esc(book.seriesTitle)} — ${esc(plan.volumeTitle)}</dc:title>
    <dc:creator>${esc(book.author || book.publisherBadge || "Comic Studio")}</dc:creator>
    <dc:language>fa</dc:language>
    <meta property="rendition:layout">pre-paginated</meta>
    <meta property="rendition:orientation">portrait</meta>
    <meta property="rendition:spread">auto</meta>
  </metadata>
  <manifest>${manifestItems.join("\n    ")}</manifest>
  <spine page-progression-direction="rtl">${spineItems.join("\n    ")}</spine>
</package>`,
  });

  return entries;
}

const BROWSER_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];
const browserExe = BROWSER_CANDIDATES.find((p) => fs.existsSync(p));
const htmlBookPath = path.join(outDir, volMeta.outputHtmlName || `${volumeSlug}.html`);

let cbzNote = "skipped";
let epubNote = "skipped";
let socialSlidesNote = "json only";

if (!rawMode && browserExe && fs.existsSync(htmlBookPath)) {
  const puppeteer = await import("puppeteer-core");
  const browser = await puppeteer.default.launch({
    executablePath: browserExe,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 900, height: 1200, deviceScaleFactor: 1.5 });
    await page.goto(pathToFileURL(htmlBookPath).href, { waitUntil: "networkidle0", timeout: 60000 });
    await page.evaluate(`(async () => {
      document.body.classList.remove("editor-mode", "show-guides");
      document.querySelectorAll(".studio-bar, .reader-nav, .guided-nav, .inspector-rail, .toast, .floating-text-bar, .floating-panel-bar, .panel-add-bar, .tail-handle").forEach(el => el.style.display = "none");
      document.querySelectorAll(".comic-page").forEach(el => { el.style.display = el.classList.contains("foreword-page") || el.classList.contains("colophon-page") || el.classList.contains("guide-page") || el.classList.contains("glossary-page") ? "flex" : "block"; });
      await document.fonts.ready;
    })()`);

    const pageCount = await page.evaluate(() => document.querySelectorAll(".comic-page").length);
    const renderedPages = [];
    for (let i = 0; i < pageCount; i++) {
      const el = (await page.$$(".comic-page"))[i];
      if (!el) continue;
      const buf = await el.screenshot({ type: "png" });
      renderedPages.push({ name: `page_${String(i + 1).padStart(3, "0")}.png`, data: buf, buf });
    }

    const cbzPath = path.join(outDir, `${volumeSlug}.cbz`);
    writeStoreZip(renderedPages.map((p) => ({ name: p.name, data: p.data })), cbzPath);
    cbzNote = `created ${cbzPath} (${renderedPages.length} rendered pages)`;

    const epubPath = path.join(outDir, `${volumeSlug}.epub`);
    writeStoreZip(buildEpubEntries(renderedPages), epubPath);
    epubNote = `created ${epubPath} (${renderedPages.length} RTL fixed-layout pages)`;

    // Render 10 Instagram/Telegram 1080x1350 carousel slides
    const socialDir = path.join(outDir, "social");
    fs.mkdirSync(socialDir, { recursive: true });
    await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 1 });
    for (const s of socialSlides) {
      const panelPath = s.panelFile ? path.join(panelsDir, s.panelFile) : "";
      const imgTag =
        panelPath && fs.existsSync(panelPath)
          ? `<img src="data:image/png;base64,${fs.readFileSync(panelPath).toString("base64")}" />`
          : `<div class="ph">${esc(s.panelFile || "")}</div>`;
      const slideHtml = `<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"/>${fontStyles}
      <style>*{box-sizing:border-box;margin:0;padding:0}body{width:1080px;height:1350px;background:radial-gradient(ellipse at top,#1b2238,#090b10 75%);color:#f8fafc;font-family:'Vazirmatn',sans-serif;padding:48px;display:flex;flex-direction:column;justify-content:space-between;border:6px solid #d4af37}.top{display:flex;justify-content:space-between;align-items:center}.badge{background:#991b1b;color:#fef3c7;border:2px solid #fbbf24;border-radius:999px;padding:8px 24px;font-weight:800;font-size:24px}.num{color:#fde68a;font-size:22px;font-weight:800}h1{font-family:'Lalezar',cursive;font-size:56px;color:#fbbf24;text-align:center;line-height:1.15;margin:14px 0}.art{flex:1;border-radius:20px;overflow:hidden;border:3px solid rgba(217,179,82,.6);background:#11141e;display:flex;align-items:center;justify-content:center}.art img{width:100%;height:100%;object-fit:cover}.cap{margin-top:20px;background:rgba(255,253,248,.96);color:#18181b;border-right:8px solid #d97706;border-radius:12px;padding:18px 24px;font-size:26px;font-weight:700;line-height:1.7}.poem{margin-top:16px;text-align:center;font-family:'Amiri',serif;font-size:28px;color:#fde68a;background:rgba(11,13,20,.88);border:2px solid rgba(217,179,82,.55);border-radius:999px;padding:10px 28px}</style></head>
      <body><div class="top"><span class="badge">${esc(book.seriesTitle)} • ${esc(volMeta.issueBadge || volumeSlug)}</span><span class="num">${s.slide} / 10</span></div><h1>${esc(s.headlineFa)}</h1><div class="art">${imgTag}</div><div class="cap">${esc(s.captionFa)}</div><div class="poem">${esc(s.poemFa)}</div></body></html>`;
      await page.setContent(slideHtml, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(socialDir, `slide_${String(s.slide).padStart(2, "0")}.png`) });
    }
    socialSlidesNote = `rendered 10 slides in ${socialDir}`;
  } finally {
    await browser.close();
  }
} else if (availablePanels > 0 && fs.existsSync(panelsDir)) {
  const pngs = fs.readdirSync(panelsDir).filter((f) => /\.(png|jpg|webp)$/i.test(f)).sort();
  if (pngs.length > 0) {
    const cbzPath = path.join(outDir, `${volumeSlug}.cbz`);
    writeStoreZip(
      pngs.map((f) => ({ name: f, data: fs.readFileSync(path.join(panelsDir, f)) })),
      cbzPath,
    );
    cbzNote = `created raw ${cbzPath} (${pngs.length} panel images)`;
  }
}

console.log(
  `Digital export ready: webtoon=${webtoonPath}, social=${socialPath} (${socialSlidesNote}), cbz=${cbzNote}, epub=${epubNote}`,
);
