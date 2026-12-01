<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Contrast,
  Copy,
  Crop,
  Eye,
  FlipHorizontal,
  FlipVertical,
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
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from "lucide-vue-next";
import { api } from "../api";
import type { StatusResponse } from "../types";
import { buildEan13BarcodeSvg } from "../../../src/domain/comic/barcode";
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
  textAlign?: "right" | "center" | "left" | "justify";
  fontWeight?: string;
  fontStyle?: string;
  lineHeight?: number;
  borderWidth?: string;
  opacity?: string;
  color?: string;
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
  rot?: number;
  flipX?: boolean;
  flipY?: boolean;
  brightness?: number;
  contrast?: number;
  filterIdx?: number;
  fitMode?: "cover" | "contain";
  frame?: string;
  overlay?: string;
  customSrc?: string;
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
const autoSaveEnabled = ref(true);
const lastSavedFiles = ref<string[]>([]);
const bleedPdf = ref(false);
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;

const mode = ref<"editor" | "reader">("editor");
const viewMode = ref<"single" | "spread" | "scroll">("single");
const activePageIdx = ref(0);
const zoom = ref(0.85);
const showGuides = ref(false);
const selectedId = ref<string | null>(null);
const selectedKind = ref<
  "bubble" | "narration" | "sfx" | "poem" | "badge" | "cover" | "special" | null
>(null);
const selectedPanelId = ref<string | null>(null);
const selectedPanelKey = ref<string | null>(null);
const selectedPanelFileName = ref<string | null>(null);
const panelCacheBust = reactive<Record<string, number>>({});
const dropOverPanelKey = ref<string | null>(null);
const editingId = ref<string | null>(null);
const panPanelId = ref<string | null>(null);
const copiedStyle = ref<Partial<ElementStyle> | null>(null);
const guidedView = ref(false);
const guidedSlotIdx = ref(0);
const guidedAudioEnabled = ref(false);
let activeAudioClip: HTMLAudioElement | null = null;

const showFindReplace = ref(false);
const findQuery = ref("");
const replaceQuery = ref("");
const showPreflight = ref(false);
const preflightWarnings = ref<{ entryIdx: number; label: string; id?: string; panelKey?: string }[]>(
  [],
);

