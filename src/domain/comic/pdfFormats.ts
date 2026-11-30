export type StandardTrimKey =
  | "a4"
  | "a5"
  | "b5"
  | "us_comic"
  | "roghi"
  | "vaziri"
  | "rahli";

export interface PdfTrimSize {
  key: StandardTrimKey | "custom";
  label: string;
  widthMm: number;
  heightMm: number;
}

export const STANDARD_PDF_TRIMS: Record<StandardTrimKey, PdfTrimSize> = {
  a4: { key: "a4", label: "A4 (210 × 297 mm)", widthMm: 210, heightMm: 297 },
  a5: { key: "a5", label: "A5 (148 × 210 mm)", widthMm: 148, heightMm: 210 },
  b5: { key: "b5", label: "B5 (176 × 250 mm)", widthMm: 176, heightMm: 250 },
  us_comic: {
    key: "us_comic",
    label: "US Comic (168.3 × 260.4 mm / 6.625×10.25 in)",
    widthMm: 168.28,
    heightMm: 260.35,
  },
  roghi: { key: "roghi", label: "قطع رقعی (140 × 210 mm)", widthMm: 140, heightMm: 210 },
  vaziri: { key: "vaziri", label: "قطع وزیری (165 × 235 mm)", widthMm: 165, heightMm: 235 },
  rahli: { key: "rahli", label: "قطع رحلی (210 × 280 mm)", widthMm: 210, heightMm: 280 },
};

export function createCustomTrim(widthMm: number, heightMm: number): PdfTrimSize {
  if (!Number.isFinite(widthMm) || !Number.isFinite(heightMm) || widthMm < 50 || heightMm < 50) {
    throw new Error("Custom PDF dimensions must be at least 50mm × 50mm.");
  }
  return {
    key: "custom",
    label: `Custom (${widthMm} × ${heightMm} mm)`,
    widthMm,
    heightMm,
  };
}
