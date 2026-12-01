import type { CSSProperties } from "vue";
import {
  BUBBLE_TYPES_META,
  buildBubbleShapeSvgPath,
  getBubbleBorderMeta,
} from "../../../src/domain/comic/bubbleShapes";
import { detectSfxStyle, getSfxStyleMeta } from "../../../src/domain/comic/sfxStyles";
import type { BubbleType } from "../../../src/domain/comic/types";
import type { ElementStyle } from "./types";

export const THEME_PRESETS: Record<string, { bg: string; color: string }> = {
  white: { bg: "#ffffff", color: "#111111" },
  parchment: { bg: "#fef3c7", color: "#111111" },
  gold: { bg: "#fef08a", color: "#111111" },
  dark: { bg: "#1e293b", color: "#f8fafc" },
  crimson: { bg: "#fee2e2", color: "#991b1b" },
};

export function getBubbleTypeMeta(type: BubbleType) {
  return BUBBLE_TYPES_META.find((m) => m.type === type) || BUBBLE_TYPES_META[0];
}

export function computeBoxInlineStyle(st: ElementStyle): CSSProperties {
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

export function computeSfxInlineStyle(st: ElementStyle, fallbackText?: string): CSSProperties {
  const sfxMeta = st.sfxStyle
    ? getSfxStyleMeta(st.sfxStyle)
    : detectSfxStyle(st.html || fallbackText);
  return {
    ...computeBoxInlineStyle(st),
    background: sfxMeta.gradient,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
    WebkitTextStroke: `${sfxMeta.strokeWidth} ${sfxMeta.strokeColor}`,
    filter: sfxMeta.filterShadow,
    transform: sfxMeta.transform,
  };
}

export function computeBubbleSvgParts(
  st: ElementStyle,
  defaultType: string,
  defaultTailDir: string,
  measured?: { w: number; h: number },
) {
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
