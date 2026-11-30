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

  async execute(trimSize: PdfTrimSize): Promise<string> {
    const config = this.repo.loadProjectConfig();
    const htmlPath = this.buildBook.execute();
    const { outputDir } = this.repo.getPaths();
    const baseName = path.basename(config.outputHtmlName, path.extname(config.outputHtmlName));
    const pdfPath = path.join(outputDir, `${baseName}-${trimSize.key}.pdf`);

    return this.pdfExporter.exportToPdf({
      htmlPath,
      pdfPath,
      trimSize,
    });
  }
}
