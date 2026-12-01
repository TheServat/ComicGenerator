import * as fs from "fs";
import * as path from "path";
import { PdfTrimSize, STANDARD_PDF_TRIMS, StandardTrimKey } from "../../domain/comic/pdfFormats";
import {
  BindingKey,
  computeWrapCoverSpec,
  PAPER_STOCKS,
  PaperStockKey,
  WrapCoverSpec,
} from "../../domain/comic/printProduction";
import { WrapCoverRenderFn } from "../../domain/ports/IBookRenderer";
import { IComicRepository } from "../../domain/ports/IComicRepository";

export interface BuildWrapCoverInput {
  trim?: PdfTrimSize;
  trimKey?: StandardTrimKey;
  paperKey?: PaperStockKey;
  binding?: BindingKey;
}

export interface BuildWrapCoverResult {
  filePath: string;
  fileName: string;
  spec: WrapCoverSpec;
  paperKey: PaperStockKey;
  binding: BindingKey;
}

/**
 * Generates press-ready wrap-around cover HTML (`cover-wrap.html`) for the active volume.
 */
export class BuildWrapCoverUseCase {
  constructor(
    private readonly repo: IComicRepository,
    private readonly renderCoverHtml: WrapCoverRenderFn,
  ) {}

  execute(input: BuildWrapCoverInput = {}): BuildWrapCoverResult {
    const trimKey = input.trimKey || "us_comic";
    const trim = input.trim || STANDARD_PDF_TRIMS[trimKey] || STANDARD_PDF_TRIMS.us_comic;
    const paperKey: PaperStockKey = input.paperKey || "gloss_135";
    if (!(paperKey in PAPER_STOCKS)) {
      throw new Error(
        `Unknown paper stock "${paperKey}". Valid: ${Object.keys(PAPER_STOCKS).join(", ")}`,
      );
    }
    const binding: BindingKey = input.binding === "hardcover" ? "hardcover" : "softcover";

    const config = this.repo.loadProjectConfig();
    const plan = this.repo.loadMasterPlan();
    if (!plan || plan.pages.length < 4) {
      throw new Error("Master plan must exist with at least 4 pages before building wrap cover.");
    }

    const spec = computeWrapCoverSpec({
      trimWidthMm: trim.widthMm,
      trimHeightMm: trim.heightMm,
      pageCount: plan.pages.length,
      paperKey,
      binding,
    });

    const firstPanel = plan.pages[0]?.panels?.[0]?.fileName;
    const lastPage = plan.pages[plan.pages.length - 1];
    const backPanel = lastPage?.panels?.[0]?.fileName;

    const html = this.renderCoverHtml({
      spec,
      seriesTitle: config.seriesTitle,
      volumeTitle: plan.volumeTitle,
      issueBadge: config.issueBadge,
      publisherBadge: config.publisherBadge,
      frontImage:
        firstPanel && this.repo.panelExists(firstPanel) ? `./panels/${firstPanel}` : undefined,
      backImage:
        backPanel && this.repo.panelExists(backPanel) ? `./panels/${backPanel}` : undefined,
      backBlurb: config.foreword?.subtitle || config.foreword?.paragraphs?.[0] || "",
      backPoem: lastPage?.shahnamehPoem,
      isbn: config.colophon?.isbn,
    });

    const fileName = "cover-wrap.html";
    const filePath = path.join(this.repo.getPaths().outputDir, fileName);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, html, "utf-8");

    return { filePath, fileName, spec, paperKey, binding };
  }
}
