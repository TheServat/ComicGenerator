<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Crop,
  Eye,
  Focus,
  Grid,
  Italic,
  Layers,
  Lock,
  Maximize2,
  MessageSquare,
  Move,
  Paintbrush,
  Palette,
  PenLine,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
  ZoomIn,
  ZoomOut,
} from "lucide-vue-next";
import { api } from "../api";
import type { StatusResponse } from "../types";
import {
  BUBBLE_BORDERS_20,
  BUBBLE_SHAPES_40,
  BUBBLE_TYPES_META,
  buildBubbleShapeSvgPath,
  getBubbleBorderMeta,
} from "../../../src/domain/comic/bubbleShapes";
import {
  SFX_STYLES_20,
  detectSfxStyle,
  getSfxStyleMeta,
} from "../../../src/domain/comic/sfxStyles";
import type { BubbleType } from "../../../src/domain/comic/types";

function getBubbleTypeMeta(type: BubbleType) {
  return BUBBLE_TYPES_META.find((m) => m.type === type) || BUBBLE_TYPES_META[0];
}

const props = defineProps<{
  statusData: StatusResponse;
}>();

const emit = defineEmits<{
  (e: "notify", msg: string): void;
  (e: "saved"): void;
}>();

interface ElementStyle {
  dx?: number;
  dy?: number;
  rot?: number;
  fontSize?: number;
  maxWidth?: number;
  fontFamily?: string;
  textAlign?: "right" | "center" | "left";
  fontWeight?: string;
  fontStyle?: string;
  lineHeight?: number;
  borderWidth?: string;
  opacity?: string;
  zIndex?: number;
  theme?: string;
  bubbleType?: BubbleType;
  bubbleShape?: string;
  bubbleBorder?: string;
  scale?: number;
  sfxStyle?: string;
  tail?: string;
  tailBaseX?: number;
  tailBaseY?: number;
  tailTipX?: number;
  tailTipY?: number;
  html?: string;
  hidden?: boolean;
  locked?: boolean;
  popout?: boolean;
}

interface CustomItem {
  id: string;
  kind: "bubble" | "narration" | "sfx";
  text: string;
}

interface ImageTransform {
  scale?: number;
  px?: number;
  py?: number;
  ox?: number;
  oy?: number;
  filterIdx?: number;
  fitMode?: "cover" | "contain";
}

const editorState = reactive<{
  elements: Record<string, ElementStyle>;
  added: Record<string, CustomItem[]>;
  images: Record<string, ImageTransform>;
  pageStartNumber?: number;
}>({
  elements: {},
  added: {},
  images: {},
});

const pageLayouts = reactive<Record<number, string>>({});
const undoStack = ref<string[]>([]);
const redoStack = ref<string[]>([]);
const dirty = ref(false);
const saving = ref(false);

const mode = ref<"editor" | "reader">("editor");
const viewMode = ref<"single" | "spread" | "scroll">("single");
const activePageIdx = ref(0);
const zoom = ref(0.85);
const showGuides = ref(false);
const selectedId = ref<string | null>(null);
const selectedKind = ref<"bubble" | "narration" | "sfx" | "poem" | "badge" | "cover" | null>(null);
const selectedPanelId = ref<string | null>(null);
const editingId = ref<string | null>(null);
const panPanelId = ref<string | null>(null);
const copiedStyle = ref<Partial<ElementStyle> | null>(null);
const guidedView = ref(false);
const guidedSlotIdx = ref(0);

const PANEL_FILTERS = [
  { name: "طبیعی", css: "none" },
  { name: "کنتراست بالا", css: "contrast(1.22) saturate(1.15)" },
  { name: "قدیمی", css: "sepia(0.45) contrast(1.1)" },
  { name: "نوآر", css: "grayscale(1) contrast(1.25)" },
];

const THEME_PRESETS: Record<string, { bg: string; color: string }> = {
  white: { bg: "#ffffff", color: "#111111" },
  parchment: { bg: "#fef3c7", color: "#111111" },
  gold: { bg: "#fef08a", color: "#111111" },
  dark: { bg: "#1e293b", color: "#f8fafc" },
  crimson: { bg: "#fee2e2", color: "#991b1b" },
};

const storageKey = computed(
  () =>
    `comic_studio_v2_${props.statusData.config.seriesTitle}_${props.statusData.plan?.volumeTitle || ""}`,
);

const pages = computed(() => props.statusData.plan?.pages || []);

const visiblePages = computed(() => {
  if (viewMode.value === "scroll") return pages.value;
  if (viewMode.value === "spread") {
    const start = Math.floor(activePageIdx.value / 2) * 2;
    return pages.value.slice(start, start + 2);
  }
  const p = pages.value[activePageIdx.value];
  return p ? [p] : [];
});

function snapshot(): string {
  return JSON.stringify({
    elements: editorState.elements,
    added: editorState.added,
    images: editorState.images,
    pageStartNumber: editorState.pageStartNumber,
    pageLayouts,
  });
}

function pushUndo(customSnap?: string) {
  undoStack.value.push(customSnap || snapshot());
  if (undoStack.value.length > 50) undoStack.value.shift();
  redoStack.value = [];
  dirty.value = true;
}

function restoreSnapshot(raw: string) {
  const parsed = JSON.parse(raw);
  editorState.elements = parsed.elements || {};
  editorState.added = parsed.added || {};
  editorState.images = parsed.images || {};
  editorState.pageStartNumber = parsed.pageStartNumber;
  Object.keys(pageLayouts).forEach((k) => delete pageLayouts[Number(k)]);
  if (parsed.pageLayouts) Object.assign(pageLayouts, parsed.pageLayouts);
  dirty.value = true;
}

function undo() {
  if (!undoStack.value.length) return;
  redoStack.value.push(snapshot());
  restoreSnapshot(undoStack.value.pop()!);
  emit("notify", "بازگشت انجام شد");
}

function redo() {
  if (!redoStack.value.length) return;
  undoStack.value.push(snapshot());
  restoreSnapshot(redoStack.value.pop()!);
  emit("notify", "تکرار انجام شد");
}

async function loadFromServer() {
  try {
    const res = await api.getEditorState();
    if (res.editorState?.state) {
      const s = res.editorState.state;
      editorState.elements = s.elements || {};
      editorState.added = s.added || {};
      editorState.images = s.images || {};
      editorState.pageStartNumber = s.pageStartNumber;
    } else {
      editorState.elements = {};
      editorState.added = {};
      editorState.images = {};
      editorState.pageStartNumber = undefined;
    }
    Object.keys(pageLayouts).forEach((k) => delete pageLayouts[Number(k)]);
    if (res.editorState?.pageLayouts) {
      Object.assign(pageLayouts, res.editorState.pageLayouts);
    }
    undoStack.value = [];
    redoStack.value = [];
    dirty.value = false;
  } catch {
    // ignore
  }
}

async function saveToVolume() {
  saving.value = true;
  try {
    await api.saveEditorState({
      storageKey: storageKey.value,
      state: {
        elements: editorState.elements,
        added: editorState.added,
        images: editorState.images,
        pageStartNumber: editorState.pageStartNumber,
      },
      pageLayouts: { ...pageLayouts },
    });
    dirty.value = false;
    emit("notify", "تغییرات با موفقیت در فایل جلد ذخیره شد ✓");
    emit("saved");
  } catch (err: any) {
    emit("notify", `خطا در ذخیره: ${err.message}`);
  } finally {
    saving.value = false;
  }
}

async function syncTextsToMasterPlan() {
  if (dirty.value) await saveToVolume();
  saving.value = true;
  try {
    const res = await api.syncMasterPlan({ state: { elements: editorState.elements } });
    emit(
      "notify",
      `متون ویرایش‌شده در master-plan.json ثبت دائم شد (${res.updatedFields.toLocaleString("fa-IR")} مورد) ✓`,
    );
    emit("saved");
  } catch (err: any) {
    emit("notify", `خطا در همگام‌سازی: ${err.message}`);
  } finally {
    saving.value = false;
  }
}

async function exportPdfNow() {
  if (dirty.value) await saveToVolume();
  saving.value = true;
  try {
    const res = await api.exportPdf({ key: "us_comic" });
    emit("notify", `PDF نهایی ساخته شد: ${res.pdfFile}`);
    emit("saved");
  } catch (err: any) {
    emit("notify", `خطا در PDF: ${err.message}`);
  } finally {
    saving.value = false;
  }
}

function getElStyle(id: string): ElementStyle {
  return editorState.elements[id] || {};
}

function updateElStyle(id: string, patch: Partial<ElementStyle>, recordUndo = true) {
  if (recordUndo) pushUndo();
  editorState.elements[id] = { ...(editorState.elements[id] || {}), ...patch };
}

function getStoryPageNumber(pageNumber: number): number {
  const storyIdx = pages.value
    .filter((p) => p.layoutType !== "splash_cover" && p.sourceFile !== "99-back-cover.md")
    .findIndex((p) => p.pageNumber === pageNumber);
  if (storyIdx === -1) return 1;
  const base = editorState.pageStartNumber ?? 1;
  return Math.max(1, base + storyIdx);
}

function toLatinDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

function onBadgeEditBlur(pageNumber: number, ev: Event) {
  editingId.value = null;
  const text = (ev.target as HTMLElement).textContent || "";
  const parsed = parseInt(toLatinDigits(text).replace(/[^0-9]/g, ""), 10);
  if (Number.isNaN(parsed) || parsed < 1) return;
  const storyIdx = pages.value
    .filter((p) => p.layoutType !== "splash_cover")
    .findIndex((p) => p.pageNumber === pageNumber);
  if (storyIdx === -1) return;
  pushUndo();
  editorState.pageStartNumber = Math.max(1, parsed - storyIdx);
  emit("notify", "شماره‌گذاری تمام صفحات به‌روزرسانی شد");
}

function selectElement(
  id: string,
  kind: "bubble" | "narration" | "sfx" | "poem" | "badge" | "cover",
  panelId?: string,
) {
  if (mode.value !== "editor") return;
  selectedId.value = id;
  selectedKind.value = kind;
  selectedPanelId.value = panelId || null;
}

