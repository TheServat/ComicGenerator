import { AspectRatio, QARules } from "../comic/types";

export interface ReferenceImage {
  base64: string;
  mimeType: string;
  label?: string;
}

export interface GeneratedImageResult {
  base64: string;
  mimeType: string;
  modelUsed: string;
}

export interface VisualQAResult {
  passed: boolean;
  reason?: string;
  noTextPassed: boolean;
  noBordersPassed: boolean;
  characterMatchPassed: boolean;
}

export interface IImageGeneratorPort {
  generateImage(params: {
    prompt: string;
    negativePrompt: string;
    aspectRatio: AspectRatio;
    references?: ReferenceImage[];
  }): Promise<GeneratedImageResult>;

  verifyVisualQA(params: {
    base64: string;
    mimeType: string;
    rules: QARules;
    contextPrompt: string;
  }): Promise<VisualQAResult>;
}
