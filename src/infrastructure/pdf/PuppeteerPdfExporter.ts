import * as fs from "fs";
import * as path from "path";
import { pathToFileURL } from "url";
import puppeteer from "puppeteer-core";
import { PdfTrimSize } from "../../domain/comic/pdfFormats";
import { IPdfExporter } from "../../domain/ports/IPdfExporter";

const BROWSER_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];

function findExecutablePath(): string {
  for (const p of BROWSER_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("Could not find Chrome or Microsoft Edge for headless PDF export.");
}

export class PuppeteerPdfExporter implements IPdfExporter {
  async exportToPdf(params: {
    htmlPath: string;
    pdfPath: string;
    trimSize: PdfTrimSize;
    layoutStatePath?: string;
  }): Promise<string> {
    const executablePath = findExecutablePath();
    const browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    try {
      const page = await browser.newPage();

      if (params.layoutStatePath && fs.existsSync(params.layoutStatePath)) {
        const raw = JSON.parse(fs.readFileSync(params.layoutStatePath, "utf-8"));
        const storageKey = raw.storageKey as string | undefined;
        const statePayload = JSON.stringify(raw.state || raw);
        if (storageKey) {
          await page.evaluateOnNewDocument(
            `(function(){ localStorage.setItem(${JSON.stringify(storageKey)}, ${JSON.stringify(statePayload)}); })();`,
          );
        }
      }

      const fileUrl = pathToFileURL(path.resolve(params.htmlPath)).href;
      await page.goto(fileUrl, { waitUntil: "networkidle0", timeout: 60000 });
      await page.evaluate(`(async () => {
        document.body.classList.remove("editor-mode", "show-guides");
        await document.fonts.ready;
        const imgs = Array.from(document.querySelectorAll("img"));
        await Promise.all(imgs.map((img) => img.decode ? img.decode().catch(() => {}) : Promise.resolve()));
      })()`);

      const { widthMm, heightMm } = params.trimSize;
      const targetWidthPx = (widthMm * 96) / 25.4;
      const targetHeightPx = (heightMm * 96) / 25.4;
      const scale = Math.min(targetWidthPx / 794, targetHeightPx / 1123);

      // Inject exact trim-size vector scaling without rasterizing images or text
      await page.addStyleTag({
        content: `
          @page {
            size: ${widthMm}mm ${heightMm}mm;
            margin: 0;
          }
          @media print {
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html, body, body.editor-mode {
              width: ${widthMm}mm;
              margin: 0 !important;
              padding: 0 !important;
              background: #faf8f4 !important;
            }
            .studio-bar, .reader-nav, .inspector-rail, .inspector-bar, .toast, .bubble-tools, .panel-add-bar, .tail-handle {
              display: none !important;
            }
            .pages-stage {
              display: block !important;
              transform: none !important;
              gap: 0 !important;
            }
            .comic-page {
              width: 794px !important;
              height: 1123px !important;
              zoom: ${scale.toFixed(6)};
              margin: 0 auto !important;
              border-radius: 0 !important;
              box-shadow: none !important;
              page-break-after: always !important;
              break-after: page !important;
            }
            .comic-page.foreword-page,
            .comic-page.guide-page {
              display: flex !important;
            }
            .comic-page:last-child {
              page-break-after: auto !important;
              break-after: auto !important;
            }
          }
        `,
      });

      await page.pdf({
        path: params.pdfPath,
        width: `${widthMm}mm`,
        height: `${heightMm}mm`,
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: "0mm", right: "0mm", bottom: "0mm", left: "0mm" },
      });

      return params.pdfPath;
    } finally {
      await browser.close();
    }
  }
}