const PANEL_FILTERS = [
  { name: "طبیعی", css: "none" },
  { name: "کنتراست بالا", css: "contrast(1.22) saturate(1.15)" },
  { name: "سینمایی گرم", css: "sepia(0.18) saturate(1.28) contrast(1.1)" },
  { name: "سینمایی سرد", css: "saturate(0.85) hue-rotate(-8deg) contrast(1.14)" },
  { name: "قدیمی و طلایی", css: "sepia(0.45) contrast(1.12) brightness(1.03)" },
  { name: "سیاه و سفید نوآر", css: "grayscale(1) contrast(1.28)" },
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

interface BookEntry {
  key: string;
  kind: "cover" | "colophon" | "foreword" | "guide" | "story" | "glossary" | "back-cover";
  navLabel: string;
  pillLabel: string;
  page?: any;
  glossaryStart?: number;
  glossaryCount?: number;
  glossaryPage?: number;
  glossaryTotalPages?: number;
}

const bookEntries = computed<BookEntry[]>(() => {
  const list: BookEntry[] = [];
  const cfg = props.statusData.config;
  const plan = props.statusData.plan;
  const hasForeword = Boolean(cfg.foreword && cfg.foreword.paragraphs?.length);
  let storyCounter = 0;

  pages.value.forEach((p: any, idx: number) => {
    const isBack = p.sourceFile === "99-back-cover.md";
    const isFront = !isBack && p.layoutType === "splash_cover";
    if (!isFront && !isBack) storyCounter++;

    if (isBack && plan?.glossary?.length) {
      const chunkSize = 8;
      const totalGlossPages = Math.ceil(plan.glossary.length / chunkSize);
      for (let gp = 0; gp < totalGlossPages; gp++) {
        const start = gp * chunkSize;
        const count = Math.min(chunkSize, plan.glossary.length - start);
        const suffix = totalGlossPages > 1 ? ` (${(gp + 1).toLocaleString("fa-IR")})` : "";
        list.push({
          key: `special_glossary_${gp}`,
          kind: "glossary",
          navLabel: `واژه‌نامه و اسطوره‌ها${suffix}`,
          pillLabel: `واژه‌نامه${suffix}`,
          glossaryStart: start,
          glossaryCount: count,
          glossaryPage: gp,
          glossaryTotalPages: totalGlossPages,
        });
      }
    }

    list.push({
      key: `page_${p.pageNumber}`,
      kind: isBack ? "back-cover" : isFront ? "cover" : "story",
      navLabel: isBack
        ? "انتها"
        : isFront
          ? "جلد"
          : `صفحه ${storyCounter.toLocaleString("fa-IR")}`,
      pillLabel: isBack ? "انتها" : isFront ? "جلد" : storyCounter.toLocaleString("fa-IR"),
      page: p,
    });

    if (idx === 0 && (cfg.colophon || cfg.author)) {
      list.push({
        key: "special_colophon",
        kind: "colophon",
        navLabel: "شناسنامه کتاب",
        pillLabel: "شناسنامه",
      });
    }
    if (idx === 0 && hasForeword) {
      list.push({
        key: "special_foreword",
        kind: "foreword",
        navLabel: cfg.foreword?.title || "سرآغاز",
        pillLabel: cfg.foreword?.title || "سرآغاز",
      });
      list.push({
        key: "special_guide",
        kind: "guide",
        navLabel: "راهنمای حباب‌ها",
        pillLabel: "راهنما",
      });
    }
  });

  return list;
});

const visibleEntries = computed(() => {
  if (viewMode.value === "scroll") return bookEntries.value;
  if (viewMode.value === "spread") {
    const start = Math.floor(activePageIdx.value / 2) * 2;
    return bookEntries.value.slice(start, start + 2);
  }
  const e = bookEntries.value[activePageIdx.value];
  return e ? [e] : [];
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

function scheduleAutoSave() {
  if (!autoSaveEnabled.value) return;
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    saveToVolume({ silent: true });
  }, 750);
}

function pushUndo(customSnap?: string) {
  undoStack.value.push(customSnap || snapshot());
  if (undoStack.value.length > 50) undoStack.value.shift();
  redoStack.value = [];
  dirty.value = true;
  scheduleAutoSave();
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
  scheduleAutoSave();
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

async function saveToVolume(opts: { silent?: boolean } = {}) {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
  }
  saving.value = true;
  try {
    const res = await api.saveEditorState({
      storageKey: storageKey.value,
      syncCanonical: true,
      state: {
        elements: editorState.elements,
        added: editorState.added,
        images: editorState.images,
        pageStartNumber: editorState.pageStartNumber,
      },
      pageLayouts: { ...pageLayouts },
    });
    dirty.value = false;
    lastSavedFiles.value = res.syncedFiles || ["comic-layout.json"];
    if (!opts.silent) {
      emit(
        "notify",
        `در فایل‌های JSON جلد ذخیره شد (${lastSavedFiles.value.join("، ")}) ✓`,
      );
      emit("saved");
    }
  } catch (err: any) {
    emit("notify", `خطا در ذخیره: ${err.message}`);
  } finally {
    saving.value = false;
  }
}

async function syncTextsToMasterPlan() {
  await saveToVolume({ silent: false });
}

async function exportPdfNow() {
  if (dirty.value) await saveToVolume({ silent: true });
  saving.value = true;
  try {
    const res = await api.exportPdf({ key: "us_comic", bleedMarks: bleedPdf.value });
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
  if (!recordUndo) {
    dirty.value = true;
    scheduleAutoSave();
  }
}

function getSelectedDefaultText(id: string): string {
  const cached = getElStyle(id).html;
  if (cached !== undefined) return cached;

  const cfg = props.statusData.config;
  const plan = props.statusData.plan;

  if (id === "cover_masthead") return `${cfg.seriesTitle} — ${plan?.volumeTitle || ""}`;
  if (id === "cover_corner") return `${cfg.publisherBadge} / ${cfg.issueBadge} / ${cfg.priceTag}`;
  if (id === "fw_kicker") return `${cfg.seriesTitle} • ${cfg.issueBadge}`;
  if (id === "fw_title") return cfg.foreword?.title || "سرآغاز";
  if (id === "fw_subtitle") return cfg.foreword?.subtitle || "";
  if (id === "fw_quote") return cfg.foreword?.quote || "";
  if (id === "fw_author_name") return cfg.foreword?.authorName || "";
  if (id.startsWith("fw_p_")) {
    const idx = Number(id.slice(5));
    return cfg.foreword?.paragraphs?.[idx] || "";
  }
  if (id === "col_title") return `${cfg.seriesTitle} — ${plan?.volumeTitle || ""}`;
  if (id === "col_issue") return cfg.issueBadge;
  if (id === "col_author") return cfg.author || cfg.foreword?.authorName || "سجاد ثروت‌جو";
  if (id === "col_illus") return cfg.colophon?.illustrator || "استودیو کمیک شاهنامه";
  if (id === "col_pub") return cfg.publisherBadge;
  if (id === "col_edition") return cfg.colophon?.edition || "";
  if (id === "col_run") return cfg.colophon?.printRun || "";
  if (id === "col_fipa") return cfg.colophon?.fipa || "";
  if (id === "col_isbn") return cfg.colophon?.isbn || "";
  if (id === "col_notice") return cfg.colophon?.copyrightNotice || "";
  if (id.startsWith("gloss_term_")) {
    return plan?.glossary?.[Number(id.slice(11))]?.term || "";
  }
  if (id.startsWith("gloss_cat_")) {
    return plan?.glossary?.[Number(id.slice(10))]?.category || "";
  }
  if (id.startsWith("gloss_exp_")) {
    return plan?.glossary?.[Number(id.slice(10))]?.explanation || "";
  }

  for (const pg of pages.value) {
    if (id === `p${pg.pageNumber}_poem`) {
      return `${pg.shahnamehPoem.hemistich1} ❖ ${pg.shahnamehPoem.hemistich2}`;
    }
    for (const pan of pg.panels || []) {
      if (id === `p${pg.pageNumber}_n${pan.panelIndex}`) return pan.narrationBox || "";
      if (id === `p${pg.pageNumber}_sfx${pan.panelIndex}`) return pan.sfx || "";
      for (let i = 0; i < (pan.speechBubbles || []).length; i++) {
        if (id === `p${pg.pageNumber}_b${pan.panelIndex}_${i}`) return pan.speechBubbles[i].text;
      }
      const addedList = editorState.added[`p${pg.pageNumber}_${pan.panelIndex}`] || [];
      const foundAdded = addedList.find((x) => x.id === id);
      if (foundAdded) return foundAdded.text;
    }
  }
  return "";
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

function selectPanel(panelKey: string | null, fileName?: string | null) {
  selectedPanelKey.value = panelKey;
  selectedPanelFileName.value = fileName || null;
  if (panelKey) {
    selectedId.value = null;
    selectedKind.value = null;
    selectedPanelId.value = null;
  }
}

function selectElement(
  id: string,
  kind: "bubble" | "narration" | "sfx" | "poem" | "badge" | "cover" | "special",
  panelId?: string,
) {
  if (mode.value !== "editor") return;
  selectedPanelKey.value = null;
  selectedPanelFileName.value = null;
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
    color: st.color || theme?.color || undefined,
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
    color: st.color,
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
    color: c.color,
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
  const res: { entryIdx: number; panelKey: string; pageNumber: number; panelIndex: number }[] = [];
  bookEntries.value.forEach((entry, entryIdx) => {
    if (!entry.page?.panels) return;
    entry.page.panels.forEach((pan: any) => {
      res.push({
        entryIdx,
        panelKey: `p${entry.page.pageNumber}_${pan.panelIndex}`,
        pageNumber: entry.page.pageNumber,
        panelIndex: pan.panelIndex,
      });
    });
  });
  return res;
});

function stopGuidedSpeech() {
  if (activeAudioClip) {
    activeAudioClip.pause();
    activeAudioClip = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function speakCurrentGuidedPanel() {
  stopGuidedSpeech();
  if (!guidedAudioEnabled.value) return;
  const item = guidedPanelsList.value[guidedSlotIdx.value];
  if (!item) return;

  const pg = pages.value.find((p: any) => p.pageNumber === item.pageNumber);
  const pan = pg?.panels?.find((x: any) => x.panelIndex === item.panelIndex);
  if (!pg || !pan) return;

  const speakTts = () => {
    if (!guidedAudioEnabled.value || !("speechSynthesis" in window)) return;
    const texts: string[] = [];
    const nar = getElStyle(`p${pg.pageNumber}_n${pan.panelIndex}`).html ?? pan.narrationBox;
    if (nar?.trim()) texts.push(nar.trim());
    (pan.speechBubbles || []).forEach((b: any, i: number) => {
      const txt = getElStyle(`p${pg.pageNumber}_b${pan.panelIndex}_${i}`).html ?? b.text;
      if (txt?.trim()) texts.push(txt.trim());
    });
    if (!texts.length && pg.shahnamehPoem) {
      texts.push(`${pg.shahnamehPoem.hemistich1} . ${pg.shahnamehPoem.hemistich2}`);
    }
    if (!texts.length) return;
    const utt = new SpeechSynthesisUtterance(texts.join(" . "));
    utt.lang = "fa-IR";
    const voices = window.speechSynthesis.getVoices() || [];
    const faVoice = voices.find((v) => (v.lang || "").toLowerCase().startsWith("fa"));
    if (faVoice) utt.voice = faVoice;
    utt.rate = 0.96;
    window.speechSynthesis.speak(utt);
  };

  const audio = new Audio(`/media/output/audio/${item.panelKey}.mp3`);
  activeAudioClip = audio;
  audio.onerror = speakTts;
  audio.play().catch(speakTts);
}

function toggleGuidedAudio() {
  guidedAudioEnabled.value = !guidedAudioEnabled.value;
  if (guidedAudioEnabled.value) {
    speakCurrentGuidedPanel();
    emit("notify", "پخش صوتی / راوی هوشمند فعال شد");
  } else {
    stopGuidedSpeech();
    emit("notify", "پخش صوتی متوقف شد");
  }
}

function toggleGuidedView() {
  guidedView.value = !guidedView.value;
  if (guidedView.value) {
    mode.value = "reader";
    selectedId.value = null;
    selectedPanelKey.value = null;
    const idx = guidedPanelsList.value.findIndex((item) => item.entryIdx === activePageIdx.value);
    guidedSlotIdx.value = idx >= 0 ? idx : 0;
    if (guidedAudioEnabled.value) speakCurrentGuidedPanel();
  } else {
    stopGuidedSpeech();
  }
}

function stepGuidedPanel(delta: number) {
  const list = guidedPanelsList.value;
  if (!list.length) return;
  guidedSlotIdx.value = Math.max(0, Math.min(list.length - 1, guidedSlotIdx.value + delta));
  activePageIdx.value = list[guidedSlotIdx.value].entryIdx;
  if (guidedAudioEnabled.value) speakCurrentGuidedPanel();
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

function updatePanelTransform(panelId: string, patch: Partial<ImageTransform>, recordUndo = true) {
  if (recordUndo) pushUndo();
  editorState.images[panelId] = { ...(editorState.images[panelId] || {}), ...patch };
  if (!recordUndo) {
    dirty.value = true;
    scheduleAutoSave();
  }
}

function adjustPanelZoom(panelId: string, delta: number) {
  const cur = editorState.images[panelId]?.scale || 1;
  const next = Math.max(0.4, Math.min(3.0, +(cur + delta).toFixed(2)));
  updatePanelTransform(panelId, { scale: next });
}

function nudgeSelectedPanelImage(panelId: string, dx: number, dy: number) {
  const cur = editorState.images[panelId] || {};
  updatePanelTransform(panelId, { px: (cur.px || 0) + dx, py: (cur.py || 0) + dy });
}

function togglePanelFit(panelId: string) {
  const cur = editorState.images[panelId] || {};
  updatePanelTransform(panelId, { fitMode: cur.fitMode === "contain" ? "cover" : "contain" });
}

function cyclePanelFilter(panelId: string) {
  const cur = editorState.images[panelId]?.filterIdx || 0;
  const next = (cur + 1) % PANEL_FILTERS.length;
  updatePanelTransform(panelId, { filterIdx: next });
  emit("notify", `فیلتر پنل: ${PANEL_FILTERS[next].name}`);
}

function resetPanelImage(panelId: string) {
  pushUndo();
  delete editorState.images[panelId];
}

function getPanelFrameOverlayClasses(panelId: string): string[] {
  const cfg = editorState.images[panelId] || {};
  const cls: string[] = [];
  if (cfg.frame && cfg.frame !== "default") cls.push(`frame-${cfg.frame.replace(/_/g, "-")}`);
  if (cfg.overlay && cfg.overlay !== "none") cls.push(`overlay-${cfg.overlay.replace(/_/g, "-")}`);
  return cls;
}

function getPanelImageSrc(fileName: string, panelKey: string): string {
  const custom = editorState.images[panelKey]?.customSrc;
  if (custom) return custom;
  const v = panelCacheBust[fileName];
  return v ? `/media/panels/${fileName}?t=${v}` : `/media/panels/${fileName}`;
}

async function uploadPanelArtFile(fileName: string, file: File) {
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => reject(new Error("خطا در خواندن فایل"));
      r.readAsDataURL(file);
    });
    await api.uploadPanel(fileName, dataUrl);
    panelCacheBust[fileName] = Date.now();
    emit("notify", `تصویر پنل ${fileName} جایگزین و در سرور ذخیره شد ✓`);
    emit("saved");
  } catch (err: any) {
    emit("notify", `خطا در آپلود تصویر: ${err.message}`);
  }
}

function onPanelFileInputChange(fileName: string, ev: Event) {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  input.value = "";
  uploadPanelArtFile(fileName, file);
}

function onPanelDrop(panelKey: string, fileName: string, e: DragEvent) {
  dropOverPanelKey.value = null;
  if (mode.value !== "editor") return;
  const file = e.dataTransfer?.files?.[0];
  if (!file || !file.type.startsWith("image/")) return;
  e.preventDefault();
  uploadPanelArtFile(fileName, file);
}

function startPanPanel(panelId: string, fileName: string, e: PointerEvent) {
  if (mode.value !== "editor" || e.button !== 0) return;
  e.stopPropagation();
  selectPanel(panelId, fileName);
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
  updatePanelTransform(panelId, { scale: next }, false);
}

function getPanelImgStyle(panelId: string) {
  const cfg = editorState.images[panelId] || {};
  const fitMode: "cover" | "contain" = cfg.fitMode === "contain" ? "contain" : "cover";
  const ox = cfg.ox !== undefined ? cfg.ox : 50;
  const oy = cfg.oy !== undefined ? cfg.oy : fitMode === "contain" ? 50 : 18;
  const scale = cfg.scale || 1;
  const sx = cfg.flipX ? -scale : scale;
  const sy = cfg.flipY ? -scale : scale;
  const filterParts: string[] = [];
  const fCss = PANEL_FILTERS[cfg.filterIdx || 0]?.css;
  if (fCss && fCss !== "none") filterParts.push(fCss);
  if (cfg.brightness && cfg.brightness !== 1) filterParts.push(`brightness(${cfg.brightness})`);
  if (cfg.contrast && cfg.contrast !== 1) filterParts.push(`contrast(${cfg.contrast})`);
  return {
    objectFit: fitMode,
    objectPosition: `${ox}% ${oy}%`,
    transform: `translate(${cfg.px || 0}px, ${cfg.py || 0}px) rotate(${cfg.rot || 0}deg) scale(${sx}, ${sy})`,
    filter: filterParts.length ? filterParts.join(" ") : "none",
  };
}

function getPageLayout(page: any): string {
  return pageLayouts[page.pageNumber] || page.layoutType;
}

function setPageLayout(pageNumber: number, nextLayout: string) {
  pushUndo();
  pageLayouts[pageNumber] = nextLayout;
  emit("notify", "چیدمان صفحه تغییر و ذخیره می‌شود ✓");
}

function runFindReplaceAll() {
  const q = findQuery.value;
  if (!q) return;
  pushUndo();
  let replaced = 0;

  const replaceInId = (id: string, fallback: string) => {
    const current = getElStyle(id).html ?? fallback;
    if (!current.includes(q)) return;
    editorState.elements[id] = {
      ...(editorState.elements[id] || {}),
      html: current.split(q).join(replaceQuery.value),
    };
    replaced++;
  };

  for (const pg of pages.value) {
    replaceInId(
      `p${pg.pageNumber}_poem`,
      `${pg.shahnamehPoem.hemistich1} ❖ ${pg.shahnamehPoem.hemistich2}`,
    );
    for (const pan of pg.panels || []) {
      if (pan.narrationBox) replaceInId(`p${pg.pageNumber}_n${pan.panelIndex}`, pan.narrationBox);
      if (pan.sfx) replaceInId(`p${pg.pageNumber}_sfx${pan.panelIndex}`, pan.sfx);
      (pan.speechBubbles || []).forEach((b: any, i: number) =>
        replaceInId(`p${pg.pageNumber}_b${pan.panelIndex}_${i}`, b.text),
      );
      (editorState.added[`p${pg.pageNumber}_${pan.panelIndex}`] || []).forEach((item) =>
        replaceInId(item.id, item.text),
      );
    }
  }
  const fw = props.statusData.config.foreword;
  if (fw) {
    replaceInId("fw_title", fw.title);
    if (fw.subtitle) replaceInId("fw_subtitle", fw.subtitle);
    if (fw.quote) replaceInId("fw_quote", fw.quote);
    fw.paragraphs.forEach((p, idx) => replaceInId(`fw_p_${idx}`, p));
  }
  (props.statusData.plan?.glossary || []).forEach((g, idx) => {
    replaceInId(`gloss_term_${idx}`, g.term);
    replaceInId(`gloss_cat_${idx}`, g.category);
    replaceInId(`gloss_exp_${idx}`, g.explanation);
  });

  showFindReplace.value = false;
  emit(
    "notify",
    replaced > 0 ? `${replaced.toLocaleString("fa-IR")} متن جایگزین و در JSON ثبت شد ✓` : "عبارتی یافت نشد",
  );
  if (replaced > 0) saveToVolume({ silent: true });
}

function runPrintPreflight() {
  const issues: { entryIdx: number; label: string; id?: string; panelKey?: string }[] = [];
  bookEntries.value.forEach((entry, entryIdx) => {
    if (!entry.page) return;
    const pg = entry.page;
    for (const pan of pg.panels || []) {
      const pKey = `p${pg.pageNumber}_${pan.panelIndex}`;
      if (!props.statusData.status.generatedPanels.includes(pan.fileName)) {
        issues.push({
          entryIdx,
          label: `${entry.navLabel} (${pan.fileName}): تصویر پنل هنوز تولید نشده است`,
          panelKey: pKey,
        });
      }
      (pan.speechBubbles || []).forEach((b: any, i: number) => {
        const id = `p${pg.pageNumber}_b${pan.panelIndex}_${i}`;
        const st = getElStyle(id);
        if (st.hidden) return;
        const txt = (st.html ?? b.text ?? "").trim();
        if (!txt) {
          issues.push({ entryIdx, label: `${entry.navLabel}: حباب دیالوگ خالی است`, id });
        }
      });
    }
  });
  document.querySelectorAll<HTMLImageElement>(".comic-page .panel-slot .panel-img").forEach((img) => {
    if (!img.complete || !img.naturalWidth || !img.naturalHeight) return;
    const slot = img.closest(".panel-slot") as HTMLElement | null;
    const rect = (slot || img).getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const effDpi = Math.round(
      Math.min(img.naturalWidth / (rect.width / 96), img.naturalHeight / (rect.height / 96)),
    );
    if (effDpi < 180) {
      issues.push({
        entryIdx: activePageIdx.value,
        label: `تصویر ${img.alt || "پنل"}: رزولوشن چاپی پایین (${effDpi} DPI)`,
      });
    }
  });
  preflightWarnings.value = issues;
  showPreflight.value = true;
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
  } else if (e.ctrlKey && e.key.toLowerCase() === "h") {
    e.preventDefault();
    showFindReplace.value = true;
  } else if (e.key === "Escape") {
    showFindReplace.value = false;
    showPreflight.value = false;
    if (guidedView.value) {
      stopGuidedSpeech();
      guidedView.value = false;
      return;
    }
    selectedId.value = null;
    selectedPanelKey.value = null;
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
  } else if (mode.value === "editor" && selectedPanelKey.value) {
    const step = e.shiftKey ? 16 : 4;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      nudgeSelectedPanelImage(selectedPanelKey.value, step, 0);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      nudgeSelectedPanelImage(selectedPanelKey.value, -step, 0);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      nudgeSelectedPanelImage(selectedPanelKey.value, 0, step);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nudgeSelectedPanelImage(selectedPanelKey.value, 0, -step);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      adjustPanelZoom(selectedPanelKey.value, 0.1);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      adjustPanelZoom(selectedPanelKey.value, -0.1);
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
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  stopGuidedSpeech();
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
          <button class="ve-seg-btn" :class="{ active: mode === 'reader' }" @click="mode = 'reader'; selectedId = null; selectedPanelKey = null">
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
          <option v-for="(entry, idx) in bookEntries" :key="entry.key" :value="idx">
            {{ entry.navLabel }}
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
        <button class="ve-btn" title="جستجو و جایگزینی در کل کتاب (Ctrl+H)" @click="showFindReplace = true">
          <Search :size="14" /> جستجو
        </button>
        <button class="ve-btn" title="بررسی پیش از چاپ و DPI" @click="runPrintPreflight">
          <ShieldCheck :size="14" /> بررسی چاپ
        </button>
        <label class="ve-check" title="خروجی چاپخانه با ۳ میلی‌متر Bleed و علامت برش">
          <input type="checkbox" v-model="bleedPdf" /> Bleed 3mm
        </label>
        <button class="ve-btn" :disabled="saving" @click="exportPdfNow">
          <Printer :size="14" /> PDF
        </button>
        <button
          class="ve-btn"
          :class="{ active: autoSaveEnabled }"
          title="ذخیره خودکار تمام تغییرات روی فایل‌های JSON"
          @click="autoSaveEnabled = !autoSaveEnabled"
        >
          {{ autoSaveEnabled ? "خودکار ✓" : "دستی" }}
        </button>
        <button class="ve-btn primary" :disabled="saving" :title="lastSavedFiles.join(', ')" @click="saveToVolume()">
          <Save :size="14" />
          {{ saving ? "در حال ذخیره در JSON..." : dirty ? "ذخیره فوری ●" : "ذخیره در JSON ✓" }}
        </button>
        <button
          class="ve-btn"
          :disabled="saving"
          title="ثبت و همگام‌سازی کامل روی master-plan.json، book.json و volume.json"
          @click="syncTextsToMasterPlan"
        >
          ثبت نهایی
        </button>
      </div>
    </header>

    <div class="ve-workspace">
      <!-- Left Docked Inspector Rail -->
      <aside v-if="mode === 'editor'" class="ve-rail rtl">
        <!-- PANEL INSPECTOR -->
        <div v-if="selectedPanelKey && !selectedId" class="ve-rail-stack">
          <div class="ve-card">
            <div class="ve-card-title">
              <Crop :size="14" /> کنترل تصویر پنل ({{ selectedPanelFileName || selectedPanelKey }})
            </div>
            <div class="ve-row">
              <button class="ve-btn" @click="adjustPanelZoom(selectedPanelKey, -0.1)"><ZoomOut :size="13" /></button>
              <input
                type="range"
                min="0.4"
                max="3"
                step="0.05"
                style="flex: 1"
                :value="editorState.images[selectedPanelKey]?.scale || 1"
                @input="updatePanelTransform(selectedPanelKey, { scale: parseFloat(($event.target as HTMLInputElement).value) }, false)"
              />
              <button class="ve-btn" @click="adjustPanelZoom(selectedPanelKey, 0.1)"><ZoomIn :size="13" /></button>
              <button class="ve-btn" style="font-size: 10px" @click="updatePanelTransform(selectedPanelKey, { scale: 1 })">
                {{ Math.round((editorState.images[selectedPanelKey]?.scale || 1) * 100).toLocaleString("fa-IR") }}٪
              </button>
            </div>
            <div class="ve-row">
              <button class="ve-btn flex1" @click="nudgeSelectedPanelImage(selectedPanelKey, 12, 0)">راست</button>
              <button class="ve-btn flex1" @click="nudgeSelectedPanelImage(selectedPanelKey, -12, 0)">چپ</button>
              <button class="ve-btn flex1" @click="nudgeSelectedPanelImage(selectedPanelKey, 0, -12)">بالا</button>
              <button class="ve-btn flex1" @click="nudgeSelectedPanelImage(selectedPanelKey, 0, 12)">پایین</button>
            </div>
            <div class="ve-row">
              <button
                class="ve-btn flex1"
                :class="{ active: editorState.images[selectedPanelKey]?.fitMode === 'contain' }"
                @click="togglePanelFit(selectedPanelKey)"
              >
                {{ editorState.images[selectedPanelKey]?.fitMode === "contain" ? "پرکردن کادر" : "نمایش کامل" }}
              </button>
              <button class="ve-btn" title="چرخش چپ" @click="updatePanelTransform(selectedPanelKey, { rot: (editorState.images[selectedPanelKey]?.rot || 0) - 5 })"><RotateCcw :size="13" /></button>
              <button class="ve-btn" title="چرخش راست" @click="updatePanelTransform(selectedPanelKey, { rot: (editorState.images[selectedPanelKey]?.rot || 0) + 5 })"><RotateCw :size="13" /></button>
              <button
                class="ve-btn"
                :class="{ active: Boolean(editorState.images[selectedPanelKey]?.flipX) }"
                title="قرینه افقی"
                @click="updatePanelTransform(selectedPanelKey, { flipX: !editorState.images[selectedPanelKey]?.flipX })"
              ><FlipHorizontal :size="13" /></button>
              <button
                class="ve-btn"
                :class="{ active: Boolean(editorState.images[selectedPanelKey]?.flipY) }"
                title="قرینه عمودی"
                @click="updatePanelTransform(selectedPanelKey, { flipY: !editorState.images[selectedPanelKey]?.flipY })"
              ><FlipVertical :size="13" /></button>
            </div>
            <div class="ve-row">
              <Sun :size="13" />
              <button class="ve-btn flex1" @click="updatePanelTransform(selectedPanelKey, { brightness: Math.max(0.5, +((editorState.images[selectedPanelKey]?.brightness || 1) - 0.1).toFixed(2)) })">نور −</button>
              <button class="ve-btn flex1" @click="updatePanelTransform(selectedPanelKey, { brightness: Math.min(1.6, +((editorState.images[selectedPanelKey]?.brightness || 1) + 0.1).toFixed(2)) })">نور +</button>
              <Contrast :size="13" />
              <button class="ve-btn flex1" @click="updatePanelTransform(selectedPanelKey, { contrast: Math.max(0.6, +((editorState.images[selectedPanelKey]?.contrast || 1) - 0.1).toFixed(2)) })">کنتراست −</button>
              <button class="ve-btn flex1" @click="updatePanelTransform(selectedPanelKey, { contrast: Math.min(1.7, +((editorState.images[selectedPanelKey]?.contrast || 1) + 0.1).toFixed(2)) })">کنتراست +</button>
            </div>
            <select
              class="ve-select"
              :value="editorState.images[selectedPanelKey]?.filterIdx || 0"
              @change="updatePanelTransform(selectedPanelKey, { filterIdx: parseInt(($event.target as HTMLSelectElement).value, 10) || 0 })"
            >
              <option v-for="(flt, fIdx) in PANEL_FILTERS" :key="flt.name" :value="fIdx">فیلتر: {{ flt.name }}</option>
            </select>
            <select
              class="ve-select"
              :value="editorState.images[selectedPanelKey]?.frame || 'default'"
              @change="updatePanelTransform(selectedPanelKey, { frame: ($event.target as HTMLSelectElement).value === 'default' ? undefined : ($event.target as HTMLSelectElement).value })"
            >
              <option value="default">قاب پنل: استاندارد کمیک</option>
              <option value="borderless">بدون قاب (تمام‌صفحه)</option>
              <option value="gold">قاب طلایی کلکسیونی</option>
              <option value="rounded">گوشه گرد نرم</option>
              <option value="fade_bottom">محوِ پایین</option>
              <option value="fade_top">محوِ بالا</option>
              <option value="fade_vignette">محوِ چهارطرف (هاله‌ای)</option>
            </select>
            <select
              class="ve-select"
              :value="editorState.images[selectedPanelKey]?.overlay || 'none'"
              @change="updatePanelTransform(selectedPanelKey, { overlay: ($event.target as HTMLSelectElement).value === 'none' ? undefined : ($event.target as HTMLSelectElement).value })"
            >
              <option value="none">لایه بصری: بدون افکت</option>
              <option value="speed_lines">خطوط سرعت اکشن</option>
              <option value="golden_glow">هالهٔ نور حماسی</option>
              <option value="halftone">بافت کمیک Halftone</option>
              <option value="dark_vignette">دود و سایهٔ تاریک</option>
              <option value="sparks">بارش جرقهٔ طلایی</option>
            </select>
            <div class="ve-row">
              <label v-if="selectedPanelFileName" class="ve-btn primary flex1" style="cursor: pointer">
                <Upload :size="13" /> جایگزینی تصویر
                <input type="file" accept="image/*" style="display: none" @change="onPanelFileInputChange(selectedPanelFileName, $event)" />
              </label>
              <button class="ve-btn danger" @click="resetPanelImage(selectedPanelKey)">ریست تصویر</button>
            </div>
          </div>
          <button class="ve-btn" @click="selectPanel(null)">بازگشت به ناوبری صفحات</button>
        </div>

        <!-- EMPTY / PAGE NAVIGATION -->
        <div v-else-if="!selectedId" class="ve-rail-stack">
          <div class="ve-card">
            <div class="ve-card-title"><Layers :size="14" /> ناوبری صفحات ({{ bookEntries.length.toLocaleString("fa-IR") }})</div>
            <div class="ve-page-grid">
              <button
                v-for="(entry, idx) in bookEntries"
                :key="entry.key"
                class="ve-chip"
                :class="{ active: activePageIdx === idx }"
                @click="activePageIdx = idx"
              >
                {{ entry.pillLabel }}
              </button>
            </div>
          </div>

          <div v-if="bookEntries[activePageIdx]?.kind === 'story' && bookEntries[activePageIdx]?.page" class="ve-card">
            <div class="ve-card-title"><BookOpen :size="14" /> چیدمان صفحه فعال</div>
            <select
              class="ve-select"
              :value="getPageLayout(bookEntries[activePageIdx].page)"
              @change="setPageLayout(bookEntries[activePageIdx].page.pageNumber, ($event.target as HTMLSelectElement).value)"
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
            <div class="ve-card-title"><Move :size="14" /> ذخیره خودکار در JSON</div>
            <p class="ve-help">
              • هر ویرایش متن، جابه‌جایی، پنل یا چیدمان به‌صورت خودکار روی فایل‌های <strong>comic-layout.json</strong>، <strong>master-plan.json</strong>، <strong>book.json</strong> و <strong>volume.json</strong> ذخیره می‌شود.<br />
              • برای تغییر تصویر هر پنل، روی پنل کلیک کنید یا فایل را مستقیم روی پنل رها (Drag &amp; Drop) کنید.
            </p>
          </div>
        </div>

        <!-- ELEMENT INSPECTOR -->
        <div v-else class="ve-rail-stack">
          <div class="ve-card">
            <div class="ve-card-title"><Type :size="14" /> متن و تایپوگرافی</div>
            <textarea
              v-if="selectedKind !== 'badge'"
              class="ve-textarea"
              :disabled="Boolean(getElStyle(selectedId).locked)"
              :value="getSelectedDefaultText(selectedId)"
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
              <button class="ve-btn flex1" :class="{ active: getElStyle(selectedId).textAlign === 'right' }" @click="updateElStyle(selectedId, { textAlign: 'right' })"><AlignRight :size="13" /></button>
              <button class="ve-btn flex1" :class="{ active: getElStyle(selectedId).textAlign === 'center' }" @click="updateElStyle(selectedId, { textAlign: 'center' })"><AlignCenter :size="13" /></button>
              <button class="ve-btn flex1" :class="{ active: getElStyle(selectedId).textAlign === 'left' }" @click="updateElStyle(selectedId, { textAlign: 'left' })"><AlignLeft :size="13" /></button>
              <button class="ve-btn flex1" :class="{ active: getElStyle(selectedId).textAlign === 'justify' }" @click="updateElStyle(selectedId, { textAlign: 'justify' })"><AlignJustify :size="13" /></button>
            </div>
            <div class="ve-row">
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { lineHeight: Math.max(1.0, +((getElStyle(selectedId).lineHeight || 1.55) - 0.1).toFixed(2)) })">فاصله خط −</button>
              <button class="ve-btn flex1" @click="updateElStyle(selectedId, { lineHeight: Math.min(2.6, +((getElStyle(selectedId).lineHeight || 1.55) + 0.1).toFixed(2)) })">فاصله خط +</button>
              <input
                type="color"
                class="ve-color-input"
                :value="getElStyle(selectedId).color || '#111827'"
                title="رنگ متن"
                @input="updateElStyle(selectedId, { color: ($event.target as HTMLInputElement).value }, false)"
              />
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
            v-for="entry in visibleEntries"
            :key="entry.key"
            class="comic-page"
            :class="{
              'cover-page': entry.kind === 'cover' || entry.kind === 'back-cover',
              'back-cover-page': entry.kind === 'back-cover',
              'colophon-page': entry.kind === 'colophon',
              'foreword-page': entry.kind === 'foreword',
              'guide-page': entry.kind === 'guide',
              'glossary-page': entry.kind === 'glossary',
            }"
          >
            <!-- 1. FRONT COVER -->
            <template v-if="entry.kind === 'cover' && entry.page?.panels?.[0]">
              <div class="cover-art">
                <img
                  v-if="statusData.status.generatedPanels.includes(entry.page.panels[0].fileName)"
                  :src="getPanelImageSrc(entry.page.panels[0].fileName, `p${entry.page.pageNumber}_1`)"
                  class="panel-img"
                  draggable="false"
                />
                <div v-else class="panel-placeholder">
                  <span>{{ entry.page.panels[0].fileName }}</span>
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
                :class="{ selected: selectedId === `p${entry.page.pageNumber}_poem` }"
                :style="getBoxInlineStyle(`p${entry.page.pageNumber}_poem`)"
                @pointerdown="startDragElement(`p${entry.page.pageNumber}_poem`, 'poem', undefined, $event)"
              >
                <span>{{ getElStyle(`p${entry.page.pageNumber}_poem`).html ?? `${entry.page.shahnamehPoem.hemistich1} ❖ ${entry.page.shahnamehPoem.hemistich2}` }}</span>
              </div>
            </template>

            <!-- 2. COLLECTOR BACK COVER -->
            <template v-else-if="entry.kind === 'back-cover' && entry.page?.panels?.[0]">
              <div class="cover-art">
                <img
                  v-if="statusData.status.generatedPanels.includes(entry.page.panels[0].fileName)"
                  :src="getPanelImageSrc(entry.page.panels[0].fileName, `p${entry.page.pageNumber}_1`)"
                  class="panel-img"
                  draggable="false"
                />
                <div v-else class="panel-placeholder">
                  <span>{{ entry.page.panels[0].fileName }}</span>
                </div>
              </div>
              <div
                class="back-cover-center draggable"
                :class="{ selected: selectedId === 'back_cover_emblem' }"
                :style="getBoxInlineStyle('back_cover_emblem')"
                @pointerdown="startDragElement('back_cover_emblem', 'cover', undefined, $event)"
              >
                <span class="back-cover-kicker">{{ statusData.config.seriesTitle }}</span>
                <div class="back-cover-title">{{ statusData.plan?.volumeTitle }}</div>
                <div class="back-cover-divider"><span>❖</span></div>
              </div>
              <div
                class="draggable cover-poem-ribbon back-cover-poem"
                :class="{ selected: selectedId === `p${entry.page.pageNumber}_poem` }"
                :style="getBoxInlineStyle(`p${entry.page.pageNumber}_poem`)"
                @pointerdown="startDragElement(`p${entry.page.pageNumber}_poem`, 'poem', undefined, $event)"
              >
                <span>{{ getElStyle(`p${entry.page.pageNumber}_poem`).html ?? `${entry.page.shahnamehPoem.hemistich1} ❖ ${entry.page.shahnamehPoem.hemistich2}` }}</span>
              </div>
              <div class="back-cover-colophon">
                <span>{{ statusData.config.publisherBadge }}</span>
                <span>•</span>
                <span>{{ statusData.config.issueBadge }}</span>
              </div>
            </template>

            <!-- 3. COLLECTOR COLOPHON (شناسنامه کتاب) -->
            <template v-else-if="entry.kind === 'colophon'">
              <div class="colophon-frame">
                <div class="colophon-header">
                  <div class="foreword-kicker">{{ statusData.config.seriesTitle }} • شناسنامه اثر</div>
                  <h2
                    class="colophon-title inline-editable editable"
                    :class="{ selected: selectedId === 'col_heading' }"
                    :style="getBoxInlineStyle('col_heading')"
                    @click.stop="selectElement('col_heading', 'special')"
                  >
                    {{ getElStyle('col_heading').html ?? 'شناسنامه و حقوق نشر کتاب' }}
                  </h2>
                  <div class="foreword-divider"><span>❖</span></div>
                </div>
                <div class="colophon-card">
                  <div class="colophon-row">
                    <span class="colophon-label">نام اثر و مجموعه:</span>
                    <span class="colophon-value inline-editable" :class="{ selected: selectedId === 'col_title' }" @click.stop="selectElement('col_title', 'special')">
                      {{ getSelectedDefaultText('col_title') }}
                    </span>
                  </div>
                  <div class="colophon-row">
                    <span class="colophon-label">شماره جلد:</span>
                    <span class="colophon-value inline-editable" :class="{ selected: selectedId === 'col_issue' }" @click.stop="selectElement('col_issue', 'special')">
                      {{ getSelectedDefaultText('col_issue') }}
                    </span>
                  </div>
                  <div class="colophon-row">
                    <span class="colophon-label">نویسنده و بازآفرینی:</span>
                    <span class="colophon-value inline-editable" :class="{ selected: selectedId === 'col_author' }" @click.stop="selectElement('col_author', 'special')">
                      {{ getSelectedDefaultText('col_author') }}
                    </span>
                  </div>
                  <div class="colophon-row">
                    <span class="colophon-label">کارگردانی هنری و تصویرسازی:</span>
                    <span class="colophon-value inline-editable" :class="{ selected: selectedId === 'col_illus' }" @click.stop="selectElement('col_illus', 'special')">
                      {{ getSelectedDefaultText('col_illus') }}
                    </span>
                  </div>
                  <div class="colophon-row">
                    <span class="colophon-label">ناشر:</span>
                    <span class="colophon-value inline-editable" :class="{ selected: selectedId === 'col_pub' }" @click.stop="selectElement('col_pub', 'special')">
                      {{ getSelectedDefaultText('col_pub') }}
                    </span>
                  </div>
                  <div class="colophon-row">
                    <span class="colophon-label">نوبت چاپ و ویرایش:</span>
                    <span class="colophon-value inline-editable" :class="{ selected: selectedId === 'col_edition' }" @click.stop="selectElement('col_edition', 'special')">
                      {{ getSelectedDefaultText('col_edition') }}
                    </span>
                  </div>
                  <div class="colophon-row">
                    <span class="colophon-label">شمارگان:</span>
                    <span class="colophon-value inline-editable" :class="{ selected: selectedId === 'col_run' }" @click.stop="selectElement('col_run', 'special')">
                      {{ getSelectedDefaultText('col_run') }}
                    </span>
                  </div>
                  <div class="colophon-row">
                    <span class="colophon-label">شماره فیپا:</span>
                    <span class="colophon-value inline-editable" :class="{ selected: selectedId === 'col_fipa' }" @click.stop="selectElement('col_fipa', 'special')">
                      {{ getSelectedDefaultText('col_fipa') }}
                    </span>
                  </div>
                  <div class="colophon-row">
                    <span class="colophon-label">شابک (ISBN-13):</span>
                    <span class="colophon-value inline-editable" :class="{ selected: selectedId === 'col_isbn' }" @click.stop="selectElement('col_isbn', 'special')">
                      {{ getSelectedDefaultText('col_isbn') }}
                    </span>
                  </div>
                </div>
                <p
                  class="colophon-notice inline-editable editable"
                  :class="{ selected: selectedId === 'col_notice' }"
                  @click.stop="selectElement('col_notice', 'special')"
                >
                  {{ getSelectedDefaultText('col_notice') }}
                </p>
                <div class="colophon-bottom">
                  <div class="colophon-poem">بناهای آباد گردد خراب ❖ ز باران و از تابش آفتاب</div>
                  <div class="colophon-barcode-box" v-html="buildEan13BarcodeSvg(getSelectedDefaultText('col_isbn'))" />
                </div>
              </div>
            </template>

            <!-- 4. COLLECTOR FOREWORD (سرآغاز) -->
            <template v-else-if="entry.kind === 'foreword' && statusData.config.foreword">
              <div class="foreword-frame">
                <div class="foreword-header">
                  <div class="foreword-kicker">{{ statusData.config.seriesTitle }} • {{ statusData.config.issueBadge }}</div>
                  <h2
                    class="foreword-title inline-editable editable"
                    :class="{ selected: selectedId === 'fw_title' }"
                    @click.stop="selectElement('fw_title', 'special')"
                  >
                    {{ getSelectedDefaultText('fw_title') }}
                  </h2>
                  <div
                    v-if="statusData.config.foreword.subtitle"
                    class="foreword-subtitle inline-editable editable"
                    :class="{ selected: selectedId === 'fw_subtitle' }"
                    @click.stop="selectElement('fw_subtitle', 'special')"
                  >
                    {{ getSelectedDefaultText('fw_subtitle') }}
                  </div>
                  <div class="foreword-divider"><span>❖</span></div>
                </div>
                <blockquote
                  v-if="statusData.config.foreword.quote"
                  class="foreword-quote inline-editable editable"
                  :class="{ selected: selectedId === 'fw_quote' }"
                  @click.stop="selectElement('fw_quote', 'special')"
                >
                  {{ getSelectedDefaultText('fw_quote') }}
                </blockquote>
                <div class="foreword-body">
                  <p
                    v-for="(_, fIdx) in statusData.config.foreword.paragraphs"
                    :key="fIdx"
                    class="foreword-p inline-editable editable"
                    :class="{ 'foreword-salutation': fIdx === 0, selected: selectedId === `fw_p_${fIdx}` }"
                    @click.stop="selectElement(`fw_p_${fIdx}`, 'special')"
                  >
                    {{ getSelectedDefaultText(`fw_p_${fIdx}`) }}
                  </p>
                </div>
                <div class="foreword-signature">
                  <div class="foreword-author-label">با مهر و آرزوی روزهای روشن</div>
                  <div
                    class="foreword-author-name inline-editable editable"
                    :class="{ selected: selectedId === 'fw_author_name' }"
                    @click.stop="selectElement('fw_author_name', 'special')"
                  >
                    {{ getSelectedDefaultText('fw_author_name') }}
                  </div>
                  <div class="foreword-meta">{{ statusData.plan?.volumeTitle }} — {{ statusData.config.publisherBadge }}</div>
                </div>
              </div>
            </template>

            <!-- 5. BUBBLE READING GUIDE -->
            <template v-else-if="entry.kind === 'guide'">
              <div class="guide-frame">
                <div class="guide-header">
                  <div class="foreword-kicker">{{ statusData.config.seriesTitle }} • راهنمای مطالعه</div>
                  <h2 class="guide-title">راهنمای حباب‌ها و لحنِ گفتگوها</h2>
                  <p class="guide-sub">در این کتاب هر شکل و رنگِ حباب، احساس و لحنِ گوینده را نشان می‌دهد:</p>
                </div>
                <div class="guide-grid">
                  <div v-for="item in BUBBLE_TYPES_META" :key="item.type" class="guide-card">
                    <div class="guide-preview">
                      <svg class="guide-svg" viewBox="-22 -16 312 86" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
                        <path
                          :d="buildBubbleShapeSvgPath(item.defaultShapeId, 268, 48)"
                          :fill="item.fill"
                          :stroke="item.stroke"
                          :stroke-width="item.borderWidth"
                          :stroke-dasharray="item.dashed ? '5 4' : undefined"
                          stroke-linejoin="round"
                        />
                      </svg>
                      <span class="guide-sample" :style="{ color: item.textColor }">{{ item.sampleTextFa }}</span>
                    </div>
                    <div class="guide-name">{{ item.labelFa }}</div>
                    <div class="guide-desc">{{ item.descriptionFa }}</div>
                  </div>
                </div>
              </div>
            </template>

            <!-- 6. COLLECTOR GLOSSARY (واژه‌نامه و اسطوره‌شناسی) -->
            <template v-else-if="entry.kind === 'glossary' && statusData.plan?.glossary">
              <div class="glossary-frame">
                <div class="glossary-header">
                  <div class="foreword-kicker">
                    {{ statusData.config.seriesTitle }} • پیوست کلکسیونی {{ statusData.plan.volumeTitle }}
                    <template v-if="(entry.glossaryTotalPages || 1) > 1">
                      • بخش {{ ((entry.glossaryPage || 0) + 1).toLocaleString("fa-IR") }} از {{ (entry.glossaryTotalPages || 1).toLocaleString("fa-IR") }}
                    </template>
                  </div>
                  <h2 class="glossary-title">واژه‌نامه و اسطوره‌شناسی این جلد</h2>
                  <p class="glossary-sub">کلیدواژه‌ها، آیین‌ها و نام‌های کهنِ شاهنامه را بشناسید (روی هر کارت برای ویرایش کلیک کنید):</p>
                </div>
                <div class="glossary-grid">
                  <div
                    v-for="offset in entry.glossaryCount || statusData.plan.glossary.length"
                    :key="(entry.glossaryStart || 0) + offset - 1"
                    class="glossary-card"
                  >
                    <div class="glossary-card-top">
                      <h3
                        class="glossary-term inline-editable editable"
                        :class="{ selected: selectedId === `gloss_term_${(entry.glossaryStart || 0) + offset - 1}` }"
                        @click.stop="selectElement(`gloss_term_${(entry.glossaryStart || 0) + offset - 1}`, 'special')"
                      >
                        {{ getSelectedDefaultText(`gloss_term_${(entry.glossaryStart || 0) + offset - 1}`) }}
                      </h3>
                      <span
                        class="glossary-cat inline-editable editable"
                        :class="{ selected: selectedId === `gloss_cat_${(entry.glossaryStart || 0) + offset - 1}` }"
                        @click.stop="selectElement(`gloss_cat_${(entry.glossaryStart || 0) + offset - 1}`, 'special')"
                      >
                        {{ getSelectedDefaultText(`gloss_cat_${(entry.glossaryStart || 0) + offset - 1}`) }}
                      </span>
                    </div>
                    <p
                      class="glossary-exp inline-editable editable"
                      :class="{ selected: selectedId === `gloss_exp_${(entry.glossaryStart || 0) + offset - 1}` }"
                      @click.stop="selectElement(`gloss_exp_${(entry.glossaryStart || 0) + offset - 1}`, 'special')"
                    >
                      {{ getSelectedDefaultText(`gloss_exp_${(entry.glossaryStart || 0) + offset - 1}`) }}
                    </p>
                  </div>
                </div>
              </div>
            </template>

            <!-- 7. STORY PAGES -->
            <template v-else-if="entry.page">
              <main
                v-for="page in [entry.page]"
                :key="page.pageNumber"
                class="comic-canvas"
              >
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
                      ...getPanelFrameOverlayClasses(`p${page.pageNumber}_${panel.panelIndex}`),
                      {
                        'panel-selected': selectedPanelKey === `p${page.pageNumber}_${panel.panelIndex}`,
                        'panel-drop-over': dropOverPanelKey === `p${page.pageNumber}_${panel.panelIndex}`,
                        'guided-focus': guidedView && guidedPanelsList[guidedSlotIdx]?.panelKey === `p${page.pageNumber}_${panel.panelIndex}`,
                      },
                    ]"
                    @dragover.prevent="mode === 'editor' && (dropOverPanelKey = `p${page.pageNumber}_${panel.panelIndex}`)"
                    @dragleave="dropOverPanelKey = null"
                    @drop="onPanelDrop(`p${page.pageNumber}_${panel.panelIndex}`, panel.fileName, $event)"
                  >
                    <div
                      class="panel-media-wrap"
                      :class="{ 'pan-active': panPanelId === `p${page.pageNumber}_${panel.panelIndex}` }"
                      @pointerdown="startPanPanel(`p${page.pageNumber}_${panel.panelIndex}`, panel.fileName, $event)"
                      @wheel="wheelZoomPanel(`p${page.pageNumber}_${panel.panelIndex}`, $event)"
                    >
                      <img
                        v-if="statusData.status.generatedPanels.includes(panel.fileName)"
                        :src="getPanelImageSrc(panel.fileName, `p${page.pageNumber}_${panel.panelIndex}`)"
                        :alt="panel.fileName"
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
          <button class="ve-btn" :class="{ active: guidedAudioEnabled }" @click="toggleGuidedAudio">
            <Volume2 v-if="guidedAudioEnabled" :size="14" />
            <VolumeX v-else :size="14" />
            صدای راوی
          </button>
          <button class="ve-btn danger" @click="toggleGuidedView()">خروج</button>
        </div>

        <div v-else-if="viewMode === 'single' && bookEntries.length" class="ve-pager">
          <button class="ve-btn" :disabled="activePageIdx <= 0" @click="activePageIdx--">
            <ChevronRight :size="15" /> قبلی
          </button>
          <span>{{ activePageIdx + 1 }} / {{ bookEntries.length }}</span>
          <button class="ve-btn" :disabled="activePageIdx >= bookEntries.length - 1" @click="activePageIdx++">
            بعدی <ChevronLeft :size="15" />
          </button>
        </div>
      </main>
    </div>

    <!-- Find & Replace Modal -->
    <div v-if="showFindReplace" class="ve-modal-backdrop" @click.self="showFindReplace = false">
      <div class="ve-modal rtl">
        <div class="ve-modal-head">
          <span>جستجو و جایگزینی در کل کتاب</span>
          <button class="ve-btn" @click="showFindReplace = false">×</button>
        </div>
        <div class="ve-modal-body">
          <input v-model="findQuery" class="ve-input" type="text" placeholder="عبارت مورد جستجو..." />
          <input v-model="replaceQuery" class="ve-input" type="text" placeholder="عبارت جایگزین..." />
          <div class="ve-row">
            <button class="ve-btn primary flex1" @click="runFindReplaceAll">جایگزینی و ذخیره در JSON</button>
            <button class="ve-btn" @click="showFindReplace = false">بستن</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Print Preflight Modal -->
    <div v-if="showPreflight" class="ve-modal-backdrop" @click.self="showPreflight = false">
      <div class="ve-modal ve-modal-lg rtl">
        <div class="ve-modal-head">
          <span>گزارش بررسی پیش از چاپ (Safe Zone &amp; DPI)</span>
          <button class="ve-btn" @click="showPreflight = false">×</button>
        </div>
        <div class="ve-modal-body">
          <div v-if="preflightWarnings.length === 0" class="ve-preflight-ok">
            همه صفحات، متون و تصاویر در استاندارد و محدوده امن چاپ قرار دارند ✓
          </div>
          <div
            v-for="(w, wIdx) in preflightWarnings.slice(0, 40)"
            :key="wIdx"
            class="ve-preflight-item"
            @click="
              activePageIdx = w.entryIdx;
              showPreflight = false;
              if (w.panelKey) selectPanel(w.panelKey);
            "
          >
            <span>{{ w.label }}</span>
            <span style="color: #a5b4fc">پرش ↗</span>
          </div>
        </div>
      </div>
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

