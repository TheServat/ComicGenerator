import { MasterPlan, ProjectConfig, RawPromptFile } from "../comic/types";

export interface ILLMPlannerPort {
  buildComicPlan(rawFiles: RawPromptFile[], config: ProjectConfig): Promise<MasterPlan>;
  proofreadPlan(draft: MasterPlan): Promise<MasterPlan>;
}
