import * as fs from "fs";
import * as path from "path";
import { exec } from "child_process";
import * as readline from "readline/promises";
import { stdin as input, stdout as output } from "process";
import { BuildComicBookUseCase } from "../../application/usecases/BuildComicBookUseCase";
import { ExportFlowBundleUseCase } from "../../application/usecases/ExportFlowBundleUseCase";
import { ExportPdfUseCase } from "../../application/usecases/ExportPdfUseCase";
import { GenerateComicPlanUseCase } from "../../application/usecases/GenerateComicPlanUseCase";
import { GeneratePanelsUseCase } from "../../application/usecases/GeneratePanelsUseCase";
import { GetProjectStatusUseCase } from "../../application/usecases/GetProjectStatusUseCase";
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
import { ANSI, badge, color, drawBox } from "./ansi";

export interface CliDependencies {
  repo: IComicRepository;
  getStatus: GetProjectStatusUseCase;
  generatePlan: GenerateComicPlanUseCase;
  exportFlow: ExportFlowBundleUseCase;
  buildBook: BuildComicBookUseCase;
  generatePanels: GeneratePanelsUseCase;
  exportPdf: ExportPdfUseCase;
}

export class CliApp {
  constructor(private readonly deps: CliDependencies) {}

  async run(args: string[]): Promise<void> {
    if (args.length > 0) {
      await this.runCommandMode(args);
      return;
    }
    await this.runInteractiveMode();
  }

