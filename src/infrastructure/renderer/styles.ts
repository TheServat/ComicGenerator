export const COMIC_BOOK_CSS = `
:root {
  --bg-app: #090a0f;
  --bg-panel: rgba(15, 17, 24, 0.94);
  --bg-elevated: #171a24;
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-focus: #3b82f6;
  --text-primary: #f1f5f9;
  --text-muted: #94a3b8;
  --accent: #3b82f6;
  --accent-warm: #f59e0b;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: radial-gradient(circle at 50% 0%, #141824 0%, var(--bg-app) 70%);
  color: var(--text-primary);
  font-family: 'Vazirmatn', sans-serif;
  min-height: 100vh;
  padding: 72px 24px 56px;
  transition: padding 0.2s ease;
}
body.editor-mode { padding-left: 288px; }

/* Minimal Enterprise Top Bar */
.studio-bar {
  position: fixed; top: 0; left: 0; right: 0; height: 52px; z-index: 9999;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  padding: 0 18px;
  display: flex; justify-content: space-between; align-items: center; gap: 12px;
  backdrop-filter: blur(14px);
  font-size: 12px;
}
.studio-group { display: flex; align-items: center; gap: 8px; }
.brand-pill {
  display: flex; align-items: center; gap: 8px;
  font-weight: 800; font-size: 13px; color: var(--text-primary);
  padding-left: 10px; border-left: 1px solid var(--border-subtle);
}
.brand-badge {
  font-size: 10.5px; font-weight: 700; color: var(--accent-warm);
  background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.3);
  padding: 2px 8px; border-radius: 999px;
}

/* Segmented Controls */
.segmented {
  display: inline-flex; background: var(--bg-elevated);
  border: 1px solid var(--border-subtle); border-radius: 8px; padding: 2px; gap: 2px;
}
.seg-btn {
  background: transparent; color: var(--text-muted); border: none;
  padding: 4px 10px; border-radius: 6px; font-family: inherit;
  font-size: 11.5px; font-weight: 600; cursor: pointer; transition: all 0.15s;
}
.seg-btn:hover { color: var(--text-primary); }
.seg-btn.active { background: var(--accent); color: #fff; }

/* Minimal Buttons & Inputs */
.btn {
  background: var(--bg-elevated); color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  padding: 5px 10px; border-radius: 7px; font-family: inherit;
  font-weight: 600; cursor: pointer; font-size: 11.5px;
  display: inline-flex; align-items: center; gap: 5px;
  transition: background 0.15s, border-color 0.15s;
}
.btn:hover { background: #1f2433; border-color: rgba(255,255,255,0.18); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.btn.primary:hover { filter: brightness(1.1); }
.btn.danger { color: #f87171; border-color: rgba(248, 113, 113, 0.25); }
.btn.danger:hover { background: rgba(239, 68, 68, 0.14); }
.btn-icon { padding: 5px 8px; min-width: 30px; justify-content: center; }

.select-input {
  background: var(--bg-elevated); color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  padding: 5px 8px; border-radius: 7px; font-family: inherit; font-size: 11.5px;
  outline: none;
}
.select-input:focus { border-color: var(--border-focus); }

/* Export Dropdown */
.dropdown { position: relative; }
.dropdown-menu {
  display: none; position: absolute; top: calc(100% + 6px); left: 0; min-width: 210px;
  background: #131620; border: 1px solid rgba(255,255,255,0.12);
  border-radius: 10px; padding: 6px; box-shadow: 0 18px 40px rgba(0,0,0,0.65);
  flex-direction: column; gap: 3px; z-index: 10000;
}
.dropdown.open .dropdown-menu { display: flex; }
.dropdown-item {
  width: 100%; text-align: right; background: transparent; color: var(--text-primary);
  border: none; padding: 7px 10px; border-radius: 6px; font-family: inherit;
  font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: space-between;
}
.dropdown-item:hover { background: rgba(59, 130, 246, 0.16); }

/* Docked Enterprise Inspector Rail (Left Side) */
.inspector-rail {
  display: none;
  position: fixed; top: 52px; left: 0; bottom: 0; width: 264px; z-index: 9990;
  background: var(--bg-panel); border-right: 1px solid var(--border-subtle);
  backdrop-filter: blur(14px);
  padding: 14px; overflow-y: auto; flex-direction: column; gap: 14px;
}
body.editor-mode .inspector-rail { display: flex; }
.rail-section {
  background: rgba(255,255,255,0.025); border: 1px solid var(--border-subtle);
  border-radius: 10px; padding: 11px; display: flex; flex-direction: column; gap: 9px;
}
.rail-title {
  font-size: 11px; font-weight: 700; color: var(--text-muted);
  display: flex; justify-content: space-between; align-items: center;
}
.rail-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.chip-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 5px; }
.chip-btn {
  background: var(--bg-elevated); color: var(--text-muted);
  border: 1px solid var(--border-subtle); border-radius: 6px;
  padding: 5px 6px; font-family: inherit; font-size: 11px; font-weight: 600;
  cursor: pointer; text-align: center; transition: all 0.12s;
}
.chip-btn:hover { color: var(--text-primary); border-color: rgba(255,255,255,0.2); }
.chip-btn.active { background: rgba(59,130,246,0.18); color: #93c5fd; border-color: var(--accent); }

.swatch-row { display: flex; gap: 8px; align-items: center; }
.swatch {
  width: 22px; height: 22px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.25);
  cursor: pointer; transition: transform 0.12s;
}
.swatch:hover { transform: scale(1.12); }
.swatch.active { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(59,130,246,0.4); }

/* Toast Notification */
.toast {
  position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%) translateY(16px);
  background: #131620; color: var(--text-primary);
  border: 1px solid rgba(255,255,255,0.15); border-radius: 999px;
  padding: 7px 16px; font-size: 12px; font-weight: 600;
  box-shadow: 0 10px 30px rgba(0,0,0,0.6);
  opacity: 0; pointer-events: none; transition: all 0.2s ease; z-index: 10001;
}
.toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

/* Pages Stage & View Modes */
.pages-stage {
  display: flex; flex-direction: column; align-items: center; gap: 36px;
  transform-origin: top center; transition: transform 0.15s ease;
}
.pages-stage.mode-spread {
  display: grid; grid-template-columns: repeat(2, 794px); gap: 24px; justify-content: center;
}
.pages-stage.mode-single .comic-page { display: none; }
.pages-stage.mode-single .comic-page.active-page { display: block; }

.reader-nav {
  display: none; position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 9998;
  background: var(--bg-panel); border: 1px solid var(--border-subtle);
  padding: 7px 16px; border-radius: 999px; gap: 14px; align-items: center;
  box-shadow: 0 10px 30px rgba(0,0,0,0.6); backdrop-filter: blur(12px);
}
.reader-nav.visible { display: flex; }

/* Comic Page Frame */
.comic-page {
  position: relative; width: 794px; height: 1123px;
  background: #f8f5ec;
  background-image: radial-gradient(rgba(0,0,0,0.03) 1px, transparent 0);
  background-size: 12px 12px;
  padding: 16px;
  box-shadow: 0 28px 70px rgba(0,0,0,0.85);
  overflow: hidden; page-break-after: always;
}
body.show-guides .comic-page::after {
  content: ""; position: absolute; inset: 28px;
  border: 1px dashed rgba(59, 130, 246, 0.55); pointer-events: none; z-index: 90;
}
.panel-media-wrap.pan-active { cursor: move; outline: 2px solid #22c55e; }
.panel-media-wrap.pan-active .panel-img { pointer-events: none; }

.cover-page { padding: 0; background: #09090b; }
.cover-art { width: 100%; height: 100%; position: relative; }

/* Cover Masthead & Comic Issue Corner Box */
.cover-corner-box {
  position: absolute; top: 20px; right: 20px; z-index: 25;
  width: 82px; background: #fef08a; border: 3px solid #111;
  box-shadow: 4px 4px 0 #111; text-align: center; color: #111; padding: 6px 4px;
}
.cover-corner-box .pub { font-size: 10px; font-weight: 900; border-bottom: 2px solid #111; padding-bottom: 3px; }
.cover-corner-box .issue { font-size: 15px; font-weight: 900; color: #b91c1c; padding: 4px 0; }
.cover-corner-box .price { font-size: 9.5px; font-weight: 700; border-top: 2px solid #111; padding-top: 3px; }

.cover-masthead {
  position: absolute; top: 24px; left: 50%; transform: translateX(-50%);
  text-align: center; z-index: 20; width: 78%;
}
.issue-badge {
  display: inline-block; background: #b91c1c; color: #fef08a;
  border: 3px solid #111; padding: 3px 16px; font-weight: 900; font-size: 14px;
  box-shadow: 3px 3px 0 #111; margin-bottom: 4px;
}
.series-title {
  font-family: 'Lalezar', cursive; font-size: 98px; line-height: 0.92;
  color: #fbbf24; -webkit-text-stroke: 3px #1a0f08;
  text-shadow: 0 6px 0 #1a0f08, 0 12px 26px rgba(0,0,0,0.88);
}
.volume-subtitle {
  display: inline-block; margin-top: 6px;
  background: rgba(20, 12, 8, 0.9); color: #f8e4a8;
  border: 2px solid #d4af37; padding: 6px 22px; font-weight: 700; font-size: 18px;
  box-shadow: 0 6px 18px rgba(0,0,0,0.75);
}
.cover-poem-ribbon {
  position: absolute; bottom: 26px; left: 50%; transform: translateX(-50%);
  background: linear-gradient(135deg, rgba(28, 16, 8, 0.95), rgba(54, 30, 14, 0.95));
  border: 2px solid #d4af37; color: #fde68a; padding: 10px 26px;
  font-family: 'Amiri', serif; font-size: 21px; white-space: nowrap;
  box-shadow: 0 8px 24px rgba(0,0,0,0.85); z-index: 20;
}

/* Inner Comic Canvas & Panels */
.comic-canvas { position: relative; width: 100%; height: 100%; }
.panel-slot { position: relative; overflow: visible; background: #18181b; }
.panel-media-wrap { width: 100%; height: 100%; overflow: hidden; position: relative; }
.panel-img {
  width: 100%; height: 100%; object-fit: cover; display: block;
  user-select: none; -webkit-user-drag: none; transition: transform 0.1s ease;
}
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
.mini-add-btn {
  background: transparent; color: #e2e8f0; border: none; border-radius: 4px;
  padding: 3px 6px; font-size: 10.5px; font-family: inherit; font-weight: 600; cursor: pointer;
}
.mini-add-btn:hover { background: rgba(59, 130, 246, 0.28); color: #fff; }

/* Layouts */
.layout-bleed-merge { position: relative; width: 100%; height: 100%; border: 4px solid #111; overflow: hidden; }
.bleed-top { position: absolute; top: 0; left: 0; right: 0; height: 57%; z-index: 2; }
.bleed-top .panel-media-wrap { -webkit-mask-image: linear-gradient(to bottom, black 74%, transparent 100%); mask-image: linear-gradient(to bottom, black 74%, transparent 100%); }
.bleed-bottom { position: absolute; bottom: 0; left: 0; right: 0; height: 57%; z-index: 1; }

.layout-cinematic-inset { position: relative; width: 100%; height: 100%; display: grid; grid-template-rows: 67% 31%; gap: 2%; }
.inset-bg, .inset-bottom { border: 4px solid #111; }
.inset-overlay {
  position: absolute; top: 43%; left: 26px; width: 240px; height: 240px;
  border: 5px solid #111; outline: 4px solid #f8f5ec;
  box-shadow: 0 12px 28px rgba(0,0,0,0.8); z-index: 15; transform: rotate(-2deg);
}

.layout-diagonal { position: relative; width: 100%; height: 100%; background: #111; border: 4px solid #111; }
.diag-1 { position: absolute; top: 0; left: 0; right: 0; height: 39%; z-index: 3; }
.diag-1 .panel-media-wrap { clip-path: polygon(0 0, 100% 0, 100% 80%, 0 98%); }
.diag-2 { position: absolute; top: 31%; left: 0; right: 0; height: 40%; z-index: 2; }
.diag-2 .panel-media-wrap { clip-path: polygon(0 18%, 100% 0, 100% 98%, 0 80%); }
.diag-3 { position: absolute; bottom: 0; left: 0; right: 0; height: 39%; z-index: 1; }
.diag-3 .panel-media-wrap { clip-path: polygon(0 0, 100% 18%, 100% 100%, 0 100%); }

.layout-asymmetric { width: 100%; height: 100%; display: grid; grid-template-columns: 44% 54%; grid-template-rows: 49% 49%; gap: 2%; }
.asym-tall { grid-row: 1 / 3; border: 4px solid #111; }
.asym-top, .asym-bottom { border: 4px solid #111; }

.layout-grid-quad { width: 100%; height: 100%; display: grid; grid-template-columns: 49% 49%; grid-template-rows: 49% 49%; gap: 2%; }
.quad-cell { border: 4px solid #111; }

.layout-manga-five { width: 100%; height: 100%; display: grid; grid-template-columns: 49% 49%; grid-template-rows: 30% 34% 32%; gap: 2%; }
.manga-banner { grid-column: 1 / 3; border: 4px solid #111; }
.manga-cell { border: 4px solid #111; }

/* Draggable Elements */
.draggable { user-select: none; z-index: 30; }
body.editor-mode .draggable { cursor: grab; }
body.editor-mode .draggable:active { cursor: grabbing; }
body.editor-mode .draggable:hover { outline: 1.5px dashed rgba(59, 130, 246, 0.75); outline-offset: 2px; }
body.editor-mode .draggable.selected { outline: 2px solid #3b82f6; outline-offset: 3px; }
.editable[contenteditable="true"] {
  outline: 2px solid #3b82f6 !important; cursor: text !important;
  user-select: text !important; -webkit-user-select: text !important; border-radius: 4px;
}

/* Narration Box */
.narration-box {
  position: absolute; top: 12px; right: 12px; max-width: 260px;
  background: linear-gradient(180deg, #fef9c3 0%, #fde68a 100%);
  border: 3px solid #111; box-shadow: 4px 4px 0 #111; padding: 7px 12px;
  font-size: 13px; line-height: 1.65; font-weight: 700; color: #111;
}

/* Speech Bubbles & Interactive SVG Tails */
.bubble {
  position: absolute; max-width: 230px; min-width: 105px;
  background: #ffffff; color: #111; border: 3px solid #111;
  border-radius: 50% 48% 52% 46% / 44% 50% 48% 52%;
  padding: 11px 16px; text-align: center;
  font-size: 13px; line-height: 1.55; font-weight: 700;
  box-shadow: 3px 4px 0 rgba(0,0,0,0.85);
}
.bubble .editable { position: relative; z-index: 3; }
.bubble-tail-svg {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  overflow: visible; pointer-events: none; z-index: 2;
}
.bubble.tail-none .bubble-tail-svg,
.bubble.tail-none .tail-handle { display: none !important; }

.tail-handle {
  display: none; position: absolute; width: 13px; height: 13px;
  border-radius: 50%; border: 2px solid #fff; z-index: 70;
  transform: translate(-50%, -50%); cursor: crosshair;
  box-shadow: 0 2px 6px rgba(0,0,0,0.65);
}
.tail-handle-base { background: #3b82f6; }
.tail-handle-tip { background: #f59e0b; }
body.editor-mode .bubble:hover .tail-handle,
body.editor-mode .bubble.selected .tail-handle { display: block; }

.bubble-shout {
  background: linear-gradient(135deg, #fef08a 0%, #fde047 100%);
  border: 3.5px solid #111;
  border-radius: 14px 4px 16px 6px / 6px 16px 4px 14px;
  font-weight: 900; font-size: 14px;
  box-shadow: 4px 4px 0 #dc2626, 7px 7px 0 #111;
}
.bubble-thought {
  border: 2.5px solid #111;
  border-radius: 46% 54% 48% 52% / 55% 45% 58% 42%;
  background: radial-gradient(circle at 30% 30%, #ffffff 0%, #f1f5f9 100%);
  font-style: italic; font-weight: 600;
  box-shadow: 0 0 0 3px #ffffff, 3px 5px 0 1px rgba(15,23,42,0.75);
}
.bubble-whisper {
  border: 2px dashed #475569; background: rgba(241, 245, 249, 0.94); color: #334155;
  border-radius: 22px; font-size: 12px; font-weight: 600;
  box-shadow: 2px 2px 0 rgba(51,65,85,0.45);
}

.pos-top-right { top: 14px; right: 16px; }
.pos-top-left { top: 14px; left: 16px; }
.pos-bottom-right { bottom: 24px; right: 16px; }
.pos-bottom-left { bottom: 24px; left: 16px; }

.bubble-tools {
  display: none; position: absolute; top: -26px; left: 50%; transform: translateX(-50%);
  background: rgba(15,17,24,0.92); border: 1px solid rgba(255,255,255,0.16);
  border-radius: 6px; padding: 2px 4px; gap: 3px; z-index: 60; white-space: nowrap;
}
body.editor-mode .draggable:hover .bubble-tools,
body.editor-mode .draggable.selected .bubble-tools { display: flex; }
.tool-btn {
  background: transparent; color: #e2e8f0; border: none; border-radius: 4px;
  min-width: 20px; height: 18px; padding: 0 4px; font-size: 11px; cursor: pointer;
}
.tool-btn:hover { background: rgba(59,130,246,0.35); }

.sfx-text {
  position: absolute; bottom: 28px; left: 26px;
  font-family: 'Lalezar', cursive; font-size: 46px; line-height: 1;
  color: #ef4444; -webkit-text-stroke: 2px #111;
  text-shadow: 4px 4px 0 #fbbf24, 6px 6px 0 #111;
  transform: rotate(-10deg); letter-spacing: 1px;
}

.poem-scroll {
  position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%);
  background: linear-gradient(135deg, rgba(28, 17, 9, 0.95), rgba(52, 31, 16, 0.95));
  border: 2px solid #d4af37; box-shadow: 0 4px 16px rgba(0,0,0,0.75);
  padding: 6px 20px; color: #fde68a; font-family: 'Amiri', serif;
  font-size: 18px; white-space: nowrap; z-index: 40;
}
.poem-scroll .sep { color: #d4af37; margin: 0 8px; font-size: 13px; }

.page-badge {
  position: absolute; bottom: 12px; z-index: 40;
  background: linear-gradient(135deg, #1c1209, #2f1e0e);
  color: #fde68a; border: 2px solid #d4af37; border-radius: 999px;
  min-width: 30px; height: 26px; padding: 0 9px;
  display: inline-flex; align-items: center; justify-content: center;
  font-family: 'Amiri', 'Vazirmatn', serif; font-size: 14px; font-weight: 700;
  box-shadow: 0 3px 10px rgba(0,0,0,0.65);
}
.page-badge.page-even { right: 16px; left: auto; }
.page-badge.page-odd { left: 16px; right: auto; }

@page { size: 794px 1123px; margin: 0; }
@media print {
  body { background: none !important; padding: 0 !important; }
  .studio-bar, .reader-nav, .inspector-rail, .toast, .bubble-tools, .panel-add-bar, .tail-handle { display: none !important; }
  .pages-stage { transform: none !important; display: block !important; gap: 0 !important; }
  .pages-stage.mode-single .comic-page { display: block !important; }
  .comic-page { box-shadow: none; margin: 0; }
  .comic-page::after { display: none !important; }
  .draggable { outline: none !important; }
}
`;
