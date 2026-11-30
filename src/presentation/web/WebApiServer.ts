import * as fs from "fs";
import * as http from "http";
import * as path from "path";
import { BuildComicBookUseCase } from "../../application/usecases/BuildComicBookUseCase";
import { ExportFlowBundleUseCase } from "../../application/usecases/ExportFlowBundleUseCase";
import { ExportPdfUseCase } from "../../application/usecases/ExportPdfUseCase";
import { GenerateComicPlanUseCase } from "../../application/usecases/GenerateComicPlanUseCase";
import { GeneratePanelsUseCase } from "../../application/usecases/GeneratePanelsUseCase";
import { GetProjectStatusUseCase } from "../../application/usecases/GetProjectStatusUseCase";
import {
  formatCharacterFileName,
  formatCharacterPortraitFileName,
} from "../../domain/comic/layouts";
import {
  createCustomTrim,
  PdfTrimSize,
  STANDARD_PDF_TRIMS,
  StandardTrimKey,
} from "../../domain/comic/pdfFormats";
import { IComicRepository } from "../../domain/ports/IComicRepository";

export interface WebApiDependencies {
  repo: IComicRepository;
  getStatus: GetProjectStatusUseCase;
  generatePlan: GenerateComicPlanUseCase;
  exportFlow: ExportFlowBundleUseCase;
  buildBook: BuildComicBookUseCase;
  generatePanels: GeneratePanelsUseCase;
  exportPdf: ExportPdfUseCase;
}

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
};

function sendJson(res: http.ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(data));
}

async function readBody(req: http.IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf-8").trim();
  return raw ? JSON.parse(raw) : {};
}

export class WebApiServer {
  private server?: http.Server;

  constructor(private readonly deps: WebApiDependencies) {}

  start(port = 4170): Promise<void> {
    const webDistDir = path.join(process.cwd(), "web", "dist");

    this.server = http.createServer(async (req, res) => {
      if (req.method === "OPTIONS") {
        sendJson(res, 204, {});
        return;
      }

      const reqUrl = new URL(req.url || "/", `http://localhost:${port}`);
      const pathname = decodeURIComponent(reqUrl.pathname);

      try {
        if (pathname.startsWith("/api/")) {
          await this.handleApi(req.method || "GET", pathname, req, res);
          return;
        }

        if (pathname.startsWith("/media/")) {
          this.handleMedia(pathname, res);
          return;
        }

        // Serve built Vue SPA from web/dist
        if (fs.existsSync(webDistDir)) {
          let target = path.join(webDistDir, pathname === "/" ? "index.html" : pathname);
          if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
            target = path.join(webDistDir, "index.html");
          }
          const ext = path.extname(target).toLowerCase();
          res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
          fs.createReadStream(target).pipe(res);
          return;
        }

        sendJson(res, 200, {
          message: "Comic Studio API running. Build web/ or run Vite dev server.",
        });
      } catch (err: any) {
        sendJson(res, 500, { error: err?.message || "Internal server error" });
      }
    });

