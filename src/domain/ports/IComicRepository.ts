import {
  BookMetadata,
  BookSummary,
  CharacterProfile,
  FlowBundle,
  MasterPlan,
  ProjectConfig,
  RawPromptFile,
  VolumeMetadata,
} from "../comic/types";

export interface IComicRepository {
  ensureInitialized(): void;
  listBooks(): BookSummary[];
  getActiveSelection(): { bookSlug: string; volumeSlug: string };
  selectBookVolume(bookSlug: string, volumeSlug: string): void;
  createBook(input: {
    slug: string;
    seriesTitle: string;
    publisherBadge?: string;
    masterStyle?: string;
  }): BookMetadata;
  createVolume(
    bookSlug: string,
    input: {
      slug: string;
      issueBadge: string;
      volumeTitle?: string;
    },
  ): VolumeMetadata;
  loadProjectConfig(): ProjectConfig;
  saveProjectConfig(config: ProjectConfig): void;
  loadPromptFiles(): RawPromptFile[];
  hasMasterPlan(): boolean;
  loadMasterPlan(): MasterPlan | null;
  saveMasterPlan(plan: MasterPlan): void;
  loadBookCharacterBible(): CharacterProfile[];
  saveBookCharacterBible(characters: CharacterProfile[]): void;
  hasFlowBundle(): boolean;
  saveFlowBundle(bundle: FlowBundle): void;
  hasHtmlBook(outputHtmlName: string): boolean;
  saveHtmlBook(outputHtmlName: string, html: string): string;
  panelExists(fileName: string): boolean;
  loadPanelImage(fileName: string): { base64: string; mimeType: string } | null;
  savePanelImage(fileName: string, base64: string): string;
  characterImageExists(fileName: string): boolean;
  loadCharacterImage(fileName: string): { base64: string; mimeType: string } | null;
  saveCharacterImage(fileName: string, base64: string): string;
  listGeneratedPanels(): string[];
  listGeneratedCharacters(): string[];
  getPaths(): {
    rootDir: string;
    promptsDir: string;
    outputDir: string;
    panelsDir: string;
    charactersDir: string;
    configPath: string;
  };
}
