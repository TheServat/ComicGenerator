import * as fs from "fs";
import * as path from "path";
import {
  BookMetadata,
  BookSummary,
  CharacterProfile,
  FlowBundle,
  MasterPlan,
  ProjectConfig,
  RawPromptFile,
  VolumeMetadata,
} from "../../domain/comic/types";
import { IComicRepository } from "../../domain/ports/IComicRepository";
import { DEFAULT_PROJECT_CONFIG } from "../config/ProjectConfigLoader";

interface StudioState {
  activeBookSlug: string;
  activeVolumeSlug: string;
}

function slugify(input: string): string {
  return (
    input
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || `item-${Date.now()}`
  );
}

export class FileSystemComicRepository implements IComicRepository {
  private readonly rootDir: string;
  private readonly booksDir: string;
  private readonly statePath: string;
  private activeBookSlug = "shahnameh";
  private activeVolumeSlug = "vol-1";

  constructor(rootDir = process.cwd()) {
    this.rootDir = rootDir;
    this.booksDir = path.join(rootDir, "books");
    this.statePath = path.join(rootDir, "studio.state.json");
  }

  ensureInitialized(): void {
    fs.mkdirSync(this.booksDir, { recursive: true });

    // Migrate legacy single-book root prompts/ and output/ if present
    const legacyPrompts = path.join(this.rootDir, "prompts");
    const legacyOutput = path.join(this.rootDir, "output");
    const defaultBookDir = path.join(this.booksDir, "shahnameh");
    const defaultVolDir = path.join(defaultBookDir, "volumes", "vol-1");

    if (!fs.existsSync(defaultBookDir) && fs.existsSync(legacyPrompts)) {
      fs.mkdirSync(path.join(defaultBookDir, "characters"), { recursive: true });
      fs.mkdirSync(defaultVolDir, { recursive: true });

      const bookMeta: BookMetadata = {
        slug: "shahnameh",
        seriesTitle: DEFAULT_PROJECT_CONFIG.seriesTitle,
        publisherBadge: DEFAULT_PROJECT_CONFIG.publisherBadge,
        priceTag: DEFAULT_PROJECT_CONFIG.priceTag,
        masterStyle: DEFAULT_PROJECT_CONFIG.masterStyle,
        negativePrompt: DEFAULT_PROJECT_CONFIG.negativePrompt,
        qaRules: DEFAULT_PROJECT_CONFIG.qaRules,
      };
      fs.writeFileSync(
        path.join(defaultBookDir, "book.json"),
        JSON.stringify(bookMeta, null, 2),
        "utf-8",
      );

      const volMeta: VolumeMetadata = {
        slug: "vol-1",
        issueBadge: DEFAULT_PROJECT_CONFIG.issueBadge,
        volumeTitle: "جلد اول",
        outputHtmlName: "volume-1.html",
      };
      fs.writeFileSync(
        path.join(defaultVolDir, "volume.json"),
        JSON.stringify(volMeta, null, 2),
        "utf-8",
      );

      fs.cpSync(legacyPrompts, path.join(defaultVolDir, "prompts"), { recursive: true });
      if (fs.existsSync(legacyOutput)) {
        fs.cpSync(legacyOutput, path.join(defaultVolDir, "output"), { recursive: true });
      }
      fs.rmSync(legacyPrompts, { recursive: true, force: true });
      if (fs.existsSync(legacyOutput)) {
        fs.rmSync(legacyOutput, { recursive: true, force: true });
      }
    }

    if (fs.existsSync(this.statePath)) {
      try {
        const st = JSON.parse(fs.readFileSync(this.statePath, "utf-8")) as StudioState;
        if (st.activeBookSlug && st.activeVolumeSlug) {
          this.activeBookSlug = st.activeBookSlug;
          this.activeVolumeSlug = st.activeVolumeSlug;
        }
      } catch {
        // Keep defaults
      }
    }

    const books = this.listBooks();
    if (books.length > 0) {
      const matchBook = books.find((b) => b.book.slug === this.activeBookSlug) || books[0];
      this.activeBookSlug = matchBook.book.slug;
      const matchVol =
        matchBook.volumes.find((v) => v.slug === this.activeVolumeSlug) || matchBook.volumes[0];
      if (matchVol) {
        this.activeVolumeSlug = matchVol.slug;
      }
      this.saveState();
    }
  }

