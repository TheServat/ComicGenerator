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

/* Speech Bubbles & Unified 2-Pass SVG Bubble+Tail */
.bubble {
  position: absolute; max-width: 230px; min-width: 105px;
  background: transparent !important; color: #111; border: none !important;
  padding: 13px 18px; text-align: center;
  font-size: 13px; line-height: 1.55; font-weight: 700;
  box-shadow: none !important;
}
.bubble .editable { position: relative; z-index: 4; }
.bubble-tail-svg {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  overflow: visible; pointer-events: none; z-index: 1;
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
