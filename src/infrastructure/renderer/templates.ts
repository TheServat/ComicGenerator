import { buildEan13BarcodeSvg, normalizeIsbn13 } from "../../domain/comic/barcode";
import { BUBBLE_TYPES_META, buildBubbleShapeSvgPath } from "../../domain/comic/bubbleShapes";
import { detectSfxStyle } from "../../domain/comic/sfxStyles";
import { ComicPage, ComicPanel, GlossaryEntry, ProjectConfig } from "../../domain/comic/types";
import { ICONS } from "./icons";

function renderPanelHtml(
  pageNumber: number,
  panel: ComicPanel,
  panelExistsFn: (fileName: string) => boolean,
  isCover = false,
): string {
  const exists = panelExistsFn(panel.fileName);
  const mediaHtml = exists
    ? `<img src="./panels/${panel.fileName}" alt="${panel.fileName}" class="panel-img" draggable="false" />`
    : `<div class="panel-placeholder">
         <span>Waiting for panel image:</span>
         <code>output/panels/${panel.fileName}</code>
         <small>Ratio: ${panel.aspectRatio}</small>
       </div>`;

  if (isCover) {
    return `<div class="panel-media-wrap">${mediaHtml}</div>`;
  }

  const panelId = `p${pageNumber}_${panel.panelIndex}`;

  const addBar = `<div class="panel-add-bar">
    <button class="mini-add-btn" type="button" onclick="addToPanel('${panelId}', 'bubble')">+ حباب</button>
    <button class="mini-add-btn nar" type="button" onclick="addToPanel('${panelId}', 'narration')">+ راوی</button>
    <button class="mini-add-btn sfx" type="button" onclick="addToPanel('${panelId}', 'sfx')">+ افکت</button>
    <button class="mini-add-btn cam" type="button" onclick="togglePanelPan('${panelId}')" title="جابه‌جایی کادر تصویر">${ICONS.crop}</button>
    <button class="mini-add-btn cam" type="button" onclick="cyclePanelZoom('${panelId}')" title="زوم تصویر پنل">${ICONS.zoomIn}</button>
    <button class="mini-add-btn cam" type="button" onclick="cyclePanelFilter('${panelId}')" title="فیلتر رنگ پنل">${ICONS.sparkles}</button>
    <button class="mini-add-btn cam" type="button" onclick="resetPanelImage('${panelId}')" title="ریست تصویر پنل">${ICONS.rotateCcw}</button>
  </div>`;

  const narrationHtml = panel.narrationBox?.trim()
    ? `<div class="draggable narration-box" data-id="p${pageNumber}_n${panel.panelIndex}">
         <div class="bubble-tools">
           <button class="tool-btn hide-btn" type="button" title="حذف">×</button>
         </div>
         <div class="editable" contenteditable="false">${panel.narrationBox}</div>
       </div>`
    : "";

  const bubblesHtml = (panel.speechBubbles || [])
    .map((b, idx) => {
      const id = `p${pageNumber}_b${panel.panelIndex}_${idx}`;
      const tailClass = b.tailDirection === "left" ? "tail-left" : "tail-right";
      return `
      <div class="draggable bubble bubble-${b.type} pos-${b.position} ${tailClass}" data-id="${id}">
        <div class="bubble-tools" title="ابزار حباب">
          <button class="tool-btn edit-btn" type="button" title="ویرایش متن">✏️</button>
          <button class="tool-btn flip-btn" type="button" title="چرخش فلش">⇄</button>
          <button class="tool-btn hide-btn" type="button" title="حذف">×</button>
        </div>
        <div class="editable" contenteditable="false">${b.text}</div>
      </div>`;
    })
    .join("\n");

  const sfxStyle = panel.sfx?.trim() ? detectSfxStyle(panel.sfx) : undefined;
  const sfxHtml =
    panel.sfx?.trim() && sfxStyle
      ? `<div class="draggable sfx-text sfx-style-${sfxStyle.id}" data-sfx-style="${sfxStyle.id}" data-id="p${pageNumber}_sfx${panel.panelIndex}">
         <div class="bubble-tools">
           <button class="tool-btn hide-btn" type="button" title="حذف">×</button>
         </div>
         <div class="editable" contenteditable="false">${panel.sfx}</div>
       </div>`
      : "";

  return `<div class="panel-media-wrap">${mediaHtml}</div>${addBar}${narrationHtml}${bubblesHtml}${sfxHtml}`;
}

