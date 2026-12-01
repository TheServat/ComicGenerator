import * as fs from "fs";
import * as path from "path";
import { pathToFileURL } from "url";
import puppeteer from "puppeteer-core";
import { PdfTrimSize } from "../../domain/comic/pdfFormats";
import { IPdfExporter } from "../../domain/ports/IPdfExporter";

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  process.env.PUPPETEER_EXECUTABLE_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter((p): p is string => Boolean(p));

function findExecutablePath(): string {
  for (const p of BROWSER_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(
    "Could not find Chrome or Microsoft Edge for headless PDF export. Set CHROME_PATH if installed elsewhere.",
  );
}

export class PuppeteerPdfExporter implements IPdfExporter {
  async exportToPdf(params: {
    htmlPath: string;
    pdfPath: string;
    trimSize: PdfTrimSize;
    layoutStatePath?: string;
    bleedMarks?: boolean;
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
      const bleedMm = params.bleedMarks ? 3 : 0;
      const sheetWidthMm = widthMm + bleedMm * 2;
      const sheetHeightMm = heightMm + bleedMm * 2;
      const targetWidthPx = (widthMm * 96) / 25.4;
      const targetHeightPx = (heightMm * 96) / 25.4;
      const scale = Math.min(targetWidthPx / 794, targetHeightPx / 1123);

      if (params.bleedMarks) {
        await page.evaluate(`(() => {
          const marks = document.createElement("div");
          marks.id = "press-crop-marks";
          marks.innerHTML =
            '<span class="cm cm-tl"></span>' +
            '<span class="cm cm-tr"></span>' +
            '<span class="cm cm-bl"></span>' +
            '<span class="cm cm-br"></span>';
          document.body.appendChild(marks);
        })()`);
      }

      // Inject exact trim-size vector scaling without rasterizing images or text
      await page.addStyleTag({
        content: `
          @page {
            size: ${sheetWidthMm}mm ${sheetHeightMm}mm;
            margin: 0;
          }
          @media screen {
            #press-crop-marks { display: none !important; }
          }
          @media print {
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html, body, body.editor-mode {
              width: ${sheetWidthMm}mm;
              margin: 0 !important;
              padding: 0 !important;
              background: #faf8f4 !important;
            }
            .studio-bar, .reader-nav, .guided-nav, .inspector-rail, .inspector-bar, .toast, .bubble-tools, .panel-add-bar, .tail-handle {
              display: none !important;
            }
            #press-crop-marks {
              position: fixed;
              inset: 0;
              pointer-events: none;
              z-index: 99999;
            }
            #press-crop-marks .cm {
              position: absolute;
              width: 3mm;
              height: 3mm;
            }
            #press-crop-marks .cm-tl {
              top: 0; left: 0;
              border-right: 0.25mm solid #000000;
              border-bottom: 0.25mm solid #000000;
            }
            #press-crop-marks .cm-tr {
              top: 0; right: 0;
              border-left: 0.25mm solid #000000;
              border-bottom: 0.25mm solid #000000;
            }
            #press-crop-marks .cm-bl {
              bottom: 0; left: 0;
              border-right: 0.25mm solid #000000;
              border-top: 0.25mm solid #000000;
            }
            #press-crop-marks .cm-br {
              bottom: 0; right: 0;
              border-left: 0.25mm solid #000000;
              border-top: 0.25mm solid #000000;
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
              margin: ${bleedMm > 0 ? `${bleedMm}mm auto` : "0 auto"} !important;
              border-radius: 0 !important;
              box-shadow: none !important;
              page-break-after: always !important;
              break-after: page !important;
            }
            .comic-page.foreword-page,
            .comic-page.colophon-page,
            .comic-page.guide-page,
            .comic-page.glossary-page {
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
        width: `${sheetWidthMm}mm`,
        height: `${sheetHeightMm}mm`,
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
