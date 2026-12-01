import { generateSfxStylesCss } from "../../domain/comic/sfxStyles";

export const COMIC_BOOK_CSS = `
:root {
  --bg-app: #07080d;
  --bg-panel: rgba(13, 15, 22, 0.86);
  --bg-elevated: rgba(24, 27, 38, 0.9);
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-highlight: rgba(255, 255, 255, 0.16);
  --border-focus: #6366f1;
  --text-primary: #f8fafc;
  --text-muted: #94a3b8;
  --accent: #6366f1;
  --accent-glow: rgba(99, 102, 241, 0.35);
  --accent-warm: #f59e0b;
  --ease-spring: cubic-bezier(0.16, 1, 0.3, 1);
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background:
    radial-gradient(ellipse 80% 50% at 50% -10%, rgba(99, 102, 241, 0.16), transparent),
    radial-gradient(ellipse 60% 40% at 85% 20%, rgba(245, 158, 11, 0.06), transparent),
    var(--bg-app);
  color: var(--text-primary);
  font-family: 'Vazirmatn', sans-serif;
  min-height: 100vh;
  padding: 76px 24px 56px;
  transition: padding 0.28s var(--ease-spring);
}
body.editor-mode { padding-left: 304px; }

.ico { width: 15px; height: 15px; flex-shrink: 0; stroke: currentColor; fill: none; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
.ico-sm { width: 13px; height: 13px; }

/* Commercial Studio Top Bar */
.studio-bar {
  position: fixed; top: 0; left: 0; right: 0; height: 54px; z-index: 9999;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.45);
  padding: 0 18px;
  display: flex; justify-content: space-between; align-items: center; gap: 12px;
  backdrop-filter: blur(18px) saturate(160%);
  font-size: 12px;
}
.studio-group { display: flex; align-items: center; gap: 8px; }
.brand-pill {
  display: flex; align-items: center; gap: 9px;
  font-weight: 800; font-size: 13.5px; color: var(--text-primary);
  padding-left: 12px; border-left: 1px solid var(--border-subtle);
}
.brand-logo {
  width: 26px; height: 26px; border-radius: 8px;
  background: linear-gradient(135deg, #6366f1, #f59e0b);
  display: flex; align-items: center; justify-content: center;
  color: #fff; box-shadow: 0 2px 10px var(--accent-glow);
}

/* Segmented Controls */
.segmented {
  display: inline-flex; background: rgba(15, 17, 26, 0.9);
  border: 1px solid var(--border-subtle); border-radius: 9px; padding: 3px; gap: 2px;
}
.seg-btn {
  background: transparent; color: var(--text-muted); border: none;
  padding: 5px 11px; border-radius: 6px; font-family: inherit;
  font-size: 11.5px; font-weight: 600; cursor: pointer;
  display: inline-flex; align-items: center; gap: 5px;
  transition: all 0.2s var(--ease-spring);
}
.seg-btn:hover { color: var(--text-primary); }
.seg-btn.active {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  color: #fff; box-shadow: 0 2px 10px var(--accent-glow);
}

/* Buttons & Inputs */
.btn {
  background: var(--bg-elevated); color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  padding: 6px 11px; border-radius: 8px; font-family: inherit;
  font-weight: 600; cursor: pointer; font-size: 11.5px;
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  transition: all 0.18s var(--ease-spring);
}
.btn:hover { background: rgba(36, 40, 56, 0.95); border-color: var(--border-highlight); transform: translateY(-1px); }
.btn:active { transform: translateY(0) scale(0.97); }
.btn.primary {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  border-color: rgba(255,255,255,0.18); color: #fff;
  box-shadow: 0 4px 14px var(--accent-glow);
}
.btn.primary:hover { filter: brightness(1.08); }
.btn.danger { color: #f87171; border-color: rgba(248, 113, 113, 0.25); }
.btn.danger:hover { background: rgba(239, 68, 68, 0.16); border-color: rgba(248, 113, 113, 0.45); }
.btn-icon { padding: 6px 8px; min-width: 32px; }

.select-input {
  background: var(--bg-elevated); color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  padding: 6px 9px; border-radius: 8px; font-family: inherit; font-size: 11.5px;
  outline: none; cursor: pointer; transition: border-color 0.18s;
}
.select-input:hover { border-color: var(--border-highlight); }
.select-input:focus { border-color: var(--border-focus); }

/* Export Dropdown */
.dropdown { position: relative; }
.dropdown-menu {
  opacity: 0; pointer-events: none; transform: translateY(-6px) scale(0.97);
  position: absolute; top: calc(100% + 8px); left: 0; min-width: 225px;
  background: rgba(15, 17, 25, 0.97); border: 1px solid var(--border-highlight);
  border-radius: 12px; padding: 6px; box-shadow: 0 20px 48px rgba(0,0,0,0.75);
  backdrop-filter: blur(18px);
  display: flex; flex-direction: column; gap: 3px; z-index: 10000;
  transition: all 0.2s var(--ease-spring);
}
.dropdown.open .dropdown-menu { opacity: 1; pointer-events: auto; transform: translateY(0) scale(1); }
.dropdown-item {
  width: 100%; text-align: right; background: transparent; color: var(--text-primary);
  border: none; padding: 8px 10px; border-radius: 7px; font-family: inherit;
  font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: space-between;
  transition: background 0.15s;
}
.dropdown-item:hover { background: rgba(99, 102, 241, 0.18); }

/* Docked Commercial Inspector Rail */
.inspector-rail {
  position: fixed; top: 54px; left: 0; bottom: 0; width: 280px; z-index: 9990;
  background: var(--bg-panel); border-right: 1px solid var(--border-subtle);
  backdrop-filter: blur(18px) saturate(160%);
  padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px;
  transform: translateX(-100%); opacity: 0; pointer-events: none;
  transition: transform 0.28s var(--ease-spring), opacity 0.22s ease;
}
body.editor-mode .inspector-rail { transform: translateX(0); opacity: 1; pointer-events: auto; }
.rail-section {
  background: rgba(255,255,255,0.025); border: 1px solid var(--border-subtle);
  border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 10px;
  transition: border-color 0.2s;
}
.rail-section:hover { border-color: rgba(255,255,255,0.12); }
.rail-title {
  font-size: 11px; font-weight: 700; color: var(--text-muted);
  display: flex; justify-content: space-between; align-items: center;
}
.rail-title-label { display: inline-flex; align-items: center; gap: 6px; color: #cbd5e1; }
.rail-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.chip-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
.chip-btn {
  background: var(--bg-elevated); color: var(--text-muted);
  border: 1px solid var(--border-subtle); border-radius: 7px;
  padding: 6px 7px; font-family: inherit; font-size: 11px; font-weight: 600;
  cursor: pointer; text-align: center;
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  transition: all 0.16s var(--ease-spring);
}
.chip-btn:hover { color: var(--text-primary); border-color: var(--border-highlight); transform: translateY(-1px); }
.chip-btn.active { background: rgba(99,102,241,0.22); color: #a5b4fc; border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }

.swatch-row { display: flex; gap: 8px; align-items: center; }
.swatch {
  width: 22px; height: 22px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.25);
  cursor: pointer; transition: transform 0.16s var(--ease-spring), box-shadow 0.16s;
}
.swatch:hover { transform: scale(1.16); }
.swatch.active { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-glow); }

@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
#rail-selected[style*="flex"] .rail-section { animation: fadeSlideUp 0.22s var(--ease-spring); }

/* Toast Notification */
.toast {
  position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%) translateY(16px);
  background: rgba(15, 17, 25, 0.96); color: var(--text-primary);
  border: 1px solid var(--border-highlight); border-radius: 999px;
  padding: 8px 18px; font-size: 12px; font-weight: 600;
  box-shadow: 0 12px 32px rgba(0,0,0,0.65); backdrop-filter: blur(12px);
  opacity: 0; pointer-events: none; transition: all 0.25s var(--ease-spring); z-index: 10001;
}
.toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

/* Floating Context Typography & Bubble Toolbar (Notion / Figma style) */
.floating-text-bar {
  display: none; position: fixed; top: 0; left: 0; z-index: 10002;
  background: rgba(15, 17, 25, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 10px;
  padding: 5px 7px;
  flex-direction: column; gap: 5px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(99, 102, 241, 0.25);
  backdrop-filter: blur(14px);
  direction: rtl;
  max-width: calc(100vw - 24px);
}
.floating-text-bar.visible { display: flex; }
.ftb-row { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; }
.ftb-bubble-row, .ftb-sfx-row {
  padding-top: 5px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.ftb-btn {
  background: transparent; color: #e2e8f0; border: none;
  border-radius: 6px; min-width: 26px; height: 26px; padding: 0 6px;
  font-size: 11.5px; font-weight: 700; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
  font-family: inherit; transition: background 0.12s ease, color 0.12s ease;
}
.ftb-btn:hover { background: rgba(99, 102, 241, 0.28); color: #fff; }
.ftb-btn.active { background: #6366f1; color: #fff; }
.ftb-btn.ftb-danger { color: #f87171; }
.ftb-btn.ftb-danger:hover { background: rgba(239, 68, 68, 0.24); color: #fecaca; }
.ftb-select {
  background: #181b28; color: #f8fafc; border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 6px; height: 26px; padding: 0 6px; font-size: 11px;
  font-family: inherit; cursor: pointer;
}
.ftb-color {
  width: 24px; height: 24px; border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px; background: transparent; padding: 1px; cursor: pointer;
}
.ftb-sep { width: 1px; height: 16px; background: rgba(255, 255, 255, 0.12); margin: 0 2px; }
.fpb-range { width: 78px; accent-color: #6366f1; cursor: pointer; height: 16px; }

/* Pages Stage & View Modes */
.pages-stage {
  display: flex; flex-direction: column; align-items: center; gap: 36px;
  transform-origin: top center; transition: transform 0.15s ease;
}
.pages-stage.mode-spread {
  display: grid; grid-template-columns: repeat(2, 794px); gap: 6px; justify-content: center;
}
.pages-stage.mode-spread .comic-page:nth-child(odd) {
  box-shadow:
    inset 18px 0 32px -12px rgba(8, 10, 16, 0.55),
    0 32px 80px rgba(0, 0, 0, 0.85),
    0 0 0 1px rgba(255, 255, 255, 0.06);
}
.pages-stage.mode-spread .comic-page:nth-child(even) {
  box-shadow:
    inset -18px 0 32px -12px rgba(8, 10, 16, 0.55),
    0 32px 80px rgba(0, 0, 0, 0.85),
    0 0 0 1px rgba(255, 255, 255, 0.06);
}
.pages-stage.mode-single .comic-page { display: none; }
.pages-stage.mode-single .comic-page.active-page {
  display: block;
  animation: pageReveal 0.34s var(--ease-spring);
}
.pages-stage.mode-single .comic-page.foreword-page.active-page,
.pages-stage.mode-single .comic-page.colophon-page.active-page,
.pages-stage.mode-single .comic-page.guide-page.active-page,
.pages-stage.mode-single .comic-page.glossary-page.active-page {
  display: flex;
}
@keyframes pageReveal {
  from { opacity: 0; transform: translateY(10px) scale(0.99); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.reader-nav {
  display: none; position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 9998;
  background: var(--bg-panel); border: 1px solid var(--border-subtle);
  padding: 7px 16px; border-radius: 999px; gap: 14px; align-items: center;
  box-shadow: 0 10px 30px rgba(0,0,0,0.6); backdrop-filter: blur(12px);
}
.reader-nav.visible { display: flex; }

/* Prestige Modern Comic Page Frame */
.comic-page {
  position: relative; width: 794px; height: 1123px;
  background: #faf8f4;
  background-image:
    radial-gradient(rgba(15, 23, 42, 0.025) 1px, transparent 0),
    linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(244,239,230,0.4) 100%);
  background-size: 16px 16px, 100% 100%;
  padding: 18px;
  border-radius: 4px;
  box-shadow:
    0 32px 80px rgba(0,0,0,0.85),
    0 0 0 1px rgba(255,255,255,0.06);
  overflow: hidden; page-break-after: always;
}
body.show-guides .comic-page::after {
  content: ""; position: absolute; inset: 28px;
  border: 1px dashed rgba(59, 130, 246, 0.55); pointer-events: none; z-index: 90;
}
body.editor-mode .panel-slot.panel-selected {
  outline: 2px solid #6366f1;
  outline-offset: 2px;
}
.panel-slot.frame-borderless { border: none !important; box-shadow: none !important; }
.panel-slot.frame-gold { border: 3px solid #d97706 !important; box-shadow: 0 0 0 2px #faf8f4, 0 10px 24px rgba(180, 83, 9, 0.35) !important; }
.panel-slot.frame-rounded { border-radius: 18px !important; }
.panel-slot.frame-rounded .panel-media-wrap { border-radius: 16px; }
.panel-slot.frame-fade-bottom { border: none !important; box-shadow: none !important; background: transparent !important; }
.panel-slot.frame-fade-bottom .panel-media-wrap {
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 76%, transparent 100%);
  mask-image: linear-gradient(to bottom, #000 0%, #000 76%, transparent 100%);
}
.panel-slot.frame-fade-top { border: none !important; box-shadow: none !important; background: transparent !important; }
.panel-slot.frame-fade-top .panel-media-wrap {
  -webkit-mask-image: linear-gradient(to top, #000 0%, #000 76%, transparent 100%);
  mask-image: linear-gradient(to top, #000 0%, #000 76%, transparent 100%);
}
.panel-slot.frame-fade-vignette { border: none !important; box-shadow: none !important; background: transparent !important; }
.panel-slot.frame-fade-vignette .panel-media-wrap {
  -webkit-mask-image: radial-gradient(ellipse 84% 84% at 50% 50%, #000 62%, transparent 100%);
  mask-image: radial-gradient(ellipse 84% 84% at 50% 50%, #000 62%, transparent 100%);
}
body.editor-mode .panel-slot.panel-drop-over {
  outline: 3px dashed #22c55e !important;
  outline-offset: -3px;
  filter: brightness(1.12);
}

/* Comic Visual Overlays on Panels */
.panel-media-wrap::after {
  content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 3; display: none;
}
.panel-slot.overlay-speed-lines .panel-media-wrap::after {
  display: block;
  background: repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.22) 0deg 2deg, transparent 2deg 9deg);
  -webkit-mask-image: radial-gradient(circle at 50% 50%, transparent 34%, #000 78%);
  mask-image: radial-gradient(circle at 50% 50%, transparent 34%, #000 78%);
}
.panel-slot.overlay-golden-glow .panel-media-wrap::after {
  display: block;
  background: radial-gradient(circle at 50% 25%, rgba(251, 191, 36, 0.36) 0%, rgba(245, 158, 11, 0.1) 48%, transparent 78%);
  mix-blend-mode: screen;
}
.panel-slot.overlay-halftone .panel-media-wrap::after {
  display: block;
  background-image: radial-gradient(rgba(15, 23, 42, 0.24) 1.2px, transparent 1.2px);
  background-size: 6px 6px;
}
.panel-slot.overlay-dark-vignette .panel-media-wrap::after {
  display: block;
  background: radial-gradient(ellipse at center, transparent 42%, rgba(7, 8, 13, 0.72) 100%);
}
.panel-slot.overlay-sparks .panel-media-wrap::after {
  display: block;
  background-image:
    radial-gradient(circle at 18% 28%, rgba(253, 224, 71, 0.9) 0 2px, transparent 4px),
    radial-gradient(circle at 76% 22%, rgba(251, 146, 60, 0.85) 0 2.5px, transparent 5px),
    radial-gradient(circle at 64% 68%, rgba(254, 240, 138, 0.9) 0 1.8px, transparent 4px),
    radial-gradient(circle at 28% 76%, rgba(249, 115, 22, 0.85) 0 2.2px, transparent 5px),
    radial-gradient(circle at 86% 54%, rgba(253, 224, 71, 0.8) 0 2px, transparent 4px);
}

/* Smart Magnetic Snap Guides */
.snap-guide { display: none; position: fixed; z-index: 10001; pointer-events: none; }
.snap-guide.active { display: block; }
.snap-guide-v { top: 0; bottom: 0; width: 1px; background: rgba(236, 72, 153, 0.85); box-shadow: 0 0 6px rgba(236, 72, 153, 0.65); }
.snap-guide-h { left: 0; right: 0; height: 1px; background: rgba(236, 72, 153, 0.85); box-shadow: 0 0 6px rgba(236, 72, 153, 0.65); }

/* Studio Modals (Find/Replace & Print Preflight) */
.studio-modal-backdrop {
  display: none; position: fixed; inset: 0; z-index: 10010;
  background: rgba(5, 6, 10, 0.72); backdrop-filter: blur(6px);
  align-items: center; justify-content: center; direction: rtl;
}
.studio-modal-backdrop.open { display: flex; }
.studio-modal {
  width: 420px; max-width: calc(100vw - 24px);
  background: #11131c; border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.8); overflow: hidden;
}
.studio-modal-lg { width: 580px; }
.studio-modal-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 13px; font-weight: 800; color: #f8fafc;
}
.studio-modal-body {
  padding: 14px 16px; display: flex; flex-direction: column; gap: 10px;
  max-height: 70vh; overflow-y: auto;
}
.studio-input {
  width: 100%; background: #0a0c12; color: #f8fafc;
  border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 8px;
  padding: 8px 11px; font-family: inherit; font-size: 12.5px;
}
.studio-modal-hint { font-size: 11.5px; color: #94a3b8; }
.preflight-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px; padding: 8px 10px; font-size: 11.5px; cursor: pointer;
}
.preflight-item:hover { border-color: #6366f1; background: rgba(99, 102, 241, 0.12); }
.preflight-ok {
  background: rgba(34, 197, 94, 0.12); border: 1px solid rgba(34, 197, 94, 0.35);
  color: #86efac; border-radius: 10px; padding: 12px; font-size: 12.5px; font-weight: 700; text-align: center;
}
.panel-media-wrap.pan-active { cursor: move; outline: 2px solid #22c55e; }
.panel-media-wrap.pan-active .panel-img { pointer-events: none; }

/* Cinema-Grade Front & Back Covers */
.cover-page { padding: 0; background: #07080d; }
.cover-art { width: 100%; height: 100%; position: relative; }
.cover-art::before {
  content: ""; position: absolute; inset: 0; z-index: 6; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(7, 8, 13, 0.72) 0%, rgba(7, 8, 13, 0.14) 28%, rgba(7, 8, 13, 0.04) 55%, rgba(7, 8, 13, 0.78) 100%),
    radial-gradient(ellipse at center, transparent 52%, rgba(7, 8, 13, 0.55) 100%);
}
.back-cover-page .cover-art::before {
  background:
    linear-gradient(180deg, rgba(7, 8, 13, 0.58) 0%, rgba(7, 8, 13, 0.45) 50%, rgba(7, 8, 13, 0.88) 100%),
    radial-gradient(ellipse at center, rgba(7, 8, 13, 0.25) 0%, rgba(7, 8, 13, 0.75) 100%);
}

/* Sleek Obsidian-Gold Corner Seal */
.cover-corner-box {
  position: absolute; top: 22px; right: 22px; z-index: 25;
  width: 84px;
  background: rgba(10, 12, 18, 0.86);
  border: 1px solid rgba(217, 179, 82, 0.55);
  border-radius: 10px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12px);
  text-align: center; color: #f8fafc; padding: 7px 6px;
}
.cover-corner-box .pub {
  font-size: 9.5px; font-weight: 700; color: #cbd5e1; letter-spacing: 0.3px;
  border-bottom: 1px solid rgba(217, 179, 82, 0.28); padding-bottom: 4px;
}
.cover-corner-box .issue {
  font-size: 14px; font-weight: 900; color: #fbbf24; padding: 5px 0;
}
.cover-corner-box .price {
  font-size: 9.5px; font-weight: 600; color: #94a3b8;
  border-top: 1px solid rgba(217, 179, 82, 0.28); padding-top: 4px;
}

/* Prestige Cover Masthead */
.cover-masthead {
  position: absolute; top: 28px; left: 50%; transform: translateX(-50%);
  text-align: center; z-index: 20; width: 76%;
}
.issue-badge {
  display: inline-block;
  background: linear-gradient(135deg, rgba(185, 28, 28, 0.92), rgba(127, 29, 29, 0.95));
  color: #fef3c7;
  border: 1px solid rgba(251, 191, 36, 0.65);
  border-radius: 999px;
  padding: 4px 18px; font-weight: 800; font-size: 12.5px;
  letter-spacing: 0.4px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
  margin-bottom: 6px;
}
.series-title {
  font-family: 'Lalezar', cursive; font-size: 100px; line-height: 0.94;
  background: linear-gradient(180deg, #fff8dc 0%, #f5c542 48%, #c98612 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 5px 0 rgba(18, 10, 4, 0.95)) drop-shadow(0 14px 28px rgba(0, 0, 0, 0.85));
}
.volume-subtitle {
  display: inline-block; margin-top: 8px;
  background: rgba(10, 12, 18, 0.84);
  color: #f8e7b5;
  border: 1px solid rgba(217, 179, 82, 0.55);
  border-radius: 999px;
  padding: 7px 24px; font-weight: 700; font-size: 16.5px;
  backdrop-filter: blur(12px);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.65);
}
.cover-poem-ribbon {
  position: absolute; bottom: 28px; left: 50%; transform: translateX(-50%);
  background: rgba(10, 12, 18, 0.88);
  border: 1px solid rgba(217, 179, 82, 0.58);
  border-radius: 999px;
  color: #fde68a; padding: 10px 28px;
  font-family: 'Amiri', serif; font-size: 20px; white-space: nowrap;
  backdrop-filter: blur(14px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  z-index: 20;
}
.cover-poem-ribbon .sep { color: #d4af37; margin: 0 10px; font-size: 13px; }

/* Collector's Edition Back Cover */
.back-cover-center {
  position: absolute; top: 38%; left: 50%; transform: translate(-50%, -50%);
  z-index: 20; text-align: center; width: 78%;
  background: rgba(10, 12, 18, 0.76);
  border: 1px solid rgba(217, 179, 82, 0.45);
  border-radius: 18px; padding: 28px 32px;
  backdrop-filter: blur(14px);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.75);
}
.back-cover-kicker {
  display: inline-block; font-family: 'Lalezar', cursive; font-size: 46px; line-height: 1;
  background: linear-gradient(180deg, #fff8dc 0%, #f5c542 60%, #c98612 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  margin-bottom: 8px;
}
.back-cover-title { font-size: 18px; font-weight: 700; color: #f1f5f9; line-height: 1.6; }
.back-cover-divider {
  margin-top: 14px; display: flex; align-items: center; justify-content: center; gap: 12px; color: #d4af37;
}
.back-cover-divider::before, .back-cover-divider::after {
  content: ""; width: 64px; height: 1px; background: linear-gradient(90deg, transparent, rgba(217, 179, 82, 0.65), transparent);
}
.back-cover-poem { bottom: 72px; }
.back-cover-colophon {
  position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 20;
  display: inline-flex; align-items: center; gap: 10px;
  font-size: 12px; font-weight: 600; color: rgba(241, 245, 249, 0.8);
  letter-spacing: 0.4px;
}
.back-cover-colophon .dot { color: #d4af37; }

/* Prestige Collector's Foreword Page (سرآغاز) */
.foreword-page {
  background:
    radial-gradient(ellipse 90% 60% at 50% 0%, rgba(217, 179, 82, 0.14), transparent 65%),
    linear-gradient(180deg, #0d1018 0%, #131826 55%, #0b0d14 100%);
  padding: 36px;
  display: flex; align-items: stretch; justify-content: center;
}
.foreword-frame {
  width: 100%; height: 100%;
  border: 1.5px solid rgba(217, 179, 82, 0.48);
  border-radius: 16px;
  background: rgba(15, 19, 30, 0.72);
  box-shadow: inset 0 0 0 8px rgba(10, 12, 18, 0.45), inset 0 0 0 9px rgba(217, 179, 82, 0.22);
  padding: 52px 58px 46px;
  display: flex; flex-direction: column; justify-content: space-between;
  color: #f1f5f9;
}
.foreword-header { text-align: center; }
.foreword-kicker {
  display: inline-block; font-size: 12.5px; font-weight: 700; color: #fbbf24;
  border: 1px solid rgba(251, 191, 36, 0.4); border-radius: 999px;
  padding: 4px 18px; margin-bottom: 14px; background: rgba(251, 191, 36, 0.08);
}
.foreword-title {
  font-family: 'Lalezar', cursive; font-size: 56px; line-height: 1.05;
  background: linear-gradient(180deg, #fff8dc 0%, #f5c542 55%, #c98612 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
}
.foreword-subtitle {
  margin-top: 6px; font-size: 16px; font-weight: 600; color: #cbd5e1;
}
.foreword-divider {
  margin: 18px auto 0; display: flex; align-items: center; justify-content: center; gap: 14px; color: #d4af37;
}
.foreword-divider::before, .foreword-divider::after {
  content: ""; width: 96px; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(217, 179, 82, 0.65), transparent);
}
.foreword-quote {
  margin: 16px auto 6px; text-align: center;
  font-family: 'Amiri', serif; font-size: 21px; color: #fde68a;
  background: rgba(217, 179, 82, 0.07);
  border: 1px solid rgba(217, 179, 82, 0.32);
  border-radius: 999px; padding: 10px 26px;
}
.foreword-body {
  display: flex; flex-direction: column; gap: 18px;
  font-size: 15.8px; line-height: 2.05; color: #e2e8f0; text-align: justify;
}
.foreword-salutation {
  font-size: 17.5px; font-weight: 800; color: #fde68a;
}
.foreword-signature {
  margin-top: 18px; padding-top: 20px;
  border-top: 1px solid rgba(217, 179, 82, 0.25);
  text-align: left; display: flex; flex-direction: column; align-items: flex-end; gap: 4px;
}
.foreword-author-label { font-size: 12.5px; color: #94a3b8; }
.foreword-author-name {
  font-family: 'Amiri', 'Vazirmatn', serif; font-size: 28px; font-weight: 700; color: #fbbf24;
}
.foreword-meta { font-size: 11.5px; color: #94a3b8; margin-top: 2px; }

/* Collector's Bubble & Reading Guide Page */
.guide-page {
  background:
    radial-gradient(ellipse 85% 55% at 50% 0%, rgba(99, 102, 241, 0.14), transparent 65%),
    linear-gradient(180deg, #0c101a 0%, #121726 55%, #0a0d15 100%);
  padding: 28px;
  display: flex; align-items: stretch; justify-content: center;
}
.guide-frame {
  width: 100%; height: 100%;
  border: 1.5px solid rgba(217, 179, 82, 0.45);
  border-radius: 16px;
  background: rgba(15, 19, 30, 0.78);
  padding: 26px 28px 22px;
  display: flex; flex-direction: column; gap: 14px;
  color: #f1f5f9;
}
.guide-header { text-align: center; }
.guide-title {
  font-family: 'Lalezar', cursive; font-size: 36px; line-height: 1.1;
  background: linear-gradient(180deg, #fff8dc 0%, #f5c542 55%, #c98612 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
}
.guide-sub { font-size: 13px; color: #cbd5e1; margin-top: 4px; }
.guide-grid {
  flex: 1; display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 14px;
  align-content: start;
}
.guide-card {
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(217, 179, 82, 0.2);
  border-radius: 12px; padding: 10px 12px;
  display: flex; flex-direction: column; gap: 6px;
}
.guide-preview {
  position: relative; height: 82px; display: flex; align-items: center; justify-content: center;
}
.guide-svg {
  position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible;
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35));
}
.guide-sample {
  position: relative; z-index: 2; font-size: 10px; font-weight: 700;
  text-align: center; max-width: 66%; padding: 0 10px; line-height: 1.45;
  transform: translateY(-3px);
}
body.editor-mode .inline-editable {
  cursor: pointer; border-radius: 4px; transition: outline-color 0.15s ease;
}
body.editor-mode .inline-editable:hover {
  outline: 1px dashed rgba(99, 102, 241, 0.55); outline-offset: 3px;
}
body.editor-mode .inline-editable.selected {
  outline: 2px solid #6366f1; outline-offset: 3px;
}
.guide-name { font-size: 12.5px; font-weight: 800; color: #fde68a; }
.guide-desc { font-size: 11px; color: #cbd5e1; line-height: 1.5; }

/* Collector's Glossary & Mythology Page */
.glossary-page {
  background:
    radial-gradient(ellipse 90% 55% at 50% 0%, rgba(217, 179, 82, 0.14), transparent 65%),
    linear-gradient(180deg, #0b0f19 0%, #121726 58%, #090c14 100%);
  padding: 28px;
  display: flex; align-items: stretch; justify-content: center;
}
.glossary-frame {
  width: 100%; height: 100%;
  border: 1.5px solid rgba(217, 179, 82, 0.48);
  border-radius: 16px;
  background: rgba(13, 17, 28, 0.84);
  padding: 26px 28px 24px;
  display: flex; flex-direction: column; gap: 18px;
  color: #f1f5f9;
}
.glossary-header { text-align: center; }
.glossary-title {
  font-family: 'Lalezar', cursive; font-size: 36px; line-height: 1.15;
  background: linear-gradient(180deg, #fff8dc 0%, #f5c542 55%, #c98612 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
}
.glossary-sub { font-size: 13.5px; color: #cbd5e1; margin-top: 6px; }
.glossary-grid {
  flex: 1; display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px;
  align-content: start;
}
.glossary-card {
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.04) 0%, rgba(217, 179, 82, 0.03) 100%);
  border: 1px solid rgba(217, 179, 82, 0.24);
  border-right: 3px solid #d4af37;
  border-radius: 12px;
  padding: 13px 15px;
  display: flex; flex-direction: column; gap: 7px;
}
.glossary-card-top {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  border-bottom: 1px solid rgba(217, 179, 82, 0.14);
  padding-bottom: 6px;
}
.glossary-term {
  font-family: 'Amiri', 'Vazirmatn', serif; font-size: 19px; font-weight: 800; color: #fde68a;
  margin: 0;
}
.glossary-cat {
  font-size: 10.5px; font-weight: 700; color: #c7d2fe;
  background: rgba(99, 102, 241, 0.16); border: 1px solid rgba(129, 140, 248, 0.35);
  border-radius: 999px; padding: 2px 9px; white-space: nowrap;
}
.glossary-exp {
  font-size: 12.2px; line-height: 1.72; color: #e2e8f0; margin: 0;
}

/* Collector's Colophon / شناسنامه Page */
.colophon-page {
  background:
    radial-gradient(ellipse 80% 50% at 50% 0%, rgba(217, 179, 82, 0.12), transparent 65%),
    linear-gradient(180deg, #0b0e17 0%, #111624 55%, #090c14 100%);
  padding: 34px;
  display: flex; align-items: stretch; justify-content: center;
}
.colophon-frame {
  width: 100%; height: 100%;
  border: 1.5px solid rgba(217, 179, 82, 0.48);
  border-radius: 16px;
  background: rgba(12, 16, 26, 0.86);
  padding: 34px 40px;
  display: flex; flex-direction: column; justify-content: space-between;
  color: #f1f5f9;
}
.colophon-header { text-align: center; }
.colophon-title {
  font-family: 'Lalezar', cursive; font-size: 36px; line-height: 1.15;
  background: linear-gradient(180deg, #fff8dc 0%, #f5c542 55%, #c98612 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
}
.colophon-card {
  border: 1px solid rgba(217, 179, 82, 0.25);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.03);
  padding: 18px 22px;
  display: flex; flex-direction: column; gap: 11px;
}
.colophon-row {
  display: flex; justify-content: space-between; gap: 16px;
  border-bottom: 1px dashed rgba(217, 179, 82, 0.16);
  padding-bottom: 8px; font-size: 13.5px;
}
.colophon-row:last-child { border-bottom: none; padding-bottom: 0; }
.colophon-label { color: #94a3b8; font-weight: 700; white-space: nowrap; }
.colophon-value { color: #fde68a; font-weight: 700; text-align: left; }
.colophon-notice {
  font-size: 13px; line-height: 1.85; color: #cbd5e1; text-align: justify;
  padding: 12px 16px; border-right: 3px solid #d4af37;
  background: rgba(217, 179, 82, 0.06); border-radius: 8px;
}
.colophon-bottom {
  display: flex; align-items: center; justify-content: space-between; gap: 20px;
  padding-top: 12px; border-top: 1px solid rgba(217, 179, 82, 0.22);
}
.colophon-poem {
  font-family: 'Amiri', serif; font-size: 16px; color: #fde68a; line-height: 1.75; flex: 1;
}
.colophon-barcode-box {
  width: 170px; height: 74px; padding: 4px; background: #fff; border-radius: 6px;
  flex-shrink: 0; border: 1px solid rgba(217, 179, 82, 0.6);
}

/* Inner Comic Canvas & Panels */
.comic-canvas { position: relative; width: 100%; height: 100%; }
.panel-slot { position: relative; overflow: visible; background: #18181b; }
.panel-media-wrap { width: 100%; height: 100%; overflow: hidden; position: relative; z-index: 1; }
body.editor-mode .panel-media-wrap { cursor: grab; }
body.editor-mode .panel-media-wrap:active { cursor: grabbing; }
.panel-img {
  width: 100%; height: 100%; object-fit: cover; object-position: 50% 18%; display: block;
  user-select: none; -webkit-user-drag: none; transition: transform 0.1s ease;
}
.cover-art .panel-img { object-position: 50% 25%; }
.panel-placeholder {
  width: 100%; height: 100%; background: #1e222b; color: #9ca3af;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 6px; font-family: monospace; font-size: 13px; text-align: center; padding: 12px;
}
.panel-placeholder code { color: #fbbf24; }

/* Minimal Panel Hover Quick-Add */
.panel-add-bar {
  display: none; position: absolute; top: 8px; left: 8px; z-index: 45;
  background: rgba(12, 14, 20, 0.88); border: 1px solid rgba(255,255,255,0.14);
  border-radius: 7px; padding: 3px 5px; gap: 3px; backdrop-filter: blur(8px);
}
body.editor-mode .panel-slot:hover .panel-add-bar { display: flex; }
body.editor-mode .panel-slot.panel-selected .panel-add-bar { display: none !important; }
.mini-add-btn {
  background: transparent; color: #e2e8f0; border: none; border-radius: 4px;
  padding: 3px 6px; font-size: 10.5px; font-family: inherit; font-weight: 600; cursor: pointer;
}
.mini-add-btn:hover { background: rgba(59, 130, 246, 0.28); color: #fff; }

/* Layouts — Modern Prestige Artistic Framing & Seamless Blending */
.layout-bleed-merge {
  position: relative; width: 100%; height: 100%;
  border: 2px solid #0e1015; border-radius: 6px; overflow: hidden;
  background: #0e1015;
  box-shadow: 0 10px 26px rgba(10, 12, 18, 0.18);
}
.layout-bleed-merge .panel-slot { background: transparent; }
.bleed-top { position: absolute; top: 0; left: 0; right: 0; height: 53%; }
.bleed-top .panel-media-wrap {
  z-index: 2;
  -webkit-mask-image: linear-gradient(to bottom, black 82%, transparent 100%);
  mask-image: linear-gradient(to bottom, black 82%, transparent 100%);
}
.bleed-bottom { position: absolute; bottom: 0; left: 0; right: 0; height: 53%; }
.bleed-bottom .panel-media-wrap { z-index: 1; }
.bleed-bottom .panel-img { object-position: 50% 24%; }

.layout-cinematic-inset { position: relative; width: 100%; height: 100%; display: grid; grid-template-rows: 67.5% 31%; gap: 1.5%; }
.inset-bg, .inset-bottom {
  border: 2px solid #0e1015; border-radius: 6px;
  box-shadow: 0 8px 20px rgba(10, 12, 18, 0.16);
}
.inset-bg .panel-media-wrap, .inset-bottom .panel-media-wrap { border-radius: 4px; }
.inset-overlay {
  position: absolute; top: 42%; left: 24px; width: 246px; height: 246px;
  border: 2.5px solid #d4af37; border-radius: 10px;
  outline: 6px solid #faf8f4;
  box-shadow: 0 18px 40px rgba(0,0,0,0.62); z-index: 15; transform: rotate(-2deg);
}
.inset-overlay .panel-media-wrap { border-radius: 7px; }

.layout-diagonal { position: relative; width: 100%; height: 100%; background: #faf8f4; border: 2px solid #0e1015; border-radius: 6px; overflow: hidden; box-shadow: 0 10px 24px rgba(10, 12, 18, 0.16); }
.layout-diagonal .panel-slot { background: transparent; }
.diag-1 { position: absolute; top: 0; left: 0; right: 0; height: 37%; }
.diag-1 .panel-media-wrap { clip-path: polygon(0 0, 100% 0, 100% 87%, 0 98%); z-index: 3; }
.diag-2 { position: absolute; top: 31.5%; left: 0; right: 0; height: 38%; }
.diag-2 .panel-media-wrap { clip-path: polygon(0 11%, 100% 0, 100% 98%, 0 87%); z-index: 2; }
.diag-3 { position: absolute; bottom: 0; left: 0; right: 0; height: 37%; }
.diag-3 .panel-media-wrap { clip-path: polygon(0 0, 100% 11%, 100% 100%, 0 100%); z-index: 1; }
.diag-2 .pos-top-left, .diag-2 .pos-top-right, .diag-3 .pos-top-left, .diag-3 .pos-top-right { top: 28px; }

.layout-asymmetric { width: 100%; height: 100%; display: grid; grid-template-columns: 44.5% 54%; grid-template-rows: 49.25% 49.25%; gap: 1.5%; }
.asym-tall { grid-row: 1 / 3; border: 2px solid #0e1015; border-radius: 6px; box-shadow: 0 8px 20px rgba(10, 12, 18, 0.15); }
.asym-top, .asym-bottom { border: 2px solid #0e1015; border-radius: 6px; box-shadow: 0 8px 20px rgba(10, 12, 18, 0.15); }
.asym-tall .panel-media-wrap, .asym-top .panel-media-wrap, .asym-bottom .panel-media-wrap { border-radius: 4px; }

.layout-grid-quad { width: 100%; height: 100%; display: grid; grid-template-columns: 49.25% 49.25%; grid-template-rows: 49.25% 49.25%; gap: 1.5%; }
.quad-cell { border: 2px solid #0e1015; border-radius: 6px; box-shadow: 0 8px 20px rgba(10, 12, 18, 0.15); }
.quad-cell .panel-media-wrap { border-radius: 4px; }

.layout-manga-five { width: 100%; height: 100%; display: grid; grid-template-columns: 49.25% 49.25%; grid-template-rows: 30.5% 34% 32.5%; gap: 1.5%; }
.manga-banner { grid-column: 1 / 3; border: 2px solid #0e1015; border-radius: 6px; box-shadow: 0 8px 20px rgba(10, 12, 18, 0.15); }
.manga-cell { border: 2px solid #0e1015; border-radius: 6px; box-shadow: 0 8px 20px rgba(10, 12, 18, 0.15); }
.manga-banner .panel-media-wrap, .manga-cell .panel-media-wrap { border-radius: 4px; }

/* Draggable Elements */
.draggable { user-select: none; z-index: 40; }
body.editor-mode .draggable { cursor: grab; }
body.editor-mode .draggable:active { cursor: grabbing; }
body.editor-mode .draggable:hover { outline: 1.5px dashed rgba(59, 130, 246, 0.75); outline-offset: 2px; }
body.editor-mode .draggable.selected { outline: 2px solid #3b82f6; outline-offset: 3px; }
body.editor-mode .draggable.locked,
body.editor-mode .inline-editable.locked {
  cursor: not-allowed;
}
body.editor-mode .draggable.locked.selected,
body.editor-mode .inline-editable.locked.selected {
  outline: 2px dashed #f59e0b !important; outline-offset: 3px;
}
.popout-el {
  z-index: 95 !important;
  filter: drop-shadow(0 12px 24px rgba(0, 0, 0, 0.45));
}
.panel-slot:has(.popout-el),
.panel-slot.has-popout {
  z-index: 60 !important;
  overflow: visible !important;
}
.guided-nav {
  display: none; position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); z-index: 9998;
  background: rgba(15, 23, 42, 0.94); border: 1px solid rgba(251, 191, 36, 0.45);
  padding: 8px 16px; border-radius: 999px; gap: 12px; align-items: center;
  box-shadow: 0 14px 36px rgba(0,0,0,0.75); backdrop-filter: blur(12px);
  color: #f8fafc;
}
body.guided-view-active .guided-nav { display: flex; }
body.guided-view-active .panel-slot {
  opacity: 0.24; filter: saturate(0.45) brightness(0.75);
  transition: opacity 0.25s ease, filter 0.25s ease, transform 0.25s ease;
}
body.guided-view-active .panel-slot.guided-focus {
  opacity: 1; filter: none; z-index: 75;
  outline: 2.5px solid #fbbf24; outline-offset: 2px;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.85);
}
.editable[contenteditable="true"] {
  outline: 2px solid #3b82f6 !important; cursor: text !important;
  user-select: text !important; -webkit-user-select: text !important; border-radius: 4px;
}

/* Editorial Narration Box */
.narration-box {
  position: absolute; top: 14px; right: 14px; max-width: 315px;
  background: linear-gradient(180deg, rgba(255, 253, 248, 0.97) 0%, rgba(246, 239, 224, 0.97) 100%);
  border: 1.5px solid #18181b;
  border-right: 4px solid #d97706;
  border-radius: 6px;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.34);
  padding: 9px 14px;
  font-size: 12.6px; line-height: 1.72; font-weight: 700; color: #18181b;
}

/* Speech Bubbles & Safe Expanded SVG Bubble+Tail (40 Shapes, 20 Artistic Borders, 10 Types) */
.bubble {
  position: absolute; max-width: 245px; min-width: 96px;
  background: transparent !important; color: #111827; border: none !important;
  padding: 9px 14px; text-align: center;
  font-size: 11.8px; line-height: 1.56; font-weight: 700;
  box-shadow: none !important;
  transform-origin: center center;
}
.bubble-royal { color: #451a03; }
.bubble-magic { color: #1e3a8a; }
.bubble-villain { color: #f3e8ff; }
.bubble-fear { color: #164e63; }
.bubble-telepathy { color: #3b0764; font-style: italic; }
.bubble-narration { color: #18181b; text-align: right; }
.bubble .editable { position: relative; z-index: 4; }
.bubble-tail-svg {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  overflow: visible; pointer-events: none; z-index: 1;
  filter: drop-shadow(0 6px 16px rgba(15, 23, 42, 0.24));
}
.bubble-shout .bubble-tail-svg {
  filter: drop-shadow(0 5px 14px rgba(185, 28, 28, 0.32));
}
.bubble.tail-none .tail-handle { display: none !important; }

.tail-handle {
  display: none; position: absolute; width: 13px; height: 13px;
  border-radius: 50%; border: 2px solid #fff; z-index: 70;
  transform: translate(-50%, -50%); cursor: crosshair;
  box-shadow: 0 2px 8px rgba(0,0,0,0.75);
  transition: transform 0.12s;
}
.tail-handle:hover { transform: translate(-50%, -50%) scale(1.2); }
.tail-handle-base { background: #6366f1; }
.tail-handle-tip { background: #f59e0b; }
body.editor-mode .bubble:hover .tail-handle,
body.editor-mode .bubble.selected .tail-handle { display: block; }

.bubble-shout {
  font-weight: 900; font-size: 14px;
}
.bubble-thought {
  font-style: italic; font-weight: 600;
}
.bubble-whisper {
  color: #334155; font-size: 12px; font-weight: 600;
}

.pos-top-right { top: 14px; right: 16px; }
.pos-top-left { top: 14px; left: 16px; }
.pos-bottom-right { bottom: 24px; right: 16px; }
.pos-bottom-left { bottom: 24px; left: 16px; }
.narration-box ~ .bubble.pos-top-right { top: 92px; }

.bubble-tools {
  display: none; position: absolute; top: -26px; left: 50%; transform: translateX(-50%);
  background: rgba(15,17,24,0.92); border: 1px solid rgba(255,255,255,0.16);
  border-radius: 6px; padding: 2px 4px; gap: 3px; z-index: 60; white-space: nowrap;
}
body.editor-mode .draggable:hover .bubble-tools { display: flex; }
body.editor-mode .draggable.selected .bubble-tools { display: none !important; }
.tool-btn {
  background: transparent; color: #e2e8f0; border: none; border-radius: 4px;
  min-width: 20px; height: 18px; padding: 0 4px; font-size: 11px; cursor: pointer;
}
.tool-btn:hover { background: rgba(59,130,246,0.35); }

.sfx-text {
  position: absolute; bottom: 28px; left: 26px;
  font-family: 'Lalezar', cursive; font-size: 48px; line-height: 1;
  background: linear-gradient(180deg, #fff3b0 0%, #f97316 52%, #dc2626 100%);
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
  -webkit-text-stroke: 1.8px #0e1015;
  filter: drop-shadow(3px 3px 0 #0e1015) drop-shadow(0 8px 14px rgba(0, 0, 0, 0.48));
  transform: skewX(-8deg) rotate(-7deg); letter-spacing: 1px;
}
${generateSfxStylesCss()}

.poem-scroll {
  position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%);
  background: rgba(11, 13, 20, 0.9);
  border: 1px solid rgba(217, 179, 82, 0.58);
  border-radius: 999px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(10px);
  padding: 6px 22px; color: #fde68a; font-family: 'Amiri', serif;
  font-size: 17.5px; white-space: nowrap; z-index: 40;
}
.poem-scroll .sep { color: #d4af37; margin: 0 9px; font-size: 12px; }

.page-badge {
  position: absolute; bottom: 11px; z-index: 40;
  background: rgba(11, 13, 20, 0.9);
  color: #fde68a; border: 1px solid rgba(217, 179, 82, 0.55); border-radius: 999px;
  min-width: 32px; height: 26px; padding: 0 10px;
  display: inline-flex; align-items: center; justify-content: center;
  font-family: 'Amiri', 'Vazirmatn', serif; font-size: 13.5px; font-weight: 700;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
}
.page-badge.page-even { right: 16px; left: auto; }
.page-badge.page-odd { left: 16px; right: auto; }

@page { size: 794px 1123px; margin: 0; }
@media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body, body.editor-mode {
    background: #ffffff !important;
    margin: 0 !important;
    padding: 0 !important;
    min-height: auto !important;
  }
  .studio-bar, .reader-nav, .guided-nav, .inspector-rail, .toast, .floating-text-bar, .snap-guide, .studio-modal-backdrop, .bubble-tools, .panel-add-bar, .tail-handle {
    display: none !important;
  }
  .pages-stage {
    transform: none !important;
    display: block !important;
    gap: 0 !important;
  }
  .pages-stage.mode-single .comic-page { display: block !important; }
  .pages-stage.mode-single .comic-page.foreword-page,
  .pages-stage.mode-single .comic-page.colophon-page,
  .pages-stage.mode-single .comic-page.guide-page,
  .pages-stage.mode-single .comic-page.glossary-page { display: flex !important; }
  .comic-page {
    width: 794px !important;
    height: 1123px !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    margin: 0 !important;
    animation: none !important;
    page-break-after: always !important;
    break-after: page !important;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
  }
  .comic-page:last-child {
    page-break-after: auto !important;
    break-after: auto !important;
  }
  .comic-page::after { display: none !important; }
  .draggable, .inline-editable, .panel-slot { outline: none !important; }

  /* RTL Persian Book Binding Gutter (حاشیه عطف برای صحافی) */
  .story-page.story-page-odd { padding: 20px 28px 20px 18px !important; }
  .story-page.story-page-even { padding: 20px 18px 20px 28px !important; }

  /* Press-Safe High-Contrast Typography & Solid Fallbacks (No Blur Artifacts) */
  .cover-corner-box, .volume-subtitle, .cover-poem-ribbon, .back-cover-center, .poem-scroll, .page-badge {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    background: rgba(10, 12, 18, 0.95) !important;
  }
  .series-title, .foreword-title, .back-cover-kicker {
    background: none !important;
    -webkit-background-clip: border-box !important;
    -webkit-text-fill-color: #f5c542 !important;
    color: #f5c542 !important;
    text-shadow: 0 4px 0 #120a04 !important;
    filter: none !important;
  }
  .sfx-text {
    background: none !important;
    -webkit-background-clip: border-box !important;
    -webkit-text-fill-color: #f97316 !important;
    color: #f97316 !important;
    -webkit-text-stroke: 2px #0e1015 !important;
    text-shadow: 3px 3px 0 #0e1015 !important;
    filter: none !important;
  }
}
`;
