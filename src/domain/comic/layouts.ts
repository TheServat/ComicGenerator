import { AspectRatio, LayoutType } from "./types";

export interface LayoutSpec {
  type: LayoutType;
  panelCount: number;
  aspectRatios: AspectRatio[];
  description: string;
}

export const LAYOUT_SPECS: Record<LayoutType, LayoutSpec> = {
  splash_cover: {
    type: "splash_cover",
    panelCount: 1,
    aspectRatios: ["3:4"],
    description: "Full-page cover splash (1 panel: 3:4). No speech bubbles or narration box.",
  },
  bleed_merge: {
    type: "bleed_merge",
    panelCount: 2,
    aspectRatios: ["16:9", "16:9"],
    description: "Two atmospheric scenes blending smoothly in the middle (2 panels: 16:9, 16:9).",
  },
  cinematic_inset: {
    type: "cinematic_inset",
    panelCount: 3,
    aspectRatios: ["3:4", "1:1", "16:9"],
    description:
      "Wide background with overlapping square close-up inset and bottom widescreen strip (3 panels: 3:4, 1:1, 16:9).",
  },
  diagonal_action: {
    type: "diagonal_action",
    panelCount: 3,
    aspectRatios: ["16:9", "16:9", "16:9"],
    description:
      "Fast-paced action sequence with slanted dynamic cuts (3 panels: 16:9, 16:9, 16:9).",
  },
  asymmetric_story: {
    type: "asymmetric_story",
    panelCount: 3,
    aspectRatios: ["9:16", "4:3", "4:3"],
    description:
      "Tall vertical hero panel beside two stacked story panels (3 panels: 9:16, 4:3, 4:3).",
  },
  grid_quad: {
    type: "grid_quad",
    panelCount: 4,
    aspectRatios: ["3:4", "3:4", "3:4", "3:4"],
    description: "Classic 2x2 comic book grid for balanced dialogue & pacing (4 panels: 3:4 each).",
  },
  manga_five: {
    type: "manga_five",
    panelCount: 5,
    aspectRatios: ["16:9", "1:1", "1:1", "3:4", "3:4"],
    description:
      "Dynamic 5-panel graphic novel page: top establishing banner (16:9), two middle square panels (1:1), two bottom vertical panels (3:4).",
  },
};

export const ALL_LAYOUT_TYPES: LayoutType[] = Object.keys(LAYOUT_SPECS) as LayoutType[];

export function formatPanelFileName(pageNumber: number, panelIndex: number): string {
  const paddedPage = String(pageNumber).padStart(2, "0");
  return `p${paddedPage}_${panelIndex}.png`;
}

export function formatCharacterFileName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") + ".png"
  );
}

export function formatCharacterPortraitFileName(name: string): string {
  return formatCharacterFileName(name).replace(/\.png$/, "_portrait.png");
}