.ve-check { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: #cbd5e1; cursor: pointer; }
.ve-color-input { width: 32px; height: 28px; padding: 1px; border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; background: #181b28; cursor: pointer; }
.ve-input { width: 100%; background: #11131c; color: #f8fafc; border: 1px solid rgba(255,255,255,0.14); border-radius: 7px; padding: 8px 10px; font-family: inherit; font-size: 12.5px; }
.ve-modal-backdrop { position: fixed; inset: 0; background: rgba(5, 7, 13, 0.72); z-index: 200; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
.ve-modal { width: 420px; max-width: 92vw; background: #10131e; border: 1px solid rgba(255,255,255,0.16); border-radius: 12px; padding: 14px; color: #f8fafc; box-shadow: 0 24px 64px rgba(0,0,0,0.85); }
.ve-modal-lg { width: 540px; }
.ve-modal-head { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 13px; margin-bottom: 12px; }
.ve-modal-body { display: flex; flex-direction: column; gap: 10px; max-height: 60vh; overflow-y: auto; }
.ve-preflight-ok { background: rgba(34, 197, 94, 0.14); border: 1px solid rgba(34, 197, 94, 0.4); color: #86efac; padding: 10px; border-radius: 8px; font-size: 12px; }
.ve-preflight-item { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.1); padding: 8px 10px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; cursor: pointer; }
.ve-preflight-item:hover { border-color: #6366f1; }

.ve-stage.view-spread { gap: 6px; }
.ve-stage.view-spread .comic-page:nth-child(odd) { box-shadow: inset 18px 0 32px -12px rgba(8, 10, 16, 0.55), 0 32px 80px rgba(0,0,0,0.85); }
.ve-stage.view-spread .comic-page:nth-child(even) { box-shadow: inset -18px 0 32px -12px rgba(8, 10, 16, 0.55), 0 32px 80px rgba(0,0,0,0.85); }

.panel-slot.panel-selected { outline: 2.5px solid #6366f1; outline-offset: -2px; z-index: 25; }
.panel-slot.panel-drop-over { outline: 3px dashed #22c55e !important; outline-offset: -4px; }
.panel-slot.frame-borderless { border-color: transparent !important; box-shadow: none !important; }
.panel-slot.frame-gold { border: 3px solid #d4af37 !important; box-shadow: 0 0 18px rgba(212, 175, 55, 0.45) !important; }
.panel-slot.frame-rounded, .panel-slot.frame-rounded .panel-media-wrap { border-radius: 18px !important; }
.panel-slot.frame-fade-bottom .panel-media-wrap { -webkit-mask-image: linear-gradient(to bottom, #000 72%, transparent 100%); mask-image: linear-gradient(to bottom, #000 72%, transparent 100%); }
.panel-slot.frame-fade-top .panel-media-wrap { -webkit-mask-image: linear-gradient(to top, #000 72%, transparent 100%); mask-image: linear-gradient(to top, #000 72%, transparent 100%); }
.panel-slot.frame-fade-vignette .panel-media-wrap { -webkit-mask-image: radial-gradient(ellipse at center, #000 62%, transparent 100%); mask-image: radial-gradient(ellipse at center, #000 62%, transparent 100%); }
.panel-slot[class*="overlay-"] .panel-media-wrap::after { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 5; }
.panel-slot.overlay-speed-lines .panel-media-wrap::after { background: repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.16) 0deg 2deg, transparent 2deg 9deg); mix-blend-mode: overlay; }
.panel-slot.overlay-golden-glow .panel-media-wrap::after { background: radial-gradient(circle at 50% 35%, rgba(251, 191, 36, 0.34), transparent 65%); mix-blend-mode: screen; }
.panel-slot.overlay-halftone .panel-media-wrap::after { background-image: radial-gradient(rgba(15, 23, 42, 0.28) 1px, transparent 0); background-size: 5px 5px; }
.panel-slot.overlay-dark-vignette .panel-media-wrap::after { background: radial-gradient(ellipse at center, transparent 40%, rgba(5, 7, 13, 0.72) 100%); }
.panel-slot.overlay-sparks .panel-media-wrap::after { background-image: radial-gradient(circle, rgba(253, 224, 71, 0.85) 1.5px, transparent 2px), radial-gradient(circle, rgba(249, 115, 22, 0.75) 1px, transparent 1.5px); background-size: 46px 46px, 29px 29px; background-position: 0 0, 14px 18px; }

.inline-editable { cursor: pointer; border-radius: 4px; }
.inline-editable:hover { outline: 1px dashed rgba(99,102,241,0.55); outline-offset: 2px; }
.inline-editable.selected { outline: 2px solid #6366f1; outline-offset: 3px; }

.back-cover-center { position: absolute; top: 38%; left: 50%; transform: translate(-50%, -50%); text-align: center; z-index: 20; width: 72%; padding: 28px 34px; background: rgba(9, 11, 18, 0.82); border: 1.5px solid rgba(217, 179, 82, 0.55); border-radius: 18px; box-shadow: 0 18px 46px rgba(0,0,0,0.75); }
.back-cover-kicker { display: block; font-family: 'Lalezar', cursive; font-size: 48px; color: #f5c542; line-height: 1.05; }
.back-cover-title { font-size: 20px; font-weight: 800; color: #f8e7b5; margin-top: 8px; }
.back-cover-divider { margin-top: 12px; color: #d4af37; }
.back-cover-poem { bottom: 68px; }
.back-cover-colophon { position: absolute; bottom: 22px; left: 50%; transform: translateX(-50%); z-index: 20; display: flex; gap: 10px; font-size: 12.5px; color: #cbd5e1; background: rgba(9,11,18,0.85); padding: 5px 18px; border-radius: 999px; border: 1px solid rgba(217,179,82,0.3); }

.colophon-page, .foreword-page, .guide-page, .glossary-page { padding: 28px; display: flex; align-items: stretch; justify-content: center; background: linear-gradient(180deg, #0b0e17 0%, #121726 58%, #090c14 100%); }
.colophon-frame, .foreword-frame, .guide-frame, .glossary-frame { width: 100%; height: 100%; border: 1.5px solid rgba(217, 179, 82, 0.48); border-radius: 16px; background: rgba(13, 17, 28, 0.86); padding: 28px 34px; display: flex; flex-direction: column; justify-content: space-between; color: #f1f5f9; }
.foreword-kicker { font-size: 12px; font-weight: 700; color: #d4af37; text-align: center; }
.foreword-header, .guide-header, .glossary-header, .colophon-header { text-align: center; }
.foreword-title, .guide-title, .glossary-title, .colophon-title { font-family: 'Lalezar', cursive; font-size: 34px; color: #f5c542; line-height: 1.15; }
.foreword-subtitle, .guide-sub, .glossary-sub { font-size: 13px; color: #cbd5e1; margin-top: 6px; }
.foreword-divider { margin-top: 8px; color: #d4af37; }
.foreword-quote { text-align: center; font-family: 'Amiri', serif; font-size: 20px; color: #fde68a; background: rgba(217,179,82,0.08); border: 1px solid rgba(217,179,82,0.32); border-radius: 999px; padding: 8px 24px; }
.foreword-body { display: flex; flex-direction: column; gap: 14px; font-size: 15px; line-height: 1.95; color: #e2e8f0; text-align: justify; }
.foreword-salutation { font-weight: 800; color: #fde68a; }
.foreword-signature { border-top: 1px solid rgba(217,179,82,0.25); padding-top: 14px; display: flex; flex-direction: column; align-items: flex-end; gap: 3px; }
.foreword-author-label { font-size: 12px; color: #94a3b8; }
.foreword-author-name { font-family: 'Amiri', serif; font-size: 24px; font-weight: 700; color: #fbbf24; }
.foreword-meta { font-size: 11px; color: #94a3b8; }

.colophon-card { border: 1px solid rgba(217,179,82,0.25); border-radius: 12px; background: rgba(255,255,255,0.03); padding: 16px 20px; display: flex; flex-direction: column; gap: 10px; }
.colophon-row { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px dashed rgba(217,179,82,0.16); padding-bottom: 7px; font-size: 13px; }
.colophon-row:last-child { border-bottom: none; padding-bottom: 0; }
.colophon-label { color: #94a3b8; font-weight: 700; }
.colophon-value { color: #fde68a; font-weight: 700; text-align: left; }
.colophon-notice { font-size: 12.5px; line-height: 1.8; color: #cbd5e1; border-right: 3px solid #d4af37; background: rgba(217,179,82,0.06); padding: 10px 14px; border-radius: 8px; }
.colophon-bottom { display: flex; align-items: center; justify-content: space-between; gap: 18px; border-top: 1px solid rgba(217,179,82,0.22); padding-top: 12px; }
.colophon-poem { font-family: 'Amiri', serif; font-size: 15px; color: #fde68a; flex: 1; }
.colophon-barcode-box { width: 170px; height: 74px; padding: 4px; background: #fff; border-radius: 6px; border: 1px solid rgba(217,179,82,0.6); }

.guide-grid, .glossary-grid { flex: 1; display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 14px; align-content: start; margin-top: 10px; }
.guide-card, .glossary-card { background: rgba(255,255,255,0.035); border: 1px solid rgba(217,179,82,0.22); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
.guide-preview { position: relative; height: 76px; display: flex; align-items: center; justify-content: center; }
.guide-svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.guide-sample { position: relative; z-index: 2; font-size: 10px; font-weight: 700; text-align: center; max-width: 66%; }
.guide-name, .glossary-term { font-size: 14px; font-weight: 800; color: #fde68a; margin: 0; }
.guide-desc, .glossary-exp { font-size: 11.5px; color: #cbd5e1; line-height: 1.65; margin: 0; }
.glossary-card-top { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(217,179,82,0.14); padding-bottom: 5px; }
.glossary-cat { font-size: 10px; font-weight: 700; color: #c7d2fe; background: rgba(99,102,241,0.16); border: 1px solid rgba(129,140,248,0.35); border-radius: 999px; padding: 2px 8px; }
</style>
