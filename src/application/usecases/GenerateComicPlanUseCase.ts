import { MasterPlan } from "../../domain/comic/types";
import { normalizeAndValidatePlan, ValidationIssue } from "../../domain/comic/validation";
import { IComicRepository } from "../../domain/ports/IComicRepository";
import { ILLMPlannerPort } from "../../domain/ports/ILLMPlannerPort";

export class GenerateComicPlanUseCase {
  constructor(
    private readonly repo: IComicRepository,
    private readonly planner: ILLMPlannerPort,
    private readonly onLog?: (msg: string) => void,
  ) {}

  async execute(forceRegenerate = false): Promise<{
    plan: MasterPlan;
    warnings: ValidationIssue[];
    fromCache: boolean;
  }> {
    if (!forceRegenerate) {
      const cached = this.repo.loadMasterPlan();
      const hasNewFormat =
        cached &&
        Array.isArray(cached.pages) &&
        cached.pages.length > 0 &&
        Array.isArray(cached.pages[0]?.panels?.[0]?.speechBubbles);

      if (hasNewFormat && cached) {
        const normalized = normalizeAndValidatePlan(cached);
        return { plan: normalized.plan, warnings: normalized.warnings, fromCache: true };
      }
    }

    const config = this.repo.loadProjectConfig();
    const rawFiles = this.repo.loadPromptFiles();
    this.onLog?.(`Loaded ${rawFiles.length} markdown prompt file(s). Designing comic plan...`);

    const draft = await this.planner.buildComicPlan(rawFiles, config);
    this.onLog?.("Running Persian comic lettering, poetry & layout verification pass...");
    const verified = await this.planner.proofreadPlan(draft);

    const { plan, warnings } = normalizeAndValidatePlan(verified);
    this.repo.saveMasterPlan(plan);
    this.onLog?.("Saved verified comic plan to output/master-plan.json.");

    return { plan, warnings, fromCache: false };
  }
}
