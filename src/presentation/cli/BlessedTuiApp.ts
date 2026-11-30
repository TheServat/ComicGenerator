import { exec } from "child_process";
import blessed from "blessed";
import { BuildComicBookUseCase } from "../../application/usecases/BuildComicBookUseCase";
import { ExportFlowBundleUseCase } from "../../application/usecases/ExportFlowBundleUseCase";
import { ExportPdfUseCase } from "../../application/usecases/ExportPdfUseCase";
import { GenerateComicPlanUseCase } from "../../application/usecases/GenerateComicPlanUseCase";
import { GeneratePanelsUseCase } from "../../application/usecases/GeneratePanelsUseCase";
import { GetProjectStatusUseCase } from "../../application/usecases/GetProjectStatusUseCase";
import { createCustomTrim, PdfTrimSize, STANDARD_PDF_TRIMS } from "../../domain/comic/pdfFormats";
import { IComicRepository } from "../../domain/ports/IComicRepository";

export interface TuiDependencies {
  repo: IComicRepository;
  getStatus: GetProjectStatusUseCase;
  generatePlan: GenerateComicPlanUseCase;
  exportFlow: ExportFlowBundleUseCase;
  buildBook: BuildComicBookUseCase;
  generatePanels: GeneratePanelsUseCase;
  exportPdf: ExportPdfUseCase;
}

export class BlessedTuiApp {
  private screen!: blessed.Widgets.Screen;
  private headerBox!: blessed.Widgets.BoxElement;
  private menuList!: blessed.Widgets.ListElement;
  private inspectorBox!: blessed.Widgets.BoxElement;
  private logBox!: blessed.Widgets.Log;
  private footerBox!: blessed.Widgets.BoxElement;
  private busy = false;

  constructor(private readonly deps: TuiDependencies) {}

  log(message: string): void {
    if (this.logBox) {
      this.logBox.log(message);
      this.screen.render();
    } else {
      console.log(message);
    }
  }

  async start(): Promise<void> {
    this.screen = blessed.screen({
      smartCSR: true,
      fullUnicode: true,
      title: "Comic Studio CLI — Multi-Book DDD Workspace",
    });

    this.headerBox = blessed.box({
      top: 0,
      left: 0,
      width: "100%",
      height: 3,
      tags: true,
      border: { type: "line" },
      style: {
        fg: "white",
        bg: "blue",
        border: { fg: "cyan" },
      },
    });

    this.menuList = blessed.list({
      label: " {bold}Actions{/bold} ",
      top: 3,
      left: 0,
      width: "36%",
      height: "100%-6",
      tags: true,
      keys: true,
      vi: true,
      mouse: true,
      border: { type: "line" },
      style: {
        fg: "white",
        border: { fg: "cyan" },
        selected: { bg: "yellow", fg: "black", bold: true },
        item: { fg: "white" },
      },
      items: [
        "1. Generate / Update Plan",
        "2. Force Regenerate Plan",
        "3. Export flow-bundle.json",
        "4. Generate Art (Gemini + QA)",
        "5. Build Comic Book HTML",
        "6. Export Headless PDF",
        "7. Switch Book / Volume",
        "8. Create New Book",
        "9. Add New Volume",
        "10. Edit Book Settings",
        "11. Open HTML in Browser",
        "0. Exit",
      ],
    });

    this.inspectorBox = blessed.box({
      label: " {bold}Workspace & Pages Inspector{/bold} ",
      top: 3,
      left: "36%",
      width: "64%",
      height: "58%",
      tags: true,
      scrollable: true,
      alwaysScroll: true,
      keys: true,
      vi: true,
      mouse: true,
      scrollbar: { ch: " ", style: { bg: "cyan" } },
      border: { type: "line" },
      style: {
        fg: "white",
        border: { fg: "green" },
      },
    });

    this.logBox = blessed.log({
      label: " {bold}Live Activity Log{/bold} ",
      top: "58%+3",
      left: "36%",
      width: "64%",
      height: "42%-6",
      tags: true,
      scrollable: true,
      mouse: true,
      scrollbar: { ch: " ", style: { bg: "yellow" } },
      border: { type: "line" },
      style: {
        fg: "gray",
        border: { fg: "yellow" },
      },
    });

    this.footerBox = blessed.box({
      bottom: 0,
      left: 0,
      width: "100%",
      height: 3,
      tags: true,
      border: { type: "line" },
      style: {
        fg: "white",
        border: { fg: "gray" },
      },
      content:
        " {cyan-fg}↑/↓{/cyan-fg} Move  {cyan-fg}Enter{/cyan-fg} Run  {cyan-fg}Tab{/cyan-fg} Switch Window  {cyan-fg}r{/cyan-fg} Refresh  {cyan-fg}q / Ctrl+C{/cyan-fg} Quit",
    });

    this.screen.append(this.headerBox);
    this.screen.append(this.menuList);
    this.screen.append(this.inspectorBox);
    this.screen.append(this.logBox);
    this.screen.append(this.footerBox);

    this.screen.key(["q", "C-c"], () => {
      this.screen.destroy();
      process.exit(0);
    });

    this.screen.key(["tab"], () => {
      if (this.screen.focused === this.menuList) {
        this.inspectorBox.focus();
      } else {
        this.menuList.focus();
      }
      this.screen.render();
    });

    this.screen.key(["r"], () => {
      this.refreshDashboard();
      this.log("{green-fg}Refreshed workspace status.{/green-fg}");
    });

    this.menuList.on("select", async (_item, index) => {
      if (this.busy) {
        this.log("{yellow-fg}Task already running, please wait...{/yellow-fg}");
        return;
      }
      await this.handleMenuAction(index);
    });

    this.menuList.focus();
    this.refreshDashboard();
    this.log("{cyan-fg}Comic Studio TUI ready. Select an action on the left.{/cyan-fg}");
  }

