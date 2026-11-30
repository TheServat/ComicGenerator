import { FlowBundle, MasterPlan } from "../../domain/comic/types";
import { IComicRepository } from "../../domain/ports/IComicRepository";

export class ExportFlowBundleUseCase {
  constructor(private readonly repo: IComicRepository) {}

  execute(plan?: MasterPlan): FlowBundle {
    const targetPlan = plan || this.repo.loadMasterPlan();
    if (!targetPlan) {
      throw new Error("Master plan not found. Generate the comic plan first.");
    }

    const config = this.repo.loadProjectConfig();
    const flowBundle: FlowBundle = {
      projectTitle: targetPlan.volumeTitle,
      artDirection: {
        masterStyle: config.masterStyle,
        negativePrompt: config.negativePrompt,
      },
      qaRules: config.qaRules,
      characters: targetPlan.characterBible.map((c, idx) => ({
        id: c.id || `char_${idx + 1}`,
        name: c.name,
        description: c.visualDescription,
        referencePrompt: `Full-body standing character turnaround and close-up face portrait on a clean neutral background, full figure visible head to toe, no labels, no text. ${c.flowIngredientPrompt}`,
        portraitPrompt: `Close-up front-facing head-and-shoulders character portrait on a clean neutral light-gray studio background, centered face, clear facial features, crisp comic ink linework, no text, no labels, no split screen. ${c.name}: ${c.visualDescription}`,
        fullBodyPrompt: `Full-body standing character reference on a clean neutral light-gray studio background, entire figure visible from head to toe, front-facing heroic stance, full outfit and silhouette clearly visible, crisp comic ink linework, no text, no labels, no split screen. ${c.name}: ${c.visualDescription}`,
      })),
      panels: targetPlan.pages.flatMap((page) =>
        page.panels.map((panel) => ({
          id: `p${page.pageNumber}_${panel.panelIndex}`,
          pageNumber: page.pageNumber,
          layoutType: page.layoutType,
          panelIndex: panel.panelIndex,
          fileName: panel.fileName,
          aspectRatio: panel.aspectRatio,
          charactersToUse: panel.charactersToTag,
          continuityNote: panel.continuityNote,
          chainPreviousPanel: panel.chainPreviousPanel ?? panel.panelIndex > 1,
          prompt: `Full-bleed single comic panel artwork, edge-to-edge illustration with no borders or margins. ${panel.imagePrompt}`,
        })),
      ),
    };

    this.repo.saveFlowBundle(flowBundle);
    return flowBundle;
  }
}
