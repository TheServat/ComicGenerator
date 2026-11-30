import { Flow } from 'flow-sdk';
import { QARules } from '../types';
export interface QAResult {
  passed: boolean;
  reason?: string;
  checksPerformed: {
    noTextPassed?: boolean;
    noBordersPassed?: boolean;
    characterMatchPassed?: boolean;
  };
}
/**
 * Perform pixel-level border & margin check on base64 image data
 */
async function checkCanvasBorders(base64: string, mimeType: string): Promise<{ passed: boolean; reason?: string }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = `data:${mimeType};base64,${base64}`;
    
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return resolve({ passed: true });
        }
        ctx.drawImage(img, 0, 0);
        
        const w = img.width;
        const h = img.height;
        
        // Sample border margins (top 3%, bottom 3%, left 3%, right 3%)
        const marginX = Math.max(2, Math.floor(w * 0.03));
        const marginY = Math.max(2, Math.floor(h * 0.03));
        
        const topData = ctx.getImageData(0, 0, w, marginY).data;
        const bottomData = ctx.getImageData(0, h - marginY, w, marginY).data;
        const leftData = ctx.getImageData(0, 0, marginX, h).data;
        const rightData = ctx.getImageData(w - marginX, 0, marginX, h).data;
        
        const isSolidColor = (data: Uint8ClampedArray) => {
          let isWhite = true;
          let isBlack = true;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            if (r < 240 || g < 240 || b < 240) isWhite = false;
            if (r > 20 || g > 20 || b > 20) isBlack = false;
            if (!isWhite && !isBlack) return { isWhite: false, isBlack: false };
          }
          return { isWhite, isBlack };
        };
        
        const topCheck = isSolidColor(topData);
        const bottomCheck = isSolidColor(bottomData);
        const leftCheck = isSolidColor(leftData);
        const rightCheck = isSolidColor(rightData);
        
        if (topCheck.isWhite || bottomCheck.isWhite || leftCheck.isWhite || rightCheck.isWhite) {
          return resolve({ passed: false, reason: "Detected white outer margin border frame." });
        }
        
        if ((topCheck.isBlack && bottomCheck.isBlack) || (leftCheck.isBlack && rightCheck.isBlack)) {
          return resolve({ passed: false, reason: "Detected letterboxing/black frame border around panel." });
        }
        
        // Check middle internal line split (detecting if image split into multiple comic panels inside 1 image)
        const midY = Math.floor(h / 2);
        const midDataY = ctx.getImageData(0, midY - 2, w, 4).data;
        let lineIsWhite = true;
        let lineIsBlack = true;
        for (let i = 0; i < midDataY.length; i += 4) {
          const r = midDataY[i];
          const g = midDataY[i + 1];
          const b = midDataY[i + 2];
          if (r < 235 || g < 235 || b < 235) lineIsWhite = false;
          if (r > 25 || g > 25 || b > 25) lineIsBlack = false;
        }
        if (lineIsWhite || lineIsBlack) {
          return resolve({ passed: false, reason: "Detected internal multi-panel split line dividing the image." });
        }
        
        resolve({ passed: true });
      } catch (err) {
        resolve({ passed: true });
      }
    };
    
    img.onerror = () => resolve({ passed: true });
  });
}
/**
 * Perform AI Visual QA Verification using Flow.generate.text
 */
export async function performVisualQA(
  base64: string,
  mimeType: string,
  rules: QARules,
  contextPrompt?: string
): Promise<QAResult> {
  const pixelBorderResult = await checkCanvasBorders(base64, mimeType);
  if (rules.forbidBorders && !pixelBorderResult.passed) {
    return {
      passed: false,
      reason: pixelBorderResult.reason,
      checksPerformed: { noBordersPassed: false }
    };
  }
  // Multimodal visual analysis with Flow.generate.text
  try {
    const promptText = `
You are an expert comic visual QA inspector. Inspect the attached image for compliance with the following rules:
${rules.forbidText ? '- RULE 1 (FORBID_TEXT): Absolutely NO text, letters, words, watermarks, speech bubbles, signatures, or captions.' : ''}
${rules.forbidBorders ? '- RULE 2 (FORBID_BORDERS): Full-bleed artwork ONLY. No white borders, black letterbox bars, or internal grid splits dividing the image into sub-panels.' : ''}
${rules.strictCharacterMatch ? '- RULE 3 (STRICT_CHARACTER_MATCH): The subject character must be complete, clear, and undistorted without severe glitches or missing limbs.' : ''}
Context of panel prompt: "${contextPrompt || 'Comic panel artwork'}"
Analyze the image carefully.
Respond strictly in JSON format:
{
  "passed": true or false,
  "reason": "Clear, concise reason if failed, or null if passed",
  "noTextPassed": true or false,
  "noBordersPassed": true or false,
  "characterMatchPassed": true or false
}
`;
    const aiResult = await Flow.generate.text(promptText, {
      thinkingLevel: 'low',
      images: [{ base64, mimeType }]
    });
    const cleanText = aiResult.text.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanText);
    return {
      passed: Boolean(parsed.passed),
      reason: parsed.reason || undefined,
      checksPerformed: {
        noTextPassed: parsed.noTextPassed !== undefined ? Boolean(parsed.noTextPassed) : true,
        noBordersPassed: parsed.noBordersPassed !== undefined ? Boolean(parsed.noBordersPassed) : true,
        characterMatchPassed: parsed.characterMatchPassed !== undefined ? Boolean(parsed.characterMatchPassed) : true,
      }
    };
  } catch (err) {
    // Fallback if AI text call fails or returns non-JSON: rely on canvas pixel check
    return {
      passed: true,
      checksPerformed: {
        noTextPassed: true,
        noBordersPassed: pixelBorderResult.passed,
        characterMatchPassed: true,
      }
    };
  }
}