  private async runCommandMode(args: string[]): Promise<void> {
    let bookSlug: string | undefined;
    let volumeSlug: string | undefined;
    const filtered: string[] = [];

    for (let i = 0; i < args.length; i++) {
      if (args[i] === "--book" && args[i + 1]) {
        bookSlug = args[++i];
      } else if (args[i] === "--volume" && args[i + 1]) {
        volumeSlug = args[++i];
      } else {
        filtered.push(args[i]);
      }
    }

    if (bookSlug || volumeSlug) {
      const cur = this.deps.repo.getActiveSelection();
      this.deps.repo.selectBookVolume(bookSlug || cur.bookSlug, volumeSlug || cur.volumeSlug);
    }

    const cmd = filtered[0] || "--status";
    switch (cmd) {
      case "--status":
        this.printDashboard();
        break;
      case "--plan":
      case "--force-plan": {
        const force = cmd === "--force-plan";
        const res = await this.deps.generatePlan.execute(force);
        console.log(
          res.fromCache
            ? "Loaded cached master-plan.json."
            : "Generated & verified new master-plan.json.",
        );
        this.deps.exportFlow.execute(res.plan);
        const htmlPath = this.deps.buildBook.execute(res.plan);
        console.log(`Exported flow-bundle.json and built ${htmlPath}`);
        break;
      }
      case "--export-flow": {
        this.deps.exportFlow.execute();
        console.log("Exported output/flow-bundle.json.");
        break;
      }
      case "--generate-images": {
        const charRes = await this.deps.generatePanels.generateMissingCharacters();
        const panelRes = await this.deps.generatePanels.generateMissingPanels();
        console.log(
          `Characters: ${charRes.generated} generated, ${charRes.failed} failed. Panels: ${panelRes.generated} generated, ${panelRes.failed} failed.`,
        );
        break;
      }
      case "--build": {
        const res = await this.deps.generatePlan.execute(false);
        this.deps.exportFlow.execute(res.plan);
        const htmlPath = this.deps.buildBook.execute(res.plan);
        console.log(`Built comic book: ${htmlPath}`);
        break;
      }
      case "--pdf": {
        const bleedMarks = filtered.includes("--bleed");
        const sizeArg = (filtered.find((a, i) => i > 0 && a !== "--bleed") || "a4").toLowerCase();
        const trim = this.resolveTrimFromArg(sizeArg);
        console.log(
          `Exporting headless PDF (${trim.label}${bleedMarks ? ", 3mm Bleed + Crop Marks" : ""})...`,
        );
        const pdfPath = await this.deps.exportPdf.execute(trim, { bleedMarks });
        console.log(`Exported PDF: ${pdfPath}`);
        break;
      }
      case "--cover-wrap": {
        const trimArg = (filtered[1] || "us_comic").toLowerCase();
        const paperArg = (filtered[2] || "gloss_135") as PaperStockKey;
        const bindingArg = (filtered[3] === "hardcover" ? "hardcover" : "softcover") as BindingKey;
        if (!(paperArg in PAPER_STOCKS)) {
          throw new Error(
            `Unknown paper stock "${paperArg}". Valid: ${Object.keys(PAPER_STOCKS).join(", ")}`,
          );
        }
        const trim = this.resolveTrimFromArg(trimArg);
        const config = this.deps.repo.loadProjectConfig();
        const plan = this.deps.repo.loadMasterPlan();
        if (!plan || plan.pages.length < 4) {
          throw new Error("Master plan must exist with at least 4 pages. Run --plan first.");
        }
        const spec = computeWrapCoverSpec({
          trimWidthMm: trim.widthMm,
          trimHeightMm: trim.heightMm,
          pageCount: plan.pages.length,
          paperKey: paperArg,
          binding: bindingArg,
        });
        const firstPanel = plan.pages[0]?.panels?.[0]?.fileName;
        const lastPage = plan.pages[plan.pages.length - 1];
        const backPanel = lastPage?.panels?.[0]?.fileName;
        const frontImage =
          firstPanel && this.deps.repo.panelExists(firstPanel)
            ? `./panels/${firstPanel}`
            : undefined;
        const backImage =
          backPanel && this.deps.repo.panelExists(backPanel) ? `./panels/${backPanel}` : undefined;
        const html = renderWrapCoverHtml({
          spec,
          seriesTitle: config.seriesTitle,
          volumeTitle: plan.volumeTitle,
          issueBadge: config.issueBadge,
          publisherBadge: config.publisherBadge,
          frontImage,
          backImage,
          backBlurb: config.foreword?.subtitle || config.foreword?.paragraphs?.[0] || "",
          backPoem: lastPage?.shahnamehPoem,
          isbn: config.colophon?.isbn,
        });
        const outPath = path.join(this.deps.repo.getPaths().outputDir, "cover-wrap.html");
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, html, "utf-8");
        console.log(
          `Built wrap-around cover: ${outPath} (${spec.totalWidthMm}×${spec.totalHeightMm} mm, spine: ${spec.spineWidthMm} mm, ${spec.pageCount}pp ${paperArg} ${bindingArg})`,
        );
        break;
      }
      default:
        console.log(
          "Usage: tsx src/main.ts [--status | --plan | --force-plan | --export-flow | --generate-images | --build | --pdf [a4|a5|b5|us_comic|roghi|vaziri|rahli|WxH] | --cover-wrap [trim] [paper] [softcover|hardcover]]",
        );
    }
  }

  private printDashboard(): void {
    const status = this.deps.getStatus.execute();
    const config = this.deps.repo.loadProjectConfig();

    const header = drawBox("COMIC STUDIO CLI  •  MULTI-BOOK DDD PIPELINE", [
      `${color("Book / Vol:", ANSI.bold)} ${color(status.bookSlug, ANSI.magenta)} / ${color(status.volumeSlug, ANSI.magenta)}  (${config.seriesTitle} — ${config.issueBadge})`,
      `${color("Prompts:", ANSI.bold)} ${status.promptFiles.length} markdown file(s) in prompts/`,
      `${color("Master Plan:", ANSI.bold)} ${badge(status.hasMasterPlan)}  (${status.totalPages} pages, ${status.totalPanels} panels)`,
      `${color("Flow Bundle:", ANSI.bold)} ${badge(status.hasFlowBundle)}  (output/flow-bundle.json)`,
      `${color("Characters:", ANSI.bold)} ${color(`${status.generatedCharacters.length}/${status.totalCharacters}`, ANSI.cyan)} generated (shared across book)`,
      `${color("Panels Art:", ANSI.bold)} ${color(`${status.generatedPanels.length}/${status.totalPanels}`, ANSI.cyan)} ready in output/panels/`,
      `${color("Comic HTML:", ANSI.bold)} ${badge(status.hasHtmlBook)}  (output/${config.outputHtmlName})`,
    ]);

    console.log(header);
  }

  private async runInteractiveMode(): Promise<void> {
    const rl = readline.createInterface({ input, output });
    try {
      while (true) {
        console.log(ANSI.clear);
        this.printDashboard();
        console.log("");
        console.log(color("  Select an action:", ANSI.bold, ANSI.yellow));
        console.log("  1. Generate / Update Comic Plan (from prompts/*.md)");
        console.log("  2. Force Regenerate Comic Plan (overwrite master-plan.json)");
        console.log("  3. Export flow-bundle.json (for Google Flow Tool)");
        console.log("  4. Generate Missing Characters & Panels via Gemini API + QA");
        console.log("  5. Build / Rebuild Comic Book HTML & Editor");
        console.log("  6. Inspect Pages, Layouts & Missing Assets");
        console.log("  7. Configure Project Settings (Title, Style, Issue)");
        console.log("  8. Open Comic Book in Browser");
        console.log("  9. Switch Active Book / Volume");
        console.log("  10. Create New Book or Add Volume");
        console.log("  11. Export Headless PDF (Standard / Custom Size)");
        console.log("  0. Exit\n");

        const choice = (await rl.question(color("  > Choice [0-11]: ", ANSI.cyan))).trim();
        console.log("");

        try {
          if (choice === "0" || choice.toLowerCase() === "q") {
            console.log(color("Goodbye!", ANSI.green));
            break;
          } else if (choice === "1" || choice === "2") {
            const force = choice === "2";
            const res = await this.deps.generatePlan.execute(force);
            if (res.warnings.length > 0) {
              console.log(color("\nValidation adjustments:", ANSI.yellow));
              res.warnings.forEach((w) =>
                console.log(`  - Page ${w.pageNumber ?? "?"}: ${w.message}`),
              );
            }
            this.deps.exportFlow.execute(res.plan);
            const htmlPath = this.deps.buildBook.execute(res.plan);
            console.log(color(`\n✅ Done! Built: ${htmlPath}`, ANSI.green));
          } else if (choice === "3") {
            this.deps.exportFlow.execute();
            console.log(color("✅ Exported output/flow-bundle.json", ANSI.green));
          } else if (choice === "4") {
            console.log(color("Starting direct Gemini image generation + Visual QA...", ANSI.cyan));
            const charRes = await this.deps.generatePanels.generateMissingCharacters();
            const panelRes = await this.deps.generatePanels.generateMissingPanels();
            console.log(
              color(
                `\n✅ Characters: ${charRes.generated} ok / ${charRes.failed} failed | Panels: ${panelRes.generated} ok / ${panelRes.failed} failed`,
                ANSI.green,
              ),
            );
            this.deps.buildBook.execute();
          } else if (choice === "5") {
            const htmlPath = this.deps.buildBook.execute();
            console.log(color(`✅ Rebuilt Comic Book & Editor: ${htmlPath}`, ANSI.green));
          } else if (choice === "6") {
            this.inspectPages();
          } else if (choice === "7") {
            await this.editSettings(rl);
          } else if (choice === "8") {
            const config = this.deps.repo.loadProjectConfig();
            const paths = this.deps.repo.getPaths();
            const htmlFile = `${paths.outputDir}\\${config.outputHtmlName}`;
            exec(`start "" "${htmlFile}"`);
            console.log(color(`Opened ${htmlFile} in default browser.`, ANSI.green));
          } else if (choice === "9") {
            await this.switchBookOrVolume(rl);
          } else if (choice === "10") {
            await this.createBookOrVolume(rl);
          } else if (choice === "11") {
            await this.exportPdfInteractive(rl);
          } else {
            console.log(color("Invalid option.", ANSI.red));
          }
        } catch (err: any) {
          console.log(color(`\n❌ Error: ${err.message}`, ANSI.red));
        }

        await rl.question(color("\n  Press Enter to continue...", ANSI.gray));
      }
    } finally {
      rl.close();
    }
  }

  private inspectPages(): void {
    const plan = this.deps.repo.loadMasterPlan();
    if (!plan) {
      console.log(color("No master-plan.json found. Run step 1 first.", ANSI.yellow));
      return;
    }
    console.log(color(`Volume: ${plan.volumeTitle}`, ANSI.bold, ANSI.cyan));
    for (const page of plan.pages) {
      console.log(
        `\nPage ${page.pageNumber} [${color(page.layoutType, ANSI.magenta)}] — ${page.shahnamehPoem.hemistich1}`,
      );
      for (const p of page.panels) {
        const exists = this.deps.repo.panelExists(p.fileName);
        const status = exists ? color("OK", ANSI.green) : color("MISSING", ANSI.red);
        const bubbles = p.speechBubbles?.length || 0;
        console.log(
          `  • ${p.fileName} (${p.aspectRatio}) [${status}] | bubbles: ${bubbles} | chars: ${p.charactersToTag.join(", ") || "none"}`,
        );
      }
    }
  }

  private async editSettings(rl: readline.Interface): Promise<void> {
    const cfg = this.deps.repo.loadProjectConfig();
    console.log(color("Current Settings (press Enter to keep existing):", ANSI.cyan));
    const seriesTitle = (await rl.question(`  Series Title [${cfg.seriesTitle}]: `)).trim();
    const issueBadge = (await rl.question(`  Issue Badge [${cfg.issueBadge}]: `)).trim();
    const publisherBadge = (await rl.question(`  Publisher [${cfg.publisherBadge}]: `)).trim();
    const masterStyle = (
      await rl.question(`  Master Style [${cfg.masterStyle.slice(0, 50)}...]: `)
    ).trim();

    this.deps.repo.saveProjectConfig({
      ...cfg,
      seriesTitle: seriesTitle || cfg.seriesTitle,
      issueBadge: issueBadge || cfg.issueBadge,
      publisherBadge: publisherBadge || cfg.publisherBadge,
      masterStyle: masterStyle || cfg.masterStyle,
    });
    console.log(color("✅ Saved settings to book/volume config", ANSI.green));
  }

  private async switchBookOrVolume(rl: readline.Interface): Promise<void> {
    const books = this.deps.repo.listBooks();
    if (books.length === 0) {
      console.log(color("No books found. Create one first.", ANSI.yellow));
      return;
    }

    const active = this.deps.repo.getActiveSelection();
    const choices: { bookSlug: string; volumeSlug: string; label: string }[] = [];

    console.log(color("Available Books & Volumes:", ANSI.cyan));
    let idx = 1;
    for (const b of books) {
      for (const v of b.volumes) {
        const isCurrent = b.book.slug === active.bookSlug && v.slug === active.volumeSlug;
        const marker = isCurrent ? color(" (active)", ANSI.green) : "";
        console.log(
          `  ${idx}. [${b.book.slug}] ${b.book.seriesTitle}  ->  ${v.slug} (${v.issueBadge})${marker}`,
        );
        choices.push({
          bookSlug: b.book.slug,
          volumeSlug: v.slug,
          label: `${b.book.seriesTitle} / ${v.issueBadge}`,
        });
        idx++;
      }
    }

    const raw = (
      await rl.question(color("\n  Select number (or Enter to cancel): ", ANSI.cyan))
    ).trim();
    if (!raw) return;
    const picked = choices[Number(raw) - 1];
    if (!picked) {
      console.log(color("Invalid selection.", ANSI.red));
      return;
    }
    this.deps.repo.selectBookVolume(picked.bookSlug, picked.volumeSlug);
    console.log(color(`✅ Switched to ${picked.label}`, ANSI.green));
  }

  private async createBookOrVolume(rl: readline.Interface): Promise<void> {
    console.log(color("Create:", ANSI.cyan));
    console.log("  1. New Book (creates book + vol-1)");
    console.log("  2. New Volume in Active Book");
    const sub = (await rl.question(color("  Choice [1-2]: ", ANSI.cyan))).trim();

    if (sub === "1") {
      const slug = (await rl.question("  Book folder slug (e.g. rostam-tales): ")).trim();
      const seriesTitle = (
        await rl.question("  Series Title in Persian (e.g. داستان‌های رستم): ")
      ).trim();
      const publisherBadge = (await rl.question("  Publisher Badge [نشر اسطوره]: ")).trim();
      const masterStyle = (await rl.question("  Master Art Style (Enter for default): ")).trim();
      if (!slug || !seriesTitle) {
        console.log(color("Slug and Series Title are required.", ANSI.red));
        return;
      }
      this.deps.repo.createBook({
        slug,
        seriesTitle,
        publisherBadge: publisherBadge || undefined,
        masterStyle: masterStyle || undefined,
      });
      console.log(color(`✅ Created book "${slug}" and switched to vol-1!`, ANSI.green));
    } else if (sub === "2") {
      const { bookSlug } = this.deps.repo.getActiveSelection();
      const slug = (await rl.question(`  Volume slug in "${bookSlug}" (e.g. vol-2): `)).trim();
      const issueBadge = (await rl.question("  Issue Badge in Persian (e.g. جلد دوم): ")).trim();
      const volumeTitle = (await rl.question("  Volume Subtitle (e.g. نبرد هفت‌خوان): ")).trim();
      if (!slug || !issueBadge) {
        console.log(color("Volume slug and Issue Badge are required.", ANSI.red));
        return;
      }
      this.deps.repo.createVolume(bookSlug, {
        slug,
        issueBadge,
        volumeTitle: volumeTitle || undefined,
      });
      console.log(
        color(`✅ Created volume "${slug}" in "${bookSlug}" and switched to it!`, ANSI.green),
      );
    }
  }

  private resolveTrimFromArg(arg: string): PdfTrimSize {
    if (arg in STANDARD_PDF_TRIMS) {
      return STANDARD_PDF_TRIMS[arg as StandardTrimKey];
    }
    const match = arg.match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/);
    if (match) {
      return createCustomTrim(parseFloat(match[1]), parseFloat(match[2]));
    }
    return STANDARD_PDF_TRIMS.a4;
  }

  private async exportPdfInteractive(rl: readline.Interface): Promise<void> {
    const trims = Object.values(STANDARD_PDF_TRIMS);
    console.log(color("Select PDF Trim Size (vector-scaled, zero quality loss):", ANSI.cyan));
    trims.forEach((t, i) => {
      console.log(`  ${i + 1}. ${t.label}`);
    });
    console.log(`  ${trims.length + 1}. Custom Size (mm)`);

    const raw = (await rl.question(color(`  Choice [1-${trims.length + 1}]: `, ANSI.cyan))).trim();
    const idx = Number(raw);
    let selectedTrim: PdfTrimSize;

    if (idx >= 1 && idx <= trims.length) {
      selectedTrim = trims[idx - 1];
    } else if (idx === trims.length + 1) {
      const w = parseFloat((await rl.question("  Width in mm (e.g. 170): ")).trim());
      const h = parseFloat((await rl.question("  Height in mm (e.g. 240): ")).trim());
      selectedTrim = createCustomTrim(w, h);
    } else {
      console.log(color("Invalid selection.", ANSI.red));
      return;
    }

    console.log(color(`\nRendering headless PDF (${selectedTrim.label})...`, ANSI.yellow));
    const pdfPath = await this.deps.exportPdf.execute(selectedTrim);
    console.log(color(`✅ Exported PDF: ${pdfPath}`, ANSI.green));
  }
}
