import { PdfTrimSize } from "../comic/pdfFormats";

export interface IPdfExporter {
  exportToPdf(params: {
    htmlPath: string;
    pdfPath: string;
    trimSize: PdfTrimSize;
  }): Promise<string>;
}
