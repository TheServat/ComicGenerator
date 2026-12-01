import { Schema, Type } from "@google/genai";
import { buildPlannerChronologyDirective } from "../../domain/comic/chronology";
import { ALL_LAYOUT_TYPES, LAYOUT_SPECS } from "../../domain/comic/layouts";
import {
  CharacterProfile,
  ComicPage,
  MasterPlan,
  ProjectConfig,
  RawPromptFile,
} from "../../domain/comic/types";
import { ILLMPlannerPort } from "../../domain/ports/ILLMPlannerPort";
import { GeminiClient } from "./GeminiClient";

const pageSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    sourceFile: { type: Type.STRING },
    pageNumber: { type: Type.INTEGER },
    layoutType: {
      type: Type.STRING,
      enum: ALL_LAYOUT_TYPES,
    },
    shahnamehPoem: {
      type: Type.OBJECT,
      properties: {
        hemistich1: { type: Type.STRING },
        hemistich2: { type: Type.STRING },
      },
      required: ["hemistich1", "hemistich2"],
    },
    panels: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          panelIndex: { type: Type.INTEGER },
          fileName: {
            type: Type.STRING,
            description: "Exact PNG filename like p01_1.png, p02_1.png.",
          },
          aspectRatio: {
            type: Type.STRING,
            enum: ["3:4", "16:9", "4:3", "1:1", "9:16"],
          },
          charactersToTag: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          continuityNote: { type: Type.STRING },
          imagePrompt: {
            type: Type.STRING,
            description:
              "Detailed English prompt for full-bleed comic panel art. Strictly no text, no speech bubbles, no borders.",
          },
          chainPreviousPanel: {
            type: Type.BOOLEAN,
          },
          narrationBox: {
            type: Type.STRING,
            description:
              "Optional vivid Persian narrator caption (18 to 34 words, proper ZWNJ نیم‌فاصله).",
          },
          speechBubbles: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speaker: { type: Type.STRING },
                text: {
                  type: Type.STRING,
                  description:
                    "Engaging full-sentence Persian comic dialogue for ages 10-16 (14 to 30 words, proper ZWNJ).",
                },
                type: {
                  type: Type.STRING,
                  enum: [
                    "speech",
                    "shout",
                    "thought",
                    "whisper",
                    "royal",
                    "magic",
                    "villain",
                    "fear",
                    "telepathy",
                  ],
                },
                position: {
                  type: Type.STRING,
                  enum: ["top-right", "top-left", "bottom-right", "bottom-left"],
                },
                tailDirection: {
                  type: Type.STRING,
                  enum: ["left", "right"],
                },
              },
              required: ["speaker", "text", "type", "position", "tailDirection"],
            },
          },
          sfx: {
            type: Type.STRING,
            description: "Optional Persian comic sound effect (1-2 words).",
          },
        },
        required: [
          "panelIndex",
          "fileName",
          "aspectRatio",
          "charactersToTag",
          "continuityNote",
          "imagePrompt",
          "speechBubbles",
        ],
      },
    },
  },
  required: ["sourceFile", "pageNumber", "layoutType", "shahnamehPoem", "panels"],
};

const setupAndBatchSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    volumeTitle: { type: Type.STRING },
    storyGapsFixed: { type: Type.ARRAY, items: { type: Type.STRING } },
    characterBible: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          visualDescription: { type: Type.STRING },
          flowIngredientPrompt: { type: Type.STRING },
        },
        required: ["name", "visualDescription", "flowIngredientPrompt"],
      },
    },
    pages: { type: Type.ARRAY, items: pageSchema },
  },
  required: ["volumeTitle", "storyGapsFixed", "characterBible", "pages"],
};

const batchPagesSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    pages: { type: Type.ARRAY, items: pageSchema },
  },
  required: ["pages"],
};

export class GeminiComicPlanner implements ILLMPlannerPort {
  constructor(
    private readonly client: GeminiClient,
    private readonly onLog?: (msg: string) => void,
  ) {}

