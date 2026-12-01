export type AspectRatio = "3:4" | "16:9" | "4:3" | "1:1" | "9:16";

export type LayoutType =
  | "splash_cover"
  | "bleed_merge"
  | "cinematic_inset"
  | "diagonal_action"
  | "asymmetric_story"
  | "grid_quad"
  | "manga_five";

export type BubbleType =
  | "speech"
  | "shout"
  | "thought"
  | "whisper"
  | "royal"
  | "magic"
  | "villain"
  | "fear"
  | "telepathy"
  | "narration";

export type BubblePosition = "top-right" | "top-left" | "bottom-right" | "bottom-left";

export type TailDirection = "left" | "right";

export interface QARules {
  forbidText: boolean;
  forbidBorders: boolean;
  strictCharacterMatch: boolean;
  maxAutoRetries: number;
}

export interface BookForeword {
  title: string;
  subtitle?: string;
  paragraphs: string[];
  quote?: string;
  authorName: string;
}

export interface BookColophon {
  isbn?: string;
  fipa?: string;
  edition?: string;
  illustrator?: string;
  printRun?: string;
  copyrightNotice?: string;
}

export interface ProjectConfig {
  seriesTitle: string;
  issueBadge: string;
  publisherBadge: string;
  priceTag: string;
  author?: string;
  foreword?: BookForeword;
  colophon?: BookColophon;
  targetPages: number;
  masterStyle: string;
  negativePrompt: string;
  qaRules: QARules;
  outputHtmlName: string;
}

export interface RawPromptFile {
  fileName: string;
  order: number;
  content: string;
}

export interface CharacterProfile {
  id?: string;
  name: string;
  visualDescription: string;
  flowIngredientPrompt: string;
}

export interface SpeechBubble {
  speaker: string;
  text: string;
  type: BubbleType;
  position: BubblePosition;
  tailDirection: TailDirection;
}

export interface ComicPanel {
  panelIndex: number;
  fileName: string;
  aspectRatio: AspectRatio;
  charactersToTag: string[];
  continuityNote: string;
  imagePrompt: string;
  chainPreviousPanel?: boolean;
  narrationBox?: string;
  speechBubbles: SpeechBubble[];
  sfx?: string;
}

export interface PoemCouplet {
  hemistich1: string;
  hemistich2: string;
}

export interface ComicPage {
  sourceFile: string;
  pageNumber: number;
  layoutType: LayoutType;
  shahnamehPoem: PoemCouplet;
  panels: ComicPanel[];
}

export interface GlossaryEntry {
  term: string;
  category: string;
  explanation: string;
}

export interface MasterPlan {
  volumeTitle: string;
  storyGapsFixed: string[];
  characterBible: CharacterProfile[];
  glossary?: GlossaryEntry[];
  pages: ComicPage[];
}

export interface FlowBundleCharacter {
  id: string;
  name: string;
  description: string;
  referencePrompt: string;
  portraitPrompt: string;
  fullBodyPrompt: string;
}

export interface FlowBundleLocation {
  id: string;
  name: string;
  visualAnchor: string;
  referencePrompt: string;
}

export interface FlowBundleTrailerClip {
  id: string;
  partNumber: number;
  durationSeconds: number;
  aspectRatio: AspectRatio;
  title: string;
  flowTransitionMode?: "initial" | "extend" | "jump_to" | "frames_to_video";
  startFramePanelId?: string;
  endFramePanelId?: string;
  continuesFrom?: string;
  locationId?: string;
  charactersToUse: string[];
  narrationVoiceover: string;
  ambientSfxCue?: string;
  musicCue?: string;
  endFrameCue: string;
  endTitleCard?: string;
  videoPrompt: string;
}

export interface FlowBundleTrailerAudio {
  strategy: string;
  masterMusicPrompt: string;
  masterVoiceoverScript: string;
  ffmpegAssemblyTemplate: string;
}

export interface FlowBundleTrailer {
  title: string;
  totalDurationSeconds: number;
  aspectRatio: AspectRatio;
  visualContinuityLock?: string;
  flowSceneBuilderGuide?: string;
  audioProduction?: FlowBundleTrailerAudio;
  masterVideoPrompt?: string;
  clips: FlowBundleTrailerClip[];
}

export interface FlowBundleCreditAccount {
  userCredits: number;
  imageCost: number;
  videoCost: number;
}

export interface FlowBundleGlobalStyle {
  sourceName: string;
}

export interface FlowBundlePanel {
  id: string;
  pageNumber: number;
  layoutType: LayoutType;
  panelIndex: number;
  fileName: string;
  aspectRatio: AspectRatio;
  cameraAngle: string;
  locationId?: string;
  charactersToUse: string[];
  continuityNote: string;
  prompt: string;
  chainPreviousPanel: boolean;
  isStarred?: boolean;
  isVariantPicker?: boolean;
  variantCount?: number;
}

export interface FlowBundle {
  projectTitle: string;
  creditAccount?: FlowBundleCreditAccount;
  globalStyle?: FlowBundleGlobalStyle;
  artDirection: {
    masterStyle: string;
    negativePrompt: string;
  };
  qaRules: QARules;
  characters: FlowBundleCharacter[];
  locations: FlowBundleLocation[];
  panels: FlowBundlePanel[];
  trailer: FlowBundleTrailer;
}

export interface ProjectStatus {
  bookSlug: string;
  volumeSlug: string;
  promptFiles: RawPromptFile[];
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
}

export interface BookMetadata {
  slug: string;
  seriesTitle: string;
  publisherBadge: string;
  priceTag: string;
  author?: string;
  foreword?: BookForeword;
  colophon?: BookColophon;
  masterStyle: string;
  negativePrompt: string;
  qaRules: QARules;
}

export interface VolumeChronologyRule {
  beforePage: number;
  pattern: string;
  reason: string;
  excludePattern?: string;
}

export interface VolumeMetadata {
  slug: string;
  issueBadge: string;
  volumeTitle: string;
  targetPages?: number;
  outputHtmlName: string;
  colophon?: BookColophon;
  chronologyRules?: VolumeChronologyRule[];
}

export interface BookSummary {
  book: BookMetadata;
  volumes: VolumeMetadata[];
}