function renderSlot(
  className: string,
  pageNumber: number,
  panel: ComicPanel | undefined,
  panelExistsFn: (fileName: string) => boolean,
): string {
  if (!panel) return `<div class="panel-slot ${className}"></div>`;
  const panelId = `p${pageNumber}_${panel.panelIndex}`;
  return `<div class="panel-slot ${className}" data-panel-id="${panelId}">${renderPanelHtml(pageNumber, panel, panelExistsFn)}</div>`;
}

export function renderColophonPageHtml(config: ProjectConfig, volumeTitle: string): string {
  const c = config.colophon || {};
  const isbn = normalizeIsbn13(c.isbn);
  const barcodeSvg = buildEan13BarcodeSvg(isbn);
  const rows = [
    { label: "نام اثر و مجموعه", value: `${config.seriesTitle} — ${volumeTitle}`, id: "col_title" },
    { label: "شماره جلد", value: config.issueBadge, id: "col_issue" },
    {
      label: "نویسنده و بازآفرینی",
      value: config.author || config.foreword?.authorName || "سجاد ثروت‌جو",
      id: "col_author",
    },
    {
      label: "کارگردانی هنری و تصویرسازی",
      value: c.illustrator || "استودیو کمیک شاهنامه",
      id: "col_illus",
    },
    { label: "ناشر", value: config.publisherBadge, id: "col_pub" },
    {
      label: "نوبت چاپ و ویرایش",
      value: c.edition || "چاپ نخست — نسخه کلکسیونی",
      id: "col_edition",
    },
    { label: "شمارگان", value: c.printRun || "۱۰۰۰ نسخه", id: "col_run" },
    { label: "شماره فیپا", value: c.fipa || "ثبت کتابخانه ملی", id: "col_fipa" },
    { label: "شابک (ISBN-13)", value: isbn, id: "col_isbn" },
  ];

  const rowsHtml = rows
    .map(
      (r) => `
      <div class="colophon-row">
        <span class="colophon-label">${r.label}:</span>
        <span class="colophon-value inline-editable editable" data-id="${r.id}" contenteditable="false">${r.value}</span>
      </div>`,
    )
    .join("\n");

  return `
  <section class="comic-page colophon-page">
    <div class="colophon-frame">
      <div class="colophon-header">
        <div class="foreword-kicker inline-editable editable" data-id="col_kicker" contenteditable="false">${config.seriesTitle} • شناسنامه اثر</div>
        <h2 class="colophon-title inline-editable editable" data-id="col_heading" contenteditable="false">شناسنامه و حقوق نشر کتاب</h2>
        <div class="foreword-divider"><span>❖</span></div>
      </div>
      <div class="colophon-card">
        ${rowsHtml}
      </div>
      <p class="colophon-notice inline-editable editable" data-id="col_notice" contenteditable="false">${c.copyrightNotice || "تمامی حقوق نشر، بازآفرینی ادبی و آثار تصویری این جلد محفوظ است."}</p>
      <div class="colophon-bottom">
        <div class="colophon-poem inline-editable editable" data-id="col_poem" contenteditable="false">بناهای آباد گردد خراب ❖ ز باران و از تابش آفتاب / پی افکندم از نظم کاخی بلند ❖ که از باد و باران نیابد گزند</div>
        <div class="colophon-barcode-box">${barcodeSvg}</div>
      </div>
    </div>
  </section>`;
}

