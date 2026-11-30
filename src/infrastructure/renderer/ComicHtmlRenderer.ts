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
      .map((p, idx) => `<option value="${idx}">صفحه ${p.pageNumber}</option>`)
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
      <span class="studio-title">📖 ${config.seriesTitle}</span>
      <button id="btn-mode-editor" class="btn active" onclick="setMode('editor')">✏️ ویرایشگر</button>
      <button id="btn-mode-reader" class="btn secondary" onclick="setMode('reader')">👁️ حالت مطالعه</button>
      <select class="select-input" onchange="setViewLayout(this.value)" title="نحوه نمایش صفحات">
        <option value="scroll">اسکرول عمودی</option>
        <option value="single">تک‌صفحه‌ای (ورق‌زدن)</option>
        <option value="spread">دوصفحه‌ای (کتاب باز)</option>
      </select>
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
      <button class="btn secondary" onclick="toggleGuides()" title="نمایش حاشیه امن چاپ">📏 راهنما</button>
      <button class="btn secondary" onclick="undo()" title="Ctrl+Z">↩️</button>
      <button class="btn secondary" onclick="redo()" title="Ctrl+Y">↪️</button>
      <button class="btn secondary" onclick="exportProjectJson()" title="ذخیره نسخه پشتیبان چیدمان">📤 JSON</button>
      <button class="btn secondary" onclick="importProjectJson()" title="بازیابی چیدمان از JSON">📥</button>
      <button class="btn secondary" onclick="resetLayout()">بازنشانی</button>
      <button class="btn success" onclick="exportStandaloneHtml()">💾 خروجی HTML نهایی</button>
      <button class="btn" onclick="window.print()">🖨️ چاپ / PDF</button>
    </div>
  </header>

  <main id="pages-stage" class="pages-stage mode-scroll">
    ${pagesHtml}
  </main>

  <nav id="reader-nav" class="reader-nav">
    <button class="btn secondary" onclick="prevPage()">▶ صفحه قبل</button>
    <span id="page-counter">1 / ${plan.pages.length}</span>
    <button class="btn secondary" onclick="nextPage()">صفحه بعد ◀</button>
  </nav>

  <aside id="inspector-bar" class="inspector-bar">
    <span style="font-size:12px;color:#fbbf24;font-weight:700;">تنظیمات المان:</span>
    <select id="insp-bubble-type" class="select-input" onchange="changeSelectedType(this.value)">
      <option value="speech">💬 گفتار</option>
      <option value="shout">💥 فریاد</option>
      <option value="thought">💭 فکر</option>
      <option value="whisper">🤫 نجوا</option>
    </select>
    <select id="insp-tail-dir" class="select-input" onchange="changeSelectedTail(this.value)">
      <option value="tail-bottom-right">↘ فلش پایین-راست</option>
      <option value="tail-bottom-left">↙ فلش پایین-چپ</option>
      <option value="tail-top-right">↗ فلش بالا-راست</option>
      <option value="tail-top-left">↖ فلش بالا-چپ</option>
      <option value="tail-none">○ بدون فلش</option>
    </select>
    <button class="btn secondary" onclick="editSelectedText()">✏️ ویرایش متن</button>
    <select id="insp-font" class="select-input" onchange="changeSelectedFont(this.value)" title="فونت">
      <option value="'Vazirmatn', sans-serif">فونت وزیرمتن</option>
      <option value="'Lalezar', cursive">فونت لاله‌زار</option>
      <option value="'Amiri', serif">فونت امیری</option>
    </select>
    <select id="insp-theme" class="select-input" onchange="changeSelectedTheme(this.value)" title="تم رنگ">
      <option value="default">🎨 رنگ پیش‌فرض</option>
      <option value="white">سفید کلاسیک</option>
      <option value="parchment">کاغذی / کاهی</option>
      <option value="gold">زرد فریاد</option>
      <option value="dark">تیره (متن روشن)</option>
      <option value="crimson">قرمز افکت</option>
    </select>
    <button class="btn secondary" onclick="adjustSelected('fontSize', 1)">فونت +</button>
    <button class="btn secondary" onclick="adjustSelected('fontSize', -1)">فونت -</button>
    <button class="btn secondary" onclick="adjustSelected('maxWidth', 20)">عرض +</button>
    <button class="btn secondary" onclick="adjustSelected('maxWidth', -20)">عرض -</button>
    <button class="btn secondary" onclick="adjustSelected('rotate', -3)">↺</button>
    <button class="btn secondary" onclick="adjustSelected('rotate', 3)">↻</button>
    <button class="btn secondary" onclick="adjustLayer(1)" title="آوردن به جلو">⬆️</button>
    <button class="btn secondary" onclick="adjustLayer(-1)" title="فرستادن به عقب">⬇️</button>
    <button class="btn secondary" onclick="duplicateSelected()" title="کپی المان">📋</button>
    <button class="btn danger" onclick="deleteSelected()">🗑️ حذف</button>
  </aside>

  <script>${buildEditorScript(storageKey)}</script>
</body>
</html>`;
  }
}
