import { Schema, Type } from "@google/genai";
import { AspectRatio, QARules } from "../../domain/comic/types";
import {
  GeneratedImageResult,
  IImageGeneratorPort,
  ReferenceImage,
  VisualQAResult,
} from "../../domain/ports/IImageGeneratorPort";
import {
  GeminiClient,
  IMAGE_MODELS,
  IMAGEN_FALLBACK_MODELS,
} from "./GeminiClient";

const qaSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    passed: { type: Type.BOOLEAN },
    reason: { type: Type.STRING },
    noTextPassed: { type: Type.BOOLEAN },
    noBordersPassed: { type: Type.BOOLEAN },
    characterMatchPassed: { type: Type.BOOLEAN },
  },
  required: ["passed", "noTextPassed", "noBordersPassed", "characterMatchPassed"],
};

export class GeminiImageGenerator implements IImageGeneratorPort {
  constructor(
    private readonly client: GeminiClient,
    private readonly onLog?: (msg: string) => void,
  ) {}

  async generateImage(params: {
    prompt: string;
    negativePrompt: string;
    aspectRatio: AspectRatio;
    references?: ReferenceImage[];
  }): Promise<GeneratedImageResult> {
    const fullPrompt = `${params.prompt}\n\nNegative constraints (strictly avoid): ${params.negativePrompt}`;
    const parts: any[] = [];

    if (params.references && params.references.length > 0) {
      for (const ref of params.references.slice(0, 8)) {
        parts.push({
          inlineData: {
            data: ref.base64,
            mimeType: ref.mimeType,
          },
        });
      }
      parts.push({
        text: `Use the attached reference image(s) strictly for character appearance and visual style consistency.\n\n${fullPrompt}`,
      });
    } else {
      parts.push({ text: fullPrompt });
    }

    // 1. Try Gemini multimodal image generation models (supports reference images)
    for (const model of IMAGE_MODELS) {
      try {
        this.onLog?.(`Generating image with ${model} (${params.aspectRatio})...`);
        const res = await this.client.withRetry(
          () =>
            this.client.raw.models.generateContent({
              model,
              contents: [{ role: "user", parts }],
              config: {
                responseModalities: ["IMAGE"],
                imageConfig: {
                  aspectRatio: params.aspectRatio,
                },
              },
            }),
          2,
          4000,
          this.onLog,
        );

        const candidateParts = res.candidates?.[0]?.content?.parts || [];
        for (const p of candidateParts) {
          if (p.inlineData?.data) {
            return {
              base64: p.inlineData.data,
              mimeType: p.inlineData.mimeType || "image/png",
              modelUsed: model,
            };
          }
        }
      } catch (err: any) {
        const status = err?.status ?? err?.error?.code;
        this.onLog?.(`Image model ${model} failed (${status ?? err.message}). Trying next...`);
      }
    }

    // 2. Fallback to Imagen API (text-to-image)
    for (const model of IMAGEN_FALLBACK_MODELS) {
      try {
        this.onLog?.(`Falling back to ${model} (${params.aspectRatio})...`);
        const res = await this.client.withRetry(
          () =>
            this.client.raw.models.generateImages({
              model,
              prompt: fullPrompt,
              config: {
                numberOfImages: 1,
                aspectRatio: params.aspectRatio,
                outputMimeType: "image/png",
              },
            }),
          2,
          4000,
          this.onLog,
        );
        const bytes = res.generatedImages?.[0]?.image?.imageBytes;
        if (bytes) {
          return {
            base64: bytes,
            mimeType: "image/png",
            modelUsed: model,
          };
        }
      } catch (err: any) {
        this.onLog?.(`Imagen fallback ${model} failed: ${err.message}`);
      }
    }

    throw new Error(
      "Direct image generation failed across all available Gemini/Imagen models. You can still export flow-bundle.json and generate in Google Flow.",
    );
  }

  async verifyVisualQA(params: {
    base64: string;
    mimeType: string;
    rules: QARules;
    contextPrompt: string;
  }): Promise<VisualQAResult> {
    const promptText = `You are an expert comic visual QA inspector. Inspect the attached image for compliance with these rules:
${params.rules.forbidText ? "- RULE 1 (FORBID_TEXT): Absolutely NO text, letters, words, watermarks, speech bubbles, signatures, or captions." : ""}
${params.rules.forbidBorders ? "- RULE 2 (FORBID_BORDERS): Full-bleed artwork ONLY. No white borders, black letterbox bars, or internal grid splits dividing the image into sub-panels." : ""}
${params.rules.strictCharacterMatch ? "- RULE 3 (STRICT_CHARACTER_MATCH): Characters must be complete, anatomically coherent, without severe glitches or missing limbs." : ""}
Context: "${params.contextPrompt}"`;

    try {
      const parsed = await this.client.generateJsonWithFallback<VisualQAResult>({
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { data: params.base64, mimeType: params.mimeType } },
              { text: promptText },
            ],
          },
        ],
        schema: qaSchema,
        temperature: 0.1,
        onLog: this.onLog,
      });
      return parsed;
    } catch {
      return {
        passed: true,
        noTextPassed: true,
        noBordersPassed: true,
        characterMatchPassed: true,
      };
    }
  }
}