export function renderForewordPageHtml(config: ProjectConfig, volumeTitle: string): string {
  const fw = config.foreword;
  if (!fw) return "";
  const paragraphsHtml = fw.paragraphs
    .map(
      (p, i) =>
        `<p class="foreword-p${i === 0 ? " foreword-salutation" : ""} inline-editable editable" data-id="fw_p_${i}" contenteditable="false">${p}</p>`,
    )
    .join("\n        ");

  return `
  <section class="comic-page foreword-page">
    <div class="foreword-frame">
      <div class="foreword-header">
        <div class="foreword-kicker inline-editable editable" data-id="fw_kicker" contenteditable="false">${config.seriesTitle} • ${config.issueBadge}</div>
        <h2 class="foreword-title inline-editable editable" data-id="fw_title" contenteditable="false">${fw.title}</h2>
        ${fw.subtitle ? `<div class="foreword-subtitle inline-editable editable" data-id="fw_subtitle" contenteditable="false">${fw.subtitle}</div>` : ""}
        <div class="foreword-divider"><span>❖</span></div>
      </div>
      ${fw.quote ? `<blockquote class="foreword-quote inline-editable editable" data-id="fw_quote" contenteditable="false">${fw.quote}</blockquote>` : ""}
      <div class="foreword-body">
        ${paragraphsHtml}
      </div>
      <div class="foreword-signature">
        <div class="foreword-author-label inline-editable editable" data-id="fw_author_label" contenteditable="false">با مهر و آرزوی روزهای روشن</div>
        <div class="foreword-author-name inline-editable editable" data-id="fw_author_name" contenteditable="false">${fw.authorName}</div>
        <div class="foreword-meta inline-editable editable" data-id="fw_meta" contenteditable="false">${volumeTitle} — ${config.publisherBadge}</div>
      </div>
    </div>
  </section>`;
}

export function renderBubbleGuidePageHtml(config: ProjectConfig): string {
  const cardsHtml = BUBBLE_TYPES_META.map((item) => {
    const pathD = buildBubbleShapeSvgPath(item.defaultShapeId, 268, 48);
    const dash = item.dashed ? ' stroke-dasharray="5 4"' : "";
    const dots = item.thoughtDots
      ? `<circle cx="222" cy="64" r="4.5" fill="${item.fill}" stroke="${item.stroke}" stroke-width="1.3" /><circle cx="234" cy="72" r="3" fill="${item.fill}" stroke="${item.stroke}" stroke-width="1.2" />`
      : "";
    return `
      <div class="guide-card">
        <div class="guide-preview">
          <svg class="guide-svg" viewBox="-22 -16 312 86" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
            <path d="${pathD}" fill="${item.fill}" stroke="${item.stroke}" stroke-width="${item.borderWidth}"${dash} stroke-linejoin="round" />
            ${dots}
          </svg>
          <span class="guide-sample inline-editable editable" data-id="guide_sample_${item.type}" contenteditable="false" style="color:${item.textColor}">${item.sampleTextFa}</span>
        </div>
        <div class="guide-info">
          <div class="guide-name inline-editable editable" data-id="guide_name_${item.type}" contenteditable="false">${item.labelFa}</div>
          <div class="guide-desc inline-editable editable" data-id="guide_desc_${item.type}" contenteditable="false">${item.descriptionFa}</div>
        </div>
      </div>`;
  }).join("\n");

  return `
  <section class="comic-page guide-page">
    <div class="guide-frame">
      <div class="guide-header">
        <div class="foreword-kicker inline-editable editable" data-id="guide_kicker" contenteditable="false">${config.seriesTitle} • راهنمای مطالعه</div>
        <h2 class="guide-title inline-editable editable" data-id="guide_title" contenteditable="false">راهنمای حباب‌ها و لحنِ گفتگوها</h2>
        <p class="guide-sub inline-editable editable" data-id="guide_sub" contenteditable="false">در این کتاب هر شکل و رنگِ حباب، احساس و لحنِ گوینده را نشان می‌دهد تا داستان را زنده‌تر حس کنی:</p>
      </div>
      <div class="guide-grid">
        ${cardsHtml}
      </div>
    </div>
  </section>`;
}

