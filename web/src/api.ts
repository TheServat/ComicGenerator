import type {
  BookSummary,
  GlossaryEntry,
  PanelVersionEntry,
  ProjectConfig,
  SeriesVolumeRow,
  StatusResponse,
} from "./types";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getBooks: () =>
    request<{ books: BookSummary[]; active: { bookSlug: string; volumeSlug: string } }>(
      "/api/books",
    ),
  selectBookVolume: (bookSlug: string, volumeSlug: string) =>
    request("/api/books/select", {
      method: "POST",
      body: JSON.stringify({ bookSlug, volumeSlug }),
    }),
  createBook: (payload: { slug: string; seriesTitle: string; publisherBadge?: string }) =>
    request("/api/books", { method: "POST", body: JSON.stringify(payload) }),
  createVolume: (payload: {
    bookSlug: string;
    slug: string;
    issueBadge: string;
    volumeTitle?: string;
  }) => request("/api/volumes", { method: "POST", body: JSON.stringify(payload) }),
  getStatus: () => request<StatusResponse>("/api/status"),
  saveConfig: (config: Partial<ProjectConfig>) =>
    request("/api/config", { method: "POST", body: JSON.stringify(config) }),
  savePrompt: (fileName: string, content: string) =>
    request(`/api/prompts/${encodeURIComponent(fileName)}`, {
      method: "PUT",
      body: JSON.stringify({ content }),
    }),
  generatePlan: (force = false) =>
    request("/api/plan", { method: "POST", body: JSON.stringify({ force }) }),
  exportFlow: () => request("/api/export-flow", { method: "POST" }),
  buildBook: () => request("/api/build", { method: "POST" }),
  generateImages: () => request("/api/generate-images", { method: "POST" }),
  exportPdf: (payload: { key: string; widthMm?: number; heightMm?: number; bleedMarks?: boolean }) =>
    request<{ ok: boolean; pdfFile: string }>("/api/pdf", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getEditorState: () => request<{ editorState: any }>("/api/editor/state"),
  saveEditorState: (payload: any) =>
    request<{
      ok: boolean;
      layoutPath: string;
      htmlPath?: string;
      updatedFields?: number;
      syncedFiles?: string[];
    }>("/api/editor/save", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  syncMasterPlan: (payload?: any) =>
    request<{ ok: boolean; updatedFields: number; htmlPath: string }>(
      "/api/editor/sync-master-plan",
      {
        method: "POST",
        body: JSON.stringify(payload || {}),
      },
    ),
  getSeriesDashboard: (bookSlug?: string) =>
    request<{ bookSlug: string; totalVolumes: number; volumes: SeriesVolumeRow[] }>(
      `/api/series/dashboard${bookSlug ? `?book=${encodeURIComponent(bookSlug)}` : ""}`,
    ),
  uploadPanel: (fileName: string, dataUrl: string) =>
    request<{ ok: boolean; fileName: string; archived: string | null }>("/api/panels/upload", {
      method: "POST",
      body: JSON.stringify({ fileName, dataUrl }),
    }),
  getPanelHistory: (fileName: string) =>
    request<{ fileName: string; versions: PanelVersionEntry[] }>(
      `/api/panels/history?fileName=${encodeURIComponent(fileName)}`,
    ),
  restorePanelVersion: (fileName: string, versionFile: string) =>
    request<{ ok: boolean; fileName: string }>("/api/panels/restore", {
      method: "POST",
      body: JSON.stringify({ fileName, versionFile }),
    }),
  importPanelsZip: (zipBase64: string) =>
    request<{ ok: boolean; importedPanels: number; importedCharacters: number }>(
      "/api/panels/import-zip",
      {
        method: "POST",
        body: JSON.stringify({ zipBase64 }),
      },
    ),
  uploadCharacterImage: (fileName: string, dataUrl: string) =>
    request<{ ok: boolean; fileName: string }>("/api/characters/upload", {
      method: "POST",
      body: JSON.stringify({ fileName, dataUrl }),
    }),
  updatePanelPrompt: (pageNumber: number, panelIndex: number, imagePrompt: string) =>
    request<{ ok: boolean; fileName: string }>("/api/panels/update-prompt", {
      method: "POST",
      body: JSON.stringify({ pageNumber, panelIndex, imagePrompt }),
    }),
  saveGlossary: (glossary: GlossaryEntry[]) =>
    request<{ ok: boolean; count: number; htmlPath: string }>("/api/glossary/save", {
      method: "POST",
      body: JSON.stringify({ glossary }),
    }),
  buildCoverWrap: (payload: { trimKey: string; paperKey: string; binding: string }) =>
    request<{ ok: boolean; file: string; spec: any }>("/api/cover-wrap", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getMissingPanels: () =>
    request<{
      volume: string;
      total: number;
      generated: number;
      missingCount: number;
      missing: { fileName: string; pageNumber: number }[];
    }>("/api/missing-panels"),
  exportDigital: (raw = false) =>
    request<{ ok: boolean; files: string[]; summary: string }>("/api/export-digital", {
      method: "POST",
      body: JSON.stringify({ raw }),
    }),
};
