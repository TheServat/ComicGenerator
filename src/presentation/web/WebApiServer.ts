import { execFileSync } from "child_process";
import * as fs from "fs";
import * as http from "http";
import * as path from "path";
import { BuildComicBookUseCase } from "../../application/usecases/BuildComicBookUseCase";
import { BuildWrapCoverUseCase } from "../../application/usecases/BuildWrapCoverUseCase";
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
import { BindingKey, PaperStockKey } from "../../domain/comic/printProduction";
import { MasterPlan, VolumeMetadata } from "../../domain/comic/types";
import { IComicRepository } from "../../domain/ports/IComicRepository";
import {
  archiveExistingPanel,
  backupFile,
  decodeBase64Payload,
  readJsonSafe,
  resolveSafePath,
  walkFiles,
  writeJsonPretty,
} from "../../infrastructure/persistence/fileHelpers";
import { renderWrapCoverHtml } from "../../infrastructure/renderer/WrapCoverRenderer";
import { EditorElementsMap, syncElementsToCanonicalJson } from "./canonicalSync";

export interface WebApiDependencies {
  repo: IComicRepository;
  getStatus: GetProjectStatusUseCase;
  generatePlan: GenerateComicPlanUseCase;
  exportFlow: ExportFlowBundleUseCase;
  buildBook: BuildComicBookUseCase;
  buildWrapCover?: BuildWrapCoverUseCase;
  generatePanels: GeneratePanelsUseCase;
  exportPdf: ExportPdfUseCase;
}

class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
};

const PANEL_FILENAME_RE = /^p\d+_\d+\.(png|jpg|jpeg|webp)$/i;
const IMAGE_FILENAME_RE = /\.(png|jpg|jpeg|webp)$/i;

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
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Malformed JSON request body");
  }
}

export class WebApiServer {
  private server?: http.Server;
  private readonly wrapCoverUseCase: BuildWrapCoverUseCase;

  constructor(private readonly deps: WebApiDependencies) {
    this.wrapCoverUseCase =
      deps.buildWrapCover || new BuildWrapCoverUseCase(deps.repo, renderWrapCoverHtml);
  }

