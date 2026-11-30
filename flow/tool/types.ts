export type AspectRatioType = '1:1' | '9:16' | '16:9' | '3:4' | '4:3';
export type LayoutType = 'splash_cover' | 'bleed_merge' | 'cinematic_inset' | 'diagonal_action' | 'asymmetric_story';
export interface Character {
  id: string;
  name: string;
  description: string;
  referencePrompt: string;
  lockedMediaId?: string;
  lockedBase64?: string;
  lockedMimeType?: string;
  qaPassed?: boolean;
  qaReason?: string;
  status?: 'idle' | 'generating' | 'qa_verifying' | 'passed' | 'failed';
}
export interface PanelHistoryItem {
  base64: string;
  mimeType: string;
  mediaId: string;
  qaPassed: boolean;
  qaReason?: string;
  timestamp: number;
}
export interface Panel {
  id: string;
  pageNumber: number;
  panelIndex: number;
  fileName: string;
  layoutType: LayoutType;
  aspectRatio: AspectRatioType;
  charactersToUse: string[]; // character IDs or names
  continuityNote: string;
  prompt: string;
  chainPreviousPanel: boolean;
  
  status: 'idle' | 'generating' | 'qa_verifying' | 'passed' | 'failed';
  qaReason?: string;
  retryCount: number;
  lockedHistoryIndex?: number;
  history: PanelHistoryItem[];
}
export interface QARules {
  forbidText: boolean;
  forbidBorders: boolean;
  strictCharacterMatch: boolean;
  maxAutoRetries: number;
}
export interface ArtDirection {
  masterStyle: string;
  negativePrompt: string;
}
export interface GlobalStyleReference {
  mediaId?: string;
  base64?: string;
  mimeType?: string;
  sourceName?: string;
}
export interface FlowBundle {
  projectTitle: string;
  artDirection: ArtDirection;
  qaRules: QARules;
  characters: Character[];
  panels: Panel[];
  globalStyle?: GlobalStyleReference;
}