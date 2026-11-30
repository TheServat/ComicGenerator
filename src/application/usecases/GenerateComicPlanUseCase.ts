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
    const existingBible = this.repo.loadBookCharacterBible();
    this.onLog?.(`Loaded ${rawFiles.length} markdown prompt file(s). Designing comic plan...`);

    const draft = await this.planner.buildComicPlan(rawFiles, config, existingBible);
    this.onLog?.("Running Persian comic lettering, poetry & layout verification pass...");
    const verified = await this.planner.proofreadPlan(draft);

    const { plan, warnings } = normalizeAndValidatePlan(verified);

    // Merge into book-level Character Bible for cross-volume consistency
    const mergedMap = new Map(existingBible.map((c) => [c.name, c]));
    let nextId = existingBible.length + 1;
    const syncedVolumeBible = plan.characterBible.map((c) => {
      const existing = mergedMap.get(c.name);
      if (existing) return existing;
      const created = { ...c, id: `char_${nextId++}` };
      mergedMap.set(created.name, created);
      return created;
    });
    plan.characterBible = syncedVolumeBible;
    this.repo.saveBookCharacterBible(Array.from(mergedMap.values()));

    this.repo.saveMasterPlan(plan);
    this.onLog?.("Saved verified comic plan to output/master-plan.json.");

    return { plan, warnings, fromCache: false };
  }
}
