import { formatCharacterFileName } from "../../domain/comic/layouts";
import { IComicRepository } from "../../domain/ports/IComicRepository";
import {
  IImageGeneratorPort,
  ReferenceImage,
} from "../../domain/ports/IImageGeneratorPort";

export class GeneratePanelsUseCase {
  constructor(
    private readonly repo: IComicRepository,
    private readonly imageGen: IImageGeneratorPort,
    private readonly onLog?: (msg: string) => void,
  ) {}

  async generateMissingCharacters(): Promise<{ generated: number; failed: number }> {
    const plan = this.repo.loadMasterPlan();
    if (!plan) throw new Error("Master plan not found.");
    const config = this.repo.loadProjectConfig();

    let generated = 0;
    let failed = 0;

    for (const ch of plan.characterBible) {
      const file = formatCharacterFileName(ch.name);
      if (this.repo.characterImageExists(file)) {
        this.onLog?.(`Character "${ch.name}" already exists (${file}), skipping.`);
        continue;
      }

      try {
        this.onLog?.(`Generating character sheet: ${ch.name}...`);
        const prompt = `${config.masterStyle}. ${ch.flowIngredientPrompt}`;
        const res = await this.imageGen.generateImage({
          prompt,
          negativePrompt: config.negativePrompt,
          aspectRatio: "3:4",
        });
        this.repo.saveCharacterImage(file, res.base64);
        this.onLog?.(`Saved character sheet: output/characters/${file}`);
        generated++;
      } catch (err: any) {
        this.onLog?.(`Failed character "${ch.name}": ${err.message}`);
        failed++;
      }
    }

    return { generated, failed };
  }

  async generateMissingPanels(onlyPage?: number): Promise<{ generated: number; failed: number }> {
    const plan = this.repo.loadMasterPlan();
    if (!plan) throw new Error("Master plan not found.");
    const config = this.repo.loadProjectConfig();

    let generated = 0;
    let failed = 0;
    let prevPanelFile: string | null = null;

    for (const page of plan.pages) {
      if (onlyPage !== undefined && page.pageNumber !== onlyPage) {
        if (page.panels.length > 0) {
          prevPanelFile = page.panels[page.panels.length - 1].fileName;
        }
        continue;
      }

      for (const panel of page.panels) {
        if (this.repo.panelExists(panel.fileName)) {
          this.onLog?.(`Panel ${panel.fileName} already exists, skipping.`);
          prevPanelFile = panel.fileName;
          continue;
        }

        const references: ReferenceImage[] = [];
        for (const charName of panel.charactersToTag) {
          const charImg = this.repo.loadCharacterImage(formatCharacterFileName(charName));
          if (charImg) {
            references.push({ ...charImg, label: charName });
          }
        }
        if (panel.chainPreviousPanel && prevPanelFile) {
          const prevImg = this.repo.loadPanelImage(prevPanelFile);
          if (prevImg) {
            references.push({ ...prevImg, label: "previous_panel" });
          }
        }

        let success = false;
        const maxAttempts = Math.max(1, config.qaRules.maxAutoRetries + 1);

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          try {
            const corrective =
              attempt > 1
                ? ` STRICT CORRECTION #${attempt - 1}: Single full-bleed comic panel ONLY. Zero borders, zero text, zero speech bubbles, zero split panels.`
                : "";
            const fullPrompt = `${config.masterStyle}. ${panel.imagePrompt}. Continuity: ${panel.continuityNote}.${corrective}`;

            const res = await this.imageGen.generateImage({
              prompt: fullPrompt,
              negativePrompt: config.negativePrompt,
              aspectRatio: panel.aspectRatio,
              references,
            });

            this.onLog?.(`Running Visual QA for ${panel.fileName} (attempt ${attempt})...`);
            const qa = await this.imageGen.verifyVisualQA({
              base64: res.base64,
              mimeType: res.mimeType,
              rules: config.qaRules,
              contextPrompt: panel.imagePrompt,
            });

            if (qa.passed || attempt === maxAttempts) {
              this.repo.savePanelImage(panel.fileName, res.base64);
              this.onLog?.(
                qa.passed
                  ? `✅ ${panel.fileName} passed QA and saved!`
                  : `⚠️ ${panel.fileName} saved after max retries (QA note: ${qa.reason || "none"})`,
              );
              generated++;
              success = true;
              break;
            } else {
              this.onLog?.(`❌ ${panel.fileName} failed QA: ${qa.reason}. Retrying...`);
            }
          } catch (err: any) {
            this.onLog?.(`Error generating ${panel.fileName}: ${err.message}`);
            if (attempt === maxAttempts) break;
          }
        }

        if (!success) failed++;
        prevPanelFile = panel.fileName;
      }
    }

    return { generated, failed };
  }
}
