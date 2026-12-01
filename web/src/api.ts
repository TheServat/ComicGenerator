import type { BookSummary, ProjectConfig, StatusResponse } from "./types";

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
    request<{ ok: boolean; layoutPath: string }>("/api/editor/save", {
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
    request<{ bookSlug: string; totalVolumes: number; volumes: any[] }>(
      `/api/series/dashboard${bookSlug ? `?book=${encodeURIComponent(bookSlug)}` : ""}`,
    ),
};
