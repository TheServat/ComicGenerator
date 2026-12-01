import { buildEan13BarcodeSvg } from "../../domain/comic/barcode";
import { WrapCoverSpec } from "../../domain/comic/printProduction";
import { getComicFontStyles } from "./fonts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Renders a press-ready flat wrap-around cover (back | spine | front) at exact mm size
 * with bleed, trim/fold guides, and crop marks. RTL: front cover on the right.
 */
export function renderWrapCoverHtml(params: {
  spec: WrapCoverSpec;
  seriesTitle: string;
  volumeTitle: string;
  issueBadge: string;
  publisherBadge: string;
  frontImage?: string;
  backImage?: string;
  backBlurb?: string;
  backPoem?: { hemistich1: string; hemistich2: string };
  isbn?: string;
  showGuides?: boolean;
}): string {
  const s = params.spec;
  const z = s.zones;
  const outer = s.binding === "hardcover" ? s.wrapAllowanceMm : s.bleedMm;
  const backW = z.spineStartMm;
  const frontX = z.spineEndMm;
  const frontW = s.totalWidthMm - frontX;
  const spineFontMm = Math.max(3, Math.min(9, s.spineWidthMm * 0.55));
  const guides = params.showGuides !== false;

  const img = (src: string | undefined, fallback: string) =>
    src ? `<img src="${src}" alt="" />` : `<div class="ph">${esc(fallback)}</div>`;

  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8" />
<title>${esc(params.seriesTitle)} — Wrap Cover</title>
${getComicFontStyles()}
<style>
  @page { size: ${s.totalWidthMm}mm ${s.totalHeightMm}mm; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { width: ${s.totalWidthMm}mm; height: ${s.totalHeightMm}mm; background: #0b0d14; font-family: 'Vazirmatn', sans-serif; }
  .sheet { position: relative; width: ${s.totalWidthMm}mm; height: ${s.totalHeightMm}mm; overflow: hidden; direction: ltr; }
  .zone { position: absolute; top: 0; height: 100%; overflow: hidden; }
  .zone img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .ph { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #64748b; font: 600 4mm monospace; background: #1e222b; }
  .back { left: 0; width: ${backW}mm; }
  .back::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(7,8,13,0.55), rgba(7,8,13,0.35) 45%, rgba(7,8,13,0.85)); }
  .back-copy { position: absolute; z-index: 2; left: ${outer + 14}mm; right: 14mm; top: ${outer + 26}mm; direction: rtl; text-align: justify; color: #f1f5f9; font-size: 3.6mm; line-height: 2; }
  .back-copy h3 { font-family: 'Lalezar', cursive; font-size: 9mm; color: #fbbf24; margin-bottom: 4mm; text-align: center; }
  .back-poem { position: absolute; z-index: 2; left: ${outer + 14}mm; right: 14mm; bottom: ${outer + 34}mm; direction: rtl; text-align: center; font-family: 'Amiri', serif; font-size: 4.6mm; color: #fde68a; border: 0.3mm solid rgba(217,179,82,0.6); border-radius: 30mm; padding: 2.5mm 6mm; background: rgba(10,12,18,0.82); }
  .barcode { position: absolute; z-index: 2; left: ${outer + 12}mm; bottom: ${outer + 10}mm; width: 38mm; height: 20mm; background: #fff; border-radius: 1mm; display: flex; align-items: center; justify-content: center; color: #111; font: 700 2.6mm monospace; }
  .back-pub { position: absolute; z-index: 2; right: 14mm; bottom: ${outer + 14}mm; color: #cbd5e1; font-size: 3.2mm; direction: rtl; }
  .spine { left: ${z.spineStartMm}mm; width: ${s.spineWidthMm}mm; background: linear-gradient(90deg, #0a0c12, #1a1410 50%, #0a0c12); display: flex; align-items: center; justify-content: center; }
  .spine-text { writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; direction: rtl; color: #fbbf24; font-family: 'Lalezar', cursive; font-size: ${spineFontMm}mm; letter-spacing: 0.3mm; display: flex; gap: 6mm; align-items: center; }
  .spine-text small { font-family: 'Vazirmatn', sans-serif; font-weight: 700; color: #f8fafc; font-size: ${spineFontMm * 0.62}mm; }
  .front { left: ${frontX}mm; width: ${frontW}mm; }
  .front::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(7,8,13,0.7), transparent 30%, transparent 62%, rgba(7,8,13,0.75)); }
  .front-title { position: absolute; z-index: 2; left: 0; right: ${outer}mm; top: ${outer + 16}mm; text-align: center; direction: rtl; }
  .front-title .badge { display: inline-block; background: #991b1b; color: #fef3c7; border: 0.3mm solid #fbbf24; border-radius: 20mm; padding: 1.2mm 6mm; font-weight: 800; font-size: 3.6mm; }
  .front-title h1 { font-family: 'Lalezar', cursive; font-size: 30mm; line-height: 1; color: #f5c542; text-shadow: 0 1.5mm 0 #120a04, 0 3mm 6mm rgba(0,0,0,0.8); }
  .front-title h2 { display: inline-block; margin-top: 2mm; background: rgba(10,12,18,0.85); color: #f8e7b5; border: 0.3mm solid rgba(217,179,82,0.6); border-radius: 20mm; padding: 1.8mm 8mm; font-size: 5mm; }
  .guide { position: absolute; z-index: 20; pointer-events: none; }
  .g-trim { border: 0.2mm dashed rgba(34,211,238,0.9); }
  .g-fold { top: 0; height: 100%; width: 0; border-left: 0.25mm dashed rgba(236,72,153,0.95); }
  .g-safe { border: 0.2mm dotted rgba(250,204,21,0.8); }
  .crop { position: absolute; z-index: 21; background: #000; }
  .legend { position: absolute; z-index: 22; left: 2mm; top: 1mm; font: 600 2.2mm monospace; color: #22d3ee; direction: ltr; }
  @media print { .no-print { display: none !important; } }
</style>
</head>
<body>
<div class="sheet">
  <div class="zone back">
    ${img(params.backImage, "BACK COVER ART")}
    <div class="back-copy">
      <h3>${esc(params.volumeTitle)}</h3>
      <p>${esc(params.backBlurb || "")}</p>
    </div>
    ${params.backPoem ? `<div class="back-poem">${esc(params.backPoem.hemistich1)} ❖ ${esc(params.backPoem.hemistich2)}</div>` : ""}
    <div class="barcode" style="padding:1mm">${buildEan13BarcodeSvg(params.isbn)}</div>
    <div class="back-pub">${esc(params.publisherBadge)} • ${esc(params.issueBadge)}</div>
  </div>

  <div class="zone spine">
    <div class="spine-text">${esc(params.seriesTitle)} <small>${esc(params.volumeTitle)}</small> <small>${esc(params.publisherBadge)}</small></div>
  </div>

  <div class="zone front">
    ${img(params.frontImage, "FRONT COVER ART")}
    <div class="front-title">
      <span class="badge">${esc(params.issueBadge)}</span>
      <h1>${esc(params.seriesTitle)}</h1>
      <h2>${esc(params.volumeTitle)}</h2>
    </div>
  </div>

  ${
    guides
      ? `<div class="no-print">
    <div class="guide g-trim" style="left:${outer}mm;top:${outer}mm;width:${s.totalWidthMm - outer * 2}mm;height:${s.trimHeightMm}mm"></div>
    <div class="guide g-safe" style="left:${outer + 6}mm;top:${outer + 6}mm;width:${s.trimWidthMm - 12}mm;height:${s.trimHeightMm - 12}mm"></div>
    <div class="guide g-safe" style="left:${frontX + s.hingeMm + 6}mm;top:${outer + 6}mm;width:${s.trimWidthMm - 12}mm;height:${s.trimHeightMm - 12}mm"></div>
    <div class="guide g-fold" style="left:${z.spineStartMm}mm"></div>
    <div class="guide g-fold" style="left:${z.spineEndMm}mm"></div>
    <div class="legend">TOTAL ${s.totalWidthMm}×${s.totalHeightMm}mm | SPINE ${s.spineWidthMm}mm | ${s.pageCount}pp ${s.paper.key} | ${s.binding} | bleed ${s.bleedMm}mm</div>
  </div>`
      : ""
  }
  <div class="crop" style="left:0;top:${outer}mm;width:${Math.max(0, outer - 1)}mm;height:0.2mm"></div>
  <div class="crop" style="right:0;top:${outer}mm;width:${Math.max(0, outer - 1)}mm;height:0.2mm"></div>
  <div class="crop" style="left:0;bottom:${outer}mm;width:${Math.max(0, outer - 1)}mm;height:0.2mm"></div>
  <div class="crop" style="right:0;bottom:${outer}mm;width:${Math.max(0, outer - 1)}mm;height:0.2mm"></div>
</div>
</body>
</html>`;
}