  private refreshDashboard(): void {
    const status = this.deps.getStatus.execute();
    const config = this.deps.repo.loadProjectConfig();
    const books = this.deps.repo.listBooks();

    this.headerBox.setContent(
      ` {bold}COMIC STUDIO{/bold}  |  Active: {yellow-fg}${status.bookSlug} / ${status.volumeSlug}{/yellow-fg} (${config.seriesTitle} — ${config.issueBadge})  |  Books: ${books.length}`,
    );

    const planBadge = status.hasMasterPlan
      ? "{green-fg}READY{/green-fg}"
      : "{yellow-fg}MISSING{/yellow-fg}";
    const flowBadge = status.hasFlowBundle
      ? "{green-fg}READY{/green-fg}"
      : "{yellow-fg}MISSING{/yellow-fg}";
    const htmlBadge = status.hasHtmlBook
      ? "{green-fg}READY{/green-fg}"
      : "{yellow-fg}MISSING{/yellow-fg}";

    const lines: string[] = [
      `{bold}Book:{/bold} ${config.seriesTitle} (${status.bookSlug})   {bold}Volume:{/bold} ${config.issueBadge} (${status.volumeSlug})`,
      `{bold}Prompts:{/bold} ${status.promptFiles.length} file(s)   {bold}Master Plan:{/bold} ${planBadge}   {bold}Flow Bundle:{/bold} ${flowBadge}`,
      `{bold}Characters:{/bold} ${status.generatedCharacters.length}/${status.totalCharacters}   {bold}Panels:{/bold} ${status.generatedPanels.length}/${status.totalPanels}   {bold}HTML:{/bold} ${htmlBadge}`,
      `{gray-fg}${"─".repeat(62)}{/gray-fg}`,
    ];

    const plan = this.deps.repo.loadMasterPlan();
    if (plan) {
      lines.push(`{cyan-fg}{bold}${plan.volumeTitle}{/bold}{/cyan-fg}`);
      for (const page of plan.pages) {
        const panelBadges = page.panels
          .map((p) =>
            this.deps.repo.panelExists(p.fileName)
              ? `{green-fg}${p.fileName}{/green-fg}`
              : `{red-fg}${p.fileName}{/red-fg}`,
          )
          .join("  ");
        lines.push(
          `  P${page.pageNumber} [{magenta-fg}${page.layoutType}{/magenta-fg}]: ${panelBadges}`,
        );
      }
    } else {
      lines.push("{yellow-fg}No master-plan.json yet. Run Action 1 to generate.{/yellow-fg}");
    }

    this.inspectorBox.setContent(lines.join("\n"));
    this.screen.render();
  }

