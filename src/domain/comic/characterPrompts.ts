import { CharacterProfile } from "./types";

export interface CharacterPromptSet {
  referencePrompt: string;
  portraitPrompt: string;
  fullBodyPrompt: string;
}

/**
 * Builds consistent single-view (portrait 1:1 and full-body 3:4) prompts
 * alongside the combined referencePrompt for backward compatibility.
 */
export function buildCharacterPrompts(c: CharacterProfile): CharacterPromptSet {
  return {
    referencePrompt: `Full-body standing character turnaround and close-up face portrait on a clean neutral background, full figure visible head to toe, no labels, no text. ${c.flowIngredientPrompt}`,
    portraitPrompt: `Close-up front-facing head-and-shoulders character portrait on a clean neutral light-gray studio background, centered face, clear facial features, crisp comic ink linework, no text, no labels, no split screen. ${c.name}: ${c.visualDescription}`,
    fullBodyPrompt: `Full-body standing character reference on a clean neutral light-gray studio background, entire figure visible from head to toe, front-facing heroic stance, full outfit and silhouette clearly visible, crisp comic ink linework, no text, no labels, no split screen. ${c.name}: ${c.visualDescription}`,
  };
}