    return new Promise((resolve) => {
      this.server!.listen(port, () => {
        console.log(`Comic Studio Web UI & API running at http://localhost:${port}`);
        resolve();
      });
    });
  }

  private handleMedia(pathname: string, res: http.ServerResponse): void {
    const paths = this.deps.repo.getPaths();
    const rel = pathname.replace(/^\/media\//, "");
    let targetPath: string | null = null;

    if (rel.startsWith("panels/")) {
      targetPath = path.join(paths.panelsDir, rel.replace(/^panels\//, ""));
    } else if (rel.startsWith("characters/")) {
      targetPath = path.join(paths.charactersDir, rel.replace(/^characters\//, ""));
    } else if (rel.startsWith("output/")) {
      targetPath = path.join(paths.outputDir, rel.replace(/^output\//, ""));
    }

    if (!targetPath || !fs.existsSync(targetPath)) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const ext = path.extname(targetPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    fs.createReadStream(targetPath).pipe(res);
  }

  private async handleApi(
    method: string,
    pathname: string,
    req: http.IncomingMessage,
    res: http.ServerResponse,
  ): Promise<void> {
    if (method === "GET" && pathname === "/api/books") {
      sendJson(res, 200, {
        books: this.deps.repo.listBooks(),
        active: this.deps.repo.getActiveSelection(),
      });
      return;
    }

    if (method === "POST" && pathname === "/api/books/select") {
      const body = await readBody(req);
      this.deps.repo.selectBookVolume(body.bookSlug, body.volumeSlug);
      sendJson(res, 200, { ok: true, active: this.deps.repo.getActiveSelection() });
      return;
    }

    if (method === "POST" && pathname === "/api/books") {
      const body = await readBody(req);
      const created = this.deps.repo.createBook({
        slug: body.slug,
        seriesTitle: body.seriesTitle,
        publisherBadge: body.publisherBadge,
        masterStyle: body.masterStyle,
      });
      sendJson(res, 201, { book: created, active: this.deps.repo.getActiveSelection() });
      return;
    }

    if (method === "POST" && pathname === "/api/volumes") {
      const body = await readBody(req);
      const bookSlug = body.bookSlug || this.deps.repo.getActiveSelection().bookSlug;
      const created = this.deps.repo.createVolume(bookSlug, {
        slug: body.slug,
        issueBadge: body.issueBadge,
        volumeTitle: body.volumeTitle,
      });
      sendJson(res, 201, { volume: created, active: this.deps.repo.getActiveSelection() });
      return;
    }

    if (method === "GET" && pathname === "/api/status") {
      const status = this.deps.getStatus.execute();
      const config = this.deps.repo.loadProjectConfig();
      const plan = this.deps.repo.loadMasterPlan();
      const bookBible = this.deps.repo.loadBookCharacterBible();
      const paths = this.deps.repo.getPaths();

      const pdfFiles = fs.existsSync(paths.outputDir)
        ? fs.readdirSync(paths.outputDir).filter((f) => f.endsWith(".pdf"))
        : [];

      const characterAssets = (plan?.characterBible || bookBible).map((ch) => {
        const file = formatCharacterFileName(ch.name);
        const portraitFile = formatCharacterPortraitFileName(ch.name);
        return {
          ...ch,
          fileName: file,
          exists: this.deps.repo.characterImageExists(file),
          portraitFileName: portraitFile,
          portraitExists: this.deps.repo.characterImageExists(portraitFile),
        };
      });

      sendJson(res, 200, {
        status,
        config,
        plan,
        characterAssets,
        pdfFiles,
        trims: Object.values(STANDARD_PDF_TRIMS),
      });
      return;
    }

    if (method === "POST" && pathname === "/api/config") {
      const body = await readBody(req);
      const current = this.deps.repo.loadProjectConfig();
      const updated = {
        ...current,
        ...body,
        qaRules: { ...current.qaRules, ...(body.qaRules || {}) },
      };
      this.deps.repo.saveProjectConfig(updated);
      sendJson(res, 200, { config: updated });
      return;
    }

    if (method === "PUT" && pathname.startsWith("/api/prompts/")) {
      const fileName = path.basename(pathname.replace("/api/prompts/", ""));
      const body = await readBody(req);
      const { promptsDir } = this.deps.repo.getPaths();
      fs.mkdirSync(promptsDir, { recursive: true });
      fs.writeFileSync(path.join(promptsDir, fileName), String(body.content || ""), "utf-8");
      sendJson(res, 200, { ok: true, fileName });
      return;
    }

    if (method === "GET" && pathname === "/api/editor/state") {
      const { outputDir } = this.deps.repo.getPaths();
      const layoutPath = path.join(outputDir, "comic-layout.json");
      let editorState: unknown = null;
      if (fs.existsSync(layoutPath)) {
        try {
          editorState = JSON.parse(fs.readFileSync(layoutPath, "utf-8"));
        } catch {
          editorState = null;
        }
      }
      sendJson(res, 200, { editorState });
      return;
    }

    if (method === "POST" && pathname === "/api/editor/save") {
      const body = await readBody(req);
      const { outputDir } = this.deps.repo.getPaths();
      fs.mkdirSync(outputDir, { recursive: true });
      const layoutPath = path.join(outputDir, "comic-layout.json");
      fs.writeFileSync(layoutPath, JSON.stringify(body, null, 2), "utf-8");

      // Also persist page layout overrides if provided and rebuild HTML
      if (body.pageLayouts && typeof body.pageLayouts === "object") {
        const plan = this.deps.repo.loadMasterPlan();
        if (plan) {
          for (const page of plan.pages) {
            const nextLayout = body.pageLayouts[page.pageNumber];
            if (nextLayout) page.layoutType = nextLayout;
          }
          this.deps.repo.saveMasterPlan(plan);
        }
      }
      const htmlPath = this.deps.buildBook.execute();
      sendJson(res, 200, { ok: true, layoutPath, htmlPath });
      return;
    }

    if (method === "POST" && pathname === "/api/plan") {
      const body = await readBody(req);
      const resPlan = await this.deps.generatePlan.execute(Boolean(body.force));
      this.deps.exportFlow.execute(resPlan.plan);
      const htmlPath = this.deps.buildBook.execute(resPlan.plan);
      sendJson(res, 200, {
        plan: resPlan.plan,
        warnings: resPlan.warnings,
        fromCache: resPlan.fromCache,
        htmlPath,
      });
      return;
    }

    if (method === "POST" && pathname === "/api/export-flow") {
      const bundle = this.deps.exportFlow.execute();
      sendJson(res, 200, { ok: true, panelsCount: bundle.panels.length });
      return;
    }

    if (method === "POST" && pathname === "/api/build") {
      this.deps.exportFlow.execute();
      const htmlPath = this.deps.buildBook.execute();
      sendJson(res, 200, { ok: true, htmlPath });
      return;
    }

    if (method === "POST" && pathname === "/api/generate-images") {
      const charRes = await this.deps.generatePanels.generateMissingCharacters();
      const panelRes = await this.deps.generatePanels.generateMissingPanels();
      this.deps.buildBook.execute();
      sendJson(res, 200, { characters: charRes, panels: panelRes });
      return;
    }

    if (method === "POST" && pathname === "/api/pdf") {
      const body = await readBody(req);
      let trim: PdfTrimSize;
      if (body.key === "custom") {
        trim = createCustomTrim(Number(body.widthMm), Number(body.heightMm));
      } else {
        trim = STANDARD_PDF_TRIMS[(body.key as StandardTrimKey) || "us_comic"];
      }
      const pdfPath = await this.deps.exportPdf.execute(trim);
      sendJson(res, 200, { ok: true, pdfFile: path.basename(pdfPath), pdfPath });
      return;
    }

    sendJson(res, 404, { error: "API route not found" });
  }
}
