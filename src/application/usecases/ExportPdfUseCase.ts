import * as fs from "fs";
import * as path from "path";
import { PdfTrimSize } from "../../domain/comic/pdfFormats";
import { IComicRepository } from "../../domain/ports/IComicRepository";
import { IPdfExporter } from "../../domain/ports/IPdfExporter";
import { BuildComicBookUseCase } from "./BuildComicBookUseCase";

export class ExportPdfUseCase {
  constructor(
    private readonly repo: IComicRepository,
    private readonly buildBook: BuildComicBookUseCase,
    private readonly pdfExporter: IPdfExporter,
  ) {}

  async execute(trimSize: PdfTrimSize, options?: { bleedMarks?: boolean }): Promise<string> {
    const config = this.repo.loadProjectConfig();
    const htmlPath = this.buildBook.execute();
    const { outputDir } = this.repo.getPaths();
    const baseName = path.basename(config.outputHtmlName, path.extname(config.outputHtmlName));
    const bleedSuffix = options?.bleedMarks ? "-bleed" : "";
    const pdfPath = path.join(outputDir, `${baseName}-${trimSize.key}${bleedSuffix}.pdf`);
    const layoutJsonPath = path.join(outputDir, "comic-layout.json");

    return this.pdfExporter.exportToPdf({
      htmlPath,
      pdfPath,
      trimSize,
      layoutStatePath: fs.existsSync(layoutJsonPath) ? layoutJsonPath : undefined,
      bleedMarks: options?.bleedMarks,
    });
  }
}