  private saveState(): void {
    const st: StudioState = {
      activeBookSlug: this.activeBookSlug,
      activeVolumeSlug: this.activeVolumeSlug,
    };
    fs.writeFileSync(this.statePath, JSON.stringify(st, null, 2), "utf-8");
  }

  getActiveSelection(): { bookSlug: string; volumeSlug: string } {
    return {
      bookSlug: this.activeBookSlug,
      volumeSlug: this.activeVolumeSlug,
    };
  }

  selectBookVolume(bookSlug: string, volumeSlug: string): void {
    const books = this.listBooks();
    const book = books.find((b) => b.book.slug === bookSlug);
    if (!book) throw new Error(`Book not found: ${bookSlug}`);
    const vol = book.volumes.find((v) => v.slug === volumeSlug);
    if (!vol) throw new Error(`Volume "${volumeSlug}" not found in book "${bookSlug}".`);
    this.activeBookSlug = bookSlug;
    this.activeVolumeSlug = volumeSlug;
    this.saveState();
  }

  listBooks(): BookSummary[] {
    if (!fs.existsSync(this.booksDir)) return [];
    const bookDirs = fs
      .readdirSync(this.booksDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);

    const summaries: BookSummary[] = [];
    for (const slug of bookDirs) {
      const bookDir = path.join(this.booksDir, slug);
      const bookJsonPath = path.join(bookDir, "book.json");
      let bookMeta: BookMetadata = {
        slug,
        seriesTitle: slug,
        publisherBadge: DEFAULT_PROJECT_CONFIG.publisherBadge,
        priceTag: DEFAULT_PROJECT_CONFIG.priceTag,
        masterStyle: DEFAULT_PROJECT_CONFIG.masterStyle,
        negativePrompt: DEFAULT_PROJECT_CONFIG.negativePrompt,
        qaRules: DEFAULT_PROJECT_CONFIG.qaRules,
      };
      if (fs.existsSync(bookJsonPath)) {
        try {
          bookMeta = { ...bookMeta, ...JSON.parse(fs.readFileSync(bookJsonPath, "utf-8")) };
        } catch {
          // ignore
        }
      }

      const volumesRoot = path.join(bookDir, "volumes");
      const volumes: VolumeMetadata[] = [];
      if (fs.existsSync(volumesRoot)) {
        const volDirs = fs
          .readdirSync(volumesRoot, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => d.name)
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        for (const vSlug of volDirs) {
          const vJsonPath = path.join(volumesRoot, vSlug, "volume.json");
          let vMeta: VolumeMetadata = {
            slug: vSlug,
            issueBadge: vSlug,
            volumeTitle: vSlug,
            outputHtmlName: `${vSlug}.html`,
          };
          if (fs.existsSync(vJsonPath)) {
            try {
              vMeta = { ...vMeta, ...JSON.parse(fs.readFileSync(vJsonPath, "utf-8")) };
            } catch {
              // ignore
            }
          }
          volumes.push(vMeta);
        }
      }
      summaries.push({ book: bookMeta, volumes });
    }
    return summaries;
  }

  createBook(input: {
    slug: string;
    seriesTitle: string;
    publisherBadge?: string;
    masterStyle?: string;
  }): BookMetadata {
    const slug = slugify(input.slug);
    const bookDir = path.join(this.booksDir, slug);
    if (fs.existsSync(bookDir)) {
      throw new Error(`Book "${slug}" already exists.`);
    }
    fs.mkdirSync(path.join(bookDir, "characters"), { recursive: true });
    fs.mkdirSync(path.join(bookDir, "volumes"), { recursive: true });

    const bookMeta: BookMetadata = {
      slug,
      seriesTitle: input.seriesTitle,
      publisherBadge: input.publisherBadge || DEFAULT_PROJECT_CONFIG.publisherBadge,
      priceTag: DEFAULT_PROJECT_CONFIG.priceTag,
      masterStyle: input.masterStyle || DEFAULT_PROJECT_CONFIG.masterStyle,
      negativePrompt: DEFAULT_PROJECT_CONFIG.negativePrompt,
      qaRules: DEFAULT_PROJECT_CONFIG.qaRules,
    };
    fs.writeFileSync(path.join(bookDir, "book.json"), JSON.stringify(bookMeta, null, 2), "utf-8");

    this.createVolume(slug, {
      slug: "vol-1",
      issueBadge: "جلد اول",
      volumeTitle: "آغاز داستان",
    });
    this.selectBookVolume(slug, "vol-1");
    return bookMeta;
  }