  start(port = 4170): Promise<number> {
    const webDistDir = path.join(process.cwd(), "web", "dist");

    this.server = http.createServer(async (req, res) => {
      if (req.method === "OPTIONS") {
        sendJson(res, 204, {});
        return;
      }

      let pathname: string;
      try {
        pathname = decodeURIComponent((req.url || "/").split("?")[0]);
      } catch {
        sendJson(res, 400, { error: "Malformed request URL encoding" });
        return;
      }

      try {
        if (pathname.startsWith("/api/")) {
          await this.handleApi(req.method || "GET", pathname, req, res);
          return;
        }

        if (pathname.startsWith("/media/")) {
          this.handleMedia(pathname, res);
          return;
        }

        if (fs.existsSync(webDistDir)) {
          const requested = pathname === "/" ? "index.html" : pathname;
          let target = resolveSafePath(webDistDir, requested);
          if (!target) {
            res.writeHead(403);
            res.end("Forbidden");
            return;
          }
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
      } catch (err: unknown) {
        if (err instanceof HttpError) {
          sendJson(res, err.statusCode, { error: err.message });
          return;
        }
        const message = err instanceof Error ? err.message : "Internal server error";
        const status = /not found/i.test(message)
          ? 404
          : /already exists/i.test(message)
            ? 409
            : 500;
        sendJson(res, status, { error: message });
      }
    });

    return new Promise((resolve) => {
      this.server!.listen(port, () => {
        const addr = this.server!.address();
        const boundPort = typeof addr === "object" && addr ? addr.port : port;
        if (port !== 0) {
          console.log(`Comic Studio Web UI & API running at http://localhost:${boundPort}`);
        }
        resolve(boundPort);
      });
    });
  }

  stop(): Promise<void> {
    if (!this.server) return Promise.resolve();
    return new Promise((resolve, reject) => {
      this.server!.close((err) => {
        this.server = undefined;
        if (err) reject(err);
        else resolve();
      });
    });
  }

  private handleMedia(pathname: string, res: http.ServerResponse): void {
    const paths = this.deps.repo.getPaths();
    const rel = pathname.replace(/^\/media\//, "");

    let baseDir: string | null = null;
    let subPath = "";
    if (rel.startsWith("panels/")) {
      baseDir = paths.panelsDir;
      subPath = rel.replace(/^panels\//, "");
    } else if (rel.startsWith("characters/")) {
      baseDir = paths.charactersDir;
      subPath = rel.replace(/^characters\//, "");
    } else if (rel.startsWith("output/")) {
      baseDir = paths.outputDir;
      subPath = rel.replace(/^output\//, "");
    }

    const targetPath = baseDir ? resolveSafePath(baseDir, subPath) : null;
    if (baseDir && !targetPath) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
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
      if (!/^[a-z0-9._-]+\.md$/i.test(fileName)) {
        throw new HttpError(400, "Invalid prompt filename");
      }
      const body = await readBody(req);
      const { promptsDir } = this.deps.repo.getPaths();
      fs.mkdirSync(promptsDir, { recursive: true });
      fs.writeFileSync(path.join(promptsDir, fileName), String(body.content || ""), "utf-8");
      sendJson(res, 200, { ok: true, fileName });
      return;
    }

    if (method === "GET" && pathname === "/api/editor/state") {
      const layoutPath = path.join(this.deps.repo.getPaths().outputDir, "comic-layout.json");
      sendJson(res, 200, { editorState: readJsonSafe<unknown>(layoutPath, null) });
      return;
    }

    if (method === "POST" && pathname === "/api/editor/save") {
      const body = await readBody(req);
      const layoutPath = path.join(this.deps.repo.getPaths().outputDir, "comic-layout.json");
      backupFile(layoutPath);
      writeJsonPretty(layoutPath, body);

      const syncedFiles = ["comic-layout.json"];
      let updatedFields = 0;

      if (body.syncCanonical !== false) {
        const elements: EditorElementsMap = body?.state?.elements || {};
        const syncRes = syncElementsToCanonicalJson({
          repo: this.deps.repo,
          exportFlow: this.deps.exportFlow,
          elements,
          pageLayouts: body?.pageLayouts,
        });
        updatedFields = syncRes.updatedFields;
        syncedFiles.push(...syncRes.syncedFiles);
      }

      const htmlPath = this.deps.buildBook.execute();
      sendJson(res, 200, { ok: true, layoutPath, htmlPath, updatedFields, syncedFiles });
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

    if (method === "POST" && pathname === "/api/editor/sync-master-plan") {
      const body = await readBody(req);
      const layoutPath = path.join(this.deps.repo.getPaths().outputDir, "comic-layout.json");
      let elements: EditorElementsMap = body?.state?.elements || {};
      if (Object.keys(elements).length === 0) {
        const saved = readJsonSafe<{ state?: { elements?: EditorElementsMap } } | null>(
          layoutPath,
          null,
        );
        elements = saved?.state?.elements || {};
      }
      if (!this.deps.repo.loadMasterPlan()) {
        throw new HttpError(404, "master-plan.json not found for active volume");
      }

      const { updatedFields, syncedFiles } = syncElementsToCanonicalJson({
        repo: this.deps.repo,
        exportFlow: this.deps.exportFlow,
        elements,
        pageLayouts: body?.pageLayouts,
      });
      const htmlPath = this.deps.buildBook.execute();
      sendJson(res, 200, { ok: true, updatedFields, syncedFiles, htmlPath });
      return;
    }

    if (method === "POST" && pathname === "/api/panels/upload") {
      const body = await readBody(req);
      const fileName = path.basename(String(body.fileName || ""));
      if (!PANEL_FILENAME_RE.test(fileName)) {
        throw new HttpError(400, "Invalid panel filename format");
      }
      const { panelsDir } = this.deps.repo.getPaths();
      fs.mkdirSync(panelsDir, { recursive: true });
      const archived = archiveExistingPanel(panelsDir, fileName);
      fs.writeFileSync(path.join(panelsDir, fileName), decodeBase64Payload(body.dataUrl));
      this.deps.buildBook.execute();
      sendJson(res, 200, { ok: true, fileName, archived });
      return;
    }

    if (method === "GET" && pathname === "/api/panels/history") {
      const fileName = path.basename(
        new URL(req.url || pathname, "http://localhost").searchParams.get("fileName") || "",
      );
      if (!PANEL_FILENAME_RE.test(fileName)) {
        throw new HttpError(400, "Invalid panel filename");
      }
      const historyDir = path.join(this.deps.repo.getPaths().panelsDir, ".history");
      const stem = path.basename(fileName, path.extname(fileName));
      const versions = fs.existsSync(historyDir)
        ? fs
            .readdirSync(historyDir)
            .filter((f) => f.startsWith(`${stem}.v`))
            .sort()
            .reverse()
            .map((vf) => {
              const st = fs.statSync(path.join(historyDir, vf));
              return {
                versionFile: vf,
                url: `/media/panels/.history/${encodeURIComponent(vf)}`,
                sizeBytes: st.size,
                mtime: st.mtime.toISOString(),
              };
            })
        : [];
      sendJson(res, 200, { fileName, versions });
      return;
    }

    if (method === "POST" && pathname === "/api/panels/restore") {
      const body = await readBody(req);
      const fileName = path.basename(String(body.fileName || ""));
      const versionFile = path.basename(String(body.versionFile || ""));
      const { panelsDir } = this.deps.repo.getPaths();
      const src = path.join(panelsDir, ".history", versionFile);
      if (!PANEL_FILENAME_RE.test(fileName) || !fs.existsSync(src)) {
        throw new HttpError(404, "Panel version not found");
      }
      archiveExistingPanel(panelsDir, fileName);
      fs.copyFileSync(src, path.join(panelsDir, fileName));
      this.deps.buildBook.execute();
      sendJson(res, 200, { ok: true, fileName });
      return;
    }

    if (method === "POST" && pathname === "/api/panels/import-zip") {
      const body = await readBody(req);
      const zipBuf = decodeBase64Payload(body.zipBase64);
      const { outputDir, panelsDir, charactersDir } = this.deps.repo.getPaths();
      fs.mkdirSync(outputDir, { recursive: true });
      fs.mkdirSync(panelsDir, { recursive: true });
      fs.mkdirSync(charactersDir, { recursive: true });

      const ts = Date.now();
      const tmpZip = path.join(outputDir, `.tmp_import_${ts}.zip`);
      const tmpDir = path.join(outputDir, `.tmp_import_${ts}`);
      let importedPanels = 0;
      let importedCharacters = 0;

      const plan = this.deps.repo.loadMasterPlan();
      const bookBible = this.deps.repo.loadBookCharacterBible();
      const charFileSet = new Set<string>();
      for (const ch of plan?.characterBible || bookBible) {
        charFileSet.add(formatCharacterFileName(ch.name).toLowerCase());
        charFileSet.add(formatCharacterPortraitFileName(ch.name).toLowerCase());
      }

      try {
        fs.writeFileSync(tmpZip, zipBuf);
        fs.mkdirSync(tmpDir, { recursive: true });
        if (process.platform === "win32") {
          execFileSync(
            "powershell",
            [
              "-NoProfile",
              "-Command",
              `Expand-Archive -LiteralPath '${tmpZip.replace(/'/g, "''")}' -DestinationPath '${tmpDir.replace(/'/g, "''")}' -Force`,
            ],
            { stdio: "ignore" },
          );
        } else {
          execFileSync("unzip", ["-o", tmpZip, "-d", tmpDir], { stdio: "ignore" });
        }
        for (const fullPath of walkFiles(tmpDir)) {
          const base = path.basename(fullPath);
          if (PANEL_FILENAME_RE.test(base)) {
            archiveExistingPanel(panelsDir, base);
            fs.copyFileSync(fullPath, path.join(panelsDir, base));
            importedPanels++;
          } else if (IMAGE_FILENAME_RE.test(base) && charFileSet.has(base.toLowerCase())) {
            fs.copyFileSync(fullPath, path.join(charactersDir, base.toLowerCase()));
            importedCharacters++;
          }
        }
      } finally {
        fs.rmSync(tmpZip, { force: true });
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }

      this.deps.buildBook.execute();
      sendJson(res, 200, { ok: true, importedPanels, importedCharacters });
      return;
    }

    if (method === "POST" && pathname === "/api/characters/upload") {
      const body = await readBody(req);
      const fileName = path.basename(String(body.fileName || ""));
      if (!/^[a-z0-9_-]+\.(png|jpg|jpeg|webp)$/i.test(fileName)) {
        throw new HttpError(400, "Invalid character image filename");
      }
      const { charactersDir } = this.deps.repo.getPaths();
      fs.mkdirSync(charactersDir, { recursive: true });
      fs.writeFileSync(path.join(charactersDir, fileName), decodeBase64Payload(body.dataUrl));
      sendJson(res, 200, { ok: true, fileName });
      return;
    }

    if (method === "POST" && pathname === "/api/panels/update-prompt") {
      const body = await readBody(req);
      const { outputDir } = this.deps.repo.getPaths();
      const plan = this.deps.repo.loadMasterPlan();
      if (!plan) throw new HttpError(404, "Master plan not found");

      const page = plan.pages.find((p) => p.pageNumber === Number(body.pageNumber));
      const panel = page?.panels.find((p) => p.panelIndex === Number(body.panelIndex));
      if (!panel) throw new HttpError(404, "Panel not found");

      backupFile(path.join(outputDir, "master-plan.json"));
      if (typeof body.imagePrompt === "string") panel.imagePrompt = body.imagePrompt.trim();
      if (Array.isArray(body.charactersToTag)) panel.charactersToTag = body.charactersToTag;
      this.deps.repo.saveMasterPlan(plan);
      this.deps.exportFlow.execute(plan);
      this.deps.buildBook.execute(plan);
      sendJson(res, 200, { ok: true, fileName: panel.fileName });
      return;
    }

    if (method === "POST" && pathname === "/api/glossary/save") {
      const body = await readBody(req);
      const { outputDir } = this.deps.repo.getPaths();
      const plan = this.deps.repo.loadMasterPlan();
      if (!plan) throw new HttpError(404, "Master plan not found");

      backupFile(path.join(outputDir, "master-plan.json"));
      const nextGlossary = Array.isArray(body.glossary) ? body.glossary : [];
      plan.glossary = nextGlossary;
      this.deps.repo.saveMasterPlan(plan);
      const htmlPath = this.deps.buildBook.execute(plan);
      sendJson(res, 200, { ok: true, count: nextGlossary.length, htmlPath });
      return;
    }

    if (method === "POST" && pathname === "/api/cover-wrap") {
      const body = await readBody(req);
      const paperKey = (body.paperKey as PaperStockKey) || "gloss_135";
      const binding: BindingKey = body.binding === "hardcover" ? "hardcover" : "softcover";
      try {
        const result = this.wrapCoverUseCase.execute({
          trimKey: (body.trimKey as StandardTrimKey) || "us_comic",
          paperKey,
          binding,
        });
        sendJson(res, 200, { ok: true, file: result.fileName, spec: result.spec });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to build wrap cover";
        throw new HttpError(400, msg);
      }
      return;
    }

    if (method === "GET" && pathname === "/api/missing-panels") {
      const plan = this.deps.repo.loadMasterPlan();
      if (!plan) throw new HttpError(404, "Master plan not found");

      const { bookSlug, volumeSlug } = this.deps.repo.getActiveSelection();
      const { outputDir } = this.deps.repo.getPaths();
      const missing: Record<string, unknown>[] = [];
      let total = 0;
      let generated = 0;

      for (const pg of plan.pages) {
        for (const pan of pg.panels) {
          total++;
          if (this.deps.repo.panelExists(pan.fileName)) {
            generated++;
          } else {
            missing.push({
              id: `p${pg.pageNumber}_${pan.panelIndex}`,
              fileName: pan.fileName,
              pageNumber: pg.pageNumber,
              aspectRatio: pan.aspectRatio,
              charactersToTag: pan.charactersToTag,
              prompt: pan.imagePrompt,
            });
          }
        }
      }

      const report = {
        volume: `${bookSlug}/${volumeSlug}`,
        total,
        generated,
        missingCount: missing.length,
        missing,
      };
      writeJsonPretty(path.join(outputDir, "missing-panels.json"), report);
      sendJson(res, 200, report);
      return;
    }

    if (method === "GET" && pathname === "/api/series/dashboard") {
      const booksDir = path.join(this.deps.repo.getPaths().rootDir, "books");
      const { bookSlug } = this.deps.repo.getActiveSelection();
      const requestedBook = (
        new URL(req.url || pathname, "http://localhost").searchParams.get("book") || bookSlug
      ).trim();
      const bookDir = resolveSafePath(booksDir, path.basename(requestedBook));
      if (!bookDir) throw new HttpError(400, "Invalid book slug");

      const targetBook = path.basename(requestedBook);
      const volumesDir = path.join(bookDir, "volumes");
      const volumes: Record<string, unknown>[] = [];

      if (fs.existsSync(volumesDir)) {
        const dirs = fs
          .readdirSync(volumesDir, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => d.name)
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        for (const volSlug of dirs) {
          const volRoot = path.join(volumesDir, volSlug);
          const volJsonPath = path.join(volRoot, "volume.json");
          const planPath = path.join(volRoot, "output", "master-plan.json");
          const bundlePath = path.join(volRoot, "output", "flow-bundle.json");
          const panelsDir = path.join(volRoot, "output", "panels");

          const meta = readJsonSafe<Partial<VolumeMetadata>>(volJsonPath, {});
          const htmlName = meta.outputHtmlName || `${volSlug}.html`;
          const htmlPath = path.join(volRoot, "output", htmlName);

          const mp = readJsonSafe<Partial<MasterPlan> | null>(planPath, null);
          const totalPages = Array.isArray(mp?.pages) ? mp.pages.length : 0;
          let expectedPanels = 0;
          for (const pg of mp?.pages || []) {
            expectedPanels += Array.isArray(pg.panels) ? pg.panels.length : 0;
          }

          const existingPanels = fs.existsSync(panelsDir)
            ? fs.readdirSync(panelsDir).filter((f) => IMAGE_FILENAME_RE.test(f)).length
            : 0;
          const generatedPanels = Math.min(existingPanels, expectedPanels || existingPanels);

          volumes.push({
            slug: volSlug,
            issueBadge: meta.issueBadge || volSlug,
            volumeTitle: meta.volumeTitle || volSlug,
            totalPages,
            expectedPanels,
            generatedPanels,
            completionPct:
              expectedPanels > 0
                ? Math.min(100, Math.round((generatedPanels / expectedPanels) * 100))
                : 0,
            hasMasterPlan: fs.existsSync(planPath),
            hasFlowBundle: fs.existsSync(bundlePath),
            hasHtml: fs.existsSync(htmlPath),
          });
        }
      }

      sendJson(res, 200, { bookSlug: targetBook, totalVolumes: volumes.length, volumes });
      return;
    }

    if (method === "POST" && pathname === "/api/export-digital") {
      const body = await readBody(req);
      const { bookSlug, volumeSlug } = this.deps.repo.getActiveSelection();
      const { outputDir } = this.deps.repo.getPaths();
      const scriptArgs = [
        path.join(process.cwd(), "scripts", "export-digital.mjs"),
        bookSlug,
        volumeSlug,
      ];
      if (body?.raw) scriptArgs.push("--raw");
      const out = execFileSync("node", scriptArgs, { encoding: "utf-8" });
      const files = [
        "webtoon.html",
        "social-slides.json",
        `${volumeSlug}.cbz`,
        `${volumeSlug}.epub`,
      ].filter((f) => fs.existsSync(path.join(outputDir, f)));
      sendJson(res, 200, { ok: true, files, summary: out.trim() });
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
      const pdfPath = await this.deps.exportPdf.execute(trim, {
        bleedMarks: Boolean(body.bleedMarks),
      });
      sendJson(res, 200, { ok: true, pdfFile: path.basename(pdfPath), pdfPath });
      return;
    }

    sendJson(res, 404, { error: "API route not found" });
  }
}
