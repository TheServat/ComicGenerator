import {
  BUBBLE_BORDERS_20,
  BUBBLE_SHAPES_40,
  BUBBLE_TYPES_META,
  buildBubbleBorderSvgDefs,
} from "../../domain/comic/bubbleShapes";
import { SFX_STYLES_20 } from "../../domain/comic/sfxStyles";
import { MasterPlan, ProjectConfig, VolumeMetadata } from "../../domain/comic/types";
import { IBookRenderer } from "../../domain/ports/IBookRenderer";
import { buildEditorScript } from "./editorScript";
import { getComicFontStyles } from "./fonts";
import { ICONS } from "./icons";
import { COMIC_BOOK_CSS } from "./styles";
import {
  renderBubbleGuidePageHtml,
  renderColophonPageHtml,
  renderForewordPageHtml,
  renderGlossaryPageHtml,
  renderPageHtml,
} from "./templates";

export class ComicHtmlRenderer implements IBookRenderer {
  render(
    plan: MasterPlan,
    config: ProjectConfig,
    panelExistsFn: (fileName: string) => boolean,
    bookVolumes?: { volumes: VolumeMetadata[]; activeVolumeSlug: string },
  ): string {
    let storyCounter = 0;
    const isSpecialCover = (p: { layoutType: string; sourceFile?: string }) =>
      p.layoutType === "splash_cover" || p.sourceFile === "99-back-cover.md";
    const hasForeword = Boolean(config.foreword && config.foreword.paragraphs?.length);

    const renderedItems: { html: string; navLabel: string; pillLabel: string }[] = [];
    plan.pages.forEach((page, idx) => {
      const isBack = page.sourceFile === "99-back-cover.md";
      const isFront = !isBack && page.layoutType === "splash_cover";
      if (!isSpecialCover(page)) storyCounter++;

      const navLabel = isBack
        ? "انتها"
        : isFront
          ? "جلد"
          : `صفحه ${storyCounter.toLocaleString("fa-IR")}`;
      const pillLabel = isBack ? "انتها" : isFront ? "جلد" : storyCounter.toLocaleString("fa-IR");

      if (isBack && plan.glossary && plan.glossary.length > 0) {
        const chunkSize = 8;
        const totalGlossPages = Math.ceil(plan.glossary.length / chunkSize);
        for (let gp = 0; gp < totalGlossPages; gp++) {
          const start = gp * chunkSize;
          const slice = plan.glossary.slice(start, start + chunkSize);
          const suffix = totalGlossPages > 1 ? ` (${(gp + 1).toLocaleString("fa-IR")})` : "";
          renderedItems.push({
            html: renderGlossaryPageHtml(
              config,
              plan.volumeTitle,
              slice,
              start,
              gp,
              totalGlossPages,
            ),
            navLabel: `واژه‌نامه و اسطوره‌ها${suffix}`,
            pillLabel: `واژه‌نامه${suffix}`,
          });
        }
      }

      renderedItems.push({
        html: renderPageHtml(page, plan.volumeTitle, config, panelExistsFn, storyCounter),
        navLabel,
        pillLabel,
      });

      if (idx === 0 && (config.colophon || config.author)) {
        renderedItems.push({
          html: renderColophonPageHtml(config, plan.volumeTitle),
          navLabel: "شناسنامه کتاب",
          pillLabel: "شناسنامه",
        });
      }

      if (idx === 0 && hasForeword) {
        renderedItems.push({
          html: renderForewordPageHtml(config, plan.volumeTitle),
          navLabel: config.foreword?.title || "سرآغاز",
          pillLabel: config.foreword?.title || "سرآغاز",
        });
        renderedItems.push({
          html: renderBubbleGuidePageHtml(config),
          navLabel: "راهنمای حباب‌ها",
          pillLabel: "راهنما",
        });
      }
    });

    const pagesHtml = renderedItems.map((r) => r.html).join("\n");
    const pageOptions = renderedItems
      .map((r, idx) => `<option value="${idx}">${r.navLabel}</option>`)
      .join("");
    const pageGridPills = renderedItems
      .map(
        (r, idx) => `<button class="chip-btn" onclick="jumpToPage(${idx})">${r.pillLabel}</button>`,
      )
      .join("");

    const volumeNavHtml =
      bookVolumes && bookVolumes.volumes.length > 1
        ? `<select class="select-input" onchange="if(this.value) location.href=this.value" title="جابه‌جایی بین جلدهای کتاب">
            ${bookVolumes.volumes
              .map((v) => {
                const href = `../../${v.slug}/output/${v.outputHtmlName}`;
                const sel = v.slug === bookVolumes.activeVolumeSlug ? " selected" : "";
                return `<option value="${href}"${sel}>${v.issueBadge} — ${v.volumeTitle}</option>`;
              })
              .join("")}
          </select>`
        : `<span class="brand-badge">${config.issueBadge}</span>`;

    const storageKey = `comic_studio_v2_${config.seriesTitle}_${plan.volumeTitle}`;

    return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${config.seriesTitle} - ${plan.volumeTitle}</title>
  ${getComicFontStyles()}
  <style>${COMIC_BOOK_CSS}</style>
</head>
<body class="editor-mode">
  ${buildBubbleBorderSvgDefs()}
  <header class="studio-bar">
    <div class="studio-group">
      <div class="brand-pill">
        <span class="brand-logo">${ICONS.bookOpen}</span>
        <span>${config.seriesTitle}</span>
        ${volumeNavHtml}
      </div>
      <div class="segmented">
        <button id="btn-mode-editor" class="seg-btn active" onclick="setMode('editor')">${ICONS.edit} ویرایشگر</button>
        <button id="btn-mode-reader" class="seg-btn" onclick="setMode('reader')">${ICONS.eye} مطالعه</button>
      </div>
    </div>

    <div class="studio-group">
      <div class="segmented">
        <button class="seg-btn active" data-view="scroll" onclick="setViewLayout('scroll', this)">اسکرول</button>
        <button class="seg-btn" data-view="single" onclick="setViewLayout('single', this)">تک‌صفحه</button>
        <button class="seg-btn" data-view="spread" onclick="setViewLayout('spread', this)">دوصفحه</button>
      </div>
      <button id="btn-guided-view" class="btn" onclick="toggleGuidedView()" title="مرور سینمایی پنل‌به‌پنل">${ICONS.focus} پنل‌به‌پنل</button>
      <select class="select-input" onchange="jumpToPage(this.value)" title="پرش به صفحه">
        ${pageOptions}
      </select>
      <select class="select-input" onchange="setZoom(this.value)" title="بزرگنمایی">
        <option value="0.75">75%</option>
        <option value="1" selected>100%</option>
        <option value="1.25">125%</option>
      </select>
    </div>

    <div class="studio-group">
      <button class="btn btn-icon" onclick="undo()" title="بازگشت (Ctrl+Z)">${ICONS.undo}</button>
      <button class="btn btn-icon" onclick="redo()" title="تکرار (Ctrl+Y)">${ICONS.redo}</button>
      <button class="btn btn-icon" onclick="toggleGuides()" title="خطوط راهنمای چاپ">${ICONS.grid}</button>
      <button class="btn" onclick="openFindReplace()" title="جستجو و جایگزینی در کل کتاب (Ctrl+H)">جستجو</button>
      <button class="btn" onclick="runPrintPreflight()" title="بررسی پیش از چاپ (Preflight)">بررسی چاپ</button>
      <div class="dropdown" id="export-dropdown">
        <button class="btn primary" onclick="toggleExportMenu(event)">${ICONS.download} خروجی و ذخیره ▾</button>
        <div class="dropdown-menu">
          <button class="dropdown-item" onclick="saveLayoutToServer()"><span>ذخیره مستقیم در سرور</span>${ICONS.save}</button>
          <button class="dropdown-item" onclick="syncMasterPlanToServer()"><span>ثبت دائمی متون در جلد</span>${ICONS.sparkles}</button>
          <button class="dropdown-item" onclick="exportProjectJson()"><span>ذخیره فایل چیدمان (JSON)</span>${ICONS.save}</button>
          <button class="dropdown-item" onclick="importProjectJson()"><span>بازیابی چیدمان از JSON</span>${ICONS.upload}</button>
          <button class="dropdown-item" onclick="exportStandaloneHtml()"><span>خروجی HTML نهایی</span>${ICONS.download}</button>
          <button class="dropdown-item" onclick="window.print()"><span>چاپ / PDF مرورگر</span>${ICONS.printer}</button>
          <button class="dropdown-item" style="color:#f87171" onclick="resetLayout()"><span>بازنشانی کامل چیدمان</span>${ICONS.rotateCcw}</button>
        </div>
      </div>
    </div>
  </header>

  <aside class="inspector-rail" id="inspector-rail">
    <div id="rail-empty" style="display:flex;flex-direction:column;gap:12px;">
      <div class="rail-section">
        <div class="rail-title"><span class="rail-title-label">${ICONS.layers} ناوبری صفحات (${plan.pages.length.toLocaleString("fa-IR")})</span></div>
        <div class="chip-grid" style="grid-template-columns:repeat(4,1fr)">
          ${pageGridPills}
        </div>
      </div>
      <div class="rail-section">
        <div class="rail-title"><span class="rail-title-label">${ICONS.keyboard} میانبرهای استودیو</span></div>
        <p style="font-size:11px;line-height:1.85;color:var(--text-muted)">
          • <strong>دابل‌کلیک</strong>: ویرایش مستقیم متن<br/>
          • <strong>فلش‌های کیبورد</strong>: جابه‌جایی دقیق (با Shift سریع‌تر)<br/>
          • <strong>Ctrl+Z / Ctrl+Y</strong>: بازگشت و تکرار<br/>
          • <strong>Delete</strong>: حذف المان انتخاب‌شده<br/>
          • <strong>Esc</strong>: خروج از انتخاب
        </p>
      </div>
    </div>

    <div id="rail-selected" style="display:none;flex-direction:column;gap:12px;">
      <div class="rail-section">
        <div class="rail-title"><span class="rail-title-label">${ICONS.type} متن و تایپوگرافی</span><button class="btn" style="padding:3px 8px;font-size:10.5px" onclick="editSelectedText()">${ICONS.edit} ویرایش</button></div>
        <select id="insp-font" class="select-input" onchange="changeSelectedFont(this.value)">
          <option value="'Vazirmatn', sans-serif">فونت وزیرمتن</option>
          <option value="'Lalezar', cursive">فونت لاله‌زار</option>
          <option value="'Amiri', serif">فونت امیری</option>
        </select>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="adjustSelected('fontSize', 1)">فونت +</button>
          <button class="btn" style="flex:1" onclick="adjustSelected('fontSize', -1)">فونت -</button>
          <button class="btn btn-icon" onclick="toggleTextStyle('bold')" title="ضخیم"><strong>B</strong></button>
          <button class="btn btn-icon" onclick="toggleTextStyle('italic')" title="کج"><em>I</em></button>
        </div>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="setTextAlign('right')" title="راست‌چین">${ICONS.alignRight}</button>
          <button class="btn" style="flex:1" onclick="setTextAlign('center')" title="وسط‌چین">${ICONS.alignCenter}</button>
          <button class="btn" style="flex:1" onclick="setTextAlign('left')" title="چپ‌چین">${ICONS.alignLeft}</button>
        </div>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="adjustLineHeight(0.1)">فاصله خط +</button>
          <button class="btn" style="flex:1" onclick="adjustLineHeight(-0.1)">فاصله خط -</button>
        </div>
      </div>

      <div class="rail-section" id="rail-bubble-section">
        <div class="rail-title"><span class="rail-title-label">${ICONS.message} نوع و شکل حباب (۱۰ نوع / ۴۰ مدل)</span></div>
        <div class="chip-grid" id="insp-bubble-chips">
          ${BUBBLE_TYPES_META.map((bt) => `<button class="chip-btn" data-type="${bt.type}" onclick="changeSelectedType('${bt.type}')">${bt.labelFa.split(" ")[0]}</button>`).join("\n          ")}
        </div>
        <select id="insp-bubble-shape" class="select-input" onchange="changeSelectedShape(this.value)" title="انتخاب از میان ۴۰ مدل حباب">
          <option value="">شکل حباب: پیش‌فرض نوع</option>
          ${BUBBLE_SHAPES_40.map((s) => `<option value="${s.id}">${s.index}. ${s.nameFa} (${s.category})</option>`).join("\n          ")}
        </select>
        <select id="insp-bubble-border" class="select-input" onchange="changeSelectedBorder(this.value)" title="خط دور حباب (ساده یا ۲۰ مدل نامنظم زیبا)">
          <option value="simple">خط دور: ساده و صاف</option>
          ${BUBBLE_BORDERS_20.map((b) => `<option value="${b.id}">${b.index}. ${b.nameFa} (${b.category})</option>`).join("\n          ")}
        </select>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="adjustBubbleScale(-0.08)">کوچکتر −</button>
          <button class="btn" style="padding:3px 8px;font-size:10.5px" id="insp-bubble-scale-lbl" onclick="resetBubbleScale()" title="بازگشت به اندازه ۱۰۰٪">۱۰۰٪</button>
          <button class="btn" style="flex:1" onclick="adjustBubbleScale(0.08)">بزرگتر +</button>
        </div>
        <select id="insp-tail-dir" class="select-input" onchange="changeSelectedTail(this.value)">
          <option value="tail-bottom-right">فلش پایین-راست</option>
          <option value="tail-bottom-left">فلش پایین-چپ</option>
          <option value="tail-top-right">فلش بالا-راست</option>
          <option value="tail-top-left">فلش بالا-چپ</option>
          <option value="tail-none">بدون فلش</option>
        </select>
      </div>

      <div class="rail-section" id="rail-sfx-section" style="display:none">
        <div class="rail-title"><span class="rail-title-label">${ICONS.sparkles} سبک افکت صوتی (۲۰ مدل)</span></div>
        <select id="insp-sfx-style" class="select-input" onchange="changeSelectedSfxStyle(this.value)" title="انتخاب از میان ۲۰ سبک افکت صوتی">
          ${SFX_STYLES_20.map((s) => `<option value="${s.id}">${s.index}. ${s.nameFa} — ${s.category}</option>`).join("\n          ")}
        </select>
      </div>

      <div class="rail-section">
        <div class="rail-title"><span class="rail-title-label">${ICONS.palette} ظاهر، کادر و لایه</span></div>
        <div class="swatch-row">
          <span class="swatch" style="background:#ffffff" title="سفید" onclick="changeSelectedTheme('white')"></span>
          <span class="swatch" style="background:#fef3c7" title="کاغذی" onclick="changeSelectedTheme('parchment')"></span>
          <span class="swatch" style="background:#fef08a" title="زرد فریاد" onclick="changeSelectedTheme('gold')"></span>
          <span class="swatch" style="background:#1e293b" title="تیره" onclick="changeSelectedTheme('dark')"></span>
          <span class="swatch" style="background:#fee2e2" title="قرمز افکت" onclick="changeSelectedTheme('crimson')"></span>
          <button class="btn" style="margin-right:auto;padding:3px 8px;font-size:10px" onclick="changeSelectedTheme('default')">ریست</button>
        </div>
        <div class="rail-row">
          <select class="select-input" style="flex:1" onchange="setBorderWidth(this.value)" title="ضخامت حاشیه">
            <option value="">حاشیه: پیش‌فرض</option>
            <option value="0px">بدون حاشیه</option>
            <option value="1.5px">حاشیه نازک</option>
            <option value="3px">حاشیه استاندارد</option>
            <option value="5px">حاشیه ضخیم</option>
          </select>
          <select class="select-input" style="flex:1" onchange="setOpacity(this.value)" title="شفافیت">
            <option value="1">شفافیت ۱۰۰٪</option>
            <option value="0.9">شفافیت ۹۰٪</option>
            <option value="0.75">شفافیت ۷۵٪</option>
            <option value="0.55">شفافیت ۵۵٪</option>
          </select>
        </div>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="adjustSelected('maxWidth', 20)">عرض +</button>
          <button class="btn" style="flex:1" onclick="adjustSelected('maxWidth', -20)">عرض -</button>
          <button class="btn btn-icon" onclick="adjustSelected('rotate', -3)" title="چرخش چپ">${ICONS.rotateCcw}</button>
          <button class="btn btn-icon" onclick="adjustSelected('rotate', 3)" title="چرخش راست">${ICONS.rotateCw}</button>
        </div>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="adjustLayer(1)" title="آوردن به جلو">${ICONS.chevronUp} جلو</button>
          <button class="btn" style="flex:1" onclick="adjustLayer(-1)" title="فرستادن به عقب">${ICONS.chevronDown} عقب</button>
          <button class="btn btn-icon" onclick="duplicateSelected()" title="کپی المان">${ICONS.copy}</button>
          <button class="btn btn-icon danger" onclick="deleteSelected()" title="حذف المان">${ICONS.trash}</button>
        </div>
      </div>
    </div>
  </aside>

  <main id="pages-stage" class="pages-stage mode-scroll">
    ${pagesHtml}
  </main>

  <nav id="reader-nav" class="reader-nav">
    <button class="btn" onclick="prevPage()">▶ صفحه قبل</button>
    <span id="page-counter">1 / ${plan.pages.length}</span>
    <button class="btn" onclick="nextPage()">صفحه بعد ◀</button>
  </nav>

  <nav id="guided-nav" class="guided-nav">
    <button class="btn" onclick="stepGuidedPanel(-1)">▶ پنل قبل</button>
    <span id="guided-counter">پنل ۱</span>
    <button class="btn" onclick="stepGuidedPanel(1)">پنل بعد ◀</button>
    <button id="btn-guided-audio" class="btn" onclick="toggleGuidedAudio()">صدای راوی</button>
    <button class="btn danger" onclick="toggleGuidedView()">خروج</button>
  </nav>

  <div id="toast" class="toast"></div>

  <div class="floating-text-bar" id="floating-text-bar" onpointerdown="event.stopPropagation()">
    <div class="ftb-row">
      <button class="ftb-btn" type="button" onclick="editSelectedText()" title="ویرایش متن">${ICONS.edit}</button>
      <span class="ftb-sep"></span>
      <select class="ftb-select" id="ftb-font" onchange="changeSelectedFont(this.value)" title="فونت">
        <option value="'Vazirmatn', sans-serif">وزیرمتن</option>
        <option value="'Lalezar', cursive">لاله‌زار</option>
        <option value="'Amiri', serif">امیری</option>
      </select>
      <button class="ftb-btn" type="button" onclick="adjustSelected('fontSize', -1)" title="کوچک کردن فونت">A−</button>
      <button class="ftb-btn" type="button" onclick="adjustSelected('fontSize', 1)" title="بزرگ کردن فونت">A+</button>
      <span class="ftb-sep"></span>
      <button class="ftb-btn" type="button" onclick="toggleTextStyle('bold')" title="ضخیم"><strong>B</strong></button>
      <button class="ftb-btn" type="button" onclick="toggleTextStyle('italic')" title="کج"><em>I</em></button>
      <span class="ftb-sep"></span>
      <button class="ftb-btn" type="button" data-align="right" onclick="setTextAlign('right')" title="راست‌چین">${ICONS.alignRight}</button>
      <button class="ftb-btn" type="button" data-align="center" onclick="setTextAlign('center')" title="وسط‌چین">${ICONS.alignCenter}</button>
      <button class="ftb-btn" type="button" data-align="left" onclick="setTextAlign('left')" title="چپ‌چین">${ICONS.alignLeft}</button>
      <button class="ftb-btn" type="button" data-align="justify" onclick="setTextAlign('justify')" title="تراز دوطرفه">≡</button>
      <span class="ftb-sep"></span>
      <button class="ftb-btn" type="button" onclick="adjustLineHeight(-0.1)" title="کاهش فاصله خط">↕−</button>
      <button class="ftb-btn" type="button" onclick="adjustLineHeight(0.1)" title="افزایش فاصله خط">↕+</button>
      <input type="color" class="ftb-color" id="ftb-color" value="#111827" oninput="setTextColor(this.value)" title="رنگ متن" />
      <span class="ftb-sep"></span>
      <button class="ftb-btn" type="button" onclick="copySelectedStyle()" title="کپی سبک المان">${ICONS.paintbrush}</button>
      <button class="ftb-btn" type="button" id="ftb-paste-style" onclick="pasteSelectedStyle()" title="اعمال سبک کپی‌شده">اعمال</button>
      <button class="ftb-btn" type="button" id="ftb-popout-btn" onclick="togglePopoutSelected()" title="خروج حباب از کادر پنل (Pop-Out)">${ICONS.maximize}</button>
      <button class="ftb-btn" type="button" id="ftb-lock-btn" onclick="toggleLockSelected()" title="قفل/باز کردن جابه‌جایی و ویرایش">${ICONS.lock}</button>
      <span class="ftb-sep"></span>
      <button class="ftb-btn ftb-danger" type="button" onclick="deleteSelected()" title="حذف">${ICONS.trash}</button>
    </div>

    <div class="ftb-row ftb-bubble-row" id="ftb-bubble-row" style="display:none">
      <select class="ftb-select" id="ftb-bubble-type" onchange="changeSelectedType(this.value)" title="نوع حباب (۱۰ حالت)">
        ${BUBBLE_TYPES_META.map((bt) => `<option value="${bt.type}">${bt.labelFa.split(" ")[0]}</option>`).join("\n        ")}
      </select>
      <select class="ftb-select" id="ftb-bubble-shape" onchange="changeSelectedShape(this.value)" title="شکل حباب (۴۰ مدل)">
        <option value="">شکل: پیش‌فرض</option>
        ${BUBBLE_SHAPES_40.map((s) => `<option value="${s.id}">${s.index}. ${s.nameFa}</option>`).join("\n        ")}
      </select>
      <select class="ftb-select" id="ftb-bubble-border" onchange="changeSelectedBorder(this.value)" title="خط دور (ساده + ۲۰ مدل نامنظم)">
        <option value="simple">خط دور: ساده</option>
        ${BUBBLE_BORDERS_20.map((b) => `<option value="${b.id}">${b.index}. ${b.nameFa}</option>`).join("\n        ")}
      </select>
      <select class="ftb-select" id="ftb-bubble-tail" onchange="changeSelectedTail(this.value)" title="جهت فلش">
        <option value="tail-bottom-right">پایین-راست</option>
        <option value="tail-bottom-left">پایین-چپ</option>
        <option value="tail-top-right">بالا-راست</option>
        <option value="tail-top-left">بالا-چپ</option>
        <option value="tail-none">بدون فلش</option>
      </select>
      <span class="ftb-sep"></span>
      <button class="ftb-btn" type="button" onclick="adjustBubbleScale(-0.08)" title="کوچکتر کردن حباب">−</button>
      <button class="ftb-btn" type="button" id="ftb-scale-lbl" onclick="resetBubbleScale()" title="اندازه ۱۰۰٪">۱۰۰٪</button>
      <button class="ftb-btn" type="button" onclick="adjustBubbleScale(0.08)" title="بزرگتر کردن حباب">+</button>
      <span class="ftb-sep"></span>
      <button class="ftb-btn" type="button" onclick="adjustSelected('maxWidth', -20)" title="کاهش عرض">↔−</button>
      <button class="ftb-btn" type="button" onclick="adjustSelected('maxWidth', 20)" title="افزایش عرض">↔+</button>
      <button class="ftb-btn" type="button" onclick="adjustSelected('rotate', -3)" title="چرخش چپ">${ICONS.rotateCcw}</button>
      <button class="ftb-btn" type="button" onclick="adjustSelected('rotate', 3)" title="چرخش راست">${ICONS.rotateCw}</button>
    </div>

    <div class="ftb-row ftb-sfx-row" id="ftb-sfx-row" style="display:none">
      <select class="ftb-select" id="ftb-sfx-style" onchange="changeSelectedSfxStyle(this.value)" title="سبک افکت صوتی (۲۰ مدل)">
        ${SFX_STYLES_20.map((s) => `<option value="${s.id}">${s.index}. ${s.nameFa} — ${s.category}</option>`).join("\n        ")}
      </select>
      <button class="ftb-btn" type="button" onclick="adjustSelected('rotate', -3)" title="چرخش چپ">${ICONS.rotateCcw}</button>
      <button class="ftb-btn" type="button" onclick="adjustSelected('rotate', 3)" title="چرخش راست">${ICONS.rotateCw}</button>
    </div>
  </div>

  <div class="floating-text-bar floating-panel-bar" id="floating-panel-bar" onpointerdown="event.stopPropagation()">
    <div class="ftb-row">
      <button class="ftb-btn" type="button" onclick="adjustSelectedPanelZoom(-0.1)" title="کوچک‌نمایی تصویر (Zoom Out)">−</button>
      <input type="range" class="fpb-range" id="fpb-zoom-slider" min="0.4" max="3" step="0.05" value="1" oninput="setSelectedPanelZoom(this.value)" title="بزرگ‌نمایی و کوچک‌نمایی تصویر (۴۰٪ تا ۳۰۰٪)" />
      <button class="ftb-btn" type="button" id="fpb-zoom-lbl" onclick="setSelectedPanelZoom(1)" title="بازنشانی زوم به ۱۰۰٪">۱۰۰٪</button>
      <button class="ftb-btn" type="button" onclick="adjustSelectedPanelZoom(0.1)" title="بزرگ‌نمایی تصویر (Zoom In)">+</button>
      <span class="ftb-sep"></span>
      <button class="ftb-btn" type="button" onclick="nudgeSelectedPanelImage(10, 0)" title="جابه‌جایی تصویر به راست">▶</button>
      <button class="ftb-btn" type="button" onclick="nudgeSelectedPanelImage(-10, 0)" title="جابه‌جایی تصویر به چپ">◀</button>
      <button class="ftb-btn" type="button" onclick="nudgeSelectedPanelImage(0, -10)" title="جابه‌جایی تصویر به بالا">▲</button>
      <button class="ftb-btn" type="button" onclick="nudgeSelectedPanelImage(0, 10)" title="جابه‌جایی تصویر به پایین">▼</button>
      <button class="ftb-btn" type="button" id="fpb-fit-mode" onclick="toggleSelectedPanelFit()" title="نمایش کل تصویر بدون برش / پرکردن کادر">کادر کامل</button>
      <span class="ftb-sep"></span>
      <button class="ftb-btn" type="button" id="fpb-flip-x" onclick="toggleSelectedPanelFlip('x')" title="قرینه افقی تصویر">⇄</button>
      <button class="ftb-btn" type="button" id="fpb-flip-y" onclick="toggleSelectedPanelFlip('y')" title="قرینه عمودی تصویر">⇅</button>
      <button class="ftb-btn" type="button" onclick="adjustSelectedPanelImgRotate(-2)" title="چرخش تصویر به چپ">${ICONS.rotateCcw}</button>
      <button class="ftb-btn" type="button" onclick="adjustSelectedPanelImgRotate(2)" title="چرخش تصویر به راست">${ICONS.rotateCw}</button>
      <span class="ftb-sep"></span>
      <button class="ftb-btn" type="button" onclick="adjustSelectedPanelTone('brightness', -0.08)" title="کاهش روشنایی">☀−</button>
      <button class="ftb-btn" type="button" onclick="adjustSelectedPanelTone('brightness', 0.08)" title="افزایش روشنایی">☀+</button>
      <button class="ftb-btn" type="button" onclick="adjustSelectedPanelTone('contrast', -0.08)" title="کاهش کنتراست">◐−</button>
      <button class="ftb-btn" type="button" onclick="adjustSelectedPanelTone('contrast', 0.08)" title="افزایش کنتراست">◐+</button>
      <span class="ftb-sep"></span>
      <select class="ftb-select" id="fpb-filter" onchange="setSelectedPanelFilter(this.value)" title="فیلتر رنگ تصویر">
        <option value="0">فیلتر: طبیعی</option>
        <option value="1">کنتراست حماسی</option>
        <option value="2">سینمایی گرم</option>
        <option value="3">قدیمی (سپیا)</option>
        <option value="4">سرد و شبانه</option>
        <option value="5">سیاه‌وسفید (نوآر)</option>
      </select>
      <button class="ftb-btn" type="button" onclick="resetSelectedPanelImage()" title="ریست کامل تصویر">${ICONS.rotateCcw} ریست</button>
    </div>

    <div class="ftb-row ftb-bubble-row">
      <button class="ftb-btn" type="button" onclick="addToSelectedPanel('bubble')" title="افزودن حباب">+ حباب</button>
      <button class="ftb-btn" type="button" onclick="addToSelectedPanel('narration')" title="افزودن راوی">+ راوی</button>
      <button class="ftb-btn" type="button" onclick="addToSelectedPanel('sfx')" title="افزودن افکت صوتی">+ افکت</button>
      <span class="ftb-sep"></span>
      <select class="ftb-select" id="fpb-frame" onchange="setSelectedPanelFrame(this.value)" title="حالت قاب و ادغام پنل">
        <option value="default">قاب: استاندارد</option>
        <option value="borderless">بدون قاب (تمام‌صفحه)</option>
        <option value="gold">قاب طلایی کلکسیونی</option>
        <option value="rounded">گوشه گرد نرم</option>
        <option value="fade_bottom">محوِ پایین (ادغام نرم)</option>
        <option value="fade_top">محوِ بالا (ادغام نرم)</option>
        <option value="fade_vignette">محوِ چهارطرف (هاله‌ای)</option>
      </select>
      <select class="ftb-select" id="fpb-overlay" onchange="setSelectedPanelOverlay(this.value)" title="لایه افکت بصری روی پنل">
        <option value="none">لایه بصری: بدون افکت</option>
        <option value="speed_lines">خطوط سرعت اکشن</option>
        <option value="golden_glow">هالهٔ نور حماسی</option>
        <option value="halftone">بافت کمیک Halftone</option>
        <option value="dark_vignette">دود و سایهٔ تاریک</option>
        <option value="sparks">بارش جرقهٔ طلایی</option>
      </select>
      <select class="ftb-select" id="fpb-page-layout" onchange="changeSelectedPanelPageLayout(this.value)" title="تغییر چیدمان کل این صفحه">
        <option value="">چیدمان صفحه…</option>
        <option value="asymmetric_story">نامتقارن (۳ پنل)</option>
        <option value="cinematic_inset">قاب شناور (۳ پنل)</option>
        <option value="diagonal_action">برش مورب (۳ پنل)</option>
        <option value="bleed_merge">ادغام نرم (۲ پنل)</option>
        <option value="grid_quad">چهارخانه (۴ پنل)</option>
        <option value="manga_five">مانگا ۵ پنل</option>
      </select>
      <button class="ftb-btn" type="button" onclick="replaceSelectedPanelImage()" title="بارگذاری تصویر جدید از سیستم">تغییر تصویر</button>
    </div>
  </div>

  <div class="snap-guide snap-guide-v" id="snap-guide-v"></div>
  <div class="snap-guide snap-guide-h" id="snap-guide-h"></div>

  <div class="studio-modal-backdrop" id="find-replace-modal" onclick="if(event.target===this) closeStudioModals()">
    <div class="studio-modal">
      <div class="studio-modal-head">
        <span>جستجو و جایگزینی در کل کتاب</span>
        <button class="ftb-btn" type="button" onclick="closeStudioModals()">×</button>
      </div>
      <div class="studio-modal-body">
        <input id="fr-find" class="studio-input" type="text" placeholder="عبارت مورد جستجو (مثلاً: البرز)" oninput="previewFindMatches()" />
        <input id="fr-replace" class="studio-input" type="text" placeholder="عبارت جایگزین..." />
        <div id="fr-status" class="studio-modal-hint">عبارتی وارد کنید تا تمام متون کتاب بررسی شوند.</div>
        <div class="rail-row">
          <button class="btn primary" style="flex:1" onclick="runReplaceAll()">جایگزینی در کل کتاب</button>
          <button class="btn" onclick="closeStudioModals()">بستن</button>
        </div>
      </div>
    </div>
  </div>

  <div class="studio-modal-backdrop" id="preflight-modal" onclick="if(event.target===this) closeStudioModals()">
    <div class="studio-modal studio-modal-lg">
      <div class="studio-modal-head">
        <span>گزارش بررسی پیش از چاپ (Print Preflight)</span>
        <button class="ftb-btn" type="button" onclick="closeStudioModals()">×</button>
      </div>
      <div class="studio-modal-body" id="preflight-results"></div>
    </div>
  </div>

  <script>${buildEditorScript(storageKey)}</script>
</body>
</html>`;
  }
}