  private async runTask(label: string, fn: () => Promise<void> | void): Promise<void> {
    this.busy = true;
    this.log(`{cyan-fg}▶ ${label}...{/cyan-fg}`);
    try {
      await fn();
      this.log(`{green-fg}✔ ${label} completed.{/green-fg}`);
    } catch (err: any) {
      this.log(`{red-fg}✖ Error: ${err?.message || err}{/red-fg}`);
    } finally {
      this.busy = false;
      this.refreshDashboard();
    }
  }

  private promptInput(title: string, defaultValue = ""): Promise<string | null> {
    return new Promise((resolve) => {
      const prompt = blessed.prompt({
        parent: this.screen,
        border: "line",
        height: "shrink",
        width: "60%",
        top: "center",
        left: "center",
        label: ` {bold}${title}{/bold} `,
        tags: true,
        keys: true,
        vi: true,
        style: {
          fg: "white",
          bg: "black",
          border: { fg: "cyan" },
        },
      });

      prompt.input(title, defaultValue, (_err, value) => {
        prompt.destroy();
        this.menuList.focus();
        this.screen.render();
        resolve(value !== undefined && value !== null ? value.trim() : null);
      });
    });
  }

  private pickFromList<T>(title: string, items: { label: string; value: T }[]): Promise<T | null> {
    return new Promise((resolve) => {
      const modal = blessed.list({
        parent: this.screen,
        label: ` {bold}${title}{/bold} `,
        top: "center",
        left: "center",
        width: "70%",
        height: Math.min(items.length + 4, 18),
        tags: true,
        keys: true,
        vi: true,
        mouse: true,
        border: { type: "line" },
        style: {
          fg: "white",
          bg: "black",
          border: { fg: "yellow" },
          selected: { bg: "cyan", fg: "black", bold: true },
        },
        items: items.map((i) => i.label),
      });

      modal.focus();
      this.screen.render();

      const cleanup = (result: T | null) => {
        modal.destroy();
        this.menuList.focus();
        this.screen.render();
        resolve(result);
      };

      modal.on("select", (_item, idx) => cleanup(items[idx]?.value ?? null));
      modal.key(["escape", "q"], () => cleanup(null));
    });
  }

  private async handleMenuAction(index: number): Promise<void> {
    switch (index) {
      case 0:
        await this.runTask("Generating / Updating Comic Plan", async () => {
          const res = await this.deps.generatePlan.execute(false);
          this.deps.exportFlow.execute(res.plan);
          const html = this.deps.buildBook.execute(res.plan);
          this.log(`Built HTML: ${html}`);
        });
        break;
      case 1:
        await this.runTask("Force Regenerating Comic Plan", async () => {
          const res = await this.deps.generatePlan.execute(true);
          this.deps.exportFlow.execute(res.plan);
          const html = this.deps.buildBook.execute(res.plan);
          this.log(`Built HTML: ${html}`);
        });
        break;
      case 2:
        await this.runTask("Exporting flow-bundle.json", () => {
          this.deps.exportFlow.execute();
        });
        break;
      case 3:
        await this.runTask("Generating Characters & Panels via Gemini + QA", async () => {
          const c = await this.deps.generatePanels.generateMissingCharacters();
          const p = await this.deps.generatePanels.generateMissingPanels();
          this.log(`Characters: ${c.generated} ok / ${c.failed} failed`);
          this.log(`Panels: ${p.generated} ok / ${p.failed} failed`);
          this.deps.buildBook.execute();
        });
        break;
      case 4:
        await this.runTask("Building Comic Book HTML", () => {
          const html = this.deps.buildBook.execute();
          this.log(`Output: ${html}`);
        });
        break;
      case 5:
        await this.handleExportPdf();
        break;
      case 6:
        await this.handleSwitchBookVolume();
        break;
      case 7:
        await this.handleCreateBook();
        break;
      case 8:
        await this.handleCreateVolume();
        break;
      case 9:
        await this.handleEditSettings();
        break;
      case 10: {
        const cfg = this.deps.repo.loadProjectConfig();
        const paths = this.deps.repo.getPaths();
        const target = `${paths.outputDir}\\${cfg.outputHtmlName}`;
        exec(`start "" "${target}"`);
        this.log(`{green-fg}Opened ${target} in browser.{/green-fg}`);
        break;
      }
      case 11:
        this.screen.destroy();
        process.exit(0);
    }
  }

