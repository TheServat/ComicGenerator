import { CharacterProfile, MasterPlan, ProjectConfig, RawPromptFile } from "../comic/types";

export interface ILLMPlannerPort {
  buildComicPlan(
    rawFiles: RawPromptFile[],
    config: ProjectConfig,
    existingCharacters?: CharacterProfile[],
  ): Promise<MasterPlan>;
  proofreadPlan(draft: MasterPlan): Promise<MasterPlan>;
}
