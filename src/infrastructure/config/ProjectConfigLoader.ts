import { ProjectConfig } from "../../domain/comic/types";

export const DEFAULT_PROJECT_CONFIG: ProjectConfig = {
  seriesTitle: "شاهنامه",
  issueBadge: "جلد اول",
  publisherBadge: "نشر اسطوره",
  priceTag: "نسخه کلکسیونی",
  targetPages: 16,
  masterStyle:
    "Gritty modern epic comic book art, highly detailed illustration, rich cinematic colors, crisp ink outlines, natural textures, ancient Persian historical aesthetic, dramatic lighting.",
  negativePrompt:
    "text, letters, typography, speech bubbles, captions, watermark, signature, white borders, black frames, comic panel borders, split panels, cropped head, deformed hands, extra limbs",
  qaRules: {
    forbidText: true,
    forbidBorders: true,
    strictCharacterMatch: true,
    maxAutoRetries: 2,
  },
  outputHtmlName: "volume-1.html",
};