export function renderGlossaryPageHtml(
  config: ProjectConfig,
  volumeTitle: string,
  glossary: GlossaryEntry[],
  startIndex = 0,
  pageIdx = 0,
  totalPages = 1,
): string {
  const entriesHtml = glossary
    .map((entry, idx) => {
      const globalIdx = startIndex + idx;
      return `
      <div class="glossary-card">
        <div class="glossary-card-top">
          <h3 class="glossary-term inline-editable editable" data-id="gloss_term_${globalIdx}" contenteditable="false">${entry.term}</h3>
          <span class="glossary-cat inline-editable editable" data-id="gloss_cat_${globalIdx}" contenteditable="false">${entry.category}</span>
        </div>
        <p class="glossary-exp inline-editable editable" data-id="gloss_exp_${globalIdx}" contenteditable="false">${entry.explanation}</p>
      </div>`;
    })
    .join("\n");

  const partLabel =
    totalPages > 1
      ? ` • بخش ${(pageIdx + 1).toLocaleString("fa-IR")} از ${totalPages.toLocaleString("fa-IR")}`
      : "";

  return `
  <section class="comic-page glossary-page">
    <div class="glossary-frame">
      <div class="glossary-header">
        <div class="foreword-kicker inline-editable editable" data-id="gloss_kicker" contenteditable="false">${config.seriesTitle} • پیوست کلکسیونی ${volumeTitle}${partLabel}</div>
        <h2 class="glossary-title inline-editable editable" data-id="gloss_title" contenteditable="false">واژه‌نامه و اسطوره‌شناسی این جلد</h2>
        <p class="glossary-sub inline-editable editable" data-id="gloss_sub" contenteditable="false">کلیدواژه‌ها، آیین‌ها و نام‌های کهنِ شاهنامه را برای درک ژرف‌ترِ نبردِ روشنایی و تاریکی بشناسید:</p>
      </div>
      <div class="glossary-grid">
        ${entriesHtml}
      </div>
    </div>
  </section>`;
}

