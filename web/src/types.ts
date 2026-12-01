export interface BookSummary {
  book: {
    slug: string;
    seriesTitle: string;
    publisherBadge: string;
    masterStyle: string;
  };
  volumes: {
    slug: string;
    issueBadge: string;
    volumeTitle: string;
    targetPages?: number;
    outputHtmlName: string;
  }[];
}

export interface PdfTrimSize {
  key: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export interface PromptFile {
  fileName: string;
  order: number;
  content: string;
}

export interface GlossaryEntry {
  term: string;
  category: string;
  explanation: string;
}

export interface SeriesVolumeRow {
  slug: string;
  issueBadge: string;
  volumeTitle: string;
  totalPages: number;
  expectedPanels: number;
  generatedPanels: number;
  completionPct: number;
  hasMasterPlan: boolean;
  hasFlowBundle: boolean;
  hasHtml: boolean;
}

export interface PanelVersionEntry {
  versionFile: string;
  url: string;
  sizeBytes: number;
  mtime: string;
}

export interface BookForeword {
  title: string;
  subtitle?: string;
  paragraphs: string[];
  quote?: string;
  authorName: string;
}

export interface ProjectConfig {
  seriesTitle: string;
  issueBadge: string;
  publisherBadge: string;
  priceTag: string;
  author?: string;
  foreword?: BookForeword;
  colophon?: {
    isbn?: string;
    fipa?: string;
    edition?: string;
    illustrator?: string;
    printRun?: string;
    copyrightNotice?: string;
  };
  targetPages: number;
  masterStyle: string;
  negativePrompt: string;
  qaRules: {
    forbidText: boolean;
    forbidBorders: boolean;
    strictCharacterMatch: boolean;
    maxAutoRetries: number;
  };
  outputHtmlName: string;
}

export interface StatusResponse {
  status: {
    bookSlug: string;
    volumeSlug: string;
    promptFiles: PromptFile[];
    hasMasterPlan: boolean;
    hasFlowBundle: boolean;
    hasHtmlBook: boolean;
    totalPages: number;
    totalPanels: number;
    totalCharacters: number;
    generatedPanels: string[];
    missingPanels: string[];
    generatedCharacters: string[];
    missingCharacters: string[];
  };
  config: ProjectConfig;
  plan: {
    volumeTitle: string;
    storyGapsFixed: string[];
    glossary?: GlossaryEntry[];
    pages: {
      sourceFile?: string;
      pageNumber: number;
      layoutType: string;
      shahnamehPoem: { hemistich1: string; hemistich2: string };
      panels: {
        panelIndex: number;
        fileName: string;
        aspectRatio: string;
        charactersToTag: string[];
        continuityNote: string;
        imagePrompt?: string;
        narrationBox?: string;
        sfx?: string;
        speechBubbles: {
          speaker: string;
          text: string;
          type: string;
          position: string;
          tailDirection: string;
        }[];
      }[];
    }[];
  } | null;
  characterAssets: {
    id?: string;
    name: string;
    visualDescription: string;
    flowIngredientPrompt: string;
    fileName: string;
    exists: boolean;
    portraitFileName: string;
    portraitExists: boolean;
  }[];
  pdfFiles: string[];
  trims: PdfTrimSize[];
}
