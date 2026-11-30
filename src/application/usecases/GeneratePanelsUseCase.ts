import { buildCharacterPrompts } from "../../domain/comic/characterPrompts";
import {
  formatCharacterFileName,
  formatCharacterPortraitFileName,
} from "../../domain/comic/layouts";
import { IComicRepository } from "../../domain/ports/IComicRepository";
import { IImageGeneratorPort, ReferenceImage } from "../../domain/ports/IImageGeneratorPort";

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
      const prompts = buildCharacterPrompts(ch);
      const specs = [
        {
          kind: "portrait",
          file: formatCharacterPortraitFileName(ch.name),
          aspectRatio: "1:1" as const,
          prompt: prompts.portraitPrompt,
        },
        {
          kind: "full-body",
          file: formatCharacterFileName(ch.name),
          aspectRatio: "3:4" as const,
          prompt: prompts.fullBodyPrompt,
        },
      ];

      for (const spec of specs) {
        if (this.repo.characterImageExists(spec.file)) {
          this.onLog?.(
            `Character "${ch.name}" (${spec.kind}) already exists (${spec.file}), skipping.`,
          );
          continue;
        }

        try {
          this.onLog?.(`Generating character ${spec.kind}: ${ch.name}...`);
          const res = await this.imageGen.generateImage({
            prompt: `${config.masterStyle}. ${spec.prompt}`,
            negativePrompt: config.negativePrompt,
            aspectRatio: spec.aspectRatio,
          });
          this.repo.saveCharacterImage(spec.file, res.base64);
          this.onLog?.(`Saved character ${spec.kind}: output/characters/${spec.file}`);
          generated++;
        } catch (err: any) {
          this.onLog?.(`Failed character "${ch.name}" (${spec.kind}): ${err.message}`);
          failed++;
        }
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
          const portraitImg = this.repo.loadCharacterImage(
            formatCharacterPortraitFileName(charName),
          );
          if (portraitImg) {
            references.push({ ...portraitImg, label: `${charName}_portrait` });
          }
          const fullBodyImg = this.repo.loadCharacterImage(formatCharacterFileName(charName));
          if (fullBodyImg) {
            references.push({ ...fullBodyImg, label: `${charName}_full_body` });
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
