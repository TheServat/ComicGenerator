import {
  BUBBLE_BORDERS_20,
  BUBBLE_TYPES_META,
  buildBubbleShapeSvgPath,
} from "../../domain/comic/bubbleShapes";
import { SFX_STYLES_20 } from "../../domain/comic/sfxStyles";

export function buildEditorScript(storageKey: string): string {
  const bubbleTypesMap: Record<string, (typeof BUBBLE_TYPES_META)[number]> = {};
  for (const bt of BUBBLE_TYPES_META) bubbleTypesMap[bt.type] = bt;
  const bubbleBordersMap: Record<string, (typeof BUBBLE_BORDERS_20)[number]> = {};
  for (const bb of BUBBLE_BORDERS_20) bubbleBordersMap[bb.id] = bb;

  return `
const STORAGE_KEY = ${JSON.stringify(storageKey)};
const BUBBLE_TYPES_MAP = ${JSON.stringify(bubbleTypesMap)};
const BUBBLE_BORDERS_MAP = ${JSON.stringify(bubbleBordersMap)};
const ALL_BUBBLE_CLASSES = ${JSON.stringify(BUBBLE_TYPES_META.map((b) => `bubble-${b.type}`))};
const ALL_SFX_CLASSES = ${JSON.stringify(SFX_STYLES_20.map((s) => `sfx-style-${s.id}`))};
const __name = (fn) => fn;
${buildBubbleShapeSvgPath.toString()}
const UNDO_KEY = STORAGE_KEY + '_undo';
const REDO_KEY = STORAGE_KEY + '_redo';
let state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"elements":{},"added":{},"images":{}}');
if (!state.elements) state = { elements: state, added: {}, images: {} };
if (!state.added) state.added = {};
if (!state.images) state.images = {};

const undoStack = JSON.parse(sessionStorage.getItem(UNDO_KEY) || '[]');
const redoStack = JSON.parse(sessionStorage.getItem(REDO_KEY) || '[]');
let selectedEl = null;
let selectedPanelId = null;
let currentMode = 'editor';
let viewLayout = 'scroll';
let currentPageIdx = 0;
let zoomLevel = 1;
let copiedElementStyle = null;
let guidedViewActive = false;
let guidedPanelIdx = 0;
let guidedAudioEnabled = false;

function syncHistoryStorage() {
  sessionStorage.setItem(UNDO_KEY, JSON.stringify(undoStack));
  sessionStorage.setItem(REDO_KEY, JSON.stringify(redoStack));
}

function pushUndo(snapshot) {
  undoStack.push(snapshot || JSON.stringify(state));
  if (undoStack.length > 40) undoStack.shift();
  redoStack.length = 0;
  syncHistoryStorage();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function undo() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify(state));
  state = JSON.parse(undoStack.pop());
  syncHistoryStorage();
  saveState();
  location.reload();
}

function redo() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify(state));
  state = JSON.parse(redoStack.pop());
  syncHistoryStorage();
  saveState();
  location.reload();
}

function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

function toggleExportMenu(e) {
  e.stopPropagation();
  document.getElementById('export-dropdown')?.classList.toggle('open');
}
document.addEventListener('click', () => {
  document.getElementById('export-dropdown')?.classList.remove('open');
});

function setMode(mode) {
  currentMode = mode;
  document.body.classList.toggle('editor-mode', mode === 'editor');
  document.getElementById('btn-mode-editor').classList.toggle('active', mode === 'editor');
  document.getElementById('btn-mode-reader').classList.toggle('active', mode === 'reader');
  if (mode === 'reader') { selectElement(null); selectPanel(null); }
}

function setViewLayout(layout, btn) {
  viewLayout = layout;
  const stage = document.getElementById('pages-stage');
  stage.classList.remove('mode-scroll', 'mode-single', 'mode-spread');
  stage.classList.add('mode-' + layout);
  document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  document.getElementById('reader-nav').classList.toggle('visible', layout === 'single');
  updateSinglePage();
}

function setZoom(val) {
  zoomLevel = parseFloat(val);
  document.getElementById('pages-stage').style.transform = 'scale(' + zoomLevel + ')';
}

function updateSinglePage() {
  const pages = Array.from(document.querySelectorAll('.comic-page'));
  if (!pages.length) return;
  if (currentPageIdx < 0) currentPageIdx = 0;
  if (currentPageIdx >= pages.length) currentPageIdx = pages.length - 1;
  pages.forEach((p, i) => p.classList.toggle('active-page', i === currentPageIdx));
  const label = document.getElementById('page-counter');
  if (label) label.textContent = (currentPageIdx + 1) + ' / ' + pages.length;
}

function prevPage() { currentPageIdx--; updateSinglePage(); }
function nextPage() { currentPageIdx++; updateSinglePage(); }
function jumpToPage(idx) {
  const pages = document.querySelectorAll('.comic-page');
  currentPageIdx = parseInt(idx, 10);
  if (viewLayout === 'single') {
    updateSinglePage();
  } else if (pages[currentPageIdx]) {
    pages[currentPageIdx].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function clampFloatingBarPos(bar, rect, preferInsideTop) {
  const rail = document.getElementById('inspector-rail');
  const railVisible = rail && getComputedStyle(rail).display !== 'none';
  const minLeft = railVisible ? Math.round(rail.getBoundingClientRect().right + 14) : 12;
  const maxWidth = Math.max(260, window.innerWidth - minLeft - 14);
  bar.style.maxWidth = maxWidth + 'px';
  const bw = bar.offsetWidth || 440;
  const bh = bar.offsetHeight || 72;
  let left = rect.left + rect.width / 2 - bw / 2;
  left = Math.max(minLeft, Math.min(window.innerWidth - bw - 12, left));
  let top = rect.top - bh - 14;
  if (top < 64) {
    top = preferInsideTop ? Math.max(64, rect.top + 10) : rect.bottom + 14;
  }
  top = Math.max(64, Math.min(window.innerHeight - bh - 12, top));
  bar.style.left = Math.round(left) + 'px';
  bar.style.top = Math.round(top) + 'px';
}

function positionFloatingToolbar(el) {
  const bar = document.getElementById('floating-text-bar');
  if (!bar) return;
  if (!el || currentMode !== 'editor') {
    bar.classList.remove('visible');
    return;
  }
  document.getElementById('floating-panel-bar')?.classList.remove('visible');
  bar.classList.add('visible');
  const bubbleRow = document.getElementById('ftb-bubble-row');
  const sfxRow = document.getElementById('ftb-sfx-row');
  const st = state.elements[el.dataset.id] || {};
  if (el.classList.contains('bubble')) {
    if (bubbleRow) bubbleRow.style.display = 'flex';
    if (sfxRow) sfxRow.style.display = 'none';
    const foundType = ALL_BUBBLE_CLASSES.find(c => el.classList.contains(c))?.replace('bubble-', '') || 'speech';
    const ftbType = document.getElementById('ftb-bubble-type');
    if (ftbType) ftbType.value = foundType;
    const ftbShape = document.getElementById('ftb-bubble-shape');
    if (ftbShape) ftbShape.value = st.bubbleShape || '';
    const ftbBorder = document.getElementById('ftb-bubble-border');
    if (ftbBorder) ftbBorder.value = st.bubbleBorder || 'simple';
    const tails = ['tail-bottom-right', 'tail-bottom-left', 'tail-top-right', 'tail-top-left', 'tail-none'];
    const foundTail = tails.find(t => el.classList.contains(t))
      || (el.classList.contains('tail-left') ? 'tail-bottom-left' : 'tail-bottom-right');
    const ftbTail = document.getElementById('ftb-bubble-tail');
    if (ftbTail) ftbTail.value = foundTail;
    const ftbScale = document.getElementById('ftb-scale-lbl');
    if (ftbScale) ftbScale.textContent = Math.round((st.scale || 1) * 100).toLocaleString('fa-IR') + '٪';
  } else if (el.classList.contains('sfx-text')) {
    if (bubbleRow) bubbleRow.style.display = 'none';
    if (sfxRow) sfxRow.style.display = 'flex';
    const foundSfx =
      st.sfxStyle ||
      el.dataset.sfxStyle ||
      ALL_SFX_CLASSES.find(c => el.classList.contains(c))?.replace('sfx-style-', '') ||
      'fire_roar';
    const ftbSfx = document.getElementById('ftb-sfx-style');
    if (ftbSfx) ftbSfx.value = foundSfx;
  } else {
    if (bubbleRow) bubbleRow.style.display = 'none';
    if (sfxRow) sfxRow.style.display = 'none';
  }

  const rect = el.getBoundingClientRect();
  clampFloatingBarPos(bar, rect, false);

  const cs = getComputedStyle(el);
  const align = cs.textAlign || 'right';
  bar.querySelectorAll('[data-align]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.align === align);
  });
  const ftbFont = document.getElementById('ftb-font');
  if (ftbFont && st.fontFamily) {
    ftbFont.value = st.fontFamily;
  }
  document.getElementById('ftb-lock-btn')?.classList.toggle('active', Boolean(st.locked));
  document.getElementById('ftb-popout-btn')?.classList.toggle('active', Boolean(st.popout));
  document.getElementById('ftb-paste-style')?.classList.toggle('active', Boolean(copiedElementStyle));
}

function setTextColor(color) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.style.color = color;
  state.elements[id] = { ...(state.elements[id] || {}), color };
  saveState();
}

function selectElement(el) {
  if (el) selectPanel(null);
  if (selectedEl) selectedEl.classList.remove('selected');
  selectedEl = el;
  const emptyRail = document.getElementById('rail-empty');
  const selRail = document.getElementById('rail-selected');
  const bubbleSec = document.getElementById('rail-bubble-section');
  const sfxSec = document.getElementById('rail-sfx-section');
  if (el && currentMode === 'editor') {
    el.classList.add('selected');
    if (emptyRail) emptyRail.style.display = 'none';
    if (selRail) selRail.style.display = 'flex';
    const tailSelect = document.getElementById('insp-tail-dir');
    const shapeSelect = document.getElementById('insp-bubble-shape');
    const sfxSelect = document.getElementById('insp-sfx-style');
    if (el.classList.contains('bubble')) {
      if (bubbleSec) bubbleSec.style.display = 'flex';
      if (sfxSec) sfxSec.style.display = 'none';
      const found = ALL_BUBBLE_CLASSES.find(c => el.classList.contains(c))?.replace('bubble-', '') || 'speech';
      document.querySelectorAll('#insp-bubble-chips .chip-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === found);
      });
      if (shapeSelect) {
        shapeSelect.value = (state.elements[el.dataset.id] && state.elements[el.dataset.id].bubbleShape) || '';
      }
      const borderSelect = document.getElementById('insp-bubble-border');
      if (borderSelect) {
        borderSelect.value = (state.elements[el.dataset.id] && state.elements[el.dataset.id].bubbleBorder) || 'simple';
      }
      const scaleLbl = document.getElementById('insp-bubble-scale-lbl');
      if (scaleLbl) {
        const sc = (state.elements[el.dataset.id] && state.elements[el.dataset.id].scale) || 1;
        scaleLbl.textContent = Math.round(sc * 100).toLocaleString('fa-IR') + '٪';
      }
      const tails = ['tail-bottom-right', 'tail-bottom-left', 'tail-top-right', 'tail-top-left', 'tail-none'];
      const foundTail = tails.find(t => el.classList.contains(t))
        || (el.classList.contains('tail-left') ? 'tail-bottom-left' : 'tail-bottom-right');
      if (tailSelect) tailSelect.value = foundTail;
    } else if (el.classList.contains('sfx-text')) {
      if (bubbleSec) bubbleSec.style.display = 'none';
      if (sfxSec) sfxSec.style.display = 'flex';
      const foundSfx =
        (state.elements[el.dataset.id] && state.elements[el.dataset.id].sfxStyle) ||
        el.dataset.sfxStyle ||
        ALL_SFX_CLASSES.find(c => el.classList.contains(c))?.replace('sfx-style-', '') ||
        'fire_roar';
      if (sfxSelect) sfxSelect.value = foundSfx;
    } else {
      if (bubbleSec) bubbleSec.style.display = 'none';
      if (sfxSec) sfxSec.style.display = 'none';
    }
    positionFloatingToolbar(el);
  } else {
    if (emptyRail) emptyRail.style.display = 'flex';
    if (selRail) selRail.style.display = 'none';
    positionFloatingToolbar(null);
  }
}

function setTextAlign(align) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.style.textAlign = align;
  state.elements[id] = { ...(state.elements[id] || {}), textAlign: align };
  positionFloatingToolbar(selectedEl);
  saveState();
}

function toggleTextStyle(kind) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  const cur = state.elements[id] || {};
  if (kind === 'bold') {
    const next = cur.fontWeight === '900' ? '500' : '900';
    selectedEl.style.fontWeight = next;
    cur.fontWeight = next;
  } else if (kind === 'italic') {
    const next = cur.fontStyle === 'italic' ? 'normal' : 'italic';
    selectedEl.style.fontStyle = next;
    cur.fontStyle = next;
  }
  state.elements[id] = cur;
  saveState();
}

function adjustLineHeight(delta) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  const cur = state.elements[id] || {};
  const base = cur.lineHeight || 1.55;
  const next = Math.max(1.0, Math.min(2.6, +(base + delta).toFixed(2)));
  selectedEl.style.lineHeight = String(next);
  cur.lineHeight = next;
  state.elements[id] = cur;
  saveState();
}

function setBorderWidth(width) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  if (!selectedEl.classList.contains('bubble')) {
    selectedEl.style.borderWidth = width;
  }
  state.elements[id] = { ...(state.elements[id] || {}), borderWidth: width };
  renderBubbleTail(selectedEl);
  saveState();
}

function setOpacity(val) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.style.opacity = val;
  state.elements[id] = { ...(state.elements[id] || {}), opacity: val };
  saveState();
}

function startEditingNode(ed) {
  if (!ed || currentMode !== 'editor') return;
  const host = ed.closest('[data-id]') || ed;
  if (host.classList.contains('locked')) {
    showToast('این المان قفل است — ابتدا قفل را باز کنید');
    return;
  }
  ed.setAttribute('contenteditable', 'true');
  ed.focus();
  const range = document.createRange();
  range.selectNodeContents(ed);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

function editSelectedText() {
  if (!selectedEl) return;
  const ed = selectedEl.classList.contains('editable')
    ? selectedEl
    : selectedEl.querySelector('.editable');
  startEditingNode(ed);
}

function getBubbleFill(el) {
  const st = state.elements[el.dataset.id] || {};
  if (st.theme === 'white') return '#ffffff';
  if (st.theme === 'parchment') return '#fef3c7';
  if (st.theme === 'gold') return '#fef08a';
  if (st.theme === 'dark') return '#1e293b';
  if (st.theme === 'crimson') return '#fee2e2';
  if (el.classList.contains('bubble-shout')) return '#fef08a';
  if (el.classList.contains('bubble-thought')) return '#f8fafc';
  if (el.classList.contains('bubble-whisper')) return '#f1f5f9';
  return '#ffffff';
}

const THEME_PRESETS = {
  white: { bg: '#ffffff', color: '#111111' },
  parchment: { bg: '#fef3c7', color: '#111111' },
  gold: { bg: '#fef08a', color: '#111111' },
  dark: { bg: '#1e293b', color: '#f8fafc' },
  crimson: { bg: '#fee2e2', color: '#991b1b' },
};

function applyThemeToElement(el, theme) {
  if (el.classList.contains('bubble')) {
    el.style.background = '';
    if (!theme || theme === 'default') {
      el.style.color = '';
    } else {
      const preset = THEME_PRESETS[theme];
      if (preset) el.style.color = preset.color;
    }
    return;
  }
  if (!theme || theme === 'default') {
    el.style.background = '';
    el.style.color = '';
    return;
  }
  const preset = THEME_PRESETS[theme];
  if (preset) {
    el.style.background = preset.bg;
    el.style.color = preset.color;
  }
}

function changeSelectedFont(font) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.style.fontFamily = font;
  state.elements[id] = { ...(state.elements[id] || {}), fontFamily: font };
  saveState();
}

function changeSelectedTheme(theme) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  applyThemeToElement(selectedEl, theme);
  state.elements[id] = { ...(state.elements[id] || {}), theme };
  renderBubbleTail(selectedEl);
  saveState();
}

function syncPopoutPanelClass(el) {
  const slot = el?.closest?.('.panel-slot');
  if (!slot) return;
  slot.classList.toggle('has-popout', Boolean(slot.querySelector('.popout-el')));
}

function copySelectedStyle() {
  if (!selectedEl || !selectedEl.dataset.id) return;
  const st = state.elements[selectedEl.dataset.id] || {};
  const cs = getComputedStyle(selectedEl);
  copiedElementStyle = {
    fontSize: st.fontSize || parseFloat(cs.fontSize) || 13,
    fontFamily: st.fontFamily || cs.fontFamily || undefined,
    textAlign: st.textAlign || cs.textAlign || undefined,
    fontWeight: st.fontWeight || cs.fontWeight || undefined,
    fontStyle: st.fontStyle || cs.fontStyle || undefined,
    lineHeight: st.lineHeight || undefined,
    color: st.color || undefined,
    theme: st.theme || undefined,
    maxWidth: st.maxWidth || undefined,
    bubbleType: st.bubbleType || undefined,
    bubbleShape: st.bubbleShape || undefined,
    bubbleBorder: st.bubbleBorder || undefined,
    sfxStyle: st.sfxStyle || undefined,
  };
  document.getElementById('ftb-paste-style')?.classList.add('active');
  showToast('سبک المان کپی شد — روی المان بعدی «اعمال» را بزنید ✓');
}

function pasteSelectedStyle() {
  if (!selectedEl || !selectedEl.dataset.id) return;
  if (!copiedElementStyle) {
    showToast('ابتدا سبک یک المان را کپی کنید');
    return;
  }
  pushUndo();
  const id = selectedEl.dataset.id;
  const cur = { ...(state.elements[id] || {}) };
  const styleKeys = ['fontSize', 'fontFamily', 'textAlign', 'fontWeight', 'fontStyle', 'lineHeight', 'color', 'theme', 'maxWidth'];
  styleKeys.forEach((k) => {
    if (copiedElementStyle[k] !== undefined) cur[k] = copiedElementStyle[k];
  });
  if (selectedEl.classList.contains('bubble')) {
    if (copiedElementStyle.bubbleType) {
      cur.bubbleType = copiedElementStyle.bubbleType;
      selectedEl.classList.remove(...ALL_BUBBLE_CLASSES);
      selectedEl.classList.add('bubble-' + cur.bubbleType);
    }
    if (copiedElementStyle.bubbleShape !== undefined) cur.bubbleShape = copiedElementStyle.bubbleShape;
    if (copiedElementStyle.bubbleBorder !== undefined) cur.bubbleBorder = copiedElementStyle.bubbleBorder;
  }
  if (selectedEl.classList.contains('sfx-text') && copiedElementStyle.sfxStyle) {
    cur.sfxStyle = copiedElementStyle.sfxStyle;
    selectedEl.classList.remove(...ALL_SFX_CLASSES);
    selectedEl.classList.add('sfx-style-' + cur.sfxStyle);
    selectedEl.dataset.sfxStyle = cur.sfxStyle;
  }
  state.elements[id] = cur;
  if (cur.fontSize) selectedEl.style.fontSize = cur.fontSize + 'px';
  if (cur.maxWidth) selectedEl.style.maxWidth = cur.maxWidth + 'px';
  if (cur.fontFamily) selectedEl.style.fontFamily = cur.fontFamily;
  if (cur.textAlign) selectedEl.style.textAlign = cur.textAlign;
  if (cur.fontWeight) selectedEl.style.fontWeight = cur.fontWeight;
  if (cur.fontStyle) selectedEl.style.fontStyle = cur.fontStyle;
  if (cur.lineHeight) selectedEl.style.lineHeight = String(cur.lineHeight);
  if (cur.theme) applyThemeToElement(selectedEl, cur.theme);
  if (cur.color) selectedEl.style.color = cur.color;
  renderBubbleTail(selectedEl);
  positionFloatingToolbar(selectedEl);
  saveState();
  showToast('سبک با موفقیت اعمال شد ✓');
}

function toggleLockSelected() {
  if (!selectedEl || !selectedEl.dataset.id) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  const cur = { ...(state.elements[id] || {}) };
  const nextLocked = !cur.locked;
  cur.locked = nextLocked || undefined;
  state.elements[id] = cur;
  selectedEl.classList.toggle('locked', nextLocked);
  positionFloatingToolbar(selectedEl);
  saveState();
  showToast(nextLocked ? 'المان قفل شد (جابه‌جایی و حذف غیرفعال)' : 'قفل المان باز شد ✓');
}

function togglePopoutSelected() {
  if (!selectedEl || !selectedEl.dataset.id) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  const cur = { ...(state.elements[id] || {}) };
  const nextPop = !cur.popout;
  cur.popout = nextPop || undefined;
  state.elements[id] = cur;
  selectedEl.classList.toggle('popout-el', nextPop);
  syncPopoutPanelClass(selectedEl);
  positionFloatingToolbar(selectedEl);
  saveState();
  showToast(nextPop ? 'خروج حباب از کادر پنل فعال شد ✓' : 'حباب به لایه عادی پنل بازگشت');
}

function stopGuidedSpeech() {
  if (window.__guidedAudioEl) {
    window.__guidedAudioEl.pause();
    window.__guidedAudioEl = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakGuidedPanel(slot) {
  stopGuidedSpeech();
  if (!guidedAudioEnabled || !slot) return;
  const panelId = slot.dataset.panelId;
  if (panelId) {
    const audio = new Audio('./audio/' + panelId + '.mp3');
    window.__guidedAudioEl = audio;
    audio.onerror = () => speakViaTts(slot);
    audio.play().catch(() => speakViaTts(slot));
    return;
  }
  speakViaTts(slot);
}

function speakViaTts(slot) {
  if (!guidedAudioEnabled || !('speechSynthesis' in window)) return;
  const texts = [];
  const nar = slot.querySelector('.narration-box .editable');
  if (nar && nar.textContent.trim()) texts.push(nar.textContent.trim());
  slot.querySelectorAll('.bubble .editable').forEach(b => {
    const t = b.textContent.trim();
    if (t) texts.push(t);
  });
  if (!texts.length) {
    const pagePoem = slot.closest('.comic-page')?.querySelector('.poem-scroll .editable');
    if (pagePoem && pagePoem.textContent.trim()) texts.push(pagePoem.textContent.trim());
  }
  if (!texts.length) return;
  const utt = new SpeechSynthesisUtterance(texts.join(' . '));
  utt.lang = 'fa-IR';
  const voices = window.speechSynthesis.getVoices() || [];
  const faVoice = voices.find(v => (v.lang || '').toLowerCase().startsWith('fa'));
  if (faVoice) utt.voice = faVoice;
  utt.rate = 0.96;
  window.speechSynthesis.speak(utt);
}

function toggleGuidedAudio() {
  guidedAudioEnabled = !guidedAudioEnabled;
  const btn = document.getElementById('btn-guided-audio');
  if (btn) btn.classList.toggle('active', guidedAudioEnabled);
  if (guidedAudioEnabled) {
    const curSlot = document.querySelector('.panel-slot.guided-focus');
    if (curSlot) speakGuidedPanel(curSlot);
    showToast('پخش صوتی / راوی هوشمند فعال شد');
  } else {
    stopGuidedSpeech();
    showToast('پخش صوتی متوقف شد');
  }
}

function focusGuidedPanel(idx) {
  const slots = Array.from(document.querySelectorAll('.comic-page .panel-slot'));
  if (!slots.length) return;
  guidedPanelIdx = Math.max(0, Math.min(slots.length - 1, idx));
  slots.forEach((s) => s.classList.remove('guided-focus'));
  const target = slots[guidedPanelIdx];
  if (!target) return;
  const targetPage = target.closest('.comic-page');
  const allPages = Array.from(document.querySelectorAll('.comic-page'));
  const pIdx = targetPage ? allPages.indexOf(targetPage) : -1;
  if (pIdx >= 0 && viewLayout === 'single' && currentPageIdx !== pIdx) {
    currentPageIdx = pIdx;
    updateSinglePage();
  }
  target.classList.add('guided-focus');
  target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  const counter = document.getElementById('guided-counter');
  if (counter) {
    counter.textContent =
      'پنل ' +
      (guidedPanelIdx + 1).toLocaleString('fa-IR') +
      ' از ' +
      slots.length.toLocaleString('fa-IR') +
      (pIdx >= 0 ? ' — صفحه ' + (pIdx + 1).toLocaleString('fa-IR') : '');
  }
  if (guidedAudioEnabled) speakGuidedPanel(target);
}

function stepGuidedPanel(delta) {
  if (!guidedViewActive) return;
  focusGuidedPanel(guidedPanelIdx + delta);
}

function toggleGuidedView() {
  guidedViewActive = !guidedViewActive;
  document.body.classList.toggle('guided-view-active', guidedViewActive);
  document.getElementById('btn-guided-view')?.classList.toggle('active', guidedViewActive);
  if (guidedViewActive) {
    setMode('reader');
    const slots = Array.from(document.querySelectorAll('.comic-page .panel-slot'));
    const curPage = document.querySelectorAll('.comic-page')[currentPageIdx];
    const firstOnPage = curPage ? curPage.querySelector('.panel-slot') : null;
    const startIdx = firstOnPage ? Math.max(0, slots.indexOf(firstOnPage)) : 0;
    focusGuidedPanel(startIdx);
    showToast('نمای سینمایی پنل‌به‌پنل فعال شد (کلیدهای چپ/راست)');
  } else {
    stopGuidedSpeech();
    document.querySelectorAll('.panel-slot.guided-focus').forEach((s) => s.classList.remove('guided-focus'));
  }
}

function adjustLayer(delta) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  const cur = parseInt(getComputedStyle(selectedEl).zIndex || '30', 10) || 30;
  const next = Math.max(10, Math.min(85, cur + delta * 2));
  selectedEl.style.zIndex = next;
  state.elements[id] = { ...(state.elements[id] || {}), zIndex: next };
  saveState();
}

function duplicateSelected() {
  if (!selectedEl) return;
  const slot = selectedEl.closest('[data-panel-id]');
  if (!slot) return;
  const panelId = slot.dataset.panelId;
  const ed = selectedEl.querySelector('.editable') || selectedEl;
  const text = ed ? ed.textContent.trim() : 'کپی';
  let kind = 'bubble';
  if (selectedEl.classList.contains('narration-box')) kind = 'narration';
  else if (selectedEl.classList.contains('sfx-text')) kind = 'sfx';
  pushUndo();
  const id = panelId + '_custom_' + Date.now();
  const item = { id, kind, text };
  if (!state.added[panelId]) state.added[panelId] = [];
  state.added[panelId].push(item);
  saveState();
  const el = createDynamicElement(panelId, item);
  if (el) selectElement(el);
}

function toggleGuides() {
  document.body.classList.toggle('show-guides');
}

function getDefaultTailCoords(el, tailClass) {
  const w = el.offsetWidth || 160;
  const h = el.offsetHeight || 60;
  const cx = w / 2;
  const cy = h / 2;
  let angle = Math.PI * 0.35; // bottom-right
  let tipX = Math.round(w * 0.84);
  let tipY = h + 26;

  if (tailClass === 'tail-bottom-left' || tailClass === 'tail-left') {
    angle = Math.PI * 0.65;
    tipX = Math.round(w * 0.16);
    tipY = h + 26;
  } else if (tailClass === 'tail-top-right') {
    angle = -Math.PI * 0.35;
    tipX = Math.round(w * 0.84);
    tipY = -26;
  } else if (tailClass === 'tail-top-left') {
    angle = -Math.PI * 0.65;
    tipX = Math.round(w * 0.16);
    tipY = -26;
  }
  const base = snapToBubblePerimeter(el, cx + Math.cos(angle) * cx, cy + Math.sin(angle) * cy);
  return { baseX: base.x, baseY: base.y, tipX, tipY };
}

function snapToBubblePerimeter(el, rawX, rawY) {
  const w = el.offsetWidth || 160;
  const h = el.offsetHeight || 60;
  const cx = w / 2;
  const cy = h / 2;
  const dx = rawX - cx;
  const dy = rawY - cy;
  const angle = Math.atan2(dy, dx);

  if (el.classList.contains('bubble-shout')) {
    // Rounded-rect perimeter snap
    const rx = Math.max(10, cx - 2);
    const ry = Math.max(10, cy - 2);
    const scaleX = Math.abs(Math.cos(angle)) > 0.001 ? rx / Math.abs(Math.cos(angle)) : 1e6;
    const scaleY = Math.abs(Math.sin(angle)) > 0.001 ? ry / Math.abs(Math.sin(angle)) : 1e6;
    const t = Math.min(scaleX, scaleY);
    return {
      x: Math.round(cx + Math.cos(angle) * t),
      y: Math.round(cy + Math.sin(angle) * t),
    };
  }

  // Ellipse perimeter snap for speech / thought / whisper
  const rx = Math.max(10, cx - 1);
  const ry = Math.max(10, cy - 1);
  return {
    x: Math.round(cx + rx * Math.cos(angle)),
    y: Math.round(cy + ry * Math.sin(angle)),
  };
}

function renderBubbleTail(el) {
  if (!el.classList.contains('bubble')) return;
  const svg = el.querySelector('.bubble-tail-svg');
  const baseHandle = el.querySelector('.tail-handle-base');
  const tipHandle = el.querySelector('.tail-handle-tip');
  if (!svg || !baseHandle || !tipHandle) return;

  const w = el.offsetWidth || 160;
  const h = el.offsetHeight || 60;
  const cx = w / 2;
  const cy = h / 2;

  const id = el.dataset.id;
  const st = state.elements[id] || {};
  const bx = st.tailBaseX !== undefined ? st.tailBaseX : parseFloat(el.dataset.tailBaseX);
  const by = st.tailBaseY !== undefined ? st.tailBaseY : parseFloat(el.dataset.tailBaseY);
  const tx = st.tailTipX !== undefined ? st.tailTipX : parseFloat(el.dataset.tailTipX);
  const ty = st.tailTipY !== undefined ? st.tailTipY : parseFloat(el.dataset.tailTipY);

  const activeType = ALL_BUBBLE_CLASSES.find(c => el.classList.contains(c))?.replace('bubble-', '') || 'speech';
  const typeMeta = BUBBLE_TYPES_MAP[activeType] || BUBBLE_TYPES_MAP.speech;
  const fill = (st.theme && st.theme !== 'default') ? getBubbleFill(el) : typeMeta.fill;
  const isThought = Boolean(typeMeta.thoughtDots);
  const isDashed = Boolean(typeMeta.dashed) || st.bubbleShape === 'pill_dashed' || st.bubbleShape === 'dotted_soft';
  const hasTail = !el.classList.contains('tail-none') && ![bx, by, tx, ty].some(v => Number.isNaN(v));

  const borderMeta = (st.bubbleBorder && st.bubbleBorder !== 'simple') ? BUBBLE_BORDERS_MAP[st.bubbleBorder] : null;
  const baseBorderW = st.borderWidth ? parseFloat(st.borderWidth) : typeMeta.borderWidth;
  const borderW = borderMeta ? +(baseBorderW * (borderMeta.widthMul || 1)).toFixed(2) : baseBorderW;
  const strokeColor = typeMeta.stroke;
  const activeDash = (borderMeta && borderMeta.dasharray) ? borderMeta.dasharray : (isDashed ? '5 4' : '');
  const dashAttr = activeDash ? ' stroke-dasharray="' + activeDash + '"' : '';
  const capAttr = (borderMeta && borderMeta.linecap) ? ' stroke-linecap="' + borderMeta.linecap + '"' : ' stroke-linecap="round"';
  const filterAttr = (borderMeta && borderMeta.filterId) ? ' filter="url(#' + borderMeta.filterId + ')"' : '';
  const shapeId = st.bubbleShape || typeMeta.defaultShapeId || 'squircle_soft';
  const shapePathD = buildBubbleShapeSvgPath(shapeId, w, h);

  if (!st.theme || st.theme === 'default') {
    el.style.color = typeMeta.textColor;
  }

  // Unified opaque body + tail inside a single <g opacity="0.97"> so tail NEVER shows inside the bubble!
  const shapeTag = (mode) => {
    const sw = mode === 'stroke' ? borderW * 2 : 0;
    const sc = mode === 'stroke' ? strokeColor : 'none';
    const fl = mode === 'fill' ? fill : strokeColor;
    return '<path d="' + shapePathD + '" fill="' + fl + '" stroke="' + sc + '" stroke-width="' + sw + '" stroke-linejoin="round"' + (mode === 'stroke' ? dashAttr + capAttr : '') + ' />';
  };

  const doubleInkTag = (borderMeta && borderMeta.doubleInk)
    ? '<path d="' + shapePathD + '" fill="none" stroke="' + strokeColor + '" stroke-width="' + Math.max(1, borderW * 0.85).toFixed(2) + '" stroke-opacity="0.55" stroke-linejoin="round"' + dashAttr + capAttr + ' transform="translate(' + (borderMeta.doubleOffsetX || 1.5) + ',' + (borderMeta.doubleOffsetY || 1.5) + ')" />'
    : '';

  let tailStroke = '';
  let tailFill = '';

  if (hasTail) {
    baseHandle.style.left = bx + 'px';
    baseHandle.style.top = by + 'px';
    tipHandle.style.left = tx + 'px';
    tipHandle.style.top = ty + 'px';

    if (isThought) {
      const c1x = bx + (tx - bx) * 0.35;
      const c1y = by + (ty - by) * 0.35;
      const c2x = bx + (tx - bx) * 0.72;
      const c2y = by + (ty - by) * 0.72;
      tailFill =
        '<circle cx="' + c1x.toFixed(1) + '" cy="' + c1y.toFixed(1) + '" r="6" fill="' + fill + '" stroke="#111" stroke-width="2.5" />' +
        '<circle cx="' + c2x.toFixed(1) + '" cy="' + c2y.toFixed(1) + '" r="4" fill="' + fill + '" stroke="#111" stroke-width="2" />';
    } else {
      const dx = tx - cx;
      const dy = ty - cy;
      const len = Math.hypot(dx, dy) || 1;
      const halfWidth = 12;
      const px = (-dy / len) * halfWidth;
      const py = (dx / len) * halfWidth;

      // Anchor base inside the bubble center-to-base line with a smooth organic curved Bézier tail
      const abx = cx + (bx - cx) * 0.65;
      const aby = cy + (by - cy) * 0.65;
      const midX = (abx + tx) / 2;
      const midY = (aby + ty) / 2;
      const curveSign = dx >= 0 ? -7 : 7;
      const qx = midX + (-dy / len) * curveSign;
      const qy = midY + (dx / len) * curveSign;
      const tailPath =
        'M ' + (abx + px).toFixed(1) + ',' + (aby + py).toFixed(1) +
        ' Q ' + (qx + px * 0.4).toFixed(1) + ',' + (qy + py * 0.4).toFixed(1) +
        ' ' + tx.toFixed(1) + ',' + ty.toFixed(1) +
        ' Q ' + (qx - px * 0.3).toFixed(1) + ',' + (qy - py * 0.3).toFixed(1) +
        ' ' + (abx - px).toFixed(1) + ',' + (aby - py).toFixed(1) + ' Z';
      tailStroke = '<path d="' + tailPath + '" fill="' + strokeColor + '" stroke="' + strokeColor + '" stroke-width="' + (borderW * 2) + '"' + dashAttr + ' stroke-linejoin="round" />';
      tailFill = '<path d="' + tailPath + '" fill="' + fill + '" stroke="none" />';
    }
  }

  // Unified 2-pass opaque render inside <g opacity="0.97"> (zero internal tail seam + optional organic border filter)
  svg.innerHTML =
    '<g opacity="0.97">' +
      '<g' + filterAttr + '>' +
        doubleInkTag +
        shapeTag('stroke') + tailStroke +
      '</g>' +
      shapeTag('fill') + (isThought ? '' : tailFill) +
      (isThought ? tailFill : '') +
    '</g>';
}

function initBubbleTail(el) {
  if (!el.classList.contains('bubble')) return;
  if (!el.querySelector('.bubble-tail-svg')) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'bubble-tail-svg');
    el.appendChild(svg);

    const baseHandle = document.createElement('div');
    baseHandle.className = 'tail-handle tail-handle-base';
    baseHandle.title = 'جابه‌جایی محل اتصال فلش به حباب';
    el.appendChild(baseHandle);

    const tipHandle = document.createElement('div');
    tipHandle.className = 'tail-handle tail-handle-tip';
    tipHandle.title = 'جابه‌جایی نوک فلش به سمت کاراکتر';
    el.appendChild(tipHandle);

    const bindHandle = (handle, keyX, keyY, dataX, dataY, snapPerimeter) => {
      let active = false, sx = 0, sy = 0, ix = 0, iy = 0, preSnap = '';
      handle.addEventListener('pointerdown', (e) => {
        if (currentMode !== 'editor') return;
        e.stopPropagation();
        e.preventDefault();
        selectElement(el);
        active = true;
        preSnap = JSON.stringify(state);
        sx = e.clientX; sy = e.clientY;
        ix = parseFloat(el.dataset[dataX] || '0');
        iy = parseFloat(el.dataset[dataY] || '0');
        handle.setPointerCapture(e.pointerId);
      });
      handle.addEventListener('pointermove', (e) => {
        if (!active) return;
        let nx = ix + (e.clientX - sx) / zoomLevel;
        let ny = iy + (e.clientY - sy) / zoomLevel;
        if (snapPerimeter) {
          const snapped = snapToBubblePerimeter(el, nx, ny);
          nx = snapped.x;
          ny = snapped.y;
        }
        el.dataset[dataX] = nx;
        el.dataset[dataY] = ny;
        const id = el.dataset.id;
        state.elements[id] = { ...(state.elements[id] || {}), [keyX]: nx, [keyY]: ny };
        renderBubbleTail(el);
      });
      handle.addEventListener('pointerup', () => {
        if (!active) return;
        active = false;
        pushUndo(preSnap);
        saveState();
      });
    };

    bindHandle(baseHandle, 'tailBaseX', 'tailBaseY', 'tailBaseX', 'tailBaseY', true);
    bindHandle(tipHandle, 'tailTipX', 'tailTipY', 'tailTipX', 'tailTipY', false);
  }

  const id = el.dataset.id;
  const st = state.elements[id] || {};
  if (st.tailBaseX === undefined) {
    const tailClass = ['tail-bottom-right', 'tail-bottom-left', 'tail-top-right', 'tail-top-left', 'tail-left', 'tail-right']
      .find(c => el.classList.contains(c)) || 'tail-bottom-right';
    const def = getDefaultTailCoords(el, tailClass);
    el.dataset.tailBaseX = def.baseX;
    el.dataset.tailBaseY = def.baseY;
    el.dataset.tailTipX = def.tipX;
    el.dataset.tailTipY = def.tipY;
  } else {
    el.dataset.tailBaseX = st.tailBaseX;
    el.dataset.tailBaseY = st.tailBaseY;
    el.dataset.tailTipX = st.tailTipX;
    el.dataset.tailTipY = st.tailTipY;
  }
  renderBubbleTail(el);
}

function changeSelectedType(newType) {
  if (!selectedEl || !selectedEl.classList.contains('bubble')) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.classList.remove(...ALL_BUBBLE_CLASSES);
  selectedEl.classList.add('bubble-' + newType);
  document.querySelectorAll('#insp-bubble-chips .chip-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.type === newType);
  });
  state.elements[id] = { ...(state.elements[id] || {}), bubbleType: newType };
  renderBubbleTail(selectedEl);
  saveState();
  showToast('نوع حباب تغییر یافت');
}

function changeSelectedShape(shapeId) {
  if (!selectedEl || !selectedEl.classList.contains('bubble')) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  state.elements[id] = { ...(state.elements[id] || {}), bubbleShape: shapeId || undefined };
  renderBubbleTail(selectedEl);
  saveState();
  showToast('شکل حباب تغییر یافت');
}

function changeSelectedBorder(borderId) {
  if (!selectedEl || !selectedEl.classList.contains('bubble')) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  state.elements[id] = { ...(state.elements[id] || {}), bubbleBorder: borderId === 'simple' ? undefined : borderId };
  renderBubbleTail(selectedEl);
  saveState();
  showToast('خط دور حباب تغییر یافت');
}

function adjustBubbleScale(delta) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  const cur = (state.elements[id] && state.elements[id].scale) || 1;
  const next = Math.max(0.65, Math.min(1.45, +(cur + delta).toFixed(2)));
  selectedEl.dataset.scale = next;
  applyTransform(selectedEl);
  state.elements[id] = { ...(state.elements[id] || {}), scale: next };
  const lbl = document.getElementById('insp-bubble-scale-lbl');
  if (lbl) lbl.textContent = Math.round(next * 100).toLocaleString('fa-IR') + '٪';
  const flbl = document.getElementById('ftb-scale-lbl');
  if (flbl) flbl.textContent = Math.round(next * 100).toLocaleString('fa-IR') + '٪';
  saveState();
}

function resetBubbleScale() {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.dataset.scale = 1;
  applyTransform(selectedEl);
  state.elements[id] = { ...(state.elements[id] || {}), scale: 1 };
  const lbl = document.getElementById('insp-bubble-scale-lbl');
  if (lbl) lbl.textContent = '۱۰۰٪';
  const flbl = document.getElementById('ftb-scale-lbl');
  if (flbl) flbl.textContent = '۱۰۰٪';
  saveState();
}

function changeSelectedSfxStyle(styleId) {
  if (!selectedEl || !selectedEl.classList.contains('sfx-text')) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.classList.remove(...ALL_SFX_CLASSES);
  selectedEl.classList.add('sfx-style-' + styleId);
  selectedEl.dataset.sfxStyle = styleId;
  state.elements[id] = { ...(state.elements[id] || {}), sfxStyle: styleId };
  saveState();
  showToast('سبک افکت صوتی تغییر یافت');
}

function changeSelectedTail(newTail) {
  if (!selectedEl || !selectedEl.classList.contains('bubble')) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.classList.remove('tail-left', 'tail-right', 'tail-bottom-right', 'tail-bottom-left', 'tail-top-right', 'tail-top-left', 'tail-none');
  selectedEl.classList.add(newTail);
  const def = getDefaultTailCoords(selectedEl, newTail);
  selectedEl.dataset.tailBaseX = def.baseX;
  selectedEl.dataset.tailBaseY = def.baseY;
  selectedEl.dataset.tailTipX = def.tipX;
  selectedEl.dataset.tailTipY = def.tipY;
  state.elements[id] = {
    ...(state.elements[id] || {}),
    tail: newTail,
    tailBaseX: def.baseX,
    tailBaseY: def.baseY,
    tailTipX: def.tipX,
    tailTipY: def.tipY,
  };
  renderBubbleTail(selectedEl);
  saveState();
}

function adjustSelected(prop, delta) {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  const cur = state.elements[id] || {};
  if (prop === 'fontSize') {
    const base = cur.fontSize || parseFloat(getComputedStyle(selectedEl).fontSize) || 13;
    const next = Math.max(10, Math.min(72, base + delta));
    selectedEl.style.fontSize = next + 'px';
    cur.fontSize = next;
  } else if (prop === 'maxWidth') {
    const base = cur.maxWidth || parseFloat(getComputedStyle(selectedEl).maxWidth) || 230;
    const next = Math.max(80, Math.min(500, base + delta));
    selectedEl.style.maxWidth = next + 'px';
    cur.maxWidth = next;
  } else if (prop === 'rotate') {
    const base = cur.rotate || 0;
    const next = base + delta;
    selectedEl.dataset.rot = next;
    applyTransform(selectedEl);
    cur.rotate = next;
  }
  state.elements[id] = cur;
  renderBubbleTail(selectedEl);
  saveState();
}

function deleteSelected() {
  if (!selectedEl) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.style.display = 'none';
  state.elements[id] = { ...(state.elements[id] || {}), hidden: true };
  saveState();
  selectElement(null);
}

function applyTransform(el) {
  const dx = el.dataset.dx || 0;
  const dy = el.dataset.dy || 0;
  const rot = el.dataset.rot || 0;
  const sc = parseFloat(el.dataset.scale || '1');
  el.style.translate = dx + 'px ' + dy + 'px';
  el.style.rotate = (rot !== 0 && rot !== '0') ? rot + 'deg' : '';
  el.style.scale = sc !== 1 ? String(sc) : '';
}

function toLatinDigits(str) {
  return String(str)
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

function applyPageRenumbering(editedBadge, newValue) {
  const badges = Array.from(document.querySelectorAll('.page-badge'));
  const startIdx = badges.indexOf(editedBadge);
  if (startIdx === -1) return;
  const parsed = parseInt(toLatinDigits(newValue).replace(/[^0-9]/g, ''), 10);
  if (Number.isNaN(parsed) || parsed < 1) return;

  const baseNumber = parsed - startIdx;
  state.pageStartNumber = baseNumber;
  badges.forEach((badge, idx) => {
    const num = Math.max(1, baseNumber + idx);
    badge.textContent = num.toLocaleString('fa-IR');
    badge.classList.remove('page-even', 'page-odd');
    badge.classList.add(num % 2 === 0 ? 'page-even' : 'page-odd');
  });
}

function restorePageNumbering() {
  if (state.pageStartNumber === undefined) return;
  const baseNumber = parseInt(state.pageStartNumber, 10);
  if (Number.isNaN(baseNumber)) return;
  const badges = Array.from(document.querySelectorAll('.page-badge'));
  badges.forEach((badge, idx) => {
    const num = Math.max(1, baseNumber + idx);
    badge.textContent = num.toLocaleString('fa-IR');
    badge.classList.remove('page-even', 'page-odd');
    badge.classList.add(num % 2 === 0 ? 'page-even' : 'page-odd');
  });
}

function bindDraggable(el) {
  const id = el.dataset.id;
  const st = state.elements[id];
  if (st) {
    if (st.hidden) el.style.display = 'none';
    if (st.dx !== undefined) el.dataset.dx = st.dx;
    if (st.dy !== undefined) el.dataset.dy = st.dy;
    if (st.rot !== undefined) el.dataset.rot = st.rot;
    if (st.scale !== undefined) el.dataset.scale = st.scale;
    applyTransform(el);
    if (st.fontSize) el.style.fontSize = st.fontSize + 'px';
    if (st.maxWidth) el.style.maxWidth = st.maxWidth + 'px';
    if (st.fontFamily) el.style.fontFamily = st.fontFamily;
    if (st.textAlign) el.style.textAlign = st.textAlign;
    if (st.fontWeight) el.style.fontWeight = st.fontWeight;
    if (st.fontStyle) el.style.fontStyle = st.fontStyle;
    if (st.lineHeight) el.style.lineHeight = String(st.lineHeight);
    if (st.borderWidth) el.style.borderWidth = st.borderWidth;
    if (st.opacity) el.style.opacity = st.opacity;
    if (st.color) el.style.color = st.color;
    if (st.zIndex) el.style.zIndex = st.zIndex;
    if (st.locked) el.classList.add('locked');
    if (st.popout) {
      el.classList.add('popout-el');
      syncPopoutPanelClass(el);
    }
    if (st.theme) applyThemeToElement(el, st.theme);
    if (st.bubbleType && el.classList.contains('bubble')) {
      el.classList.remove(...ALL_BUBBLE_CLASSES);
      el.classList.add('bubble-' + st.bubbleType);
    }
    if (st.sfxStyle && el.classList.contains('sfx-text')) {
      el.classList.remove(...ALL_SFX_CLASSES);
      el.classList.add('sfx-style-' + st.sfxStyle);
      el.dataset.sfxStyle = st.sfxStyle;
    }
    if (st.tail) {
      el.classList.remove('tail-left', 'tail-right', 'tail-bottom-right', 'tail-bottom-left', 'tail-top-right', 'tail-top-left', 'tail-none');
      el.classList.add(st.tail);
    }
    const eds = el.classList.contains('editable')
      ? [el]
      : Array.from(el.querySelectorAll('.editable'));
    if (eds.length === 1 && st.html !== undefined) {
      eds[0].innerHTML = st.html;
    } else if (st.texts) {
      eds.forEach((ed, idx) => {
        if (st.texts[idx] !== undefined) ed.innerHTML = st.texts[idx];
      });
    }
  }

  initBubbleTail(el);

  let startX, startY, initDx, initDy, dragging = false, moved = false;
  el.addEventListener('pointerdown', (e) => {
    if (currentMode !== 'editor') return;
    if (e.target.closest('.tool-btn') || e.target.closest('.tail-handle')) return;
    const activeEd = e.target.closest('.editable');
    if (activeEd && activeEd.getAttribute('contenteditable') === 'true') return;
    selectElement(el);
    if (el.classList.contains('locked')) {
      showToast('این المان قفل است — ابتدا قفل را از نوار ابزار باز کنید');
      return;
    }
    dragging = true; moved = false;
    startX = e.clientX; startY = e.clientY;
    initDx = parseFloat(el.dataset.dx || '0');
    initDy = parseFloat(el.dataset.dy || '0');
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rawDx = e.clientX - startX;
    const rawDy = e.clientY - startY;
    if (!moved && Math.hypot(rawDx, rawDy) < 4) return;
    moved = true;
    let dx = initDx + rawDx / zoomLevel;
    let dy = initDy + rawDy / zoomLevel;
    el.dataset.dx = dx; el.dataset.dy = dy;
    applyTransform(el);

    // Smart magnetic center snap guides inside parent panel/page
    const parent = el.offsetParent || el.parentElement;
    const gv = document.getElementById('snap-guide-v');
    const gh = document.getElementById('snap-guide-h');
    if (parent && gv && gh) {
      const pr = parent.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      const pcx = pr.left + pr.width / 2;
      const pcy = pr.top + pr.height / 2;
      const ecx = er.left + er.width / 2;
      const ecy = er.top + er.height / 2;
      if (Math.abs(ecx - pcx) < 6) {
        dx += (pcx - ecx) / zoomLevel;
        el.dataset.dx = dx;
        applyTransform(el);
        gv.style.left = Math.round(pcx) + 'px';
        gv.classList.add('active');
      } else {
        gv.classList.remove('active');
      }
      if (Math.abs(ecy - pcy) < 6) {
        dy += (pcy - ecy) / zoomLevel;
        el.dataset.dy = dy;
        applyTransform(el);
        gh.style.top = Math.round(pcy) + 'px';
        gh.classList.add('active');
      } else {
        gh.classList.remove('active');
      }
    }
    positionFloatingToolbar(el);
  });

  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    document.getElementById('snap-guide-v')?.classList.remove('active');
    document.getElementById('snap-guide-h')?.classList.remove('active');
    if (moved) {
      pushUndo();
      state.elements[id] = { ...(state.elements[id] || {}), dx: parseFloat(el.dataset.dx || '0'), dy: parseFloat(el.dataset.dy || '0') };
      saveState();
    }
  });

  const eds = el.classList.contains('editable')
    ? [el]
    : Array.from(el.querySelectorAll('.editable'));
  eds.forEach((ed) => {
    ed.addEventListener('dblclick', (e) => {
      if (currentMode !== 'editor') return;
      e.stopPropagation();
      startEditingNode(ed);
    });
    ed.addEventListener('blur', () => {
      ed.setAttribute('contenteditable', 'false');
      pushUndo();
      if (el.classList.contains('page-badge')) {
        applyPageRenumbering(el, ed.textContent || '');
        showToast('شماره صفحات به‌روزرسانی شد ✓');
      } else if (eds.length === 1) {
        state.elements[id] = { ...(state.elements[id] || {}), html: ed.innerHTML };
      } else {
        const texts = eds.map(node => node.innerHTML);
        state.elements[id] = { ...(state.elements[id] || {}), texts };
      }
      renderBubbleTail(el);
      saveState();
    });
  });

  const editBtn = el.querySelector('.edit-btn');
  if (editBtn) {
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      startEditingNode(eds[0]);
    });
  }

  const flipBtn = el.querySelector('.flip-btn');
  if (flipBtn) {
    flipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      pushUndo();
      const cycle = ['tail-bottom-right', 'tail-bottom-left', 'tail-top-right', 'tail-top-left', 'tail-none'];
      const curIdx = cycle.findIndex(c => el.classList.contains(c));
      const next = cycle[(curIdx + 1) % cycle.length];
      el.classList.remove('tail-left', 'tail-right', ...cycle);
      el.classList.add(next);
      const def = getDefaultTailCoords(el, next);
      el.dataset.tailBaseX = def.baseX;
      el.dataset.tailBaseY = def.baseY;
      el.dataset.tailTipX = def.tipX;
      el.dataset.tailTipY = def.tipY;
      state.elements[id] = {
        ...(state.elements[id] || {}),
        tail: next,
        tailBaseX: def.baseX,
        tailBaseY: def.baseY,
        tailTipX: def.tipX,
        tailTipY: def.tipY,
      };
      renderBubbleTail(el);
      const tailSelect = document.getElementById('insp-tail-dir');
      if (selectedEl === el && tailSelect) tailSelect.value = next;
      saveState();
    });
  }

  const hideBtn = el.querySelector('.hide-btn');
  if (hideBtn) {
    hideBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      pushUndo();
      el.style.display = 'none';
      state.elements[id] = { ...(state.elements[id] || {}), hidden: true };
      saveState();
    });
  }
}

function createDynamicElement(panelId, item) {
  const slot = document.querySelector('[data-panel-id="' + panelId + '"]');
  if (!slot) return;
  const div = document.createElement('div');
  div.dataset.id = item.id;
  if (item.kind === 'bubble') {
    div.className = 'draggable bubble bubble-speech pos-top-right tail-bottom-right';
    div.innerHTML = '<div class="bubble-tools"><button class="tool-btn edit-btn" type="button">✏️</button><button class="tool-btn flip-btn" type="button">⇄</button><button class="tool-btn hide-btn" type="button">×</button></div><div class="editable" contenteditable="false">' + item.text + '</div>';
  } else if (item.kind === 'narration') {
    div.className = 'draggable narration-box';
    div.innerHTML = '<div class="bubble-tools"><button class="tool-btn edit-btn" type="button">✏️</button><button class="tool-btn hide-btn" type="button">×</button></div><div class="editable" contenteditable="false">' + item.text + '</div>';
  } else if (item.kind === 'sfx') {
    div.className = 'draggable sfx-text';
    div.innerHTML = '<div class="bubble-tools"><button class="tool-btn edit-btn" type="button">✏️</button><button class="tool-btn hide-btn" type="button">×</button></div><div class="editable" contenteditable="false">' + item.text + '</div>';
  }
  slot.appendChild(div);
  bindDraggable(div);
  return div;
}

function addToPanel(panelId, kind) {
  pushUndo();
  const id = panelId + '_custom_' + Date.now();
  const defaults = { bubble: 'متن دیالوگ جدید...', narration: 'توضیح راوی...', sfx: 'غُرّش!' };
  const item = { id, kind, text: defaults[kind] };
  if (!state.added[panelId]) state.added[panelId] = [];
  state.added[panelId].push(item);
  saveState();
  const el = createDynamicElement(panelId, item);
  if (el) selectElement(el);
}

const PANEL_FILTERS = [
  { name: 'طبیعی', css: '' },
  { name: 'کنتراست حماسی', css: 'contrast(1.22) saturate(1.18)' },
  { name: 'سینمایی گرم', css: 'sepia(0.18) saturate(1.25) contrast(1.08)' },
  { name: 'قدیمی (سپیا)', css: 'sepia(0.5) contrast(1.1)' },
  { name: 'سرد و شبانه', css: 'hue-rotate(-14deg) saturate(0.9) contrast(1.14) brightness(0.95)' },
  { name: 'سیاه‌وسفید (نوآر)', css: 'grayscale(1) contrast(1.28)' },
];

const PANEL_FRAME_CLASSES = ['frame-borderless', 'frame-gold', 'frame-rounded', 'frame-fade-bottom', 'frame-fade-top', 'frame-fade-vignette'];
const PANEL_OVERLAY_CLASSES = ['overlay-speed-lines', 'overlay-golden-glow', 'overlay-halftone', 'overlay-dark-vignette', 'overlay-sparks'];

function applyPanelImageTransform(panelId) {
  const slot = document.querySelector('[data-panel-id="' + panelId + '"]');
  if (!slot) return;
  const cfg = state.images[panelId] || {};

  slot.classList.remove(...PANEL_FRAME_CLASSES, ...PANEL_OVERLAY_CLASSES);
  if (cfg.frame && cfg.frame !== 'default') {
    slot.classList.add('frame-' + cfg.frame.replace(/_/g, '-'));
  }
  if (cfg.overlay && cfg.overlay !== 'none') {
    slot.classList.add('overlay-' + cfg.overlay.replace(/_/g, '-'));
  }

  let img = slot.querySelector('.panel-img');
  if (cfg.customSrc && !img) {
    const wrap = slot.querySelector('.panel-media-wrap');
    if (wrap) {
      wrap.innerHTML = '<img class="panel-img" draggable="false" />';
      img = wrap.querySelector('.panel-img');
    }
  }
  if (!img) return;
  if (cfg.customSrc && img.src !== cfg.customSrc) {
    img.src = cfg.customSrc;
  }

  const scale = cfg.scale || 1;
  const sx = cfg.flipX ? -scale : scale;
  const sy = cfg.flipY ? -scale : scale;
  const rot = cfg.rot || 0;
  const px = cfg.px || 0;
  const py = cfg.py || 0;
  const fitMode = cfg.fitMode === 'contain' ? 'contain' : 'cover';
  const ox = cfg.ox !== undefined ? cfg.ox : 50;
  const oy = cfg.oy !== undefined ? cfg.oy : (fitMode === 'contain' ? 50 : 18);
  img.style.objectFit = fitMode;
  img.style.objectPosition = ox.toFixed(1) + '% ' + oy.toFixed(1) + '%';
  img.style.transform = 'translate(' + px + 'px, ' + py + 'px) rotate(' + rot + 'deg) scale(' + sx + ', ' + sy + ')';

  const parts = [];
  const fIdx = cfg.filterIdx || 0;
  if (PANEL_FILTERS[fIdx]?.css) parts.push(PANEL_FILTERS[fIdx].css);
  if (cfg.brightness && cfg.brightness !== 1) parts.push('brightness(' + cfg.brightness + ')');
  if (cfg.contrast && cfg.contrast !== 1) parts.push('contrast(' + cfg.contrast + ')');
  img.style.filter = parts.length ? parts.join(' ') : 'none';
}

function positionFloatingPanelBar(panelId) {
  const bar = document.getElementById('floating-panel-bar');
  if (!bar) return;
  if (!panelId || currentMode !== 'editor') {
    bar.classList.remove('visible');
    return;
  }
  const slot = document.querySelector('[data-panel-id="' + panelId + '"]');
  if (!slot) { bar.classList.remove('visible'); return; }
  document.getElementById('floating-text-bar')?.classList.remove('visible');
  bar.classList.add('visible');

  const cfg = state.images[panelId] || {};
  const zLbl = document.getElementById('fpb-zoom-lbl');
  if (zLbl) zLbl.textContent = Math.round((cfg.scale || 1) * 100).toLocaleString('fa-IR') + '٪';
  const zSlider = document.getElementById('fpb-zoom-slider');
  if (zSlider) zSlider.value = String(cfg.scale || 1);
  document.getElementById('fpb-fit-mode')?.classList.toggle('active', cfg.fitMode === 'contain');
  document.getElementById('fpb-flip-x')?.classList.toggle('active', Boolean(cfg.flipX));
  document.getElementById('fpb-flip-y')?.classList.toggle('active', Boolean(cfg.flipY));
  const fSel = document.getElementById('fpb-filter');
  if (fSel) fSel.value = String(cfg.filterIdx || 0);
  const frSel = document.getElementById('fpb-frame');
  if (frSel) frSel.value = cfg.frame || 'default';
  const ovSel = document.getElementById('fpb-overlay');
  if (ovSel) ovSel.value = cfg.overlay || 'none';
  const laySel = document.getElementById('fpb-page-layout');
  if (laySel) laySel.value = '';

  const rect = slot.getBoundingClientRect();
  clampFloatingBarPos(bar, rect, true);
}

function selectPanel(panelId) {
  document.querySelectorAll('.panel-slot.panel-selected').forEach(s => s.classList.remove('panel-selected'));
  selectedPanelId = panelId;
  if (panelId && currentMode === 'editor') {
    selectElement(null);
    const slot = document.querySelector('[data-panel-id="' + panelId + '"]');
    if (slot) slot.classList.add('panel-selected');
    positionFloatingPanelBar(panelId);
  } else {
    positionFloatingPanelBar(null);
  }
}

function setSelectedPanelZoom(rawVal) {
  if (!selectedPanelId) return;
  const next = Math.max(0.4, Math.min(3.0, +(parseFloat(rawVal) || 1).toFixed(2)));
  const cur = state.images[selectedPanelId] || {};
  state.images[selectedPanelId] = { ...cur, scale: next };
  applyPanelImageTransform(selectedPanelId);
  const zLbl = document.getElementById('fpb-zoom-lbl');
  if (zLbl) zLbl.textContent = Math.round(next * 100).toLocaleString('fa-IR') + '٪';
  saveState();
}

function adjustSelectedPanelZoom(delta) {
  if (!selectedPanelId) return;
  pushUndo();
  const cur = state.images[selectedPanelId] || {};
  const next = Math.max(0.4, Math.min(3.0, +((cur.scale || 1) + delta).toFixed(2)));
  state.images[selectedPanelId] = { ...cur, scale: next };
  applyPanelImageTransform(selectedPanelId);
  positionFloatingPanelBar(selectedPanelId);
  saveState();
}

function nudgeSelectedPanelImage(dx, dy) {
  if (!selectedPanelId) return;
  pushUndo();
  const cur = state.images[selectedPanelId] || {};
  state.images[selectedPanelId] = {
    ...cur,
    px: Math.round((cur.px || 0) + dx),
    py: Math.round((cur.py || 0) + dy),
  };
  applyPanelImageTransform(selectedPanelId);
  saveState();
}

function toggleSelectedPanelFit() {
  if (!selectedPanelId) return;
  pushUndo();
  const cur = state.images[selectedPanelId] || {};
  const next = cur.fitMode === 'contain' ? undefined : 'contain';
  state.images[selectedPanelId] = { ...cur, fitMode: next };
  applyPanelImageTransform(selectedPanelId);
  positionFloatingPanelBar(selectedPanelId);
  saveState();
  showToast(next === 'contain' ? 'نمایش کامل تصویر داخل کادر ✓' : 'حالت پرکردن کادر (Cover) ✓');
}

function toggleSelectedPanelFlip(axis) {
  if (!selectedPanelId) return;
  pushUndo();
  const cur = state.images[selectedPanelId] || {};
  const key = axis === 'x' ? 'flipX' : 'flipY';
  state.images[selectedPanelId] = { ...cur, [key]: !cur[key] };
  applyPanelImageTransform(selectedPanelId);
  positionFloatingPanelBar(selectedPanelId);
  saveState();
}

function adjustSelectedPanelImgRotate(delta) {
  if (!selectedPanelId) return;
  pushUndo();
  const cur = state.images[selectedPanelId] || {};
  const next = Math.max(-20, Math.min(20, (cur.rot || 0) + delta));
  state.images[selectedPanelId] = { ...cur, rot: next };
  applyPanelImageTransform(selectedPanelId);
  saveState();
}

function adjustSelectedPanelTone(prop, delta) {
  if (!selectedPanelId) return;
  pushUndo();
  const cur = state.images[selectedPanelId] || {};
  const next = Math.max(0.5, Math.min(1.7, +((cur[prop] || 1) + delta).toFixed(2)));
  state.images[selectedPanelId] = { ...cur, [prop]: next };
  applyPanelImageTransform(selectedPanelId);
  saveState();
}

function setSelectedPanelFilter(idx) {
  if (!selectedPanelId) return;
  pushUndo();
  const cur = state.images[selectedPanelId] || {};
  state.images[selectedPanelId] = { ...cur, filterIdx: parseInt(idx, 10) || 0 };
  applyPanelImageTransform(selectedPanelId);
  saveState();
}

function setSelectedPanelFrame(frame) {
  if (!selectedPanelId) return;
  pushUndo();
  const cur = state.images[selectedPanelId] || {};
  state.images[selectedPanelId] = { ...cur, frame: frame === 'default' ? undefined : frame };
  applyPanelImageTransform(selectedPanelId);
  saveState();
  showToast('حالت قاب پنل تغییر یافت');
}

function setSelectedPanelOverlay(overlay) {
  if (!selectedPanelId) return;
  pushUndo();
  const cur = state.images[selectedPanelId] || {};
  state.images[selectedPanelId] = { ...cur, overlay: overlay === 'none' ? undefined : overlay };
  applyPanelImageTransform(selectedPanelId);
  saveState();
  showToast('لایه افکت بصری اعمال شد');
}

function changeSelectedPanelPageLayout(layoutKey) {
  if (!selectedPanelId || !layoutKey) return;
  const slot = document.querySelector('[data-panel-id="' + selectedPanelId + '"]');
  const canvas = slot?.closest('.comic-canvas');
  const grid = canvas?.firstElementChild;
  if (!grid) return;
  pushUndo();
  const classMap = {
    bleed_merge: { grid: 'layout-bleed-merge', slots: ['bleed-top', 'bleed-bottom'] },
    cinematic_inset: { grid: 'layout-cinematic-inset', slots: ['inset-bg', 'inset-overlay', 'inset-bottom'] },
    diagonal_action: { grid: 'layout-diagonal', slots: ['diag-1', 'diag-2', 'diag-3'] },
    asymmetric_story: { grid: 'layout-asymmetric', slots: ['asym-tall', 'asym-top', 'asym-bottom'] },
    grid_quad: { grid: 'layout-grid-quad', slots: ['quad-cell', 'quad-cell', 'quad-cell', 'quad-cell'] },
    manga_five: { grid: 'layout-manga-five', slots: ['manga-banner', 'manga-cell', 'manga-cell', 'manga-cell', 'manga-cell'] },
  };
  const cfg = classMap[layoutKey];
  if (!cfg) return;
  grid.className = cfg.grid;
  const allSlotClasses = ['bleed-top','bleed-bottom','inset-bg','inset-overlay','inset-bottom','diag-1','diag-2','diag-3','asym-tall','asym-top','asym-bottom','quad-cell','manga-banner','manga-cell'];
  Array.from(grid.children).forEach((child, idx) => {
    child.classList.remove(...allSlotClasses);
    child.classList.add(cfg.slots[idx] || cfg.slots[cfg.slots.length - 1]);
  });
  showToast('چیدمان صفحه تغییر کرد ✓');
}

function addToSelectedPanel(kind) {
  if (!selectedPanelId) return;
  addToPanel(selectedPanelId, kind);
}

function replaceSelectedPanelImage() {
  if (!selectedPanelId) return;
  const targetId = selectedPanelId;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      pushUndo();
      state.images[targetId] = { ...(state.images[targetId] || {}), customSrc: ev.target.result };
      applyPanelImageTransform(targetId);
      saveState();
      showToast('تصویر پنل جایگزین شد ✓');
    };
    reader.readAsDataURL(file);
  };
  input.click();
}

function resetSelectedPanelImage() {
  if (!selectedPanelId) return;
  resetPanelImage(selectedPanelId);
  positionFloatingPanelBar(selectedPanelId);
}

function bindPanelMediaInteraction(slot) {
  const panelId = slot.dataset.panelId;
  const wrap = slot.querySelector('.panel-media-wrap');
  if (!panelId || !wrap || wrap.dataset.panBound) return;
  wrap.dataset.panBound = '1';

  let panning = false, sx = 0, sy = 0, ipx = 0, ipy = 0, iox = 50, ioy = 18, moved = false, prePanSnap = '';
  wrap.addEventListener('pointerdown', (e) => {
    if (!document.body.classList.contains('editor-mode')) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    selectPanel(panelId);
    panning = true;
    moved = false;
    prePanSnap = JSON.stringify(state);
    sx = e.clientX; sy = e.clientY;
    const cfg = state.images[panelId] || {};
    ipx = cfg.px || 0; ipy = cfg.py || 0;
    iox = cfg.ox !== undefined ? cfg.ox : 50;
    ioy = cfg.oy !== undefined ? cfg.oy : 18;
    wrap.setPointerCapture(e.pointerId);
  });
  wrap.addEventListener('pointermove', (e) => {
    if (!panning) return;
    const dx = (e.clientX - sx) / zoomLevel;
    const dy = (e.clientY - sy) / zoomLevel;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
    const cur = state.images[panelId] || {};
    state.images[panelId] = {
      ...cur,
      px: Math.round(ipx + dx),
      py: Math.round(ipy + dy),
    };
    applyPanelImageTransform(panelId);
  });
  wrap.addEventListener('pointerup', () => {
    if (!panning) return;
    panning = false;
    if (moved) {
      pushUndo(prePanSnap);
      saveState();
    }
  });
  wrap.addEventListener('wheel', (e) => {
    if (!document.body.classList.contains('editor-mode') || (!e.altKey && !e.ctrlKey)) return;
    e.preventDefault();
    e.stopPropagation();
    const cur = state.images[panelId] || {};
    const next = Math.max(0.4, Math.min(3.0, +((cur.scale || 1) + (e.deltaY < 0 ? 0.08 : -0.08)).toFixed(2)));
    state.images[panelId] = { ...cur, scale: next };
    applyPanelImageTransform(panelId);
    if (selectedPanelId === panelId) positionFloatingPanelBar(panelId);
    saveState();
  }, { passive: false });

  // Direct Drag & Drop image file onto panel slot
  slot.addEventListener('dragover', (e) => {
    if (!document.body.classList.contains('editor-mode')) return;
    e.preventDefault();
    slot.classList.add('panel-drop-over');
  });
  slot.addEventListener('dragleave', () => slot.classList.remove('panel-drop-over'));
  slot.addEventListener('drop', (e) => {
    slot.classList.remove('panel-drop-over');
    if (!document.body.classList.contains('editor-mode')) return;
    const file = e.dataTransfer?.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    e.preventDefault();
    const reader = new FileReader();
    reader.onload = (ev) => {
      pushUndo();
      state.images[panelId] = { ...(state.images[panelId] || {}), customSrc: ev.target.result };
      applyPanelImageTransform(panelId);
      saveState();
      showToast('تصویر با کشیدن و رها کردن روی پنل نشست ✓');
    };
    reader.readAsDataURL(file);
  });
}

function cyclePanelFilter(panelId) {
  pushUndo();
  const cur = state.images[panelId]?.filterIdx || 0;
  const next = (cur + 1) % PANEL_FILTERS.length;
  state.images[panelId] = { ...(state.images[panelId] || {}), filterIdx: next };
  applyPanelImageTransform(panelId);
  saveState();
  showToast('فیلتر پنل: ' + PANEL_FILTERS[next].name);
}

function resetPanelImage(panelId) {
  pushUndo();
  delete state.images[panelId];
  applyPanelImageTransform(panelId);
  saveState();
  showToast('تصویر پنل بازنشانی شد');
}

function togglePanelPan(panelId) {
  const wrap = document.querySelector('[data-panel-id="' + panelId + '"] .panel-media-wrap');
  if (!wrap) return;
  const isNowActive = !wrap.classList.contains('pan-active');
  document.querySelectorAll('.panel-media-wrap.pan-active').forEach(w => w.classList.remove('pan-active'));
  if (!isNowActive) return;
  wrap.classList.add('pan-active');
  showToast('تصویر را داخل پنل بکشید (Alt+اسکرول برای زوم)');
}

function cyclePanelZoom(panelId) {
  pushUndo();
  const cur = state.images[panelId]?.scale || 1;
  const next = cur >= 1.6 ? 1 : +(cur + 0.15).toFixed(2);
  state.images[panelId] = { ...(state.images[panelId] || {}), scale: next };
  applyPanelImageTransform(panelId);
  saveState();
}

function exportProjectJson() {
  const payload = { storageKey: STORAGE_KEY, state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'comic-layout.json';
  a.click();
}

function importProjectJson() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        const targetState = parsed.state || parsed;
        pushUndo();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(targetState));
        location.reload();
      } catch {
        alert('فایل JSON معتبر نیست.');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function bindInlineEditable(el) {
  const id = el.dataset.id;
  if (!id) return;
  const st = state.elements[id];
  if (st) {
    if (st.hidden) el.style.display = 'none';
    if (st.fontSize) el.style.fontSize = st.fontSize + 'px';
    if (st.fontFamily) el.style.fontFamily = st.fontFamily;
    if (st.textAlign) el.style.textAlign = st.textAlign;
    if (st.fontWeight) el.style.fontWeight = st.fontWeight;
    if (st.fontStyle) el.style.fontStyle = st.fontStyle;
    if (st.lineHeight) el.style.lineHeight = String(st.lineHeight);
    if (st.opacity) el.style.opacity = st.opacity;
    if (st.color) el.style.color = st.color;
    if (st.locked) el.classList.add('locked');
    if (st.html !== undefined) el.innerHTML = st.html;
  }

  el.addEventListener('click', (e) => {
    if (currentMode !== 'editor') return;
    e.stopPropagation();
    selectElement(el);
  });

  el.addEventListener('dblclick', (e) => {
    if (currentMode !== 'editor') return;
    e.stopPropagation();
    selectElement(el);
    startEditingNode(el);
  });

  el.addEventListener('blur', () => {
    if (el.getAttribute('contenteditable') !== 'true') return;
    el.setAttribute('contenteditable', 'false');
    pushUndo();
    state.elements[id] = { ...(state.elements[id] || {}), html: el.innerHTML };
    saveState();
    showToast('متن ذخیره شد ✓');
  });
}

// Restore added elements & image transforms
Object.entries(state.added).forEach(([panelId, items]) => {
  items.forEach((item) => createDynamicElement(panelId, item));
});
Object.keys(state.images).forEach((panelId) => applyPanelImageTransform(panelId));
document.querySelectorAll('.panel-slot[data-panel-id]').forEach(bindPanelMediaInteraction);
document.querySelectorAll('.draggable').forEach(bindDraggable);
document.querySelectorAll('.inline-editable').forEach(bindInlineEditable);
restorePageNumbering();

window.addEventListener('scroll', () => {
  if (selectedEl) positionFloatingToolbar(selectedEl);
  if (selectedPanelId) positionFloatingPanelBar(selectedPanelId);
}, { passive: true });
window.addEventListener('resize', () => {
  if (selectedEl) positionFloatingToolbar(selectedEl);
  if (selectedPanelId) positionFloatingPanelBar(selectedPanelId);
});
document.addEventListener('click', (e) => {
  if (currentMode !== 'editor') return;
  if (selectedEl && !e.target.closest('.draggable, .inline-editable, .floating-text-bar, .inspector-rail, .studio-bar')) {
    selectElement(null);
  }
  if (selectedPanelId && !e.target.closest('.panel-slot, .floating-panel-bar, .inspector-rail, .studio-bar')) {
    selectPanel(null);
  }
});

function closeStudioModals() {
  document.querySelectorAll('.studio-modal-backdrop.open').forEach(m => m.classList.remove('open'));
}

function openFindReplace() {
  closeStudioModals();
  const modal = document.getElementById('find-replace-modal');
  if (modal) modal.classList.add('open');
  setTimeout(() => document.getElementById('fr-find')?.focus(), 50);
}

function previewFindMatches() {
  const q = document.getElementById('fr-find')?.value || '';
  const status = document.getElementById('fr-status');
  if (!status) return;
  if (!q) { status.textContent = 'عبارتی وارد کنید تا تمام متون کتاب بررسی شوند.'; return; }
  let count = 0;
  document.querySelectorAll('.editable').forEach(ed => {
    if ((ed.textContent || '').includes(q)) count++;
  });
  status.textContent = count > 0 ? count.toLocaleString('fa-IR') + ' مورد در کل کتاب پیدا شد.' : 'موردی پیدا نشد.';
}

function runReplaceAll() {
  const q = document.getElementById('fr-find')?.value || '';
  const rep = document.getElementById('fr-replace')?.value || '';
  if (!q) return;
  pushUndo();
  let replaced = 0;
  document.querySelectorAll('.editable').forEach(ed => {
    if (!(ed.textContent || '').includes(q)) return;
    ed.innerHTML = ed.innerHTML.split(q).join(rep);
    const host = ed.closest('[data-id]');
    if (host && host.dataset.id) {
      state.elements[host.dataset.id] = { ...(state.elements[host.dataset.id] || {}), html: ed.innerHTML };
      if (host.classList.contains('bubble')) renderBubbleTail(host);
    }
    replaced++;
  });
  saveState();
  closeStudioModals();
  showToast(replaced > 0 ? replaced.toLocaleString('fa-IR') + ' متن جایگزین شد ✓' : 'موردی برای جایگزینی یافت نشد');
}

function runPrintPreflight() {
  closeStudioModals();
  const box = document.getElementById('preflight-results');
  const modal = document.getElementById('preflight-modal');
  if (!box || !modal) return;
  const pages = Array.from(document.querySelectorAll('.comic-page'));
  const warnings = [];
  let missingPanels = 0;

  pages.forEach((pg, pageIdx) => {
    const pRect = pg.getBoundingClientRect();
    const placeholders = pg.querySelectorAll('.panel-placeholder');
    missingPanels += placeholders.length;

    pg.querySelectorAll('.bubble, .narration-box').forEach(el => {
      if (el.style.display === 'none') return;
      const txt = (el.textContent || '').trim();
      if (!txt) {
        warnings.push({ pageIdx, label: 'صفحه ' + (pageIdx + 1) + ': حباب یا راوی خالی است', el });
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.left < pRect.left + 8 || r.right > pRect.right - 8 || r.top < pRect.top + 8 || r.bottom > pRect.bottom - 8)) {
        warnings.push({ pageIdx, label: 'صفحه ' + (pageIdx + 1) + ': المان به لبه برش (Bleed) بیش از حد نزدیک است', el });
      }
    });

    pg.querySelectorAll('.panel-slot .panel-img').forEach(img => {
      if (!img.complete || !img.naturalWidth || !img.naturalHeight) return;
      const slot = img.closest('.panel-slot');
      const sRect = (slot || img).getBoundingClientRect();
      if (sRect.width <= 0 || sRect.height <= 0) return;
      const printWIn = sRect.width / 96;
      const printHIn = sRect.height / 96;
      const effDpi = Math.round(Math.min(img.naturalWidth / printWIn, img.naturalHeight / printHIn));
      if (effDpi < 180) {
        warnings.push({
          pageIdx,
          label: 'صفحه ' + (pageIdx + 1) + ' (' + (img.alt || 'پنل') + '): رزولوشن پایین‌تر از استاندارد چاپ (' + effDpi + ' DPI)',
          el: slot,
        });
      }
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const slotRatio = sRect.width / sRect.height;
      const diffPct = Math.abs(imgRatio - slotRatio) / Math.max(imgRatio, slotRatio);
      if (diffPct > 0.45) {
        warnings.push({
          pageIdx,
          label: 'صفحه ' + (pageIdx + 1) + ' (' + (img.alt || 'پنل') + '): تفاوت زیاد نسبت ابعاد تصویر و قاب (' + Math.round(diffPct * 100) + '٪)',
          el: slot,
        });
      }
    });
  });

  const parts = [];
  if (missingPanels > 0) {
    parts.push('<div class="preflight-item" style="border-color:#f59e0b;color:#fde68a"><span>تصاویر پنلِ در انتظار تولید: ' + missingPanels.toLocaleString('fa-IR') + ' پنل</span><span>در جریان</span></div>');
  }
  if (warnings.length === 0) {
    parts.push('<div class="preflight-ok">همه حباب‌ها، متون و کیفیت تصاویر در محدوده امن و استاندارد چاپ (Safe Zone &amp; DPI) قرار دارند ✓</div>');
  } else {
    warnings.slice(0, 30).forEach((w, idx) => {
      parts.push('<div class="preflight-item" data-pf-idx="' + idx + '"><span>' + w.label + '</span><span style="color:#a5b4fc">پرش ↗</span></div>');
    });
  }
  box.innerHTML = parts.join('');
  box.querySelectorAll('[data-pf-idx]').forEach(row => {
    row.addEventListener('click', () => {
      const item = warnings[parseInt(row.dataset.pfIdx, 10)];
      closeStudioModals();
      jumpToPage(item.pageIdx);
      setTimeout(() => {
        if (!item.el) return;
        if (item.el.classList.contains('panel-slot')) selectPanel(item.el.dataset.panelId);
        else selectElement(item.el);
      }, 220);
    });
  });
  modal.classList.add('open');
}

async function saveLayoutToServer() {
  if (location.protocol === 'file:') {
    showToast('برای ذخیره مستقیم روی سرور، فایل را از آدرس وب استودیو (npm run web) باز کنید یا از خروجی JSON استفاده کنید');
    return;
  }
  try {
    const res = await fetch('/api/editor/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storageKey: STORAGE_KEY, state }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'خطا در ذخیره');
    showToast('چیدمان مستقیماً در فایل‌های جلد روی سرور ذخیره شد ✓');
  } catch (err) {
    showToast('خطا در ذخیره سرور: ' + (err?.message || err));
  }
}

async function syncMasterPlanToServer() {
  if (location.protocol === 'file:') {
    showToast('برای ثبت دائمی متون، کتاب را از طریق سرور وب (npm run web) باز کنید');
    return;
  }
  try {
    const res = await fetch('/api/editor/sync-master-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'خطا در همگام‌سازی');
    showToast('متون در master-plan.json و flow-bundle.json ثبت دائم شد (' + (data.updatedFields || 0).toLocaleString('fa-IR') + ' مورد) ✓');
  } catch (err) {
    showToast('خطا در همگام‌سازی سرور: ' + (err?.message || err));
  }
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  const active = document.activeElement;
  const isEditing = active && active.getAttribute('contenteditable') === 'true';
  if (isEditing) return;

  if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
  if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  if (e.ctrlKey && e.key.toLowerCase() === 'h') { e.preventDefault(); openFindReplace(); }
  if (e.key === 'Escape') {
    closeStudioModals();
    if (guidedViewActive) { toggleGuidedView(); return; }
    selectElement(null); selectPanel(null); return;
  }

  if (guidedViewActive) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepGuidedPanel(1); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepGuidedPanel(-1); return; }
  }

  if (currentMode === 'editor' && selectedEl) {
    if (selectedEl.classList.contains('locked')) {
      if (e.key === 'Delete' || e.key.startsWith('Arrow')) {
        e.preventDefault();
        showToast('این المان قفل است');
        return;
      }
    }
    if (e.key === 'Delete') { e.preventDefault(); deleteSelected(); return; }
    const step = e.shiftKey ? 10 : 2;
    let ndx = 0, ndy = 0;
    if (e.key === 'ArrowRight') ndx = step;
    else if (e.key === 'ArrowLeft') ndx = -step;
    else if (e.key === 'ArrowDown') ndy = step;
    else if (e.key === 'ArrowUp') ndy = -step;
    if (ndx !== 0 || ndy !== 0) {
      e.preventDefault();
      pushUndo();
      const dx = parseFloat(selectedEl.dataset.dx || '0') + ndx;
      const dy = parseFloat(selectedEl.dataset.dy || '0') + ndy;
      selectedEl.dataset.dx = dx;
      selectedEl.dataset.dy = dy;
      applyTransform(selectedEl);
      const id = selectedEl.dataset.id;
      state.elements[id] = { ...(state.elements[id] || {}), dx, dy };
      saveState();
      return;
    }
  }

  if (currentMode === 'editor' && selectedPanelId && !selectedEl) {
    const pstep = e.shiftKey ? 16 : 4;
    if (e.key === 'ArrowRight') { e.preventDefault(); nudgeSelectedPanelImage(pstep, 0); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); nudgeSelectedPanelImage(-pstep, 0); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); nudgeSelectedPanelImage(0, pstep); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); nudgeSelectedPanelImage(0, -pstep); return; }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); adjustSelectedPanelZoom(0.1); return; }
    if (e.key === '-' || e.key === '_') { e.preventDefault(); adjustSelectedPanelZoom(-0.1); return; }
  }

  if (viewLayout === 'single') {
    if (e.key === 'ArrowLeft') nextPage();
    if (e.key === 'ArrowRight') prevPage();
  }
});

function exportStandaloneHtml() {
  const clone = document.documentElement.cloneNode(true);
  clone.querySelector('.studio-bar')?.remove();
  clone.querySelector('.reader-nav')?.remove();
  clone.querySelector('.guided-nav')?.remove();
  clone.querySelector('.inspector-rail')?.remove();
  clone.querySelector('.toast')?.remove();
  clone.querySelector('.floating-text-bar')?.remove();
  clone.querySelector('.floating-panel-bar')?.remove();
  clone.querySelectorAll('.snap-guide, .studio-modal-backdrop').forEach(el => el.remove());
  clone.querySelectorAll('.bubble-tools, .panel-add-bar, .tail-handle').forEach(el => el.remove());
  clone.querySelectorAll('.guided-focus').forEach(el => el.classList.remove('guided-focus'));
  clone.querySelector('body')?.classList.remove('editor-mode', 'guided-view-active');
  const blob = new Blob(['<!DOCTYPE html>\\n' + clone.outerHTML], { type: 'text/html;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'comic-book-final.html';
  a.click();
  showToast('فایل HTML نهایی ذخیره شد ✓');
}

function resetLayout() {
  if (!confirm('تمام تغییرات چیدمان و متون بازنشانی شود؟')) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}

setMode('editor');
`;
}
