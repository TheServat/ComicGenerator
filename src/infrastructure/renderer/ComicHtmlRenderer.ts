import { MasterPlan, ProjectConfig } from "../../domain/comic/types";
import { IBookRenderer } from "../../domain/ports/IBookRenderer";
import { buildEditorScript } from "./editorScript";
import { COMIC_BOOK_CSS } from "./styles";
import { renderPageHtml } from "./templates";

export class ComicHtmlRenderer implements IBookRenderer {
  render(
    plan: MasterPlan,
    config: ProjectConfig,
    panelExistsFn: (fileName: string) => boolean,
  ): string {
    const pagesHtml = plan.pages
      .map((page) => renderPageHtml(page, plan.volumeTitle, config, panelExistsFn))
      .join("\n");

    const pageOptions = plan.pages
      .map(
        (p, idx) => `<option value="${idx}">صفحه ${p.pageNumber.toLocaleString("fa-IR")}</option>`,
      )
      .join("");

    const storageKey = `comic_studio_v2_${config.seriesTitle}_${plan.volumeTitle}`;

    return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${config.seriesTitle} - ${plan.volumeTitle}</title>
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Lalezar&family=Vazirmatn:wght@500;700;900&display=swap" rel="stylesheet">
  <style>${COMIC_BOOK_CSS}</style>
</head>
<body class="editor-mode">
  <header class="studio-bar">
    <div class="studio-group">
      <div class="brand-pill">
        <span>${config.seriesTitle}</span>
        <span class="brand-badge">${config.issueBadge}</span>
      </div>
      <div class="segmented">
        <button id="btn-mode-editor" class="seg-btn active" onclick="setMode('editor')">ویرایشگر</button>
        <button id="btn-mode-reader" class="seg-btn" onclick="setMode('reader')">مطالعه</button>
      </div>
    </div>

    <div class="studio-group">
      <div class="segmented">
        <button class="seg-btn active" data-view="scroll" onclick="setViewLayout('scroll', this)">اسکرول</button>
        <button class="seg-btn" data-view="single" onclick="setViewLayout('single', this)">تک‌صفحه</button>
        <button class="seg-btn" data-view="spread" onclick="setViewLayout('spread', this)">دوصفحه</button>
      </div>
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
      <button class="btn btn-icon" onclick="undo()" title="بازگشت (Ctrl+Z)">↩</button>
      <button class="btn btn-icon" onclick="redo()" title="تکرار (Ctrl+Y)">↪</button>
      <button class="btn btn-icon" onclick="toggleGuides()" title="خطوط راهنمای چاپ">⊞</button>
      <div class="dropdown" id="export-dropdown">
        <button class="btn primary" onclick="toggleExportMenu(event)">خروجی و ذخیره ▾</button>
        <div class="dropdown-menu">
          <button class="dropdown-item" onclick="exportProjectJson()"><span>ذخیره فایل چیدمان (برای PDF)</span><span>📤</span></button>
          <button class="dropdown-item" onclick="importProjectJson()"><span>بازیابی چیدمان از JSON</span><span>📥</span></button>
          <button class="dropdown-item" onclick="exportStandaloneHtml()"><span>خروجی HTML نهایی</span><span>💾</span></button>
          <button class="dropdown-item" onclick="window.print()"><span>چاپ / PDF مرورگر</span><span>🖨️</span></button>
          <button class="dropdown-item" style="color:#f87171" onclick="resetLayout()"><span>بازنشانی کامل چیدمان</span><span>↺</span></button>
        </div>
      </div>
    </div>
  </header>

  <aside class="inspector-rail" id="inspector-rail">
    <div id="rail-empty" class="rail-section">
      <div class="rail-title"><span>راهنمای استودیو</span><span>✦</span></div>
      <p style="font-size:11.5px;line-height:1.7;color:var(--text-muted)">
        • برای ویرایش هر متن، روی آن <strong>دابل‌کلیک</strong> کنید.<br/>
        • برای جابه‌جایی، حباب یا شعر را بکشید.<br/>
        • با دو نقطه آبی و طلایی روی حباب، محل خروج و نوک فلش را تنظیم کنید.<br/>
        • برای زوم/کادر تصویر، از دکمه‌های بالای هر پنل استفاده کنید.
      </p>
    </div>

    <div id="rail-selected" style="display:none;flex-direction:column;gap:12px;">
      <div class="rail-section">
        <div class="rail-title"><span>متن و تایپوگرافی</span><button class="btn" style="padding:2px 7px;font-size:10.5px" onclick="editSelectedText()">✏️ ویرایش</button></div>
        <select id="insp-font" class="select-input" onchange="changeSelectedFont(this.value)">
          <option value="'Vazirmatn', sans-serif">فونت وزیرمتن</option>
          <option value="'Lalezar', cursive">فونت لاله‌زار</option>
          <option value="'Amiri', serif">فونت امیری</option>
        </select>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="adjustSelected('fontSize', 1)">فونت +</button>
          <button class="btn" style="flex:1" onclick="adjustSelected('fontSize', -1)">فونت -</button>
        </div>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="setTextAlign('right')">راست</button>
          <button class="btn" style="flex:1" onclick="setTextAlign('center')">وسط</button>
          <button class="btn" style="flex:1" onclick="setTextAlign('left')">چپ</button>
        </div>
      </div>

      <div class="rail-section" id="rail-bubble-section">
        <div class="rail-title"><span>نوع حباب و فلش</span></div>
        <div class="chip-grid" id="insp-bubble-chips">
          <button class="chip-btn" data-type="speech" onclick="changeSelectedType('speech')">💬 گفتار</button>
          <button class="chip-btn" data-type="shout" onclick="changeSelectedType('shout')">💥 فریاد</button>
          <button class="chip-btn" data-type="thought" onclick="changeSelectedType('thought')">💭 فکر</button>
          <button class="chip-btn" data-type="whisper" onclick="changeSelectedType('whisper')">🤫 نجوا</button>
        </div>
        <select id="insp-tail-dir" class="select-input" onchange="changeSelectedTail(this.value)">
          <option value="tail-bottom-right">↘ فلش پایین-راست</option>
          <option value="tail-bottom-left">↙ فلش پایین-چپ</option>
          <option value="tail-top-right">↗ فلش بالا-راست</option>
          <option value="tail-top-left">↖ فلش بالا-چپ</option>
          <option value="tail-none">○ بدون فلش</option>
        </select>
      </div>

      <div class="rail-section">
        <div class="rail-title"><span>رنگ، ابعاد و لایه</span></div>
        <div class="swatch-row">
          <span class="swatch" style="background:#ffffff" title="پیش‌فرض / سفید" onclick="changeSelectedTheme('white')"></span>
          <span class="swatch" style="background:#fef3c7" title="کاغذی" onclick="changeSelectedTheme('parchment')"></span>
          <span class="swatch" style="background:#fef08a" title="زرد فریاد" onclick="changeSelectedTheme('gold')"></span>
          <span class="swatch" style="background:#1e293b" title="تیره" onclick="changeSelectedTheme('dark')"></span>
          <span class="swatch" style="background:#fee2e2" title="قرمز افکت" onclick="changeSelectedTheme('crimson')"></span>
          <button class="btn" style="margin-right:auto;padding:2px 7px;font-size:10px" onclick="changeSelectedTheme('default')">ریست</button>
        </div>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="adjustSelected('maxWidth', 20)">عرض +</button>
          <button class="btn" style="flex:1" onclick="adjustSelected('maxWidth', -20)">عرض -</button>
          <button class="btn" onclick="adjustSelected('rotate', -3)">↺</button>
          <button class="btn" onclick="adjustSelected('rotate', 3)">↻</button>
        </div>
        <div class="rail-row">
          <button class="btn" style="flex:1" onclick="adjustLayer(1)">⬆️ جلو</button>
          <button class="btn" style="flex:1" onclick="adjustLayer(-1)">⬇️ عقب</button>
          <button class="btn" onclick="duplicateSelected()">📋 کپی</button>
          <button class="btn danger" onclick="deleteSelected()">🗑️</button>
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

  <div id="toast" class="toast"></div>

  <script>${buildEditorScript(storageKey)}</script>
</body>
</html>`;
  }
}
