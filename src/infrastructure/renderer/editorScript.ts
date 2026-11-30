export function buildEditorScript(storageKey: string): string {
  return `
const STORAGE_KEY = ${JSON.stringify(storageKey)};
let state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"elements":{},"added":{},"images":{}}');
if (!state.elements) state = { elements: state, added: {}, images: {} };
if (!state.added) state.added = {};
if (!state.images) state.images = {};

const undoStack = [];
const redoStack = [];
let selectedEl = null;
let currentMode = 'editor';
let viewLayout = 'scroll';
let currentPageIdx = 0;
let zoomLevel = 1;

function pushUndo() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 40) undoStack.shift();
  redoStack.length = 0;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function undo() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify(state));
  state = JSON.parse(undoStack.pop());
  saveState();
  location.reload();
}

function redo() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify(state));
  state = JSON.parse(redoStack.pop());
  saveState();
  location.reload();
}

function setMode(mode) {
  currentMode = mode;
  document.body.classList.toggle('editor-mode', mode === 'editor');
  document.getElementById('btn-mode-editor').classList.toggle('active', mode === 'editor');
  document.getElementById('btn-mode-reader').classList.toggle('active', mode === 'reader');
  if (mode === 'reader') selectElement(null);
}

function setViewLayout(layout) {
  viewLayout = layout;
  const stage = document.getElementById('pages-stage');
  stage.classList.remove('mode-scroll', 'mode-single', 'mode-spread');
  stage.classList.add('mode-' + layout);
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

function selectElement(el) {
  if (selectedEl) selectedEl.classList.remove('selected');
  selectedEl = el;
  const bar = document.getElementById('inspector-bar');
  if (el && currentMode === 'editor') {
    el.classList.add('selected');
    bar.classList.add('visible');
    const typeSelect = document.getElementById('insp-bubble-type');
    const tailSelect = document.getElementById('insp-tail-dir');
    if (el.classList.contains('bubble')) {
      typeSelect.style.display = 'inline-block';
      tailSelect.style.display = 'inline-block';
      const types = ['speech', 'shout', 'thought', 'whisper'];
      const found = types.find(t => el.classList.contains('bubble-' + t)) || 'speech';
      typeSelect.value = found;
      const tails = ['tail-bottom-right', 'tail-bottom-left', 'tail-top-right', 'tail-top-left', 'tail-none'];
      const foundTail = tails.find(t => el.classList.contains(t))
        || (el.classList.contains('tail-left') ? 'tail-bottom-left' : 'tail-bottom-right');
      tailSelect.value = foundTail;
    } else {
      typeSelect.style.display = 'none';
      tailSelect.style.display = 'none';
    }
  } else {
    bar.classList.remove('visible');
  }
}

function changeSelectedType(newType) {
  if (!selectedEl || !selectedEl.classList.contains('bubble')) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.classList.remove('bubble-speech', 'bubble-shout', 'bubble-thought', 'bubble-whisper');
  selectedEl.classList.add('bubble-' + newType);
  state.elements[id] = { ...(state.elements[id] || {}), bubbleType: newType };
  saveState();
}

function changeSelectedTail(newTail) {
  if (!selectedEl || !selectedEl.classList.contains('bubble')) return;
  pushUndo();
  const id = selectedEl.dataset.id;
  selectedEl.classList.remove('tail-left', 'tail-right', 'tail-bottom-right', 'tail-bottom-left', 'tail-top-right', 'tail-top-left', 'tail-none');
  selectedEl.classList.add(newTail);
  state.elements[id] = { ...(state.elements[id] || {}), tail: newTail };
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
  el.style.translate = dx + 'px ' + dy + 'px';
  if (rot !== 0 && rot !== '0') {
    el.style.rotate = rot + 'deg';
  }
}

function bindDraggable(el) {
  const id = el.dataset.id;
  const st = state.elements[id];
  if (st) {
    if (st.hidden) el.style.display = 'none';
    if (st.dx !== undefined) el.dataset.dx = st.dx;
    if (st.dy !== undefined) el.dataset.dy = st.dy;
    if (st.rot !== undefined) el.dataset.rot = st.rot;
    applyTransform(el);
    if (st.fontSize) el.style.fontSize = st.fontSize + 'px';
    if (st.maxWidth) el.style.maxWidth = st.maxWidth + 'px';
    if (st.bubbleType && el.classList.contains('bubble')) {
      el.classList.remove('bubble-speech', 'bubble-shout', 'bubble-thought', 'bubble-whisper');
      el.classList.add('bubble-' + st.bubbleType);
    }
    if (st.tail) {
      el.classList.remove('tail-left', 'tail-right', 'tail-bottom-right', 'tail-bottom-left', 'tail-top-right', 'tail-top-left', 'tail-none');
      el.classList.add(st.tail);
    }
    const eds = el.querySelectorAll('.editable');
    if (eds.length === 1 && st.html !== undefined) {
      eds[0].innerHTML = st.html;
    } else if (st.texts) {
      eds.forEach((ed, idx) => {
        if (st.texts[idx] !== undefined) ed.innerHTML = st.texts[idx];
      });
    }
  }

  let startX, startY, initDx, initDy, dragging = false, moved = false;
  el.addEventListener('pointerdown', (e) => {
    if (currentMode !== 'editor') return;
    if (e.target.closest('.tool-btn')) return;
    const activeEd = e.target.closest('.editable');
    if (activeEd && activeEd.getAttribute('contenteditable') === 'true') return;
    selectElement(el);
    dragging = true; moved = false;
    startX = e.clientX; startY = e.clientY;
    initDx = parseFloat(el.dataset.dx || '0');
    initDy = parseFloat(el.dataset.dy || '0');
    el.setPointerCapture(e.pointerId);
  });

  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = initDx + (e.clientX - startX) / zoomLevel;
    const dy = initDy + (e.clientY - startY) / zoomLevel;
    if (Math.abs(dx - initDx) > 2 || Math.abs(dy - initDy) > 2) moved = true;
    el.dataset.dx = dx; el.dataset.dy = dy;
    applyTransform(el);
  });

  el.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    if (moved) {
      pushUndo();
      state.elements[id] = { ...(state.elements[id] || {}), dx: parseFloat(el.dataset.dx || '0'), dy: parseFloat(el.dataset.dy || '0') };
      saveState();
    }
  });

  const eds = Array.from(el.querySelectorAll('.editable'));
  if (eds.length === 0 && el.classList.contains('editable')) eds.push(el);
  eds.forEach((ed, edIdx) => {
    ed.addEventListener('dblclick', (e) => {
      if (currentMode !== 'editor') return;
      e.stopPropagation();
      ed.setAttribute('contenteditable', 'true');
      ed.focus();
    });
    ed.addEventListener('blur', () => {
      ed.setAttribute('contenteditable', 'false');
      pushUndo();
      if (eds.length === 1) {
        state.elements[id] = { ...(state.elements[id] || {}), html: ed.innerHTML };
      } else {
        const texts = eds.map(node => node.innerHTML);
        state.elements[id] = { ...(state.elements[id] || {}), texts };
      }
      saveState();
    });
  });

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
      state.elements[id] = { ...(state.elements[id] || {}), tail: next };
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
    div.className = 'draggable bubble bubble-speech pos-top-right tail-right';
    div.innerHTML = '<div class="bubble-tools"><button class="tool-btn flip-btn" type="button">⇄</button><button class="tool-btn hide-btn" type="button">×</button></div><div class="editable" contenteditable="false">' + item.text + '</div>';
  } else if (item.kind === 'narration') {
    div.className = 'draggable narration-box';
    div.innerHTML = '<div class="bubble-tools"><button class="tool-btn hide-btn" type="button">×</button></div><div class="editable" contenteditable="false">' + item.text + '</div>';
  } else if (item.kind === 'sfx') {
    div.className = 'draggable sfx-text';
    div.innerHTML = '<div class="bubble-tools"><button class="tool-btn hide-btn" type="button">×</button></div><div class="editable" contenteditable="false">' + item.text + '</div>';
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

function cyclePanelZoom(panelId) {
  const slot = document.querySelector('[data-panel-id="' + panelId + '"] .panel-img');
  if (!slot) return;
  pushUndo();
  const cur = state.images[panelId]?.scale || 1;
  const next = cur >= 1.4 ? 1 : +(cur + 0.15).toFixed(2);
  slot.style.transform = 'scale(' + next + ')';
  state.images[panelId] = { ...(state.images[panelId] || {}), scale: next };
  saveState();
}

// Restore added elements & image transforms
Object.entries(state.added).forEach(([panelId, items]) => {
  items.forEach((item) => createDynamicElement(panelId, item));
});
Object.entries(state.images).forEach(([panelId, cfg]) => {
  const img = document.querySelector('[data-panel-id="' + panelId + '"] .panel-img');
  if (img && cfg.scale) img.style.transform = 'scale(' + cfg.scale + ')';
});
document.querySelectorAll('.draggable').forEach(bindDraggable);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  const active = document.activeElement;
  const isEditing = active && active.getAttribute('contenteditable') === 'true';
  if (isEditing) return;

  if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
  if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  if (viewLayout === 'single') {
    if (e.key === 'ArrowLeft') nextPage();
    if (e.key === 'ArrowRight') prevPage();
  }
});

function exportStandaloneHtml() {
  const clone = document.documentElement.cloneNode(true);
  clone.querySelector('.studio-bar')?.remove();
  clone.querySelector('.reader-nav')?.remove();
  clone.querySelector('.inspector-bar')?.remove();
  clone.querySelectorAll('.bubble-tools, .panel-add-bar').forEach(el => el.remove());
  clone.querySelector('body')?.classList.remove('editor-mode');
  const blob = new Blob(['<!DOCTYPE html>\\n' + clone.outerHTML], { type: 'text/html;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'comic-book-final.html';
  a.click();
}

function resetLayout() {
  if (!confirm('تمام تغییرات چیدمان و متون بازنشانی شود؟')) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}

setMode('editor');
`;
}
