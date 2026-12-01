import { execFileSync } from "child_process";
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
import {
  BindingKey,
  computeWrapCoverSpec,
  PAPER_STOCKS,
  PaperStockKey,
} from "../../domain/comic/printProduction";
import { IComicRepository } from "../../domain/ports/IComicRepository";
import { renderWrapCoverHtml } from "../../infrastructure/renderer/WrapCoverRenderer";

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
  ".webp": "image/webp",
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

function backupFile(filePath: string, minIntervalMs = 60_000): void {
  if (!fs.existsSync(filePath)) return;
  const dir = path.dirname(filePath);
  const base = path.basename(filePath);
  const backupsDir = path.join(dir, ".backups");
  fs.mkdirSync(backupsDir, { recursive: true });

  const existing = fs
    .readdirSync(backupsDir)
    .filter((f) => f.startsWith(`${base}.`) && f.endsWith(".bak"))
    .sort()
    .reverse();

  if (existing.length > 0 && minIntervalMs > 0) {
    try {
      const latestStat = fs.statSync(path.join(backupsDir, existing[0]));
      if (Date.now() - latestStat.mtimeMs < minIntervalMs) {
        return;
      }
    } catch {
      // continue to create backup
    }
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  fs.copyFileSync(filePath, path.join(backupsDir, `${base}.${stamp}.bak`));

  for (const old of existing.slice(14)) {
    fs.rmSync(path.join(backupsDir, old), { force: true });
  }
}

function archiveExistingPanel(panelsDir: string, fileName: string): string | null {
  const src = path.join(panelsDir, fileName);
  if (!fs.existsSync(src)) return null;
  const historyDir = path.join(panelsDir, ".history");
  fs.mkdirSync(historyDir, { recursive: true });
  const ext = path.extname(fileName);
  const stem = path.basename(fileName, ext);
  const versionName = `${stem}.v${Date.now()}${ext}`;
  fs.copyFileSync(src, path.join(historyDir, versionName));
  return versionName;
}

function decodeBase64Payload(raw: string): Buffer {
  const cleaned = String(raw || "").replace(/^data:[^;]+;base64,/, "");
  if (!cleaned) throw new Error("Empty base64 payload");
  return Buffer.from(cleaned, "base64");
}

function walkFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

export class WebApiServer {
  private server?: http.Server;

  constructor(private readonly deps: WebApiDependencies) {}

  start(port = 4170): Promise<number> {
    const webDistDir = path.join(process.cwd(), "web", "dist");

    this.server = http.createServer(async (req, res) => {
      if (req.method === "OPTIONS") {
        sendJson(res, 204, {});
        return;
      }

      const reqUrl = new URL(req.url || "/", `http://localhost:${port || 4170}`);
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
    if (rel.includes("..")) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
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

  private syncElementsToCanonicalJson(
    elements: Record<string, { html?: string; hidden?: boolean }>,
    pageLayouts?: Record<string, unknown>,
  ): { updatedFields: number; syncedFiles: string[] } {
    const { outputDir, configPath } = this.deps.repo.getPaths();
    const stripHtml = (raw: string) =>
      String(raw)
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    const syncedFiles: string[] = [];
    let updatedFields = 0;

    // 1. Sync MasterPlan fields (layouts, poems, narration, bubbles, sfx, glossary)
    const plan = this.deps.repo.loadMasterPlan();
    if (plan) {
      let planUpdated = 0;
      if (pageLayouts && typeof pageLayouts === "object") {
        for (const page of plan.pages) {
          const nextLayout = pageLayouts[String(page.pageNumber)];
          if (typeof nextLayout === "string" && nextLayout && page.layoutType !== nextLayout) {
            page.layoutType = nextLayout as any;
            planUpdated++;
          }
        }
      }
      for (const page of plan.pages) {
        const poemEntry = elements[`p${page.pageNumber}_poem`];
        if (poemEntry?.html !== undefined) {
          const cleanPoem = stripHtml(poemEntry.html);
          const parts = cleanPoem.split("❖").map((s) => s.trim());
          if (
            parts.length >= 2 &&
            parts[0] &&
            parts[1] &&
            (page.shahnamehPoem.hemistich1 !== parts[0] ||
              page.shahnamehPoem.hemistich2 !== parts[1])
          ) {
            page.shahnamehPoem = { hemistich1: parts[0], hemistich2: parts[1] };
            planUpdated++;
          }
        }
        for (const panel of page.panels) {
          const narEntry = elements[`p${page.pageNumber}_n${panel.panelIndex}`];
          if (narEntry) {
            if (narEntry.hidden && panel.narrationBox !== "") {
              panel.narrationBox = "";
              planUpdated++;
            } else if (narEntry.html !== undefined) {
              const nextNar = stripHtml(narEntry.html);
              if (panel.narrationBox !== nextNar) {
                panel.narrationBox = nextNar;
                planUpdated++;
              }
            }
          }
          panel.speechBubbles.forEach((b, bIdx) => {
            const bEntry = elements[`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`];
            if (bEntry?.html !== undefined) {
              const nextText = stripHtml(bEntry.html);
              if (b.text !== nextText) {
                b.text = nextText;
                planUpdated++;
              }
            }
          });
          const sfxEntry = elements[`p${page.pageNumber}_sfx${panel.panelIndex}`];
          if (sfxEntry) {
            if (sfxEntry.hidden && panel.sfx !== "") {
              panel.sfx = "";
              planUpdated++;
            } else if (sfxEntry.html !== undefined) {
              const nextSfx = stripHtml(sfxEntry.html);
              if (panel.sfx !== nextSfx) {
                panel.sfx = nextSfx;
                planUpdated++;
              }
            }
          }
        }
      }
      if (Array.isArray(plan.glossary)) {
        plan.glossary.forEach((entry, idx) => {
          const termEl = elements[`gloss_term_${idx}`];
          const catEl = elements[`gloss_cat_${idx}`];
          const expEl = elements[`gloss_exp_${idx}`];
          if (termEl?.html !== undefined) {
            const nextTerm = stripHtml(termEl.html);
            if (entry.term !== nextTerm) {
              entry.term = nextTerm;
              planUpdated++;
            }
          }
          if (catEl?.html !== undefined) {
            const nextCat = stripHtml(catEl.html);
            if (entry.category !== nextCat) {
              entry.category = nextCat;
              planUpdated++;
            }
          }
          if (expEl?.html !== undefined) {
            const nextExp = stripHtml(expEl.html);
            if (entry.explanation !== nextExp) {
              entry.explanation = nextExp;
              planUpdated++;
            }
          }
        });
      }
      if (planUpdated > 0) {
        backupFile(path.join(outputDir, "master-plan.json"));
        this.deps.repo.saveMasterPlan(plan);
        this.deps.exportFlow.execute(plan);
        syncedFiles.push("master-plan.json", "flow-bundle.json");
        updatedFields += planUpdated;
      }
    }

    // 2. Sync Foreword, Cover Masthead & Colophon fields to book.json & volume.json
    const config = this.deps.repo.loadProjectConfig();
    let bookUpdated = 0;
    let volUpdated = 0;

    if (config.foreword) {
      const fwTitle = elements.fw_title?.html;
      const fwSub = elements.fw_subtitle?.html;
      const fwQuote = elements.fw_quote?.html;
      const fwAuthor = elements.fw_author_name?.html;
      if (fwTitle !== undefined && config.foreword.title !== stripHtml(fwTitle)) {
        config.foreword.title = stripHtml(fwTitle);
        bookUpdated++;
      }
      if (fwSub !== undefined && config.foreword.subtitle !== stripHtml(fwSub)) {
        config.foreword.subtitle = stripHtml(fwSub);
        bookUpdated++;
      }
      if (fwQuote !== undefined && config.foreword.quote !== stripHtml(fwQuote)) {
        config.foreword.quote = stripHtml(fwQuote);
        bookUpdated++;
      }
      if (fwAuthor !== undefined && config.foreword.authorName !== stripHtml(fwAuthor)) {
        config.foreword.authorName = stripHtml(fwAuthor);
        bookUpdated++;
      }
      config.foreword.paragraphs.forEach((p, idx) => {
        const pHtml = elements[`fw_p_${idx}`]?.html;
        if (pHtml !== undefined) {
          const nextP = stripHtml(pHtml);
          if (p !== nextP) {
            config.foreword!.paragraphs[idx] = nextP;
            bookUpdated++;
          }
        }
      });
    }

    const colAuthor = elements.col_author?.html;
    const colPub = elements.col_pub?.html;
    const colIssue = elements.col_issue?.html;
    const colIllus = elements.col_illus?.html;
    const colEdition = elements.col_edition?.html;
    const colRun = elements.col_run?.html;
    const colNotice = elements.col_notice?.html;
    const colIsbn = elements.col_isbn?.html;
    const colFipa = elements.col_fipa?.html;

    if (colAuthor !== undefined && config.author !== stripHtml(colAuthor)) {
      config.author = stripHtml(colAuthor);
      bookUpdated++;
    }
    if (colPub !== undefined && config.publisherBadge !== stripHtml(colPub)) {
      config.publisherBadge = stripHtml(colPub);
      bookUpdated++;
    }
    if (colIssue !== undefined && config.issueBadge !== stripHtml(colIssue)) {
      config.issueBadge = stripHtml(colIssue);
      volUpdated++;
    }

    if (
      colIllus !== undefined ||
      colEdition !== undefined ||
      colRun !== undefined ||
      colNotice !== undefined ||
      colIsbn !== undefined ||
      colFipa !== undefined
    ) {
      config.colophon = { ...(config.colophon || {}) };
      if (colIllus !== undefined && config.colophon.illustrator !== stripHtml(colIllus)) {
        config.colophon.illustrator = stripHtml(colIllus);
        bookUpdated++;
      }
      if (colEdition !== undefined && config.colophon.edition !== stripHtml(colEdition)) {
        config.colophon.edition = stripHtml(colEdition);
        bookUpdated++;
      }
      if (colRun !== undefined && config.colophon.printRun !== stripHtml(colRun)) {
        config.colophon.printRun = stripHtml(colRun);
        bookUpdated++;
      }
      if (colNotice !== undefined && config.colophon.copyrightNotice !== stripHtml(colNotice)) {
        config.colophon.copyrightNotice = stripHtml(colNotice);
        bookUpdated++;
      }
      if (colIsbn !== undefined && config.colophon.isbn !== stripHtml(colIsbn)) {
        config.colophon.isbn = stripHtml(colIsbn);
        volUpdated++;
      }
      if (colFipa !== undefined && config.colophon.fipa !== stripHtml(colFipa)) {
        config.colophon.fipa = stripHtml(colFipa);
        volUpdated++;
      }
    }

    if (bookUpdated > 0 || volUpdated > 0) {
      if (bookUpdated > 0) backupFile(configPath);
      this.deps.repo.saveProjectConfig(config);
      if (bookUpdated > 0) syncedFiles.push("book.json");
      if (volUpdated > 0) syncedFiles.push("volume.json");
      updatedFields += bookUpdated + volUpdated;
    }

    return { updatedFields, syncedFiles };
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
      backupFile(layoutPath);
      fs.writeFileSync(layoutPath, JSON.stringify(body, null, 2), "utf-8");

      const syncedFiles = ["comic-layout.json"];
      let updatedFields = 0;

      if (body.syncCanonical !== false) {
        const elements: Record<string, { html?: string; hidden?: boolean }> =
          body?.state?.elements || {};
        const syncRes = this.syncElementsToCanonicalJson(elements, body?.pageLayouts);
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
      const { outputDir } = this.deps.repo.getPaths();
      const layoutPath = path.join(outputDir, "comic-layout.json");
      let elements: Record<string, { html?: string; hidden?: boolean }> =
        body?.state?.elements || {};
      if (Object.keys(elements).length === 0 && fs.existsSync(layoutPath)) {
        const saved = JSON.parse(fs.readFileSync(layoutPath, "utf-8"));
        elements = saved?.state?.elements || {};
      }
      const plan = this.deps.repo.loadMasterPlan();
      if (!plan) {
        sendJson(res, 404, { error: "master-plan.json not found for active volume" });
        return;
      }

      const { updatedFields, syncedFiles } = this.syncElementsToCanonicalJson(
        elements,
        body?.pageLayouts,
      );
      const htmlPath = this.deps.buildBook.execute();
      sendJson(res, 200, { ok: true, updatedFields, syncedFiles, htmlPath });
      return;
    }

    if (method === "POST" && pathname === "/api/panels/upload") {
      const body = await readBody(req);
      const fileName = path.basename(String(body.fileName || ""));
      if (!/^p\d+_\d+\.(png|jpg|jpeg|webp)$/i.test(fileName)) {
        sendJson(res, 400, { error: "Invalid panel filename format" });
        return;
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
      if (!/^p\d+_\d+\.(png|jpg|jpeg|webp)$/i.test(fileName)) {
        sendJson(res, 400, { error: "Invalid panel filename" });
        return;
      }
      const { panelsDir } = this.deps.repo.getPaths();
      const historyDir = path.join(panelsDir, ".history");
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
      if (!/^p\d+_\d+\.(png|jpg|jpeg|webp)$/i.test(fileName) || !fs.existsSync(src)) {
        sendJson(res, 404, { error: "Panel version not found" });
        return;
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
          if (/^p\d+_\d+\.(png|jpg|jpeg|webp)$/i.test(base)) {
            archiveExistingPanel(panelsDir, base);
            fs.copyFileSync(fullPath, path.join(panelsDir, base));
            importedPanels++;
          } else if (/\.(png|jpg|jpeg|webp)$/i.test(base) && charFileSet.has(base.toLowerCase())) {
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
        sendJson(res, 400, { error: "Invalid character image filename" });
        return;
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
      if (!plan) {
        sendJson(res, 404, { error: "Master plan not found" });
        return;
      }
      const page = plan.pages.find((p) => p.pageNumber === Number(body.pageNumber));
      const panel = page?.panels.find((p) => p.panelIndex === Number(body.panelIndex));
      if (!panel) {
        sendJson(res, 404, { error: "Panel not found" });
        return;
      }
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
      if (!plan) {
        sendJson(res, 404, { error: "Master plan not found" });
        return;
      }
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
      const trimKey = (body.trimKey as StandardTrimKey) || "us_comic";
      const trim = STANDARD_PDF_TRIMS[trimKey] || STANDARD_PDF_TRIMS.us_comic;
      const paperKey = (body.paperKey as PaperStockKey) || "gloss_135";
      if (!(paperKey in PAPER_STOCKS)) {
        sendJson(res, 400, { error: `Unknown paper stock: ${paperKey}` });
        return;
      }
      const binding: BindingKey = body.binding === "hardcover" ? "hardcover" : "softcover";
      const config = this.deps.repo.loadProjectConfig();
      const plan = this.deps.repo.loadMasterPlan();
      if (!plan || plan.pages.length < 2) {
        sendJson(res, 400, { error: "Master plan required before building wrap cover" });
        return;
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
      const html = renderWrapCoverHtml({
        spec,
        seriesTitle: config.seriesTitle,
        volumeTitle: plan.volumeTitle,
        issueBadge: config.issueBadge,
        publisherBadge: config.publisherBadge,
        frontImage:
          firstPanel && this.deps.repo.panelExists(firstPanel)
            ? `./panels/${firstPanel}`
            : undefined,
        backImage:
          backPanel && this.deps.repo.panelExists(backPanel) ? `./panels/${backPanel}` : undefined,
        backBlurb: config.foreword?.subtitle || config.foreword?.paragraphs?.[0] || "",
        backPoem: lastPage?.shahnamehPoem,
        isbn: config.colophon?.isbn,
      });
      const { outputDir } = this.deps.repo.getPaths();
      fs.mkdirSync(outputDir, { recursive: true });
      fs.writeFileSync(path.join(outputDir, "cover-wrap.html"), html, "utf-8");
      sendJson(res, 200, { ok: true, file: "cover-wrap.html", spec });
      return;
    }

    if (method === "GET" && pathname === "/api/missing-panels") {
      const plan = this.deps.repo.loadMasterPlan();
      if (!plan) {
        sendJson(res, 404, { error: "Master plan not found" });
        return;
      }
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
      fs.mkdirSync(outputDir, { recursive: true });
      fs.writeFileSync(
        path.join(outputDir, "missing-panels.json"),
        JSON.stringify(report, null, 2),
        "utf-8",
      );
      sendJson(res, 200, report);
      return;
    }

    if (method === "GET" && pathname === "/api/series/dashboard") {
      const booksDir = path.join(this.deps.repo.getPaths().rootDir, "books");
      const { bookSlug } = this.deps.repo.getActiveSelection();
      const targetBook = (
        new URL(req.url || pathname, "http://localhost").searchParams.get("book") || bookSlug
      ).trim();
      const volumesDir = path.join(booksDir, targetBook, "volumes");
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
          const meta = fs.existsSync(volJsonPath)
            ? JSON.parse(fs.readFileSync(volJsonPath, "utf-8"))
            : {};
          const htmlName = meta.outputHtmlName || `${volSlug}.html`;
          const htmlPath = path.join(volRoot, "output", htmlName);
          let totalPages = 0;
          let expectedPanels = 0;
          if (fs.existsSync(planPath)) {
            const mp = JSON.parse(fs.readFileSync(planPath, "utf-8"));
            totalPages = Array.isArray(mp.pages) ? mp.pages.length : 0;
            for (const pg of mp.pages || []) {
              expectedPanels += Array.isArray(pg.panels) ? pg.panels.length : 0;
            }
          }
          const existingPanels = fs.existsSync(panelsDir)
            ? fs.readdirSync(panelsDir).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f)).length
            : 0;
          volumes.push({
            slug: volSlug,
            issueBadge: meta.issueBadge || volSlug,
            volumeTitle: meta.volumeTitle || volSlug,
            totalPages,
            expectedPanels,
            generatedPanels: Math.min(existingPanels, expectedPanels || existingPanels),
            completionPct:
              expectedPanels > 0 ? Math.round((existingPanels / expectedPanels) * 100) : 0,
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