function startDragElement(
  id: string,
  kind: "bubble" | "narration" | "sfx" | "poem" | "badge" | "cover",
  panelId: string | undefined,
  e: PointerEvent,
) {
  if (mode.value !== "editor" || editingId.value === id) return;
  if ((e.target as HTMLElement).closest(".tail-handle, .tool-btn")) return;
  selectElement(id, kind, panelId);
  if (getElStyle(id).locked) {
    emit("notify", "این المان قفل است — ابتدا قفل را باز کنید");
    return;
  }

  const startX = e.clientX;
  const startY = e.clientY;
  const initDx = getElStyle(id).dx || 0;
  const initDy = getElStyle(id).dy || 0;
  const preSnap = snapshot();
  let moved = false;

  const onMove = (ev: PointerEvent) => {
    const rdx = ev.clientX - startX;
    const rdy = ev.clientY - startY;
    if (!moved && Math.hypot(rdx, rdy) < 4) return;
    moved = true;
    editorState.elements[id] = {
      ...(editorState.elements[id] || {}),
      dx: Math.round(initDx + rdx / zoom.value),
      dy: Math.round(initDy + rdy / zoom.value),
    };
  };

  const onUp = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    if (moved) pushUndo(preSnap);
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

function startDragTailHandle(
  id: string,
  which: "base" | "tip",
  e: PointerEvent,
) {
  const bubbleEl = (e.currentTarget as HTMLElement)?.parentElement;
  if (mode.value !== "editor" || !bubbleEl) return;
  e.stopPropagation();
  e.preventDefault();
  const st = getElStyle(id);
  const w = bubbleEl.offsetWidth || 160;
  const h = bubbleEl.offsetHeight || 60;
  const cx = w / 2;
  const cy = h / 2;

  const initX = which === "base" ? (st.tailBaseX ?? Math.round(w * 0.72)) : (st.tailTipX ?? Math.round(w * 0.84));
  const initY = which === "base" ? (st.tailBaseY ?? h - 2) : (st.tailTipY ?? h + 26);
  const sx = e.clientX;
  const sy = e.clientY;
  const preSnap = snapshot();
  let moved = false;

  const onMove = (ev: PointerEvent) => {
    moved = true;
    let nx = initX + (ev.clientX - sx) / zoom.value;
    let ny = initY + (ev.clientY - sy) / zoom.value;
    if (which === "base") {
      const ang = Math.atan2(ny - cy, nx - cx);
      nx = Math.round(cx + (cx - 1) * Math.cos(ang));
      ny = Math.round(cy + (cy - 1) * Math.sin(ang));
      editorState.elements[id] = {
        ...(editorState.elements[id] || {}),
        tailBaseX: nx,
        tailBaseY: ny,
      };
    } else {
      editorState.elements[id] = {
        ...(editorState.elements[id] || {}),
        tailTipX: Math.round(nx),
        tailTipY: Math.round(ny),
      };
    }
  };

  const onUp = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    if (moved) pushUndo(preSnap);
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

const bubbleSizes = reactive<Record<string, { w: number; h: number }>>({});

function measureBubble(id: string, el: HTMLElement | null) {
  if (!el) return;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!w || !h) return;
  const prev = bubbleSizes[id];
  if (!prev || Math.abs(prev.w - w) > 1 || Math.abs(prev.h - h) > 1) {
    bubbleSizes[id] = { w, h };
  }
}

function getBubbleSvgParts(id: string, defaultType: string, defaultTailDir: string) {
  const st = getElStyle(id);
  const bType = (st.bubbleType || defaultType || "speech") as BubbleType;
  const meta = getBubbleTypeMeta(bType);
  const shapeId = st.bubbleShape || meta.defaultShapeId;
  const tailClass =
    st.tail ||
    (bType === "narration"
      ? "tail-none"
      : defaultTailDir === "left"
        ? "tail-bottom-left"
        : "tail-bottom-right");
  const measured = bubbleSizes[id];
  const w = measured?.w || st.maxWidth || 210;
  const h = measured?.h || 74;
  const cx = w / 2;
  const cy = h / 2;

  const fill = (st.theme && THEME_PRESETS[st.theme]?.bg) || meta.fill;
  const isThought = Boolean(meta.thoughtDots);
  const isDashed = Boolean(meta.dashed);
  const borderMeta = getBubbleBorderMeta(st.bubbleBorder);
  const baseBorderW = st.borderWidth ? parseFloat(st.borderWidth) : meta.borderWidth;
  const borderW = borderMeta ? +(baseBorderW * (borderMeta.widthMul || 1)).toFixed(2) : baseBorderW;
  const strokeColor = meta.stroke;
  const dasharray = borderMeta?.dasharray || (isDashed ? "5 4" : undefined);
  const linecap = borderMeta?.linecap || "round";
  const borderFilter = borderMeta?.filterId ? `url(#${borderMeta.filterId})` : undefined;
  const doubleInk = Boolean(borderMeta?.doubleInk);
  const doubleOffsetX = borderMeta?.doubleOffsetX || 1.5;
  const doubleOffsetY = borderMeta?.doubleOffsetY || 1.5;
  const shapePathD = buildBubbleShapeSvgPath(shapeId, w, h);

  let bx = st.tailBaseX;
  let by = st.tailBaseY;
  let tx = st.tailTipX;
  let ty = st.tailTipY;

  if (bx === undefined || by === undefined || tx === undefined || ty === undefined) {
    if (tailClass.includes("left")) {
      bx = Math.round(w * 0.28);
      tx = Math.round(w * 0.16);
    } else {
      bx = Math.round(w * 0.72);
      tx = Math.round(w * 0.84);
    }
    if (tailClass.includes("top")) {
      by = -6;
      ty = -30;
    } else {
      by = h + 6;
      ty = h + 30;
    }
  }

  const dx = tx - cx;
  const dy = ty - cy;
  const len = Math.hypot(dx, dy) || 1;
  const px = (-dy / len) * 10;
  const py = (dx / len) * 10;
  const abx = cx + (bx - cx) * 0.76;
  const aby = cy + (by - cy) * 0.76;
  const mx = (abx + tx) * 0.5;
  const my = (aby + ty) * 0.5;
  const bend = (bx < cx ? -1 : 1) * Math.min(10, len * 0.12);
  const cpx = mx + (-dy / len) * bend;
  const cpy = my + (dx / len) * bend;
  const tailPathD =
    `M ${(abx + px).toFixed(1)},${(aby + py).toFixed(1)} ` +
    `Q ${(cpx + px * 0.32).toFixed(1)},${(cpy + py * 0.32).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} ` +
    `Q ${(cpx - px * 0.32).toFixed(1)},${(cpy - py * 0.32).toFixed(1)} ${(abx - px).toFixed(1)},${(aby - py).toFixed(1)} Z`;

  return {
    bType,
    shapeId,
    shapePathD,
    tailClass,
    hasTail: tailClass !== "tail-none",
    fill,
    isThought,
    isDashed,
    dasharray,
    linecap,
    borderFilter,
    doubleInk,
    doubleOffsetX,
    doubleOffsetY,
    borderW,
    strokeColor,
    bx,
    by,
    tx,
    ty,
    tailPathD,
    c1x: bx + (tx - bx) * 0.35,
    c1y: by + (ty - by) * 0.35,
    c2x: bx + (tx - bx) * 0.72,
    c2y: by + (ty - by) * 0.72,
  };
}

function getSfxInlineStyle(id: string, fallbackText?: string) {
  const st = getElStyle(id);
  const sfxMeta = st.sfxStyle ? getSfxStyleMeta(st.sfxStyle) : detectSfxStyle(st.html || fallbackText);
  return {
    ...getBoxInlineStyle(id),
    background: sfxMeta.gradient,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
    WebkitTextStroke: `${sfxMeta.strokeWidth} ${sfxMeta.strokeColor}`,
    filter: sfxMeta.filterShadow,
    transform: sfxMeta.transform,
  };
}

function getBoxInlineStyle(id: string) {
  const st = getElStyle(id);
  const theme = st.theme ? THEME_PRESETS[st.theme] : undefined;
  return {
    display: st.hidden ? "none" : undefined,
    translate: `${st.dx || 0}px ${st.dy || 0}px`,
    rotate: st.rot ? `${st.rot}deg` : undefined,
    scale: st.scale && st.scale !== 1 ? String(st.scale) : undefined,
    fontSize: st.fontSize ? `${st.fontSize}px` : undefined,
    maxWidth: st.maxWidth ? `${st.maxWidth}px` : undefined,
    fontFamily: st.fontFamily || undefined,
    textAlign: st.textAlign || undefined,
    fontWeight: st.fontWeight || undefined,
    fontStyle: st.fontStyle || undefined,
    lineHeight: st.lineHeight ? String(st.lineHeight) : undefined,
    opacity: st.opacity || undefined,
    zIndex: st.popout ? 95 : st.zIndex || undefined,
    color: theme?.color || undefined,
    filter: st.popout ? "drop-shadow(0 12px 24px rgba(0, 0, 0, 0.45))" : undefined,
  };
}

function copySelectedStyle() {
  if (!selectedId.value) return;
  const st = getElStyle(selectedId.value);
  copiedStyle.value = {
    fontSize: st.fontSize,
    fontFamily: st.fontFamily,
    textAlign: st.textAlign,
    fontWeight: st.fontWeight,
    fontStyle: st.fontStyle,
    lineHeight: st.lineHeight,
    theme: st.theme,
    maxWidth: st.maxWidth,
    bubbleType: st.bubbleType,
    bubbleShape: st.bubbleShape,
    bubbleBorder: st.bubbleBorder,
    sfxStyle: st.sfxStyle,
  };
  emit("notify", "سبک المان کپی شد ✓");
}

function pasteSelectedStyle() {
  if (!selectedId.value || !copiedStyle.value) return;
  const c = copiedStyle.value;
  const patch: Partial<ElementStyle> = {
    fontSize: c.fontSize,
    fontFamily: c.fontFamily,
    textAlign: c.textAlign,
    fontWeight: c.fontWeight,
    fontStyle: c.fontStyle,
    lineHeight: c.lineHeight,
    theme: c.theme,
    maxWidth: c.maxWidth,
  };
  if (selectedKind.value === "bubble") {
    patch.bubbleType = c.bubbleType;
    patch.bubbleShape = c.bubbleShape;
    patch.bubbleBorder = c.bubbleBorder;
  }
  if (selectedKind.value === "sfx") {
    patch.sfxStyle = c.sfxStyle;
  }
  updateElStyle(selectedId.value, patch);
  emit("notify", "سبک روی المان اعمال شد ✓");
}

function toggleLockSelected() {
  if (!selectedId.value) return;
  const next = !getElStyle(selectedId.value).locked;
  updateElStyle(selectedId.value, { locked: next || undefined });
  emit("notify", next ? "المان قفل شد" : "قفل المان باز شد ✓");
}

function togglePopoutSelected() {
  if (!selectedId.value) return;
  const next = !getElStyle(selectedId.value).popout;
  updateElStyle(selectedId.value, { popout: next || undefined });
  emit("notify", next ? "خروج حباب از کادر پنل فعال شد ✓" : "حباب به لایه عادی بازگشت");
}

const guidedPanelsList = computed(() => {
  const res: { pageIdx: number; panelKey: string }[] = [];
  pages.value.forEach((p: any, pageIdx: number) => {
    (p.panels || []).forEach((pan: any) => {
      res.push({ pageIdx, panelKey: `p${p.pageNumber}_${pan.panelIndex}` });
    });
  });
  return res;
});

function toggleGuidedView() {
  guidedView.value = !guidedView.value;
  if (guidedView.value) {
    mode.value = "reader";
    selectedId.value = null;
    const idx = guidedPanelsList.value.findIndex((item) => item.pageIdx === activePageIdx.value);
    guidedSlotIdx.value = idx >= 0 ? idx : 0;
  }
}

function stepGuidedPanel(delta: number) {
  const list = guidedPanelsList.value;
  if (!list.length) return;
  guidedSlotIdx.value = Math.max(0, Math.min(list.length - 1, guidedSlotIdx.value + delta));
  activePageIdx.value = list[guidedSlotIdx.value].pageIdx;
}

function addElementToPanel(panelId: string, kind: "bubble" | "narration" | "sfx") {
  pushUndo();
  const id = `${panelId}_custom_${Date.now()}`;
  const defaults = { bubble: "متن دیالوگ جدید...", narration: "توضیح راوی...", sfx: "غُرّش!" };
  if (!editorState.added[panelId]) editorState.added[panelId] = [];
  editorState.added[panelId].push({ id, kind, text: defaults[kind] });
  selectElement(id, kind, panelId);
}

function duplicateSelected() {
  if (!selectedId.value || !selectedPanelId.value || !selectedKind.value) return;
  if (!["bubble", "narration", "sfx"].includes(selectedKind.value)) return;
  addElementToPanel(selectedPanelId.value, selectedKind.value as "bubble" | "narration" | "sfx");
}

function deleteSelected() {
  if (!selectedId.value) return;
  updateElStyle(selectedId.value, { hidden: true });
  selectedId.value = null;
}

function adjustPanelZoom(panelId: string, delta: number) {
  pushUndo();
  const cur = editorState.images[panelId]?.scale || 1;
  const next = Math.max(0.4, Math.min(3.0, +(cur + delta).toFixed(2)));
  editorState.images[panelId] = { ...(editorState.images[panelId] || {}), scale: next };
}

function togglePanelFit(panelId: string) {
  pushUndo();
  const cur = editorState.images[panelId] || {};
  editorState.images[panelId] = {
    ...cur,
    fitMode: cur.fitMode === "contain" ? "cover" : "contain",
  };
}

function cyclePanelFilter(panelId: string) {
  pushUndo();
  const cur = editorState.images[panelId]?.filterIdx || 0;
  const next = (cur + 1) % PANEL_FILTERS.length;
  editorState.images[panelId] = { ...(editorState.images[panelId] || {}), filterIdx: next };
  emit("notify", `فیلتر پنل: ${PANEL_FILTERS[next].name}`);
}

function resetPanelImage(panelId: string) {
  pushUndo();
  delete editorState.images[panelId];
}

function startPanPanel(panelId: string, e: PointerEvent) {
  if (mode.value !== "editor" || e.button !== 0) return;
  e.stopPropagation();
  const sx = e.clientX;
  const sy = e.clientY;
  const cur = editorState.images[panelId] || {};
  const ipx = cur.px || 0;
  const ipy = cur.py || 0;
  const preSnap = snapshot();
  let moved = false;

  const onMove = (ev: PointerEvent) => {
    const dx = (ev.clientX - sx) / zoom.value;
    const dy = (ev.clientY - sy) / zoom.value;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
    const active = editorState.images[panelId] || {};
    editorState.images[panelId] = {
      ...active,
      px: Math.round(ipx + dx),
      py: Math.round(ipy + dy),
    };
  };
  const onUp = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    if (moved) pushUndo(preSnap);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

function wheelZoomPanel(panelId: string, e: WheelEvent) {
  if (mode.value !== "editor" || (!e.altKey && !e.ctrlKey)) return;
  e.preventDefault();
  e.stopPropagation();
  const cur = editorState.images[panelId] || {};
  const next = Math.max(0.4, Math.min(3.0, +((cur.scale || 1) + (e.deltaY < 0 ? 0.08 : -0.08)).toFixed(2)));
  editorState.images[panelId] = {
    ...cur,
    scale: next,
  };
}

function getPanelImgStyle(panelId: string) {
  const cfg = editorState.images[panelId] || {};
  const fitMode: "cover" | "contain" = cfg.fitMode === "contain" ? "contain" : "cover";
  const ox = cfg.ox !== undefined ? cfg.ox : 50;
  const oy = cfg.oy !== undefined ? cfg.oy : fitMode === "contain" ? 50 : 18;
  return {
    objectFit: fitMode,
    objectPosition: `${ox}% ${oy}%`,
    transform: `translate(${cfg.px || 0}px, ${cfg.py || 0}px) scale(${cfg.scale || 1})`,
    filter: PANEL_FILTERS[cfg.filterIdx || 0]?.css || "none",
  };
}

function getPageLayout(page: any): string {
  return pageLayouts[page.pageNumber] || page.layoutType;
}

function setPageLayout(pageNumber: number, nextLayout: string) {
  pushUndo();
  pageLayouts[pageNumber] = nextLayout;
  emit("notify", "چیدمان صفحه تغییر کرد (با ذخیره اعمال می‌شود)");
}

function onKeyDown(e: KeyboardEvent) {
  if (editingId.value) return;
  if (e.ctrlKey && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undo();
  } else if (e.ctrlKey && e.key.toLowerCase() === "y") {
    e.preventDefault();
    redo();
  } else if (e.ctrlKey && e.key.toLowerCase() === "s") {
    e.preventDefault();
    saveToVolume();
  } else if (e.key === "Escape") {
    if (guidedView.value) {
      guidedView.value = false;
      return;
    }
    selectedId.value = null;
    panPanelId.value = null;
  } else if (guidedView.value) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepGuidedPanel(1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepGuidedPanel(-1);
    }
  } else if (mode.value === "editor" && selectedId.value) {
    if (getElStyle(selectedId.value).locked && (e.key === "Delete" || e.key.startsWith("Arrow"))) {
      e.preventDefault();
      emit("notify", "این المان قفل است");
      return;
    }
    if (e.key === "Delete") {
      e.preventDefault();
      deleteSelected();
      return;
    }
    const step = e.shiftKey ? 10 : 2;
    let dx = 0;
    let dy = 0;
    if (e.key === "ArrowRight") dx = step;
    else if (e.key === "ArrowLeft") dx = -step;
    else if (e.key === "ArrowDown") dy = step;
    else if (e.key === "ArrowUp") dy = -step;
    if (dx !== 0 || dy !== 0) {
      e.preventDefault();
      const st = getElStyle(selectedId.value);
      updateElStyle(selectedId.value, { dx: (st.dx || 0) + dx, dy: (st.dy || 0) + dy });
    }
  }
}

watch(
  () => `${props.statusData.status.bookSlug}/${props.statusData.status.volumeSlug}`,
  () => {
    activePageIdx.value = 0;
    selectedId.value = null;
    loadFromServer();
  },
);

onMounted(() => {
  loadFromServer();
  window.addEventListener("keydown", onKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeyDown);
});
</script>

<template>
  <div class="vue-editor-shell">
    <!-- Shared 20 Irregular Hand-Drawn Bubble Border SVG Filters -->
    <svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none" aria-hidden="true">
      <defs>
        <filter
          v-for="b in BUBBLE_BORDERS_20"
          :id="b.filterId"
          :key="b.id"
          x="-18%"
          y="-18%"
          width="136%"
          height="136%"
          color-interpolation-filters="sRGB"
        >
          <feTurbulence type="fractalNoise" :baseFrequency="b.baseFrequency" :numOctaves="b.numOctaves || 3" :seed="b.seed || 1" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" :scale="b.scale || 2.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
    <!-- Top Studio Toolbar -->
    <header class="ve-topbar">
      <div class="ve-group">
        <div class="ve-seg">
          <button class="ve-seg-btn" :class="{ active: mode === 'editor' }" @click="mode = 'editor'">
            <PenLine :size="14" /> ویرایشگر
          </button>
          <button class="ve-seg-btn" :class="{ active: mode === 'reader' }" @click="mode = 'reader'; selectedId = null">
            <Eye :size="14" /> مطالعه
          </button>
        </div>

        <div class="ve-seg">
          <button class="ve-seg-btn" :class="{ active: viewMode === 'single' }" @click="viewMode = 'single'">تک‌صفحه</button>
          <button class="ve-seg-btn" :class="{ active: viewMode === 'spread' }" @click="viewMode = 'spread'">دوصفحه</button>
          <button class="ve-seg-btn" :class="{ active: viewMode === 'scroll' }" @click="viewMode = 'scroll'">اسکرول</button>
        </div>

        <button class="ve-btn" :class="{ active: guidedView }" title="مرور سینمایی پنل‌به‌پنل" @click="toggleGuidedView">
          <Focus :size="14" /> پنل‌به‌پنل
        </button>

        <select v-model.number="activePageIdx" class="ve-select">
          <option v-for="(p, idx) in pages" :key="p.pageNumber" :value="idx">
            {{
              p.layoutType === "splash_cover"
                ? "جلد"
                : p.sourceFile === "99-back-cover.md"
                  ? "انتها"
                  : `صفحه ${getStoryPageNumber(p.pageNumber).toLocaleString("fa-IR")}`
            }}
          </option>
        </select>

        <select v-model.number="zoom" class="ve-select">
          <option :value="0.6">60%</option>
          <option :value="0.75">75%</option>
          <option :value="0.85">85%</option>
          <option :value="1">100%</option>
          <option :value="1.2">120%</option>
        </select>
      </div>

      <div class="ve-group">
        <button class="ve-btn" :disabled="!undoStack.length" title="Ctrl+Z" @click="undo"><Undo2 :size="14" /></button>
        <button class="ve-btn" :disabled="!redoStack.length" title="Ctrl+Y" @click="redo"><Redo2 :size="14" /></button>
        <button class="ve-btn" :class="{ active: showGuides }" title="خطوط راهنمای چاپ" @click="showGuides = !showGuides">
          <Grid :size="14" />
        </button>
        <button class="ve-btn" :disabled="saving" @click="exportPdfNow">
          <Printer :size="14" /> خروجی PDF
        </button>
        <button class="ve-btn primary" :disabled="saving" @click="saveToVolume">
          <Save :size="14" />
          {{ saving ? "در حال ذخیره..." : dirty ? "ذخیره در جلد ●" : "ذخیره در جلد" }}
        </button>
        <button
          class="ve-btn"
          :disabled="saving"
          title="ثبت دائمی متون ویرایش‌شده در master-plan.json و flow-bundle.json"
          @click="syncTextsToMasterPlan"
        >
          ثبت دائمی متون
        </button>
      </div>
    </header>

    <div class="ve-workspace">
      <!-- Left Docked Inspector Rail -->
      <aside v-if="mode === 'editor'" class="ve-rail rtl">
        <div v-if="!selectedId" class="ve-rail-stack">
          <div class="ve-card">
            <div class="ve-card-title"><Layers :size="14" /> ناوبری صفحات ({{ pages.length.toLocaleString("fa-IR") }})</div>
            <div class="ve-page-grid">
              <button
                v-for="(p, idx) in pages"
                :key="p.pageNumber"
                class="ve-chip"
                :class="{ active: activePageIdx === idx }"
                @click="activePageIdx = idx"
              >
                {{
                  p.layoutType === "splash_cover"
                    ? "جلد"
                    : p.sourceFile === "99-back-cover.md"
                      ? "انتها"
                      : getStoryPageNumber(p.pageNumber).toLocaleString("fa-IR")
                }}
              </button>
            </div>
          </div>

          <div v-if="pages[activePageIdx] && pages[activePageIdx].layoutType !== 'splash_cover'" class="ve-card">
            <div class="ve-card-title"><BookOpen :size="14" /> چیدمان صفحه فعال</div>
            <select
              class="ve-select"
              :value="getPageLayout(pages[activePageIdx])"
              @change="setPageLayout(pages[activePageIdx].pageNumber, ($event.target as HTMLSelectElement).value)"
            >
              <option value="cinematic_inset">cinematic_inset (۳ پنل)</option>
              <option value="asymmetric_story">asymmetric_story (۳ پنل)</option>
              <option value="grid_quad">grid_quad (۴ پنل)</option>
              <option value="diagonal_action">diagonal_action (۳ پنل)</option>
              <option value="bleed_merge">bleed_merge (۲ پنل)</option>
              <option value="manga_five">manga_five (۵ پنل)</option>
            </select>
          </div>

          <div class="ve-card">
            <div class="ve-card-title"><Move :size="14" /> راهنمای سریع</div>
            <p class="ve-help">
              • روی هر المان کلیک یا دابل‌کلیک کنید تا متن و استایل آن باز شود.<br />
              • با دایره آبی (اتصال) و طلایی (نوک) فلش حباب را به کاراکتر وصل کنید.<br />
              • کلید <strong>Ctrl+S</strong> تغییرات را مستقیم در فایل جلد ذخیره می‌کند.
            </p>
          </div>
        </div>

        <div v-else class="ve-rail-stack">
          <div class="ve-card">
            <div class="ve-card-title"><Type :size="14" /> متن و تایپوگرافی</div>
            <textarea
              v-if="selectedKind !== 'badge'"
              class="ve-textarea"
              :value="getElStyle(selectedId).html ?? ''"
              placeholder="متن جدید..."
              @input="updateElStyle(selectedId, { html: ($event.target as HTMLTextAreaElement).value })"
            />
            <select
              class="ve-select"
              :value="getElStyle(selectedId).fontFamily || `'Vazirmatn', sans-serif`"
              @change="updateElStyle(selectedId, { fontFamily: ($event.target as HTMLSelectElement).value })"
            >
              <option value="'Vazirmatn', sans-serif">وزیرمتن</option>
              <option value="'Lalezar', cursive">لاله‌زار</option>
              <option value="'Amiri', serif">امیری</option>
            </select>
            <div class="ve-row">
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { fontSize: (getElStyle(selectedId).fontSize || 13) + 1 })">فونت +</button>
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { fontSize: Math.max(9, (getElStyle(selectedId).fontSize || 13) - 1) })">فونت -</button>
              <button class="ve-btn" @click="updateElStyle(selectedId, { fontWeight: getElStyle(selectedId).fontWeight === '900' ? '500' : '900' })"><Bold :size="13" /></button>
              <button class="ve-btn" @click="updateElStyle(selectedId, { fontStyle: getElStyle(selectedId).fontStyle === 'italic' ? 'normal' : 'italic' })"><Italic :size="13" /></button>
            </div>
            <div class="ve-row">
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { textAlign: 'right' })"><AlignRight :size="13" /></button>
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { textAlign: 'center' })"><AlignCenter :size="13" /></button>
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { textAlign: 'left' })"><AlignLeft :size="13" /></button>
            </div>
          </div>

          <div v-if="selectedKind === 'bubble'" class="ve-card">
            <div class="ve-card-title"><MessageSquare :size="14" /> نوع حباب (۱۰ حالت) و ۴۰ شکل</div>
            <div class="ve-page-grid" style="grid-template-columns: repeat(2, 1fr)">
              <button
                v-for="bt in BUBBLE_TYPES_META"
                :key="bt.type"
                class="ve-chip"
                :class="{ active: (getElStyle(selectedId).bubbleType || 'speech') === bt.type }"
                @click="updateElStyle(selectedId, { bubbleType: bt.type, bubbleShape: bt.defaultShapeId })"
              >
                {{ bt.labelFa }}
              </button>
            </div>
            <select
              class="ve-select"
              :value="getElStyle(selectedId).bubbleShape || getBubbleTypeMeta((getElStyle(selectedId).bubbleType || 'speech') as BubbleType).defaultShapeId"
              @change="updateElStyle(selectedId, { bubbleShape: ($event.target as HTMLSelectElement).value })"
            >
              <option v-for="sh in BUBBLE_SHAPES_40" :key="sh.id" :value="sh.id">
                {{ sh.index }}. {{ sh.nameFa }} ({{ sh.category }})
              </option>
            </select>
            <select
              class="ve-select"
              :value="getElStyle(selectedId).bubbleBorder || 'simple'"
              @change="updateElStyle(selectedId, { bubbleBorder: ($event.target as HTMLSelectElement).value === 'simple' ? undefined : ($event.target as HTMLSelectElement).value })"
            >
              <option value="simple">خط دور: ساده و صاف</option>
              <option v-for="bd in BUBBLE_BORDERS_20" :key="bd.id" :value="bd.id">
                {{ bd.index }}. {{ bd.nameFa }} ({{ bd.category }})
              </option>
            </select>
            <div class="ve-row">
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { scale: Math.max(0.65, +((getElStyle(selectedId).scale || 1) - 0.08).toFixed(2)) })">کوچکتر −</button>
              <button class="ve-btn" style="font-size: 10.5px" @click="updateElStyle(selectedId, { scale: 1 })">{{ Math.round((getElStyle(selectedId).scale || 1) * 100).toLocaleString("fa-IR") }}٪</button>
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { scale: Math.min(1.45, +((getElStyle(selectedId).scale || 1) + 0.08).toFixed(2)) })">بزرگتر +</button>
            </div>
            <select
              class="ve-select"
              :value="getElStyle(selectedId).tail || 'tail-bottom-right'"
              @change="updateElStyle(selectedId, { tail: ($event.target as HTMLSelectElement).value, tailBaseX: undefined, tailBaseY: undefined, tailTipX: undefined, tailTipY: undefined })"
            >
              <option value="tail-bottom-right">فلش پایین-راست</option>
              <option value="tail-bottom-left">فلش پایین-چپ</option>
              <option value="tail-top-right">فلش بالا-راست</option>
              <option value="tail-top-left">فلش بالا-چپ</option>
              <option value="tail-none">بدون فلش</option>
            </select>
          </div>

          <div v-if="selectedKind === 'sfx'" class="ve-card">
            <div class="ve-card-title"><Sparkles :size="14" /> سبک افکت صوتی (۲۰ مدل)</div>
            <select
              class="ve-select"
              :value="getElStyle(selectedId).sfxStyle || 'fire_roar'"
              @change="updateElStyle(selectedId, { sfxStyle: ($event.target as HTMLSelectElement).value })"
            >
              <option v-for="sf in SFX_STYLES_20" :key="sf.id" :value="sf.id">
                {{ sf.index }}. {{ sf.nameFa }} ({{ sf.category }})
              </option>
            </select>
          </div>

          <div class="ve-card">
            <div class="ve-card-title"><Palette :size="14" /> رنگ، ابعاد و لایه</div>
            <div class="ve-swatches">
              <span
                v-for="(val, key) in THEME_PRESETS"
                :key="key"
                class="ve-swatch"
                :style="{ background: val.bg }"
                @click="updateElStyle(selectedId, { theme: key })"
              />
              <button class="ve-btn" style="margin-right: auto; font-size: 10px" @click="updateElStyle(selectedId, { theme: undefined })">ریست</button>
            </div>
            <div class="ve-row">
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { maxWidth: (getElStyle(selectedId).maxWidth || 210) + 20 })">عرض +</button>
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { maxWidth: Math.max(90, (getElStyle(selectedId).maxWidth || 210) - 20) })">عرض -</button>
              <button class="ve-btn" @click="updateElStyle(selectedId, { rot: (getElStyle(selectedId).rot || 0) - 3 })"><RotateCcw :size="13" /></button>
              <button class="ve-btn" @click="updateElStyle(selectedId, { rot: (getElStyle(selectedId).rot || 0) + 3 })"><RotateCw :size="13" /></button>
            </div>
            <div class="ve-row">
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { zIndex: (getElStyle(selectedId).zIndex || 30) + 2 })"><ChevronUp :size="13" /> جلو</button>
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { zIndex: Math.max(10, (getElStyle(selectedId).zIndex || 30) - 2) })"><ChevronDown :size="13" /> عقب</button>
              <button class="ve-btn" title="کپی المان" @click="duplicateSelected"><Copy :size="13" /></button>
              <button class="ve-btn danger" title="حذف المان" @click="deleteSelected"><Trash2 :size="13" /></button>
            </div>
            <div class="ve-row">
              <button class="ve-btn flex1" title="کپی سبک" @click="copySelectedStyle"><Paintbrush :size="13" /> کپی سبک</button>
              <button class="ve-btn flex1" :class="{ active: Boolean(copiedStyle) }" title="اعمال سبک کپی‌شده" @click="pasteSelectedStyle">اعمال سبک</button>
            </div>
            <div class="ve-row">
              <button class="ve-btn flex1" :class="{ active: Boolean(getElStyle(selectedId).popout) }" title="خروج حباب از کادر پنل" @click="togglePopoutSelected">
                <Maximize2 :size="13" /> خروج از کادر
              </button>
              <button class="ve-btn flex1" :class="{ active: Boolean(getElStyle(selectedId).locked) }" title="قفل جابه‌جایی و حذف" @click="toggleLockSelected">
                <Lock v-if="getElStyle(selectedId).locked" :size="13" />
                <Unlock v-else :size="13" />
                {{ getElStyle(selectedId).locked ? "باز کردن" : "قفل" }}
              </button>
            </div>
          </div>

          <button class="ve-btn" @click="selectedId = null">بازگشت به لیست صفحات</button>
        </div>
      </aside>

      <!-- Comic Canvas Area -->
      <main class="ve-canvas-wrap" :class="{ guides: showGuides, 'edit-on': mode === 'editor', 'guided-on': guidedView }">
        <div
          class="ve-stage rtl"
          :class="`view-${viewMode}`"
          :style="{ transform: `scale(${zoom})`, transformOrigin: 'top center' }"
        >
          <section
            v-for="page in visiblePages"
            :key="page.pageNumber"
            class="comic-page"
            :class="{ 'cover-page': page.layoutType === 'splash_cover' }"
          >
            <!-- COVER PAGE -->
            <template v-if="page.layoutType === 'splash_cover' && page.panels[0]">
              <div class="cover-art">
                <img
                  v-if="statusData.status.generatedPanels.includes(page.panels[0].fileName)"
                  :src="`/media/panels/${page.panels[0].fileName}`"
                  class="panel-img"
                  draggable="false"
                />
                <div v-else class="panel-placeholder">
                  <span>{{ page.panels[0].fileName }}</span>
                </div>
              </div>
              <div
                class="draggable cover-corner-box"
                :class="{ selected: selectedId === 'cover_corner' }"
                :style="getBoxInlineStyle('cover_corner')"
                @pointerdown="startDragElement('cover_corner', 'cover', undefined, $event)"
              >
                <div class="pub">{{ statusData.config.publisherBadge }}</div>
                <div class="issue">{{ statusData.config.issueBadge }}</div>
                <div class="price">{{ statusData.config.priceTag }}</div>
              </div>
              <div
                class="draggable cover-masthead"
                :class="{ selected: selectedId === 'cover_masthead' }"
                :style="getBoxInlineStyle('cover_masthead')"
                @pointerdown="startDragElement('cover_masthead', 'cover', undefined, $event)"
              >
                <span class="issue-badge">{{ statusData.config.issueBadge }}</span>
                <h1 class="series-title">{{ statusData.config.seriesTitle }}</h1>
                <div class="volume-subtitle">{{ statusData.plan?.volumeTitle }}</div>
              </div>
              <div
                class="draggable cover-poem-ribbon"
                :class="{ selected: selectedId === `p${page.pageNumber}_poem` }"
                :style="getBoxInlineStyle(`p${page.pageNumber}_poem`)"
                @pointerdown="startDragElement(`p${page.pageNumber}_poem`, 'poem', undefined, $event)"
              >
                <span>{{ getElStyle(`p${page.pageNumber}_poem`).html ?? `${page.shahnamehPoem.hemistich1} ❖ ${page.shahnamehPoem.hemistich2}` }}</span>
              </div>
            </template>

            <!-- STORY PAGES -->
            <template v-else>
              <main class="comic-canvas">
                <div :class="`layout-${getPageLayout(page).replace(/_/g, '-')}`">
                  <div
                    v-for="(panel, pIdx) in page.panels"
                    :key="panel.fileName"
                    class="panel-slot"
                    :class="[
                      getPageLayout(page) === 'bleed_merge'
                        ? pIdx === 0 ? 'bleed-top' : 'bleed-bottom'
                        : getPageLayout(page) === 'cinematic_inset'
                          ? pIdx === 0 ? 'inset-bg' : pIdx === 1 ? 'inset-overlay' : 'inset-bottom'
                          : getPageLayout(page) === 'diagonal_action'
                            ? `diag-${pIdx + 1}`
                            : getPageLayout(page) === 'grid_quad'
                              ? 'quad-cell'
                              : getPageLayout(page) === 'manga_five'
                                ? pIdx === 0 ? 'manga-banner' : 'manga-cell'
                                : pIdx === 0 ? 'asym-tall' : pIdx === 1 ? 'asym-top' : 'asym-bottom',
                      {
                        'guided-focus': guidedView && guidedPanelsList[guidedSlotIdx]?.panelKey === `p${page.pageNumber}_${panel.panelIndex}`,
                      },
                    ]"
                  >
                    <div
                      class="panel-media-wrap"
                      :class="{ 'pan-active': panPanelId === `p${page.pageNumber}_${panel.panelIndex}` }"
                      @pointerdown="startPanPanel(`p${page.pageNumber}_${panel.panelIndex}`, $event)"
                      @wheel="wheelZoomPanel(`p${page.pageNumber}_${panel.panelIndex}`, $event)"
                    >
                      <img
                        v-if="statusData.status.generatedPanels.includes(panel.fileName)"
                        :src="`/media/panels/${panel.fileName}`"
                        class="panel-img"
                        :style="getPanelImgStyle(`p${page.pageNumber}_${panel.panelIndex}`)"
                        draggable="false"
                      />
                      <div v-else class="panel-placeholder">
                        <span>{{ panel.fileName }}</span>
                        <small>{{ panel.aspectRatio }}</small>
                      </div>
                    </div>

                    <!-- Panel Quick Add Bar -->
                    <div v-if="mode === 'editor'" class="panel-add-bar">
                      <button class="mini-btn" @click="addElementToPanel(`p${page.pageNumber}_${panel.panelIndex}`, 'bubble')"><Plus :size="11" /> حباب</button>
                      <button class="mini-btn" @click="addElementToPanel(`p${page.pageNumber}_${panel.panelIndex}`, 'narration')"><Plus :size="11" /> راوی</button>
                      <button class="mini-btn" @click="addElementToPanel(`p${page.pageNumber}_${panel.panelIndex}`, 'sfx')"><Plus :size="11" /> افکت</button>
                      <button class="mini-btn" :class="{ active: panPanelId === `p${page.pageNumber}_${panel.panelIndex}` }" @click="panPanelId = panPanelId === `p${page.pageNumber}_${panel.panelIndex}` ? null : `p${page.pageNumber}_${panel.panelIndex}`"><Crop :size="11" /></button>
                      <button class="mini-btn" title="کوچک‌نمایی" @click="adjustPanelZoom(`p${page.pageNumber}_${panel.panelIndex}`, -0.1)"><ZoomOut :size="11" /></button>
                      <button class="mini-btn" title="بزرگ‌نمایی" @click="adjustPanelZoom(`p${page.pageNumber}_${panel.panelIndex}`, 0.1)"><ZoomIn :size="11" /></button>
                      <button class="mini-btn" :class="{ active: editorState.images[`p${page.pageNumber}_${panel.panelIndex}`]?.fitMode === 'contain' }" title="نمایش کل تصویر / پرکردن کادر" @click="togglePanelFit(`p${page.pageNumber}_${panel.panelIndex}`)">کادر</button>
                      <button class="mini-btn" @click="cyclePanelFilter(`p${page.pageNumber}_${panel.panelIndex}`)"><Sparkles :size="11" /></button>
                      <button class="mini-btn" @click="resetPanelImage(`p${page.pageNumber}_${panel.panelIndex}`)"><RotateCcw :size="11" /></button>
                    </div>

                    <!-- Narration Box -->
                    <div
                      v-if="panel.narrationBox"
                      class="draggable narration-box"
                      :class="{ selected: selectedId === `p${page.pageNumber}_n${panel.panelIndex}`, 'popout-el': Boolean(getElStyle(`p${page.pageNumber}_n${panel.panelIndex}`).popout) }"
                      :style="getBoxInlineStyle(`p${page.pageNumber}_n${panel.panelIndex}`)"
                      @pointerdown="startDragElement(`p${page.pageNumber}_n${panel.panelIndex}`, 'narration', `p${page.pageNumber}_${panel.panelIndex}`, $event)"
                      @dblclick.stop="editingId = `p${page.pageNumber}_n${panel.panelIndex}`"
                    >
                      <div
                        class="editable"
                        :contenteditable="editingId === `p${page.pageNumber}_n${panel.panelIndex}`"
                        @blur="editingId = null; updateElStyle(`p${page.pageNumber}_n${panel.panelIndex}`, { html: ($event.target as HTMLElement).textContent || '' })"
                      >
                        {{ getElStyle(`p${page.pageNumber}_n${panel.panelIndex}`).html ?? panel.narrationBox }}
                      </div>
                    </div>

                    <!-- Speech Bubbles -->
                    <div
                      v-for="(b, bIdx) in panel.speechBubbles"
                      :key="bIdx"
                      :ref="(el) => measureBubble(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, el as HTMLElement | null)"
                      class="draggable bubble"
                      :class="[
                        `bubble-${getElStyle(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`).bubbleType || b.type}`,
                        `pos-${b.position}`,
                        {
                          selected: selectedId === `p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`,
                          'popout-el': Boolean(getElStyle(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`).popout),
                        },
                      ]"
                      :style="getBoxInlineStyle(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`)"
                      @pointerdown="startDragElement(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, 'bubble', `p${page.pageNumber}_${panel.panelIndex}`, $event)"
                      @dblclick.stop="editingId = `p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`"
                    >
                      <svg class="bubble-tail-svg" aria-hidden="true">
                        <template v-for="svgInfo in [getBubbleSvgParts(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, b.type, b.tailDirection)]" :key="1">
                          <g opacity="0.97">
                            <g :filter="svgInfo.borderFilter">
                              <path
                                v-if="svgInfo.doubleInk"
                                :d="svgInfo.shapePathD"
                                fill="none"
                                :stroke="svgInfo.strokeColor"
                                :stroke-width="Math.max(1, svgInfo.borderW * 0.85)"
                                stroke-opacity="0.55"
                                stroke-linejoin="round"
                                :stroke-linecap="svgInfo.linecap"
                                :stroke-dasharray="svgInfo.dasharray"
                                :transform="`translate(${svgInfo.doubleOffsetX},${svgInfo.doubleOffsetY})`"
                              />
                              <path
                                :d="svgInfo.shapePathD"
                                :fill="svgInfo.strokeColor"
                                :stroke="svgInfo.strokeColor"
                                :stroke-width="svgInfo.borderW * 2"
                                stroke-linejoin="round"
                                :stroke-linecap="svgInfo.linecap"
                                :stroke-dasharray="svgInfo.dasharray"
                              />
                              <path
                                v-if="svgInfo.hasTail && !svgInfo.isThought"
                                :d="svgInfo.tailPathD"
                                :fill="svgInfo.strokeColor"
                                :stroke="svgInfo.strokeColor"
                                :stroke-width="svgInfo.borderW * 2"
                                stroke-linejoin="round"
                                :stroke-linecap="svgInfo.linecap"
                              />
                            </g>

                            <path :d="svgInfo.shapePathD" :fill="svgInfo.fill" />
                            <path v-if="svgInfo.hasTail && !svgInfo.isThought" :d="svgInfo.tailPathD" :fill="svgInfo.fill" />

                            <template v-if="svgInfo.hasTail && svgInfo.isThought">
                              <circle :cx="svgInfo.c1x" :cy="svgInfo.c1y" r="6" :fill="svgInfo.fill" :stroke="svgInfo.strokeColor" stroke-width="1.6" />
                              <circle :cx="svgInfo.c2x" :cy="svgInfo.c2y" r="4" :fill="svgInfo.fill" :stroke="svgInfo.strokeColor" stroke-width="1.4" />
                            </template>
                          </g>
                        </template>
                      </svg>
                      <template v-if="getBubbleSvgParts(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, b.type, b.tailDirection).hasTail">
                        <div
                          class="tail-handle tail-handle-base"
                          :style="{
                            left: `${getBubbleSvgParts(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, b.type, b.tailDirection).bx}px`,
                            top: `${getBubbleSvgParts(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, b.type, b.tailDirection).by}px`,
                          }"
                          @pointerdown="startDragTailHandle(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, 'base', $event)"
                        />
                        <div
                          class="tail-handle tail-handle-tip"
                          :style="{
                            left: `${getBubbleSvgParts(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, b.type, b.tailDirection).tx}px`,
                            top: `${getBubbleSvgParts(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, b.type, b.tailDirection).ty}px`,
                          }"
                          @pointerdown="startDragTailHandle(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, 'tip', $event)"
                        />
                      </template>
                      <div
                        class="editable"
                        :contenteditable="editingId === `p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`"
                        @blur="editingId = null; updateElStyle(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`, { html: ($event.target as HTMLElement).textContent || '' })"
                      >
                        {{ getElStyle(`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`).html ?? b.text }}
                      </div>
                    </div>

                    <!-- Custom Added Elements -->
                    <div
                      v-for="item in editorState.added[`p${page.pageNumber}_${panel.panelIndex}`] || []"
                      :key="item.id"
                      :ref="(el) => item.kind === 'bubble' && measureBubble(item.id, el as HTMLElement | null)"
                      class="draggable"
                      :class="[
                        item.kind === 'bubble' ? `bubble bubble-${getElStyle(item.id).bubbleType || 'speech'} pos-top-right` : item.kind === 'narration' ? 'narration-box' : 'sfx-text',
                        { selected: selectedId === item.id },
                      ]"
                      :style="item.kind === 'sfx' ? getSfxInlineStyle(item.id, item.text) : getBoxInlineStyle(item.id)"
                      @pointerdown="startDragElement(item.id, item.kind, `p${page.pageNumber}_${panel.panelIndex}`, $event)"
                      @dblclick.stop="editingId = item.id"
                    >
                      <svg v-if="item.kind === 'bubble'" class="bubble-tail-svg" aria-hidden="true">
                        <template v-for="svgInfo in [getBubbleSvgParts(item.id, 'speech', 'right')]" :key="1">
                          <g opacity="0.97">
                            <g :filter="svgInfo.borderFilter">
                              <path
                                v-if="svgInfo.doubleInk"
                                :d="svgInfo.shapePathD"
                                fill="none"
                                :stroke="svgInfo.strokeColor"
                                :stroke-width="Math.max(1, svgInfo.borderW * 0.85)"
                                stroke-opacity="0.55"
                                stroke-linejoin="round"
                                :stroke-linecap="svgInfo.linecap"
                                :stroke-dasharray="svgInfo.dasharray"
                                :transform="`translate(${svgInfo.doubleOffsetX},${svgInfo.doubleOffsetY})`"
                              />
                              <path
                                :d="svgInfo.shapePathD"
                                :fill="svgInfo.strokeColor"
                                :stroke="svgInfo.strokeColor"
                                :stroke-width="svgInfo.borderW * 2"
                                stroke-linejoin="round"
                                :stroke-linecap="svgInfo.linecap"
                                :stroke-dasharray="svgInfo.dasharray"
                              />
                              <path
                                v-if="svgInfo.hasTail && !svgInfo.isThought"
                                :d="svgInfo.tailPathD"
                                :fill="svgInfo.strokeColor"
                                :stroke="svgInfo.strokeColor"
                                :stroke-width="svgInfo.borderW * 2"
                                stroke-linejoin="round"
                                :stroke-linecap="svgInfo.linecap"
                              />
                            </g>
                            <path :d="svgInfo.shapePathD" :fill="svgInfo.fill" />
                            <path v-if="svgInfo.hasTail && !svgInfo.isThought" :d="svgInfo.tailPathD" :fill="svgInfo.fill" />
                            <template v-if="svgInfo.hasTail && svgInfo.isThought">
                              <circle :cx="svgInfo.c1x" :cy="svgInfo.c1y" r="6" :fill="svgInfo.fill" :stroke="svgInfo.strokeColor" stroke-width="1.6" />
                              <circle :cx="svgInfo.c2x" :cy="svgInfo.c2y" r="4" :fill="svgInfo.fill" :stroke="svgInfo.strokeColor" stroke-width="1.4" />
                            </template>
                          </g>
                        </template>
                      </svg>
                      <template v-if="item.kind === 'bubble' && getBubbleSvgParts(item.id, 'speech', 'right').hasTail">
                        <div
                          class="tail-handle tail-handle-base"
                          :style="{ left: `${getBubbleSvgParts(item.id, 'speech', 'right').bx}px`, top: `${getBubbleSvgParts(item.id, 'speech', 'right').by}px` }"
                          @pointerdown="startDragTailHandle(item.id, 'base', $event)"
                        />
                        <div
                          class="tail-handle tail-handle-tip"
                          :style="{ left: `${getBubbleSvgParts(item.id, 'speech', 'right').tx}px`, top: `${getBubbleSvgParts(item.id, 'speech', 'right').ty}px` }"
                          @pointerdown="startDragTailHandle(item.id, 'tip', $event)"
                        />
                      </template>
                      <div
                        class="editable"
                        :contenteditable="editingId === item.id"
                        @blur="editingId = null; updateElStyle(item.id, { html: ($event.target as HTMLElement).textContent || '' })"
                      >
                        {{ getElStyle(item.id).html ?? item.text }}
                      </div>
                    </div>

                    <!-- SFX -->
                    <div
                      v-if="panel.sfx"
                      class="draggable sfx-text"
                      :class="{ selected: selectedId === `p${page.pageNumber}_sfx${panel.panelIndex}` }"
                      :style="getSfxInlineStyle(`p${page.pageNumber}_sfx${panel.panelIndex}`, panel.sfx)"
                      @pointerdown="startDragElement(`p${page.pageNumber}_sfx${panel.panelIndex}`, 'sfx', `p${page.pageNumber}_${panel.panelIndex}`, $event)"
                      @dblclick.stop="editingId = `p${page.pageNumber}_sfx${panel.panelIndex}`"
                    >
                      <div
                        class="editable"
                        :contenteditable="editingId === `p${page.pageNumber}_sfx${panel.panelIndex}`"
                        @blur="editingId = null; updateElStyle(`p${page.pageNumber}_sfx${panel.panelIndex}`, { html: ($event.target as HTMLElement).textContent || '' })"
                      >
                        {{ getElStyle(`p${page.pageNumber}_sfx${panel.panelIndex}`).html ?? panel.sfx }}
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Floating Poem Scroll -->
                <div
                  class="draggable poem-scroll"
                  :class="{ selected: selectedId === `p${page.pageNumber}_poem` }"
                  :style="getBoxInlineStyle(`p${page.pageNumber}_poem`)"
                  @pointerdown="startDragElement(`p${page.pageNumber}_poem`, 'poem', undefined, $event)"
                  @dblclick.stop="editingId = `p${page.pageNumber}_poem`"
                >
                  <div
                    class="editable"
                    :contenteditable="editingId === `p${page.pageNumber}_poem`"
                    @blur="editingId = null; updateElStyle(`p${page.pageNumber}_poem`, { html: ($event.target as HTMLElement).textContent || '' })"
                  >
                    {{ getElStyle(`p${page.pageNumber}_poem`).html ?? `${page.shahnamehPoem.hemistich1} ❖ ${page.shahnamehPoem.hemistich2}` }}
                  </div>
                </div>

                <!-- Alternating RTL Page Badge (excluded on cover and back-cover) -->
                <span
                  v-if="page.sourceFile !== '99-back-cover.md'"
                  class="page-badge draggable editable"
                  :class="[
                    getStoryPageNumber(page.pageNumber) % 2 === 0 ? 'page-even' : 'page-odd',
                    { selected: selectedId === `p${page.pageNumber}_badge` },
                  ]"
                  :style="getBoxInlineStyle(`p${page.pageNumber}_badge`)"
                  :contenteditable="editingId === `p${page.pageNumber}_badge`"
                  @pointerdown="startDragElement(`p${page.pageNumber}_badge`, 'badge', undefined, $event)"
                  @dblclick.stop="editingId = `p${page.pageNumber}_badge`"
                  @blur="onBadgeEditBlur(page.pageNumber, $event)"
                >
                  {{ getStoryPageNumber(page.pageNumber).toLocaleString("fa-IR") }}
                </span>
              </main>
            </template>
          </section>
        </div>

        <div v-if="guidedView && guidedPanelsList.length" class="ve-pager" style="border-color: rgba(251,191,36,0.5)">
          <button class="ve-btn" :disabled="guidedSlotIdx <= 0" @click="stepGuidedPanel(-1)">
            <ChevronRight :size="15" /> پنل قبل
          </button>
          <span>پنل {{ (guidedSlotIdx + 1).toLocaleString("fa-IR") }} از {{ guidedPanelsList.length.toLocaleString("fa-IR") }}</span>
          <button class="ve-btn" :disabled="guidedSlotIdx >= guidedPanelsList.length - 1" @click="stepGuidedPanel(1)">
            پنل بعد <ChevronLeft :size="15" />
          </button>
          <button class="ve-btn danger" @click="guidedView = false">خروج</button>
        </div>

        <div v-else-if="viewMode === 'single' && pages.length" class="ve-pager">
          <button class="ve-btn" :disabled="activePageIdx <= 0" @click="activePageIdx--">
            <ChevronRight :size="15" /> قبلی
          </button>
          <span>{{ activePageIdx + 1 }} / {{ pages.length }}</span>
          <button class="ve-btn" :disabled="activePageIdx >= pages.length - 1" @click="activePageIdx++">
            بعدی <ChevronLeft :size="15" />
          </button>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.vue-editor-shell { display: flex; flex-direction: column; height: calc(100vh - 80px); background: #07080d; border-radius: 14px; border: 1px solid rgba(255,255,255,0.08); overflow: hidden; }
.ve-topbar { height: 50px; background: rgba(13, 15, 22, 0.95); border-bottom: 1px solid rgba(255,255,255,0.08); padding: 0 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.ve-group { display: flex; align-items: center; gap: 8px; }
.ve-seg { display: inline-flex; background: #121520; border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; padding: 2px; gap: 2px; }
.ve-seg-btn { background: transparent; color: #94a3b8; border: none; padding: 4px 10px; border-radius: 6px; font-size: 11.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; font-family: inherit; }
.ve-seg-btn.active { background: #6366f1; color: #fff; }
.ve-btn { background: #181b28; color: #f8fafc; border: 1px solid rgba(255,255,255,0.1); padding: 5px 10px; border-radius: 7px; font-size: 11.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px; font-family: inherit; }
.ve-btn:hover:not(:disabled) { border-color: rgba(255,255,255,0.25); }
.ve-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.ve-btn.primary { background: linear-gradient(135deg, #6366f1, #4f46e5); border-color: transparent; }
.ve-btn.danger { color: #f87171; border-color: rgba(248,113,113,0.3); }
.ve-btn.active { border-color: #6366f1; color: #a5b4fc; }
.ve-select { background: #181b28; color: #f8fafc; border: 1px solid rgba(255,255,255,0.1); padding: 5px 8px; border-radius: 7px; font-size: 11.5px; font-family: inherit; }
.ve-textarea { width: 100%; min-height: 68px; background: #11131c; color: #f8fafc; border: 1px solid rgba(255,255,255,0.1); border-radius: 7px; padding: 7px; font-family: inherit; font-size: 12px; resize: vertical; }
.ve-workspace { display: flex; flex: 1; overflow: hidden; }
.ve-rail { width: 272px; background: rgba(13, 15, 22, 0.96); border-right: 1px solid rgba(255,255,255,0.08); padding: 12px; overflow-y: auto; }
.ve-rail-stack { display: flex; flex-direction: column; gap: 10px; }
.ve-card { background: rgba(255,255,255,0.025); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
.ve-card-title { font-size: 11px; font-weight: 700; color: #cbd5e1; display: flex; align-items: center; gap: 6px; }
.ve-page-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
.ve-chip { background: #181b28; color: #94a3b8; border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; padding: 4px; font-size: 11px; cursor: pointer; font-family: inherit; }
.ve-chip.active { background: rgba(99,102,241,0.22); color: #a5b4fc; border-color: #6366f1; }
.ve-row { display: flex; gap: 5px; align-items: center; }
.flex1 { flex: 1; }
.ve-swatches { display: flex; gap: 7px; align-items: center; }
.ve-swatch { width: 20px; height: 20px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.25); cursor: pointer; }
.ve-help { font-size: 11px; line-height: 1.75; color: #94a3b8; }

.ve-canvas-wrap { flex: 1; overflow: auto; padding: 24px; display: flex; flex-direction: column; align-items: center; position: relative; }
.ve-stage { display: flex; flex-direction: column; align-items: center; gap: 32px; }
.ve-stage.view-spread { display: grid; grid-template-columns: repeat(2, 794px); gap: 20px; }
.ve-pager { position: sticky; bottom: 10px; margin-top: 16px; background: rgba(13,15,22,0.92); border: 1px solid rgba(255,255,255,0.12); padding: 6px 14px; border-radius: 999px; display: flex; align-items: center; gap: 12px; font-size: 12px; z-index: 80; }

/* Prestige Modern Comic Page Styles */
.comic-page {
  position: relative; width: 794px; height: 1123px;
  background: #faf8f4;
  background-image:
    radial-gradient(rgba(15, 23, 42, 0.025) 1px, transparent 0),
    linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(244,239,230,0.4) 100%);
  background-size: 16px 16px, 100% 100%;
  padding: 18px; border-radius: 4px;
  box-shadow: 0 32px 80px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.06);
  overflow: hidden; flex-shrink: 0;
}
.ve-canvas-wrap.guides .comic-page::after { content: ""; position: absolute; inset: 28px; border: 1px dashed rgba(99,102,241,0.6); pointer-events: none; z-index: 90; }
.cover-page { padding: 0; background: #07080d; }
.cover-art, .comic-canvas { width: 100%; height: 100%; position: relative; }
.cover-art::before {
  content: ""; position: absolute; inset: 0; z-index: 6; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(7, 8, 13, 0.72) 0%, rgba(7, 8, 13, 0.14) 28%, rgba(7, 8, 13, 0.04) 55%, rgba(7, 8, 13, 0.78) 100%),
    radial-gradient(ellipse at center, transparent 52%, rgba(7, 8, 13, 0.55) 100%);
}
.panel-slot { position: relative; overflow: visible; background: #18181b; }
.panel-slot:has(.popout-el) { z-index: 60 !important; overflow: visible !important; }
.ve-canvas-wrap.guided-on .panel-slot { opacity: 0.24; filter: saturate(0.45) brightness(0.75); transition: opacity 0.25s ease, filter 0.25s ease; }
.ve-canvas-wrap.guided-on .panel-slot.guided-focus { opacity: 1; filter: none; z-index: 75; outline: 2.5px solid #fbbf24; outline-offset: 2px; box-shadow: 0 24px 60px rgba(0,0,0,0.85); }
.panel-media-wrap { width: 100%; height: 100%; overflow: hidden; position: relative; z-index: 1; }
.ve-canvas-wrap.edit-on .panel-media-wrap { cursor: grab; }
.ve-canvas-wrap.edit-on .panel-media-wrap:active { cursor: grabbing; }
.panel-media-wrap.pan-active { cursor: move; outline: 2px solid #22c55e; }
.panel-img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 18%; display: block; user-select: none; }
.cover-art .panel-img { object-position: 50% 25%; }
.panel-placeholder { width: 100%; height: 100%; background: #1e222b; color: #9ca3af; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: monospace; font-size: 12px; }

.panel-add-bar { display: none; position: absolute; top: 8px; left: 8px; z-index: 45; background: rgba(12,14,20,0.9); border: 1px solid rgba(255,255,255,0.15); border-radius: 7px; padding: 3px; gap: 3px; }
.ve-canvas-wrap.edit-on .panel-slot:hover .panel-add-bar { display: flex; }
.mini-btn { background: transparent; color: #e2e8f0; border: none; border-radius: 4px; padding: 3px 6px; font-size: 10.5px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; font-family: inherit; }
.mini-btn:hover, .mini-btn.active { background: rgba(99,102,241,0.35); color: #fff; }

.layout-bleed-merge { position: relative; width: 100%; height: 100%; background: #0e1015; border: 2px solid #18181b; border-radius: 6px; overflow: hidden; box-shadow: 0 10px 26px rgba(10,12,18,0.18); }
.layout-bleed-merge .panel-slot { background: transparent; }
.bleed-top { position: absolute; top: 0; left: 0; right: 0; height: 53%; z-index: 2; }
.bleed-top .panel-media-wrap {
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 82%, transparent 100%);
  mask-image: linear-gradient(to bottom, #000 0%, #000 82%, transparent 100%);
}
.bleed-bottom { position: absolute; bottom: 0; left: 0; right: 0; height: 53%; z-index: 1; }
.bleed-bottom .panel-img { object-position: 50% 24%; }
.layout-cinematic-inset { position: relative; width: 100%; height: 100%; display: grid; grid-template-rows: 67.5% 31%; gap: 1.5%; }
.inset-bg, .inset-bottom { border: 2px solid #18181b; border-radius: 6px; box-shadow: 0 8px 20px rgba(10,12,18,0.16); }
.inset-overlay { position: absolute; top: 41%; left: 24px; width: 242px; height: 242px; border: 2.5px solid #d97706; border-radius: 10px; outline: 5px solid #faf8f4; box-shadow: 0 18px 40px rgba(0,0,0,0.62); z-index: 15; transform: rotate(-1.6deg); }
.layout-diagonal-action { position: relative; width: 100%; height: 100%; background: #faf8f4; border-radius: 6px; overflow: hidden; }
.layout-diagonal-action .panel-slot { background: transparent; }
.diag-1 { position: absolute; top: 0; left: 0; right: 0; height: 37%; }
.diag-1 .panel-media-wrap { clip-path: polygon(0 0, 100% 0, 100% 85%, 0 98%); z-index: 3; }
.diag-2 { position: absolute; top: 31%; left: 0; right: 0; height: 38.5%; }
.diag-2 .panel-media-wrap { clip-path: polygon(0 13%, 100% 0, 100% 98%, 0 85%); z-index: 2; }
.diag-3 { position: absolute; bottom: 0; left: 0; right: 0; height: 36.5%; }
.diag-3 .panel-media-wrap { clip-path: polygon(0 0, 100% 13%, 100% 100%, 0 100%); z-index: 1; }
.diag-2 .pos-top-left, .diag-2 .pos-top-right, .diag-3 .pos-top-left, .diag-3 .pos-top-right { top: 28px; }
.layout-asymmetric-story { width: 100%; height: 100%; display: grid; grid-template-columns: 44.5% 54%; grid-template-rows: 49.25% 49.25%; gap: 1.5%; }
.asym-tall, .asym-top, .asym-bottom { border: 2px solid #18181b; border-radius: 6px; box-shadow: 0 8px 18px rgba(10,12,18,0.14); }
.asym-tall { grid-row: 1 / 3; }
.layout-grid-quad { width: 100%; height: 100%; display: grid; grid-template-columns: 49.25% 49.25%; grid-template-rows: 49.25% 49.25%; gap: 1.5%; }
.quad-cell { border: 2px solid #18181b; border-radius: 6px; box-shadow: 0 8px 18px rgba(10,12,18,0.14); }
.layout-manga-five { width: 100%; height: 100%; display: grid; grid-template-columns: 49.25% 49.25%; grid-template-rows: 30.5% 34% 32.5%; gap: 1.5%; }
.manga-banner { grid-column: 1 / 3; border: 2px solid #18181b; border-radius: 6px; box-shadow: 0 8px 18px rgba(10,12,18,0.14); }
.manga-cell { border: 2px solid #18181b; border-radius: 6px; box-shadow: 0 8px 18px rgba(10,12,18,0.14); }

.cover-corner-box { position: absolute; top: 22px; right: 22px; z-index: 25; width: 84px; background: rgba(10,12,18,0.86); border: 1px solid rgba(217,179,82,0.55); border-radius: 10px; box-shadow: 0 10px 28px rgba(0,0,0,0.65); backdrop-filter: blur(12px); text-align: center; color: #f8fafc; padding: 7px 6px; }
.cover-corner-box .pub { font-size: 9.5px; font-weight: 700; color: #cbd5e1; border-bottom: 1px solid rgba(217,179,82,0.28); padding-bottom: 4px; }
.cover-corner-box .issue { font-size: 14px; font-weight: 900; color: #fbbf24; padding: 5px 0; }
.cover-corner-box .price { font-size: 9.5px; font-weight: 600; color: #94a3b8; border-top: 1px solid rgba(217,179,82,0.28); padding-top: 4px; }
.cover-masthead { position: absolute; top: 28px; left: 50%; transform: translateX(-50%); text-align: center; z-index: 20; width: 76%; }
.issue-badge { display: inline-block; background: linear-gradient(135deg, rgba(185,28,28,0.92), rgba(127,29,29,0.95)); color: #fef3c7; border: 1px solid rgba(251,191,36,0.65); border-radius: 999px; padding: 4px 18px; font-weight: 800; font-size: 12.5px; box-shadow: 0 6px 20px rgba(0,0,0,0.55); margin-bottom: 6px; }
.series-title { font-family: 'Lalezar', cursive; font-size: 98px; line-height: 0.94; background: linear-gradient(180deg, #fff8dc 0%, #f5c542 48%, #c98612 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; filter: drop-shadow(0 5px 0 rgba(18,10,4,0.95)) drop-shadow(0 14px 28px rgba(0,0,0,0.85)); }
.volume-subtitle { display: inline-block; margin-top: 8px; background: rgba(10,12,18,0.84); color: #f8e7b5; border: 1px solid rgba(217,179,82,0.55); border-radius: 999px; padding: 7px 24px; font-weight: 700; font-size: 16.5px; backdrop-filter: blur(12px); }
.cover-poem-ribbon { position: absolute; bottom: 28px; left: 50%; transform: translateX(-50%); background: rgba(10,12,18,0.88); border: 1px solid rgba(217,179,82,0.58); border-radius: 999px; color: #fde68a; padding: 10px 28px; font-family: 'Amiri', serif; font-size: 20px; white-space: nowrap; backdrop-filter: blur(14px); box-shadow: 0 12px 32px rgba(0,0,0,0.78); z-index: 20; }

.draggable { user-select: none; z-index: 40; }
.ve-canvas-wrap.edit-on .draggable { cursor: grab; }
.ve-canvas-wrap.edit-on .draggable.selected { outline: 2px solid #6366f1; outline-offset: 3px; }
.editable[contenteditable="true"] { outline: 2px solid #6366f1 !important; cursor: text !important; user-select: text !important; }

.narration-box { position: absolute; top: 14px; right: 14px; max-width: 315px; background: linear-gradient(180deg, rgba(255,253,248,0.97), rgba(246,239,224,0.97)); border: 1.5px solid #18181b; border-right: 4px solid #d97706; border-radius: 6px; box-shadow: 0 8px 22px rgba(0,0,0,0.34); padding: 9px 14px; font-size: 12.6px; line-height: 1.72; font-weight: 700; color: #18181b; }
.bubble { position: absolute; max-width: 245px; min-width: 96px; padding: 9px 14px; text-align: center; font-size: 11.8px; line-height: 1.56; font-weight: 700; color: #111; transform-origin: center center; }
.bubble .editable { position: relative; z-index: 4; }
.bubble-tail-svg { position: absolute; top: 0; left: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 1; filter: drop-shadow(0 6px 16px rgba(15,23,42,0.24)); }
.bubble-shout { color: #991b1b; font-weight: 900; }
.bubble-shout .bubble-tail-svg { filter: drop-shadow(0 5px 14px rgba(185,28,28,0.32)); }
.bubble-thought { color: #334155; font-style: italic; }
.bubble-whisper { color: #475569; font-size: 11.4px; font-weight: 600; }
.bubble-royal { color: #78350f; font-weight: 800; }
.bubble-royal .bubble-tail-svg { filter: drop-shadow(0 6px 16px rgba(180,83,9,0.28)); }
.bubble-magic { color: #4c1d95; font-weight: 800; }
.bubble-magic .bubble-tail-svg { filter: drop-shadow(0 6px 18px rgba(124,58,237,0.3)); }
.bubble-villain { color: #fecdd3; font-weight: 800; }
.bubble-villain .bubble-tail-svg { filter: drop-shadow(0 8px 20px rgba(15,23,42,0.65)); }
.bubble-fear { color: #1e293b; font-weight: 700; }
.bubble-telepathy { color: #0c4a6e; font-style: italic; font-weight: 700; }
.bubble-narration { color: #27272a; font-weight: 700; }
.tail-handle { display: none; position: absolute; width: 13px; height: 13px; border-radius: 50%; border: 2px solid #fff; z-index: 70; transform: translate(-50%, -50%); cursor: crosshair; box-shadow: 0 2px 6px rgba(0,0,0,0.7); }
.tail-handle-base { background: #6366f1; }
.tail-handle-tip { background: #f59e0b; }
.ve-canvas-wrap.edit-on .bubble:hover .tail-handle, .ve-canvas-wrap.edit-on .bubble.selected .tail-handle { display: block; }
.pos-top-right { top: 14px; right: 16px; }
.pos-top-left { top: 14px; left: 16px; }
.pos-bottom-right { bottom: 24px; right: 16px; }
.pos-bottom-left { bottom: 24px; left: 16px; }
.narration-box ~ .bubble.pos-top-right { top: 92px; }

.sfx-text { position: absolute; bottom: 28px; left: 26px; font-family: 'Lalezar', cursive; font-size: 48px; line-height: 1; background: linear-gradient(180deg, #fff3b0 0%, #f97316 52%, #dc2626 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; -webkit-text-stroke: 1.8px #0e1015; filter: drop-shadow(3px 3px 0 #0e1015) drop-shadow(0 8px 14px rgba(0,0,0,0.48)); transform: skewX(-8deg) rotate(-7deg); }
.poem-scroll { position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); background: rgba(11,13,20,0.9); border: 1px solid rgba(217,179,82,0.58); border-radius: 999px; box-shadow: 0 8px 24px rgba(0,0,0,0.55); backdrop-filter: blur(10px); padding: 6px 22px; color: #fde68a; font-family: 'Amiri', serif; font-size: 17.5px; white-space: nowrap; z-index: 40; }
.page-badge { position: absolute; bottom: 11px; z-index: 40; background: rgba(11,13,20,0.9); color: #fde68a; border: 1px solid rgba(217,179,82,0.55); border-radius: 999px; min-width: 32px; height: 26px; padding: 0 10px; display: inline-flex; align-items: center; justify-content: center; font-family: 'Amiri', 'Vazirmatn', serif; font-size: 13.5px; font-weight: 700; box-shadow: 0 4px 14px rgba(0,0,0,0.5); }
.page-badge.page-even { right: 16px; left: auto; }
.page-badge.page-odd { left: 16px; right: auto; }
</style>