  async buildComicPlan(
    rawFiles: RawPromptFile[],
    config: ProjectConfig,
    existingCharacters: CharacterProfile[] = [],
  ): Promise<MasterPlan> {
    const targetPages = Math.max(rawFiles.length, config.targetPages || 16);
    const batchSize = 4;

    const layoutRules = Object.values(LAYOUT_SPECS)
      .map(
        (spec) =>
          `- "${spec.type}": EXACTLY ${spec.panelCount} panel(s) -> [${spec.aspectRatios.join(", ")}] (${spec.description})`,
      )
      .join("\n");

    const compiledInput = rawFiles
      .map((f) => `--- CHAPTER BEAT ${f.order} (${f.fileName}) ---\n${f.content}`)
      .join("\n\n");

    const existingBibleText =
      existingCharacters.length > 0
        ? `\nEXISTING BOOK CHARACTER BIBLE (CRITICAL: Reuse EXACT name, visualDescription, and flowIngredientPrompt for recurring characters. Only add new characters):\n${JSON.stringify(existingCharacters, null, 2)}\n`
        : "";

    const firstEnd = Math.min(batchSize, targetPages);
    const chronologyDirective = buildPlannerChronologyDirective(
      config.seriesTitle,
      config.issueBadge,
      compiledInput,
    );
    this.onLog?.(`Planning Pages 1–${firstEnd} of ${targetPages} (plus Character Bible)...`);

    const firstPrompt = `You are an elite graphic novel writer, comic letterer, storyboard artist, and Shahnameh scholar.
Series: "${config.seriesTitle}" (${config.issueBadge}).
Master Art Direction: ${config.masterStyle}
${existingBibleText}
Story Beats to adapt into a FULL ${targetPages}-PAGE comic book:
${compiledInput}

TASK: Generate "volumeTitle" (in natural Persian), "storyGapsFixed", "characterBible" (for the entire volume), AND ONLY Pages 1 through ${firstEnd} (out of ${targetPages} total pages).
- Page 1 MUST be "splash_cover" (1 panel: 3:4, empty speechBubbles, empty narrationBox).
- Pace the story naturally across ${targetPages} total pages so Pages 1–${firstEnd} cover the opening ~${Math.round((firstEnd / targetPages) * 100)}% of the volume.
- Use varied layouts across pages:
${layoutRules}
- TARGET AUDIENCE (AGES 10–16): Write energetic, vivid, heroic, easy-to-follow full-sentence Persian dialogue (14–30 words) in speechBubbles and literary narrationBox (18–34 words) with proper ZWNJ (نیم‌فاصله) that excites young readers, while preserving ONE authentic Ferdowsi Shahnameh couplet per page.
- Vary camera angles across consecutive panels — never repeat the same camera angle back-to-back.
${chronologyDirective}`;

    const firstResult = await this.client.generateJsonWithFallback<MasterPlan>({
      contents: firstPrompt,
      schema: setupAndBatchSchema,
      temperature: 0.35,
      onLog: this.onLog,
    });

    const allPages: ComicPage[] = [...firstResult.pages];

    for (let start = firstEnd + 1; start <= targetPages; start += batchSize) {
      const end = Math.min(start + batchSize - 1, targetPages);
      this.onLog?.(`Planning Pages ${start}–${end} of ${targetPages}...`);

      const prevSummary = allPages
        .slice(-2)
        .map(
          (p) =>
            `Page ${p.pageNumber} (${p.layoutType}): ${p.panels.map((pn) => pn.continuityNote).join(" | ")}`,
        )
        .join("\n");

      const nextPrompt = `Continue building the ${targetPages}-page comic book "${config.seriesTitle} — ${firstResult.volumeTitle}".
Story Beats:
${compiledInput}

Locked Character Bible (use EXACT character names):
${JSON.stringify(firstResult.characterBible, null, 2)}

Previous pages ended at:
${prevSummary}

TASK: Generate ONLY Pages ${start} through ${end} (out of ${targetPages} total pages), pacing the remaining story cleanly to reach a dramatic climax/ending at Page ${targetPages}.
Layout rules (CRITICAL - match exact panel count and aspect ratios):
${layoutRules}
${chronologyDirective}
Write rich multi-turn Persian speechBubbles (14–30 words), vivid narrationBox (18–34 words), bold SFX, and ONE authentic Shahnameh couplet per page.`;

      const batchRes = await this.client.generateJsonWithFallback<{ pages: ComicPage[] }>({
        contents: nextPrompt,
        schema: batchPagesSchema,
        temperature: 0.35,
        onLog: this.onLog,
      });

      allPages.push(...batchRes.pages);
    }

    return {
      volumeTitle: firstResult.volumeTitle,
      storyGapsFixed: firstResult.storyGapsFixed,
      characterBible: firstResult.characterBible,
      pages: allPages,
    };
  }

  async proofreadPlan(draft: MasterPlan): Promise<MasterPlan> {
    const layoutRules = Object.values(LAYOUT_SPECS)
      .map(
        (spec) => `- ${spec.type}: ${spec.panelCount} panel(s) (${spec.aspectRatios.join(", ")})`,
      )
      .join("\n");
    const chronologyDirective = buildPlannerChronologyDirective(
      draft.volumeTitle,
      "",
      draft.storyGapsFixed.join(" "),
    );

    const verifiedPages: ComicPage[] = [];
    const batchSize = 4;

    for (let i = 0; i < draft.pages.length; i += batchSize) {
      const slice = draft.pages.slice(i, i + batchSize);
      const startPage = slice[0]?.pageNumber ?? i + 1;
      const endPage = slice[slice.length - 1]?.pageNumber ?? i + slice.length;
      this.onLog?.(`Proofreading Pages ${startPage}–${endPage}...`);

      const prompt = `You are a strict Persian literary editor, comic letterer, and Shahnameh scholar.
Verify and fix the pages below, returning JSON with the exact same schema:
1. Verify every "shahnamehPoem" is an authentic, un-mixed couplet from Ferdowsi's Shahnameh with zero spelling errors.
2. Proofread all Persian "speechBubbles" (14–30 words), "narrationBox" (18–34 words), and "sfx" for natural dramatic tone, zero typos, zero duplicated boilerplate tails, and proper ZWNJ (نیم‌فاصله).
3. Ensure Page 1 ("splash_cover") has empty speechBubbles and empty narrationBox.
4. Verify panel counts and aspect ratios strictly match each page's "layoutType":
${layoutRules}
5. Ensure filenames follow p01_1.png, p02_1.png, etc.
6. Remove any chronological anachronism in imagePrompts (e.g. clothing, fire, metal, or architecture before the page where they are invented) and remove any negative-word leakage or "border"/"no text" inside positive imagePrompts:
${chronologyDirective}

Pages JSON:
${JSON.stringify({ pages: slice }, null, 2)}`;

      const res = await this.client.generateJsonWithFallback<{ pages: ComicPage[] }>({
        contents: prompt,
        schema: batchPagesSchema,
        temperature: 0.1,
        onLog: this.onLog,
      });
      verifiedPages.push(...res.pages);
    }

    return {
      ...draft,
      pages: verifiedPages,
    };
  }
}