export function renderPageHtml(
  page: ComicPage,
  volumeTitle: string,
  config: ProjectConfig,
  panelExistsFn: (fileName: string) => boolean,
  storyPageNumber = 1,
): string {
  const p = page.panels;

  if (page.sourceFile === "99-back-cover.md" && p[0]) {
    return `
    <section class="comic-page cover-page back-cover-page">
      <div class="cover-art">
        ${renderPanelHtml(page.pageNumber, p[0], panelExistsFn, true)}
      </div>
      <div class="back-cover-center draggable" data-id="back_cover_emblem">
        <span class="back-cover-kicker editable" contenteditable="false">${config.seriesTitle}</span>
        <div class="back-cover-title editable" contenteditable="false">${volumeTitle}</div>
        <div class="back-cover-divider"><span>❖</span></div>
      </div>
      <div class="draggable cover-poem-ribbon back-cover-poem" data-id="p${page.pageNumber}_poem">
        <span class="editable" contenteditable="false">${page.shahnamehPoem.hemistich1} <span class="sep">❖</span> ${page.shahnamehPoem.hemistich2}</span>
      </div>
      <div class="back-cover-colophon draggable" data-id="back_cover_footer">
        <span class="editable" contenteditable="false">${config.publisherBadge}</span>
        <span class="dot">•</span>
        <span class="editable" contenteditable="false">${config.issueBadge}</span>
      </div>
    </section>`;
  }

  if (page.layoutType === "splash_cover" && p[0]) {
    return `
    <section class="comic-page cover-page">
      <div class="cover-art">
        ${renderPanelHtml(page.pageNumber, p[0], panelExistsFn, true)}
      </div>
      <div class="draggable cover-corner-box" data-id="cover_corner">
        <div class="pub editable" contenteditable="false">${config.publisherBadge}</div>
        <div class="issue editable" contenteditable="false">${config.issueBadge}</div>
        <div class="price editable" contenteditable="false">${config.priceTag}</div>
      </div>
      <div class="draggable cover-masthead" data-id="cover_masthead">
        <span class="issue-badge editable" contenteditable="false">${config.issueBadge}</span>
        <h1 class="series-title editable" contenteditable="false">${config.seriesTitle}</h1>
        <div class="volume-subtitle editable" contenteditable="false">${volumeTitle}</div>
      </div>
      <div class="draggable cover-poem-ribbon" data-id="p${page.pageNumber}_poem">
        <span class="editable" contenteditable="false">${page.shahnamehPoem.hemistich1} <span class="sep">❖</span> ${page.shahnamehPoem.hemistich2}</span>
      </div>
    </section>`;
  }

  let bodyHtml: string;
  switch (page.layoutType) {
    case "bleed_merge":
      bodyHtml = `<div class="layout-bleed-merge">
        ${renderSlot("bleed-top", page.pageNumber, p[0], panelExistsFn)}
        ${renderSlot("bleed-bottom", page.pageNumber, p[1], panelExistsFn)}
      </div>`;
      break;
    case "cinematic_inset":
      bodyHtml = `<div class="layout-cinematic-inset">
        ${renderSlot("inset-bg", page.pageNumber, p[0], panelExistsFn)}
        ${renderSlot("inset-overlay", page.pageNumber, p[1], panelExistsFn)}
        ${renderSlot("inset-bottom", page.pageNumber, p[2], panelExistsFn)}
      </div>`;
      break;
    case "diagonal_action":
      bodyHtml = `<div class="layout-diagonal">
        ${renderSlot("diag-1", page.pageNumber, p[0], panelExistsFn)}
        ${renderSlot("diag-2", page.pageNumber, p[1], panelExistsFn)}
        ${renderSlot("diag-3", page.pageNumber, p[2], panelExistsFn)}
      </div>`;
      break;
    case "grid_quad":
      bodyHtml = `<div class="layout-grid-quad">
        ${renderSlot("quad-cell", page.pageNumber, p[0], panelExistsFn)}
        ${renderSlot("quad-cell", page.pageNumber, p[1], panelExistsFn)}
        ${renderSlot("quad-cell", page.pageNumber, p[2], panelExistsFn)}
        ${renderSlot("quad-cell", page.pageNumber, p[3], panelExistsFn)}
      </div>`;
      break;
    case "manga_five":
      bodyHtml = `<div class="layout-manga-five">
        ${renderSlot("manga-banner", page.pageNumber, p[0], panelExistsFn)}
        ${renderSlot("manga-cell", page.pageNumber, p[1], panelExistsFn)}
        ${renderSlot("manga-cell", page.pageNumber, p[2], panelExistsFn)}
        ${renderSlot("manga-cell", page.pageNumber, p[3], panelExistsFn)}
        ${renderSlot("manga-cell", page.pageNumber, p[4], panelExistsFn)}
      </div>`;
      break;
    default:
      bodyHtml = `<div class="layout-asymmetric">
        ${renderSlot("asym-tall", page.pageNumber, p[0], panelExistsFn)}
        ${renderSlot("asym-top", page.pageNumber, p[1], panelExistsFn)}
        ${renderSlot("asym-bottom", page.pageNumber, p[2], panelExistsFn)}
      </div>`;
      break;
  }

  const pageSideClass = storyPageNumber % 2 === 0 ? "page-even" : "page-odd";

  return `
  <section class="comic-page story-page story-${pageSideClass}">
    <main class="comic-canvas">
      ${bodyHtml}
      <div class="draggable poem-scroll" data-id="p${page.pageNumber}_poem">
        <div class="editable" contenteditable="false">${page.shahnamehPoem.hemistich1} <span class="sep">❖</span> ${page.shahnamehPoem.hemistich2}</div>
      </div>
      <span class="page-badge ${pageSideClass} draggable editable" data-id="p${page.pageNumber}_badge" data-story-index="${storyPageNumber}" contenteditable="false">${storyPageNumber.toLocaleString("fa-IR")}</span>
    </main>
  </section>`;
}
