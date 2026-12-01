import { buildCharacterPrompts } from "../../domain/comic/characterPrompts";
import {
  buildBookTrailerSpec,
  buildVolumeLocations,
  enrichPanelPrompt,
  matchPanelLocation,
  selectPanelCameraShot,
} from "../../domain/comic/cinematography";
import { FlowBundle, FlowBundlePanel, MasterPlan } from "../../domain/comic/types";
import { IComicRepository } from "../../domain/ports/IComicRepository";

export class ExportFlowBundleUseCase {
  constructor(private readonly repo: IComicRepository) {}

  execute(plan?: MasterPlan): FlowBundle {
    const targetPlan = plan || this.repo.loadMasterPlan();
    if (!targetPlan) {
      throw new Error("Master plan not found. Generate the comic plan first.");
    }

    const config = this.repo.loadProjectConfig();
    const locations = buildVolumeLocations(targetPlan);
    const panels: FlowBundlePanel[] = [];
    let previousShotId: string | undefined;

    for (const page of targetPlan.pages) {
      for (const panel of page.panels) {
        const hasCharacters = panel.charactersToTag.length > 0;
        const shot = selectPanelCameraShot(
          page.pageNumber,
          panel.panelIndex,
          panel.aspectRatio,
          previousShotId,
          hasCharacters,
          panel.imagePrompt,
        );
        previousShotId = shot.id;
        const loc = matchPanelLocation(panel.imagePrompt, panel.continuityNote);

        panels.push({
          id: `p${page.pageNumber}_${panel.panelIndex}`,
          pageNumber: page.pageNumber,
          layoutType: page.layoutType,
          panelIndex: panel.panelIndex,
          fileName: panel.fileName,
          aspectRatio: panel.aspectRatio,
          cameraAngle: shot.label,
          locationId: loc?.id,
          charactersToUse: panel.charactersToTag,
          continuityNote: panel.continuityNote,
          chainPreviousPanel: panel.chainPreviousPanel ?? panel.panelIndex > 1,
          prompt: enrichPanelPrompt(panel.imagePrompt, shot, loc, hasCharacters),
          ...(page.layoutType === "splash_cover"
            ? { isStarred: true, isVariantPicker: true, variantCount: 4 }
            : {}),
        });
      }
    }

    const flowBundle: FlowBundle = {
      projectTitle: targetPlan.volumeTitle,
      creditAccount: {
        userCredits: 240,
        imageCost: 0,
        videoCost: 30,
      },
      globalStyle: {
        sourceName: "master_art_style.png",
      },
      artDirection: {
        masterStyle: config.masterStyle,
        negativePrompt: config.negativePrompt,
      },
      qaRules: config.qaRules,
      characters: targetPlan.characterBible.map((c, idx) => ({
        id: c.id || `char_${idx + 1}`,
        name: c.name,
        description: c.visualDescription,
        ...buildCharacterPrompts(c),
      })),
      locations,
      panels,
      trailer: buildBookTrailerSpec(targetPlan, config, locations),
    };

    this.repo.saveFlowBundle(flowBundle);
    return flowBundle;
  }
}
