/**
 * Print-production math for press-ready wrap-around covers (front + spine + back).
 * Pure domain logic: no I/O.
 */

export type PaperStockKey =
  "gloss_115" | "gloss_135" | "gloss_170" | "matte_135" | "uncoated_80" | "bookwove_70";

export type BindingKey = "softcover" | "hardcover";

export interface PaperStock {
  key: PaperStockKey;
  labelFa: string;
  /** Thickness of a single leaf (2 printed pages) in millimetres. */
  leafCaliperMm: number;
}

export const PAPER_STOCKS: Record<PaperStockKey, PaperStock> = {
  gloss_115: { key: "gloss_115", labelFa: "گلاسه ۱۱۵ گرم", leafCaliperMm: 0.092 },
  gloss_135: { key: "gloss_135", labelFa: "گلاسه ۱۳۵ گرم", leafCaliperMm: 0.108 },
  gloss_170: { key: "gloss_170", labelFa: "گلاسه ۱۷۰ گرم", leafCaliperMm: 0.142 },
  matte_135: { key: "matte_135", labelFa: "مات ۱۳۵ گرم", leafCaliperMm: 0.122 },
  uncoated_80: { key: "uncoated_80", labelFa: "تحریر ۸۰ گرم", leafCaliperMm: 0.1 },
  bookwove_70: { key: "bookwove_70", labelFa: "بالکی ۷۰ گرم", leafCaliperMm: 0.125 },
};

export interface WrapCoverSpec {
  trimWidthMm: number;
  trimHeightMm: number;
  pageCount: number;
  paper: PaperStock;
  binding: BindingKey;
  bleedMm: number;
  spineWidthMm: number;
  /** Hardcover board wrap allowance on each outer edge (0 for softcover). */
  wrapAllowanceMm: number;
  /** Hardcover hinge gap on each side of the spine (0 for softcover). */
  hingeMm: number;
  totalWidthMm: number;
  totalHeightMm: number;
  /** x-offsets (mm, from left edge of full sheet incl. bleed) of each zone. */
  zones: {
    backStartMm: number;
    spineStartMm: number;
    spineEndMm: number;
    frontEndMm: number;
  };
}

export function computeSpineWidthMm(
  pageCount: number,
  paper: PaperStock,
  binding: BindingKey = "softcover",
): number {
  if (!Number.isFinite(pageCount) || pageCount < 4) {
    throw new Error("Page count must be at least 4 to compute a spine.");
  }
  const leaves = Math.ceil(pageCount / 2);
  const block = leaves * paper.leafCaliperMm;
  const coverAllowance = binding === "hardcover" ? 4.0 : 0.6;
  return Math.round((block + coverAllowance) * 10) / 10;
}

/**
 * RTL Persian books open from the right: the FRONT cover sits on the RIGHT side
 * of the flat wrap sheet, the BACK cover on the LEFT.
 */
export function computeWrapCoverSpec(params: {
  trimWidthMm: number;
  trimHeightMm: number;
  pageCount: number;
  paperKey: PaperStockKey;
  binding?: BindingKey;
  bleedMm?: number;
}): WrapCoverSpec {
  const binding = params.binding ?? "softcover";
  const paper = PAPER_STOCKS[params.paperKey];
  if (!paper) throw new Error(`Unknown paper stock: ${params.paperKey}`);
  const bleedMm = params.bleedMm ?? 3;
  const wrapAllowanceMm = binding === "hardcover" ? 15 : 0;
  const hingeMm = binding === "hardcover" ? 7 : 0;
  const outer = binding === "hardcover" ? wrapAllowanceMm : bleedMm;
  const spineWidthMm = computeSpineWidthMm(params.pageCount, paper, binding);

  const backStartMm = outer;
  const spineStartMm = backStartMm + params.trimWidthMm + hingeMm;
  const spineEndMm = spineStartMm + spineWidthMm;
  const frontEndMm = spineEndMm + hingeMm + params.trimWidthMm;
  const totalWidthMm = Math.round((frontEndMm + outer) * 10) / 10;
  const totalHeightMm = Math.round((params.trimHeightMm + outer * 2) * 10) / 10;

  return {
    trimWidthMm: params.trimWidthMm,
    trimHeightMm: params.trimHeightMm,
    pageCount: params.pageCount,
    paper,
    binding,
    bleedMm,
    spineWidthMm,
    wrapAllowanceMm,
    hingeMm,
    totalWidthMm,
    totalHeightMm,
    zones: { backStartMm, spineStartMm, spineEndMm, frontEndMm },
  };
}

/** Panels whose image files are missing, with their ready-to-copy prompts. */
export interface MissingPanelReport {
  total: number;
  generated: number;
  missing: { fileName: string; pageNumber: number; aspectRatio: string; prompt: string }[];
}
