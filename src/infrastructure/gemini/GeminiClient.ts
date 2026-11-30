import { GoogleGenAI, Schema } from "@google/genai";

export const TEXT_MODELS = [
  "gemini-3.6-flash",
  "gemini-2.5-flash",
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
];

export const IMAGE_MODELS = ["gemini-2.5-flash-image", "gemini-2.0-flash-preview-image-generation"];

export const IMAGEN_FALLBACK_MODELS = ["imagen-3.0-generate-002"];

export class GeminiClient {
  private readonly ai: GoogleGenAI;

  constructor(apiKey?: string) {
    const key = apiKey || process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is missing. Please set it in your .env file.");
    }
    this.ai = new GoogleGenAI({ apiKey: key, httpOptions: { timeout: 180000 } });
  }

  get raw(): GoogleGenAI {
    return this.ai;
  }

  async withRetry<T>(
    fn: () => Promise<T>,
    maxRetries = 3,
    baseDelayMs = 4000,
    onRetry?: (msg: string) => void,
  ): Promise<T> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error: any) {
        const status = error?.status ?? error?.error?.code;
        const causeCode = error?.cause?.code;
        const isNetworkTransient =
          error?.name === "AbortError" ||
          error?.message?.includes("fetch failed") ||
          causeCode === "UND_ERR_CONNECT_TIMEOUT" ||
          causeCode === "ETIMEDOUT" ||
          causeCode === "ECONNRESET";
        const isTransient = status === 503 || status === 429 || isNetworkTransient;
        if (!isTransient || attempt === maxRetries) throw error;

        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        onRetry?.(
          `Network/API busy (${status || causeCode || "fetch failed"}). Retrying in ${delay / 1000}s (attempt ${attempt}/${maxRetries})...`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
    throw new Error("Max retries reached.");
  }

  async generateJsonWithFallback<T>(params: {
    contents: any;
    schema: Schema;
    temperature: number;
    onLog?: (msg: string) => void;
  }): Promise<T> {
    for (const model of TEXT_MODELS) {
      try {
        params.onLog?.(`Using text model: ${model}...`);
        const response = await this.withRetry(
          () =>
            this.ai.models.generateContent({
              model,
              contents: params.contents,
              config: {
                responseMimeType: "application/json",
                responseSchema: params.schema,
                temperature: params.temperature,
              },
            }),
          3,
          4000,
          params.onLog,
        );
        if (!response.text) throw new Error("Empty JSON response from Gemini.");
        return JSON.parse(response.text) as T;
      } catch (error: any) {
        const status = error?.status ?? error?.error?.code;
        if (status === 503 || status === 404 || status === 400) {
          params.onLog?.(`Model ${model} unavailable (${status}). Switching to next fallback...`);
          continue;
        }
        throw error;
      }
    }
    throw new Error("All text models failed or returned unavailable.");
  }
}
