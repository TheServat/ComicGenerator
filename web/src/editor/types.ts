import type { BubbleType } from "../../../src/domain/comic/types";
import type { StatusResponse } from "../types";

export type PlanPage = NonNullable<StatusResponse["plan"]>["pages"][number];
export type PlanPanel = PlanPage["panels"][number];
export type PlanBubble = PlanPanel["speechBubbles"][number];

export interface ElementStyle {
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

export interface CustomItem {
  id: string;
  kind: "bubble" | "narration" | "sfx";
  text: string;
}

export interface ImageTransform {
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

export interface BookEntry {
  key: string;
  kind: "cover" | "colophon" | "foreword" | "guide" | "story" | "glossary" | "back-cover";
  navLabel: string;
  pillLabel: string;
  page?: PlanPage;
  glossaryStart?: number;
  glossaryCount?: number;
  glossaryPage?: number;
  glossaryTotalPages?: number;
}
