import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, it } from "node:test";
import { BuildComicBookUseCase } from "../src/application/usecases/BuildComicBookUseCase";
import { BuildWrapCoverUseCase } from "../src/application/usecases/BuildWrapCoverUseCase";
import { ExportFlowBundleUseCase } from "../src/application/usecases/ExportFlowBundleUseCase";
import { MasterPlan } from "../src/domain/comic/types";
import { FileSystemComicRepository } from "../src/infrastructure/persistence/FileSystemComicRepository";
import { ComicHtmlRenderer } from "../src/infrastructure/renderer/ComicHtmlRenderer";
import { renderWrapCoverHtml } from "../src/infrastructure/renderer/WrapCoverRenderer";

const tempDirs: string[] = [];

function createTempRepo(): FileSystemComicRepository {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "comic-studio-test-"));
  tempDirs.push(dir);
  const repo = new FileSystemComicRepository(dir);
  repo.ensureInitialized();
  return repo;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("Multi-Book Repository & Use Cases", () => {
  it("creates multiple books and volumes and switches active context", () => {
    const repo = createTempRepo();
    repo.createBook({
      slug: "rostam",
      seriesTitle: "حماسه رستم",
      publisherBadge: "نشر اسطوره",
    });
    repo.createVolume("rostam", {
      slug: "vol-2",
      issueBadge: "جلد دوم",
      volumeTitle: "هفت‌خوان",
    });

    const books = repo.listBooks();
    assert.equal(books.length, 1);
    assert.equal(books[0].volumes.length, 2);

    const active = repo.getActiveSelection();
    assert.equal(active.bookSlug, "rostam");
    assert.equal(active.volumeSlug, "vol-2");

    repo.selectBookVolume("rostam", "vol-1");
    assert.equal(repo.getActiveSelection().volumeSlug, "vol-1");
  });

  it("exports flow-bundle.json and builds interactive comic HTML", () => {
    const repo = createTempRepo();
    repo.createBook({ slug: "test-comic", seriesTitle: "کمیک تست" });

    const plan: MasterPlan = {
      volumeTitle: "جلد اول",
      storyGapsFixed: [],
      characterBible: [
        {
          id: "char_1",
          name: "Rostam",
          visualDescription: "Mighty hero",
          flowIngredientPrompt: "Hero turnaround",
        },
      ],
      pages: [
        {
          sourceFile: "01-cover.md",
          pageNumber: 1,
          layoutType: "splash_cover",
          shahnamehPoem: {
            hemistich1: "بنام خداوند جان و خرد",
            hemistich2: "کزین برتر اندیشه برنگذرد",
          },
          panels: [
            {
              panelIndex: 1,
              fileName: "p01_1.png",
              aspectRatio: "3:4",
              charactersToTag: ["Rostam"],
              continuityNote: "Cover",
              imagePrompt: "Hero on mountain",
              speechBubbles: [],
            },
          ],
        },
        {
          sourceFile: "02-scene.md",
          pageNumber: 2,
          layoutType: "grid_quad",
          shahnamehPoem: {
            hemistich1: "توانا بود هر که دانا بود",
            hemistich2: "ز دانش دل پیر برنا بود",
          },
          panels: [1, 2, 3, 4].map((idx) => ({
            panelIndex: idx,
            fileName: `p02_${idx}.png`,
            aspectRatio: "4:3",
            charactersToTag: ["Rostam"],
            continuityNote: `Beat ${idx}`,
            imagePrompt: `Scene ${idx}`,
            speechBubbles: [
              {
                speaker: "Rostam",
                text: "به پیش!",
                type: "shout",
                position: "top-right",
                tailDirection: "right",
              },
            ],
          })),
        },
      ],
    };

    repo.saveMasterPlan(plan);
    const exportFlow = new ExportFlowBundleUseCase(repo);
    const bundle = exportFlow.execute(plan);
    assert.equal(bundle.characters.length, 1);
    assert.equal(bundle.panels.length, 5);
    assert.deepEqual(bundle.creditAccount, {
      userCredits: 240,
      imageCost: 0,
      videoCost: 30,
    });
    assert.deepEqual(bundle.globalStyle, {
      sourceName: "master_art_style.png",
    });
    assert.equal(bundle.panels[0].isStarred, true);
    assert.equal(bundle.panels[0].isVariantPicker, true);
    assert.equal(bundle.panels[0].variantCount, 4);
    assert.equal(bundle.panels[1].isStarred, undefined);
    assert.equal(repo.hasFlowBundle(), true);

    const buildBook = new BuildComicBookUseCase(repo, new ComicHtmlRenderer());
    const htmlPath = buildBook.execute(plan);
    assert.equal(fs.existsSync(htmlPath), true);

    const html = fs.readFileSync(htmlPath, "utf-8");
    assert.equal(html.includes("layout-grid-quad"), true);
    assert.equal(html.includes("به پیش!"), true);
    assert.equal(html.includes("exportStandaloneHtml"), true);

    // Add pages to >= 4 for BuildWrapCoverUseCase spine calculation
    plan.pages.push({ ...plan.pages[1], pageNumber: 3 }, { ...plan.pages[1], pageNumber: 4 });
    repo.saveMasterPlan(plan);
    const wrapUseCase = new BuildWrapCoverUseCase(repo, renderWrapCoverHtml);
    const wrapResult = wrapUseCase.execute({
      trimKey: "us_comic",
      paperKey: "gloss_135",
      binding: "softcover",
    });
    assert.equal(wrapResult.fileName, "cover-wrap.html");
    assert.equal(fs.existsSync(wrapResult.filePath), true);
    assert.ok(fs.readFileSync(wrapResult.filePath, "utf-8").includes("SPINE"));
  });
});
