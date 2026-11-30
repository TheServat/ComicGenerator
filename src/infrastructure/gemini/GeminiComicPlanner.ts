import { Schema, Type } from "@google/genai";
import { ALL_LAYOUT_TYPES, LAYOUT_SPECS } from "../../domain/comic/layouts";
import { MasterPlan, ProjectConfig, RawPromptFile } from "../../domain/comic/types";
import { ILLMPlannerPort } from "../../domain/ports/ILLMPlannerPort";
import { GeminiClient } from "./GeminiClient";

const masterPlanSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    volumeTitle: {
      type: Type.STRING,
      description: "Subtitle of the volume in natural, accurate Persian.",
    },
    storyGapsFixed: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Narrative or visual continuity gaps bridged between pages (in English).",
    },
    characterBible: {
      type: Type.ARRAY,
      description: "Character reference sheets to generate or match.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          visualDescription: { type: Type.STRING },
          flowIngredientPrompt: {
            type: Type.STRING,
            description:
              "Clean character reference sheet prompt in English (front portrait + full-body standing pose, neutral plain background).",
          },
        },
        required: ["name", "visualDescription", "flowIngredientPrompt"],
      },
    },
    pages: {
      type: Type.ARRAY,
      items: {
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
                  description:
                    "True if this panel continues directly from the previous panel's lighting/scene.",
                },
                narrationBox: {
                  type: Type.STRING,
                  description:
                    "Optional short Persian narrator caption (max 12 words). Empty string if not needed.",
                },
                speechBubbles: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      speaker: { type: Type.STRING },
                      text: {
                        type: Type.STRING,
                        description: "Punchy, dramatic Persian comic dialogue (4 to 12 words max).",
                      },
                      type: {
                        type: Type.STRING,
                        enum: ["speech", "shout", "thought", "whisper"],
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
                  description:
                    "Optional dramatic Persian comic sound effect (1-2 words, e.g., 'غُرّش!', 'شَرَق!').",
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
      },
    },
  },
  required: ["volumeTitle", "storyGapsFixed", "characterBible", "pages"],
};

export class GeminiComicPlanner implements ILLMPlannerPort {
  constructor(
    private readonly client: GeminiClient,
    private readonly onLog?: (msg: string) => void,
  ) {}

  async buildComicPlan(rawFiles: RawPromptFile[], config: ProjectConfig): Promise<MasterPlan> {
    const layoutRules = Object.values(LAYOUT_SPECS)
      .map(
        (spec) =>
          `- "${spec.type}": EXACTLY ${spec.panelCount} panel(s) -> [${spec.aspectRatios.join(", ")}] (${spec.description})`,
      )
      .join("\n");

    const compiledInput = rawFiles
      .map((f) => `--- PAGE ${f.order} (${f.fileName}) ---\n${f.content}`)
      .join("\n\n");

    const prompt = `You are an elite graphic novel writer, comic letterer, storyboard artist, and Shahnameh scholar.
Series: "${config.seriesTitle}" (${config.issueBadge}).
Master Art Direction: ${config.masterStyle}

Convert the ordered Markdown pages below into an authentic, dynamic multi-panel comic book plan.

Layout rules (CRITICAL - match exact panel count and aspect ratios):
${layoutRules}

Comic Writing & Lettering Rules (VERY IMPORTANT):
- Write like a REAL comic book, NOT a textbook!
- Use varied layouts across pages (Page 1 MUST be "splash_cover"). Use "grid_quad" or "manga_five" for rich multi-beat scenes when appropriate, or 2-3 panel dramatic layouts for epic pacing.
- Break the story across panels using punchy, dramatic Persian "speechBubbles" ("speech", "shout", "thought", "whisper") and brief "narrationBox" captions (only on panels that need narration, max 10-12 words).
- Add bold Persian "sfx" (sound effects like "غُرّش!", "چاک!", "رَعد!") on action/battle/menacing panels.
- For "shahnamehPoem", choose ONE authentic, exact Persian couplet (both hemistichs from the SAME couplet) per page.
- For "imagePrompt", write detailed English prompts leaving slight breathing room near top corners for comic lettering, and strictly NO text or speech bubbles inside the generated art.
- Set "chainPreviousPanel" to true when a panel continues the exact same scene/lighting as the previous panel.

Input pages:
${compiledInput}`;

    return this.client.generateJsonWithFallback<MasterPlan>({
      contents: prompt,
      schema: masterPlanSchema,
      temperature: 0.35,
      onLog: this.onLog,
    });
  }

  async proofreadPlan(draft: MasterPlan): Promise<MasterPlan> {
    const layoutRules = Object.values(LAYOUT_SPECS)
      .map(
        (spec) => `- ${spec.type}: ${spec.panelCount} panel(s) (${spec.aspectRatios.join(", ")})`,
      )
      .join("\n");

    const prompt = `You are a strict Persian literary editor, comic letterer, and Shahnameh scholar.
Verify and fix the JSON below, returning the corrected JSON with the exact same schema:
1. Verify every "shahnamehPoem" is an authentic, un-mixed couplet from Ferdowsi's Shahnameh with zero spelling errors.
2. Proofread all Persian "speechBubbles", "narrationBox", and "sfx" for natural dramatic tone, zero typos, and proper ZWNJ (نیم‌فاصله). Keep speech bubbles short and punchy.
3. Ensure Page 1 ("splash_cover") has empty speechBubbles and empty narrationBox.
4. Verify panel counts and aspect ratios strictly match each page's "layoutType":
${layoutRules}
5. Ensure filenames follow p01_1.png, p02_1.png, p02_2.png, etc.

Draft JSON:
${JSON.stringify(draft, null, 2)}`;

    return this.client.generateJsonWithFallback<MasterPlan>({
      contents: prompt,
      schema: masterPlanSchema,
      temperature: 0.1,
      onLog: this.onLog,
    });
  }
}
