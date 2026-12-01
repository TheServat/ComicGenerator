import type { CSSProperties } from "vue";
import type { ImageTransform } from "./types";

export const PANEL_FILTERS = [
  { name: "طبیعی", css: "none" },
  { name: "کنتراست بالا", css: "contrast(1.22) saturate(1.15)" },
  { name: "سینمایی گرم", css: "sepia(0.18) saturate(1.28) contrast(1.1)" },
  { name: "سینمایی سرد", css: "saturate(0.85) hue-rotate(-8deg) contrast(1.14)" },
  { name: "قدیمی و طلایی", css: "sepia(0.45) contrast(1.12) brightness(1.03)" },
  { name: "سیاه و سفید نوآر", css: "grayscale(1) contrast(1.28)" },
] as const;

export function clampPanelScale(val: number): number {
  return Math.max(0.4, Math.min(3.0, +val.toFixed(2)));
}

export function computePanelFrameOverlayClasses(cfg?: ImageTransform): string[] {
  if (!cfg) return [];
  const cls: string[] = [];
  if (cfg.frame && cfg.frame !== "default") cls.push(`frame-${cfg.frame.replace(/_/g, "-")}`);
  if (cfg.overlay && cfg.overlay !== "none") cls.push(`overlay-${cfg.overlay.replace(/_/g, "-")}`);
  return cls;
}

export function computePanelImgStyle(cfg?: ImageTransform): CSSProperties {
  const c = cfg || {};
  const fitMode: "cover" | "contain" = c.fitMode === "contain" ? "contain" : "cover";
  const ox = c.ox !== undefined ? c.ox : 50;
  const oy = c.oy !== undefined ? c.oy : fitMode === "contain" ? 50 : 18;
  const scale = c.scale || 1;
  const sx = c.flipX ? -scale : scale;
  const sy = c.flipY ? -scale : scale;

  const filterParts: string[] = [];
  const fCss = PANEL_FILTERS[c.filterIdx || 0]?.css;
  if (fCss && fCss !== "none") filterParts.push(fCss);
  if (c.brightness && c.brightness !== 1) filterParts.push(`brightness(${c.brightness})`);
  if (c.contrast && c.contrast !== 1) filterParts.push(`contrast(${c.contrast})`);

  return {
    objectFit: fitMode,
    objectPosition: `${ox}% ${oy}%`,
    transform: `translate(${c.px || 0}px, ${c.py || 0}px) rotate(${c.rot || 0}deg) scale(${sx}, ${sy})`,
    filter: filterParts.length ? filterParts.join(" ") : "none",
  };
}