  createVolume(
    bookSlug: string,
    input: { slug: string; issueBadge: string; volumeTitle?: string },
  ): VolumeMetadata {
    const slug = slugify(input.slug);
    const volDir = path.join(this.booksDir, bookSlug, "volumes", slug);
    if (fs.existsSync(volDir)) {
      throw new Error(`Volume "${slug}" already exists in book "${bookSlug}".`);
    }
    const promptsDir = path.join(volDir, "prompts");
    const panelsDir = path.join(volDir, "output", "panels");
    fs.mkdirSync(promptsDir, { recursive: true });
    fs.mkdirSync(panelsDir, { recursive: true });

    const volMeta: VolumeMetadata = {
      slug,
      issueBadge: input.issueBadge,
      volumeTitle: input.volumeTitle || input.issueBadge,
      outputHtmlName: `${slug}.html`,
    };
    fs.writeFileSync(path.join(volDir, "volume.json"), JSON.stringify(volMeta, null, 2), "utf-8");

    // Create a starter cover prompt file
    fs.writeFileSync(
      path.join(promptsDir, "01-cover.md"),
      `# Page 1: ${volMeta.issueBadge} Cover\n- Setting: Epic cinematic scene establishing the mood of ${volMeta.volumeTitle}.\n- Characters: Main hero in the foreground.\n- Mood: Dramatic comic book cover lighting.\n`,
      "utf-8",
    );

    this.activeBookSlug = bookSlug;
    this.activeVolumeSlug = slug;
    this.saveState();
    return volMeta;
  }

  getPaths() {
    const bookDir = path.join(this.booksDir, this.activeBookSlug);
    const volDir = path.join(bookDir, "volumes", this.activeVolumeSlug);
    const outputDir = path.join(volDir, "output");
    return {
      rootDir: this.rootDir,
      promptsDir: path.join(volDir, "prompts"),
      outputDir,
      panelsDir: path.join(outputDir, "panels"),
      charactersDir: path.join(bookDir, "characters"),
      configPath: path.join(bookDir, "book.json"),
    };
  }

  private volumeJsonPath(): string {
    return path.join(
      this.booksDir,
      this.activeBookSlug,
      "volumes",
      this.activeVolumeSlug,
      "volume.json",
    );
  }

  private ensureVolumeDirs(): void {
    const p = this.getPaths();
    fs.mkdirSync(p.panelsDir, { recursive: true });
    fs.mkdirSync(p.charactersDir, { recursive: true });
  }

  loadProjectConfig(): ProjectConfig {
    const { configPath } = this.getPaths();
    const volPath = this.volumeJsonPath();

    let book: Partial<BookMetadata> = {};
    let vol: Partial<VolumeMetadata> = {};

    if (fs.existsSync(configPath)) {
      try {
        book = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      } catch {
        // ignore
      }
    }
    if (fs.existsSync(volPath)) {
      try {
        vol = JSON.parse(fs.readFileSync(volPath, "utf-8"));
      } catch {
        // ignore
      }
    }

    return {
      ...DEFAULT_PROJECT_CONFIG,
      seriesTitle: book.seriesTitle || DEFAULT_PROJECT_CONFIG.seriesTitle,
      publisherBadge: book.publisherBadge || DEFAULT_PROJECT_CONFIG.publisherBadge,
      priceTag: book.priceTag || DEFAULT_PROJECT_CONFIG.priceTag,
      author: book.author,
      foreword: book.foreword,
      colophon:
        book.colophon || vol.colophon
          ? { ...(book.colophon || {}), ...(vol.colophon || {}) }
          : undefined,
      masterStyle: book.masterStyle || DEFAULT_PROJECT_CONFIG.masterStyle,
      negativePrompt: book.negativePrompt || DEFAULT_PROJECT_CONFIG.negativePrompt,
      qaRules: {
        ...DEFAULT_PROJECT_CONFIG.qaRules,
        ...(book.qaRules || {}),
      },
      issueBadge: vol.issueBadge || DEFAULT_PROJECT_CONFIG.issueBadge,
      targetPages: vol.targetPages || DEFAULT_PROJECT_CONFIG.targetPages,
      outputHtmlName: vol.outputHtmlName || `${this.activeVolumeSlug}.html`,
    };
  }

