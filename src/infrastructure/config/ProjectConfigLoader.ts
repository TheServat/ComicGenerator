import { ProjectConfig } from "../../domain/comic/types";

export const DEFAULT_PROJECT_CONFIG: ProjectConfig = {
  seriesTitle: "شاهنامه",
  issueBadge: "جلد اول",
  publisherBadge: "نشر اسطوره",
  priceTag: "نسخه کلکسیونی",
  targetPages: 52,
  masterStyle:
    "Vibrant modern epic adventure graphic novel art for young readers (ages 10-16), expressive dynamic characters, rich luminous cinematic colors, clean crisp ink outlines, awe-inspiring ancient Persian mythic atmosphere, heroic storytelling energy, dramatic warm-and-cool lighting.",
  negativePrompt:
    "text, letters, typography, speech bubbles, captions, watermark, signature, white borders, black frames, comic panel borders, split panels, cropped head, deformed hands, extra limbs, gore, blood, graphic violence, horror, grotesque monsters, disturbing imagery, nudity, revealing outfits",
  qaRules: {
    forbidText: true,
    forbidBorders: true,
    strictCharacterMatch: true,
    maxAutoRetries: 2,
  },
  outputHtmlName: "volume-1.html",
};