  private async handleExportPdf(): Promise<void> {
    const trims = Object.values(STANDARD_PDF_TRIMS).map((t) => ({
      label: t.label,
      value: t as PdfTrimSize | "custom",
    }));
    trims.push({ label: "Custom Size (mm)", value: "custom" });

    const picked = await this.pickFromList("Select PDF Trim Size", trims);
    if (!picked) return;

    let trim: PdfTrimSize;
    if (picked === "custom") {
      const wStr = await this.promptInput("Width in mm (e.g. 170)", "170");
      const hStr = await this.promptInput("Height in mm (e.g. 240)", "240");
      if (!wStr || !hStr) return;
      trim = createCustomTrim(parseFloat(wStr), parseFloat(hStr));
    } else {
      trim = picked;
    }

    await this.runTask(`Exporting Headless PDF (${trim.label})`, async () => {
      const pdfPath = await this.deps.exportPdf.execute(trim);
      this.log(`Saved PDF: ${pdfPath}`);
    });
  }

  private async handleSwitchBookVolume(): Promise<void> {
    const books = this.deps.repo.listBooks();
    const active = this.deps.repo.getActiveSelection();
    const options: { label: string; value: { bookSlug: string; volumeSlug: string } }[] = [];

    for (const b of books) {
      for (const v of b.volumes) {
        const mark =
          b.book.slug === active.bookSlug && v.slug === active.volumeSlug
            ? " {green-fg}(active){/green-fg}"
            : "";
        options.push({
          label: `[${b.book.slug}] ${b.book.seriesTitle} -> ${v.slug} (${v.issueBadge})${mark}`,
          value: { bookSlug: b.book.slug, volumeSlug: v.slug },
        });
      }
    }

    const picked = await this.pickFromList("Switch Book / Volume", options);
    if (!picked) return;
    this.deps.repo.selectBookVolume(picked.bookSlug, picked.volumeSlug);
    this.refreshDashboard();
    this.log(`{green-fg}Switched to ${picked.bookSlug} / ${picked.volumeSlug}{/green-fg}`);
  }

  private async handleCreateBook(): Promise<void> {
    const slug = await this.promptInput("New Book Slug (e.g. rostam-epic)");
    if (!slug) return;
    const seriesTitle = await this.promptInput("Series Title (Persian)");
    if (!seriesTitle) return;
    const publisher = await this.promptInput("Publisher Badge", "Mythos Press");

    await this.runTask(`Creating Book ${slug}`, () => {
      this.deps.repo.createBook({
        slug,
        seriesTitle,
        publisherBadge: publisher || undefined,
      });
    });
  }

  private async handleCreateVolume(): Promise<void> {
    const { bookSlug } = this.deps.repo.getActiveSelection();
    const slug = await this.promptInput(`New Volume Slug in ${bookSlug} (e.g. vol-2)`);
    if (!slug) return;
    const issueBadge = await this.promptInput("Issue Badge (e.g. Vol. 2)");
    if (!issueBadge) return;
    const volumeTitle = await this.promptInput("Volume Subtitle");

    await this.runTask(`Adding Volume ${slug} to ${bookSlug}`, () => {
      this.deps.repo.createVolume(bookSlug, {
        slug,
        issueBadge,
        volumeTitle: volumeTitle || undefined,
      });
    });
  }

  private async handleEditSettings(): Promise<void> {
    const cfg = this.deps.repo.loadProjectConfig();
    const seriesTitle = await this.promptInput("Series Title", cfg.seriesTitle);
    if (seriesTitle === null) return;
    const issueBadge = await this.promptInput("Issue Badge", cfg.issueBadge);
    if (issueBadge === null) return;
    const masterStyle = await this.promptInput("Master Art Style", cfg.masterStyle);
    if (masterStyle === null) return;

    await this.runTask("Saving Book Settings", () => {
      this.deps.repo.saveProjectConfig({
        ...cfg,
        seriesTitle: seriesTitle || cfg.seriesTitle,
        issueBadge: issueBadge || cfg.issueBadge,
        masterStyle: masterStyle || cfg.masterStyle,
      });
    });
  }
}