  saveProjectConfig(config: ProjectConfig): void {
    const { configPath } = this.getPaths();
    const volPath = this.volumeJsonPath();
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.mkdirSync(path.dirname(volPath), { recursive: true });

    let existingBook: Partial<BookMetadata> = {};
    if (fs.existsSync(configPath)) {
      try {
        existingBook = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      } catch {
        // ignore
      }
    }

    let existingVol: Partial<VolumeMetadata> = {};
    if (fs.existsSync(volPath)) {
      try {
        existingVol = JSON.parse(fs.readFileSync(volPath, "utf-8"));
      } catch {
        // ignore
      }
    }

    const bookColophon =
      config.colophon || existingBook.colophon
        ? {
            ...(existingBook.colophon || {}),
            ...(config.colophon?.edition !== undefined ? { edition: config.colophon.edition } : {}),
            ...(config.colophon?.illustrator !== undefined
              ? { illustrator: config.colophon.illustrator }
              : {}),
            ...(config.colophon?.printRun !== undefined
              ? { printRun: config.colophon.printRun }
              : {}),
            ...(config.colophon?.copyrightNotice !== undefined
              ? { copyrightNotice: config.colophon.copyrightNotice }
              : {}),
          }
        : undefined;

    const bookMeta: BookMetadata = {
      ...existingBook,
      slug: this.activeBookSlug,
      seriesTitle: config.seriesTitle,
      publisherBadge: config.publisherBadge,
      priceTag: config.priceTag,
      ...(config.author ? { author: config.author } : {}),
      ...(config.foreword ? { foreword: config.foreword } : {}),
      ...(bookColophon && Object.keys(bookColophon).length > 0 ? { colophon: bookColophon } : {}),
      masterStyle: config.masterStyle,
      negativePrompt: config.negativePrompt,
      qaRules: config.qaRules,
    };
    fs.writeFileSync(configPath, JSON.stringify(bookMeta, null, 2), "utf-8");

    const volColophon =
      config.colophon?.isbn !== undefined ||
      config.colophon?.fipa !== undefined ||
      existingVol.colophon
        ? {
            ...(existingVol.colophon || {}),
            ...(config.colophon?.isbn !== undefined ? { isbn: config.colophon.isbn } : {}),
            ...(config.colophon?.fipa !== undefined ? { fipa: config.colophon.fipa } : {}),
          }
        : undefined;

    const volMeta: VolumeMetadata = {
      ...existingVol,
      slug: this.activeVolumeSlug,
      issueBadge: config.issueBadge,
      volumeTitle: existingVol.volumeTitle || config.issueBadge,
      targetPages: config.targetPages,
      outputHtmlName: config.outputHtmlName,
      ...(volColophon && Object.keys(volColophon).length > 0 ? { colophon: volColophon } : {}),
    };
    fs.writeFileSync(volPath, JSON.stringify(volMeta, null, 2), "utf-8");
  }

  loadPromptFiles(): RawPromptFile[] {
    const { promptsDir } = this.getPaths();
    if (!fs.existsSync(promptsDir)) {
      throw new Error(`Prompts directory not found: ${promptsDir}`);
    }
    const files = fs
      .readdirSync(promptsDir)
      .filter((file) => file.endsWith(".md"))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    if (files.length === 0) {
      throw new Error(`No .md files found in ${promptsDir}`);
    }

    return files.map((fileName, index) => ({
      fileName,
      order: index + 1,
      content: fs.readFileSync(path.join(promptsDir, fileName), "utf-8").trim(),
    }));
  }

