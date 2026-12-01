import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as http from "node:http";
import * as os from "node:os";
import * as path from "node:path";
import { after, before, describe, it } from "node:test";
import { BuildComicBookUseCase } from "../src/application/usecases/BuildComicBookUseCase";
import { ExportFlowBundleUseCase } from "../src/application/usecases/ExportFlowBundleUseCase";
import { ExportPdfUseCase } from "../src/application/usecases/ExportPdfUseCase";
import { GenerateComicPlanUseCase } from "../src/application/usecases/GenerateComicPlanUseCase";
import { GeneratePanelsUseCase } from "../src/application/usecases/GeneratePanelsUseCase";
import { GetProjectStatusUseCase } from "../src/application/usecases/GetProjectStatusUseCase";
import { MasterPlan } from "../src/domain/comic/types";
import { FileSystemComicRepository } from "../src/infrastructure/persistence/FileSystemComicRepository";
import { ComicHtmlRenderer } from "../src/infrastructure/renderer/ComicHtmlRenderer";
import { WebApiServer } from "../src/presentation/web/WebApiServer";

const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

describe("WebApiServer Integration", () => {
  let tmpDir: string;
  let server: WebApiServer;
  let baseUrl: string;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "comic-studio-api-"));
    const repo = new FileSystemComicRepository(tmpDir);
    repo.createBook({ slug: "test-book", seriesTitle: "شاهنامه تستی" });
    const initCfg = repo.loadProjectConfig();
    repo.saveProjectConfig({
      ...initCfg,
      author: "نویسنده اولیه",
      foreword: {
        title: "سرآغاز",
        subtitle: "زیرعنوان",
        paragraphs: ["پاراگراف اول"],
        authorName: "نویسنده اولیه",
      },
      colophon: { isbn: "9786008450016", fipa: "111", edition: "چاپ اول" },
    });

    const samplePlan: MasterPlan = {
      volumeTitle: "جلد اول تست",
      storyGapsFixed: ["test"],
      characterBible: [
        {
          id: "c1",
          name: "Keyumars",
          visualDescription: "Elder king",
          flowIngredientPrompt: "Keyumars",
        },
      ],
      glossary: [],
      pages: [
        {
          sourceFile: "01-cover.md",
          pageNumber: 1,
          layoutType: "splash_cover",
          shahnamehPoem: { hemistich1: "الف", hemistich2: "ب" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p01_1.png",
              aspectRatio: "3:4",
              charactersToTag: ["Keyumars"],
              continuityNote: "Alborz cover",
              imagePrompt: "Cover scene",
              speechBubbles: [],
            },
          ],
        },
        {
          sourceFile: "02-story.md",
          pageNumber: 2,
          layoutType: "bleed_merge",
          shahnamehPoem: { hemistich1: "ج", hemistich2: "د" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p02_1.png",
              aspectRatio: "16:9",
              charactersToTag: ["Keyumars"],
              continuityNote: "Story scene",
              imagePrompt: "Initial prompt",
              narrationBox: "راوی اولیه",
              speechBubbles: [
                {
                  speaker: "Keyumars",
                  text: "دیالوگ اولیه",
                  type: "speech",
                  position: "top-right",
                  tailDirection: "left",
                },
              ],
            },
            {
              panelIndex: 2,
              fileName: "p02_2.png",
              aspectRatio: "16:9",
              charactersToTag: ["Keyumars"],
              continuityNote: "Story scene 2",
              imagePrompt: "Second frame",
              speechBubbles: [],
            },
          ],
        },
        {
          sourceFile: "03-story.md",
          pageNumber: 3,
          layoutType: "bleed_merge",
          shahnamehPoem: { hemistich1: "د", hemistich2: "ه" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p03_1.png",
              aspectRatio: "16:9",
              charactersToTag: ["Keyumars"],
              continuityNote: "Story scene 3",
              imagePrompt: "Third frame",
              speechBubbles: [],
            },
            {
              panelIndex: 2,
              fileName: "p03_2.png",
              aspectRatio: "16:9",
              charactersToTag: ["Keyumars"],
              continuityNote: "Story scene 4",
              imagePrompt: "Fourth frame",
              speechBubbles: [],
            },
          ],
        },
        {
          sourceFile: "99-back-cover.md",
          pageNumber: 4,
          layoutType: "splash_cover",
          shahnamehPoem: { hemistich1: "و", hemistich2: "ز" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p04_1.png",
              aspectRatio: "3:4",
              charactersToTag: ["Keyumars"],
              continuityNote: "Back cover",
              imagePrompt: "Back cover",
              speechBubbles: [],
            },
          ],
        },
      ],
    };
    repo.saveMasterPlan(samplePlan);

    const buildBook = new BuildComicBookUseCase(repo, new ComicHtmlRenderer());
    const exportFlow = new ExportFlowBundleUseCase(repo);
    const stubPdfExporter = {
      async exportToPdf(params: { pdfPath: string }) {
        fs.writeFileSync(params.pdfPath, "%PDF-1.4\n", "utf-8");
        return params.pdfPath;
      },
    };
    const stubPlanner = {
      async planVolume() {
        return samplePlan;
      },
    };
    const stubImageGen = {
      async generateImage() {
        return { base64: TINY_PNG_BASE64, mimeType: "image/png", modelUsed: "stub" };
      },
      async checkVisualQA() {
        return {
          passed: true,
          noTextPassed: true,
          noBordersPassed: true,
          characterMatchPassed: true,
        };
      },
    };

    server = new WebApiServer({
      repo,
      getStatus: new GetProjectStatusUseCase(repo),
      generatePlan: new GenerateComicPlanUseCase(repo, stubPlanner),
      exportFlow,
      buildBook,
      generatePanels: new GeneratePanelsUseCase(repo, stubImageGen),
      exportPdf: new ExportPdfUseCase(repo, buildBook, stubPdfExporter),
    });

    const port = await server.start(0);
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await server.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("handles series dashboard, backups, bidirectional sync, panel versioning, glossary, cover-wrap & missing-panels", async () => {
    // 1. Series dashboard
    const dashRes = await fetch(`${baseUrl}/api/series/dashboard?book=test-book`);
    assert.equal(dashRes.status, 200);
    const dashData = (await dashRes.json()) as any;
    assert.equal(dashData.totalVolumes, 1);
    assert.equal(dashData.volumes[0].expectedPanels, 6);

    // 2. Editor save + backup rotation + canonical multi-JSON sync
    const save1 = await fetch(`${baseUrl}/api/editor/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storageKey: "k1", state: { elements: {} } }),
    });
    assert.equal(save1.status, 200);
    const save2 = await fetch(`${baseUrl}/api/editor/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storageKey: "k1",
        syncCanonical: true,
        state: {
          elements: {
            test: { dx: 5 },
            fw_title: { html: "سرآغاز جدید" },
            col_author: { html: "سجاد ثروت‌جو" },
            col_isbn: { html: "978-600-8450-99-9" },
            col_fipa: { html: "۹۹۹" },
          },
        },
        pageLayouts: { 2: "cinematic_inset" },
      }),
    });
    assert.equal(save2.status, 200);
    const save2Data = (await save2.json()) as any;
    assert.ok(save2Data.syncedFiles.includes("comic-layout.json"));
    assert.ok(save2Data.syncedFiles.includes("master-plan.json"));
    assert.ok(save2Data.syncedFiles.includes("book.json"));
    assert.ok(save2Data.syncedFiles.includes("volume.json"));

    const savedBook = JSON.parse(
      fs.readFileSync(path.join(tmpDir, "books", "test-book", "book.json"), "utf-8"),
    );
    assert.equal(savedBook.foreword.title, "سرآغاز جدید");
    assert.equal(savedBook.author, "سجاد ثروت‌جو");
    assert.equal(savedBook.colophon.edition, "چاپ اول");
    const savedVol = JSON.parse(
      fs.readFileSync(
        path.join(tmpDir, "books", "test-book", "volumes", "vol-1", "volume.json"),
        "utf-8",
      ),
    );
    assert.equal(savedVol.colophon.isbn, "978-600-8450-99-9");
    assert.equal(savedVol.colophon.fipa, "۹۹۹");

    const backupsDir = path.join(
      tmpDir,
      "books",
      "test-book",
      "volumes",
      "vol-1",
      "output",
      ".backups",
    );
    assert.ok(fs.existsSync(backupsDir) && fs.readdirSync(backupsDir).length >= 1);

    // 3. Bidirectional sync to master-plan.json
    const syncRes = await fetch(`${baseUrl}/api/editor/sync-master-plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        state: {
          elements: {
            p2_n1: { html: "راوی ویرایش‌شده" },
            p2_b1_0: { html: "دیالوگ جدید" },
          },
        },
      }),
    });
    assert.equal(syncRes.status, 200);
    const syncData = (await syncRes.json()) as any;
    assert.equal(syncData.updatedFields, 2);

    // 4. Panel upload + history archive + restore
    const up1 = await fetch(`${baseUrl}/api/panels/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: "p01_1.png",
        dataUrl: `data:image/png;base64,${TINY_PNG_BASE64}`,
      }),
    });
    assert.equal(up1.status, 200);

    const altPng = Buffer.from("alt-panel-bytes").toString("base64");
    const up2 = await fetch(`${baseUrl}/api/panels/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: "p01_1.png",
        dataUrl: `data:image/png;base64,${altPng}`,
      }),
    });
    assert.equal(up2.status, 200);
    const up2Json = (await up2.json()) as any;
    assert.ok(up2Json.archived);

    const histRes = await fetch(`${baseUrl}/api/panels/history?fileName=p01_1.png`);
    const histData = (await histRes.json()) as any;
    assert.equal(histData.versions.length, 1);

    const restoreRes = await fetch(`${baseUrl}/api/panels/restore`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: "p01_1.png",
        versionFile: histData.versions[0].versionFile,
      }),
    });
    assert.equal(restoreRes.status, 200);
    const restoredBytes = fs.readFileSync(
      path.join(tmpDir, "books", "test-book", "volumes", "vol-1", "output", "panels", "p01_1.png"),
      "base64",
    );
    assert.equal(restoredBytes, TINY_PNG_BASE64);

    // 5. Prompt update, glossary, cover-wrap & missing-panels
    const updPrompt = await fetch(`${baseUrl}/api/panels/update-prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pageNumber: 2, panelIndex: 1, imagePrompt: "Updated scene prompt" }),
    });
    assert.equal(updPrompt.status, 200);

    const saveGloss = await fetch(`${baseUrl}/api/glossary/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        glossary: [{ term: "فَرّ", category: "اسطوره", explanation: "نورِ ایزدی" }],
      }),
    });
    assert.equal(saveGloss.status, 200);

    const wrapRes = await fetch(`${baseUrl}/api/cover-wrap`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trimKey: "us_comic", paperKey: "gloss_135", binding: "softcover" }),
    });
    assert.equal(wrapRes.status, 200);

    const missingRes = await fetch(`${baseUrl}/api/missing-panels`);
    assert.equal(missingRes.status, 200);
    const missingData = (await missingRes.json()) as any;
    assert.equal(missingData.generated, 1);
    assert.equal(missingData.missingCount, 5);

    // 6. Security & HTTP error guards: path traversal rejected (403) and malformed JSON rejected (400)
    const parsedUrl = new URL(baseUrl);
    const traversalStatus = await new Promise<number>((resolve, reject) => {
      http
        .get(
          {
            hostname: parsedUrl.hostname,
            port: parsedUrl.port,
            path: "/media/panels/%2e%2e/%2e%2e/%2e%2e/%2e%2e/book.json",
          },
          (resp) => {
            resp.resume();
            resolve(resp.statusCode || 0);
          },
        )
        .on("error", reject);
    });
    assert.equal(traversalStatus, 403);

    const badJsonRes = await fetch(`${baseUrl}/api/config`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not-valid-json",
    });
    assert.equal(badJsonRes.status, 400);
  });
});
