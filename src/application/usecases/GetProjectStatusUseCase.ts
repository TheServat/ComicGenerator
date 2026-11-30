import { formatCharacterFileName } from "../../domain/comic/layouts";
import { ProjectStatus, RawPromptFile } from "../../domain/comic/types";
import { IComicRepository } from "../../domain/ports/IComicRepository";

export class GetProjectStatusUseCase {
  constructor(private readonly repo: IComicRepository) {}

  execute(): ProjectStatus {
    const config = this.repo.loadProjectConfig();
    let promptFiles: RawPromptFile[] = [];
    try {
      promptFiles = this.repo.loadPromptFiles();
    } catch {
      promptFiles = [];
    }

    const plan = this.repo.loadMasterPlan();
    const allPanels = plan ? plan.pages.flatMap((p) => p.panels) : [];
    const allChars = plan ? plan.characterBible || [] : [];

    const generatedPanels: string[] = [];
    const missingPanels: string[] = [];
    for (const panel of allPanels) {
      if (this.repo.panelExists(panel.fileName)) {
        generatedPanels.push(panel.fileName);
      } else {
        missingPanels.push(panel.fileName);
      }
    }

    const generatedCharacters: string[] = [];
    const missingCharacters: string[] = [];
    for (const ch of allChars) {
      const file = formatCharacterFileName(ch.name);
      if (this.repo.characterImageExists(file)) {
        generatedCharacters.push(ch.name);
      } else {
        missingCharacters.push(ch.name);
      }
    }

    const { bookSlug, volumeSlug } = this.repo.getActiveSelection();
    return {
      bookSlug,
      volumeSlug,
      promptFiles,
      hasMasterPlan: this.repo.hasMasterPlan(),
      hasFlowBundle: this.repo.hasFlowBundle(),
      hasHtmlBook: this.repo.hasHtmlBook(config.outputHtmlName),
      totalPages: plan?.pages.length ?? 0,
      totalPanels: allPanels.length,
      totalCharacters: allChars.length,
      generatedPanels,
      missingPanels,
      generatedCharacters,
      missingCharacters,
    };
  }
}