  hasMasterPlan(): boolean {
    return fs.existsSync(path.join(this.getPaths().outputDir, "master-plan.json"));
  }

  loadMasterPlan(): MasterPlan | null {
    const p = path.join(this.getPaths().outputDir, "master-plan.json");
    if (!fs.existsSync(p)) return null;
    try {
      return JSON.parse(fs.readFileSync(p, "utf-8")) as MasterPlan;
    } catch {
      return null;
    }
  }

  saveMasterPlan(plan: MasterPlan): void {
    this.ensureVolumeDirs();
    fs.writeFileSync(
      path.join(this.getPaths().outputDir, "master-plan.json"),
      JSON.stringify(plan, null, 2),
      "utf-8",
    );
  }

  loadBookCharacterBible(): CharacterProfile[] {
    const biblePath = path.join(this.booksDir, this.activeBookSlug, "character-bible.json");
    if (!fs.existsSync(biblePath)) return [];
    try {
      return JSON.parse(fs.readFileSync(biblePath, "utf-8")) as CharacterProfile[];
    } catch {
      return [];
    }
  }

  saveBookCharacterBible(characters: CharacterProfile[]): void {
    const bookDir = path.join(this.booksDir, this.activeBookSlug);
    fs.mkdirSync(bookDir, { recursive: true });
    fs.writeFileSync(
      path.join(bookDir, "character-bible.json"),
      JSON.stringify(characters, null, 2),
      "utf-8",
    );
  }

  hasFlowBundle(): boolean {
    return fs.existsSync(path.join(this.getPaths().outputDir, "flow-bundle.json"));
  }

  saveFlowBundle(bundle: FlowBundle): void {
    this.ensureVolumeDirs();
    fs.writeFileSync(
      path.join(this.getPaths().outputDir, "flow-bundle.json"),
      JSON.stringify(bundle, null, 2),
      "utf-8",
    );
  }

  hasHtmlBook(outputHtmlName: string): boolean {
    return fs.existsSync(path.join(this.getPaths().outputDir, outputHtmlName));
  }

  saveHtmlBook(outputHtmlName: string, html: string): string {
    this.ensureVolumeDirs();
    const target = path.join(this.getPaths().outputDir, outputHtmlName);
    fs.writeFileSync(target, html, "utf-8");
    return target;
  }

  panelExists(fileName: string): boolean {
    return fs.existsSync(path.join(this.getPaths().panelsDir, fileName));
  }

  loadPanelImage(fileName: string): { base64: string; mimeType: string } | null {
    const filePath = path.join(this.getPaths().panelsDir, fileName);
    if (!fs.existsSync(filePath)) return null;
    return { base64: fs.readFileSync(filePath).toString("base64"), mimeType: "image/png" };
  }

  savePanelImage(fileName: string, base64: string): string {
    this.ensureVolumeDirs();
    const filePath = path.join(this.getPaths().panelsDir, fileName);
    fs.writeFileSync(filePath, Buffer.from(base64, "base64"));
    return filePath;
  }

  characterImageExists(fileName: string): boolean {
    return fs.existsSync(path.join(this.getPaths().charactersDir, fileName));
  }

  loadCharacterImage(fileName: string): { base64: string; mimeType: string } | null {
    const filePath = path.join(this.getPaths().charactersDir, fileName);
    if (!fs.existsSync(filePath)) return null;
    return { base64: fs.readFileSync(filePath).toString("base64"), mimeType: "image/png" };
  }

  saveCharacterImage(fileName: string, base64: string): string {
    this.ensureVolumeDirs();
    const filePath = path.join(this.getPaths().charactersDir, fileName);
    fs.writeFileSync(filePath, Buffer.from(base64, "base64"));
    return filePath;
  }

  listGeneratedPanels(): string[] {
    const { panelsDir } = this.getPaths();
    if (!fs.existsSync(panelsDir)) return [];
    return fs.readdirSync(panelsDir).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f));
  }

  listGeneratedCharacters(): string[] {
    const { charactersDir } = this.getPaths();
    if (!fs.existsSync(charactersDir)) return [];
    return fs.readdirSync(charactersDir).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f));
  }
}
