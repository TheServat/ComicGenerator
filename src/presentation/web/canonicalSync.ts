import * as path from "path";
import { ExportFlowBundleUseCase } from "../../application/usecases/ExportFlowBundleUseCase";
import { LayoutType } from "../../domain/comic/types";
import { IComicRepository } from "../../domain/ports/IComicRepository";
import { backupFile } from "../../infrastructure/persistence/fileHelpers";

export type EditorElementsMap = Record<string, { html?: string; hidden?: boolean }>;

function stripHtml(raw: string): string {
  return String(raw)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function syncTextField<T extends object, K extends keyof T>(
  target: T,
  key: K,
  rawHtml: string | undefined,
): number {
  if (rawHtml === undefined) return 0;
  const next = stripHtml(rawHtml);
  if ((target[key] as unknown) === next) return 0;
  target[key] = next as T[K];
  return 1;
}

/**
 * Synchronizes edited text, layout, foreword, colophon, and glossary fields from
 * the Visual Editor state back into `master-plan.json`, `flow-bundle.json`,
 * `book.json`, and `volume.json`.
 */
export function syncElementsToCanonicalJson(params: {
  repo: IComicRepository;
  exportFlow: ExportFlowBundleUseCase;
  elements: EditorElementsMap;
  pageLayouts?: Record<string, unknown>;
}): { updatedFields: number; syncedFiles: string[] } {
  const { repo, exportFlow, elements, pageLayouts } = params;
  const { outputDir, configPath } = repo.getPaths();
  const syncedFiles: string[] = [];
  let updatedFields = 0;

  // 1. Sync MasterPlan fields (layouts, poems, narration, bubbles, sfx, glossary)
  const plan = repo.loadMasterPlan();
  if (plan) {
    let planUpdated = 0;

    if (pageLayouts && typeof pageLayouts === "object") {
      for (const page of plan.pages) {
        const nextLayout = pageLayouts[String(page.pageNumber)];
        if (typeof nextLayout === "string" && nextLayout && page.layoutType !== nextLayout) {
          page.layoutType = nextLayout as LayoutType;
          planUpdated++;
        }
      }
    }

    for (const page of plan.pages) {
      const poemEntry = elements[`p${page.pageNumber}_poem`];
      if (poemEntry?.html !== undefined) {
        const parts = stripHtml(poemEntry.html)
          .split("❖")
          .map((s) => s.trim());
        if (
          parts.length >= 2 &&
          parts[0] &&
          parts[1] &&
          (page.shahnamehPoem.hemistich1 !== parts[0] || page.shahnamehPoem.hemistich2 !== parts[1])
        ) {
          page.shahnamehPoem = { hemistich1: parts[0], hemistich2: parts[1] };
          planUpdated++;
        }
      }

      for (const panel of page.panels) {
        const narEntry = elements[`p${page.pageNumber}_n${panel.panelIndex}`];
        if (narEntry) {
          if (narEntry.hidden && panel.narrationBox !== "") {
            panel.narrationBox = "";
            planUpdated++;
          } else {
            planUpdated += syncTextField(panel, "narrationBox", narEntry.html);
          }
        }

        panel.speechBubbles.forEach((b, bIdx) => {
          const bEntry = elements[`p${page.pageNumber}_b${panel.panelIndex}_${bIdx}`];
          planUpdated += syncTextField(b, "text", bEntry?.html);
        });

        const sfxEntry = elements[`p${page.pageNumber}_sfx${panel.panelIndex}`];
        if (sfxEntry) {
          if (sfxEntry.hidden && panel.sfx !== "") {
            panel.sfx = "";
            planUpdated++;
          } else {
            planUpdated += syncTextField(panel, "sfx", sfxEntry.html);
          }
        }
      }
    }

    if (Array.isArray(plan.glossary)) {
      plan.glossary.forEach((entry, idx) => {
        planUpdated += syncTextField(entry, "term", elements[`gloss_term_${idx}`]?.html);
        planUpdated += syncTextField(entry, "category", elements[`gloss_cat_${idx}`]?.html);
        planUpdated += syncTextField(entry, "explanation", elements[`gloss_exp_${idx}`]?.html);
      });
    }

    if (planUpdated > 0) {
      backupFile(path.join(outputDir, "master-plan.json"));
      repo.saveMasterPlan(plan);
      exportFlow.execute(plan);
      syncedFiles.push("master-plan.json", "flow-bundle.json");
      updatedFields += planUpdated;
    }
  }

  // 2. Sync Foreword & Colophon fields to book.json & volume.json
  const config = repo.loadProjectConfig();
  let bookUpdated = 0;
  let volUpdated = 0;

  if (config.foreword) {
    bookUpdated += syncTextField(config.foreword, "title", elements.fw_title?.html);
    bookUpdated += syncTextField(config.foreword, "subtitle", elements.fw_subtitle?.html);
    bookUpdated += syncTextField(config.foreword, "quote", elements.fw_quote?.html);
    bookUpdated += syncTextField(config.foreword, "authorName", elements.fw_author_name?.html);

    config.foreword.paragraphs.forEach((p, idx) => {
      const pHtml = elements[`fw_p_${idx}`]?.html;
      if (pHtml !== undefined) {
        const nextP = stripHtml(pHtml);
        if (p !== nextP) {
          config.foreword!.paragraphs[idx] = nextP;
          bookUpdated++;
        }
      }
    });
  }

  bookUpdated += syncTextField(config, "author", elements.col_author?.html);
  bookUpdated += syncTextField(config, "publisherBadge", elements.col_pub?.html);
  volUpdated += syncTextField(config, "issueBadge", elements.col_issue?.html);

  const colMappings: Array<{
    key: "illustrator" | "edition" | "printRun" | "copyrightNotice" | "isbn" | "fipa";
    elId: string;
    scope: "book" | "vol";
  }> = [
    { key: "illustrator", elId: "col_illus", scope: "book" },
    { key: "edition", elId: "col_edition", scope: "book" },
    { key: "printRun", elId: "col_run", scope: "book" },
    { key: "copyrightNotice", elId: "col_notice", scope: "book" },
    { key: "isbn", elId: "col_isbn", scope: "vol" },
    { key: "fipa", elId: "col_fipa", scope: "vol" },
  ];

  if (colMappings.some((m) => elements[m.elId]?.html !== undefined)) {
    config.colophon = { ...(config.colophon || {}) };
    for (const m of colMappings) {
      const changed = syncTextField(config.colophon, m.key, elements[m.elId]?.html);
      if (m.scope === "book") bookUpdated += changed;
      else volUpdated += changed;
    }
  }

  if (bookUpdated > 0 || volUpdated > 0) {
    if (bookUpdated > 0) backupFile(configPath);
    repo.saveProjectConfig(config);
    if (bookUpdated > 0) syncedFiles.push("book.json");
    if (volUpdated > 0) syncedFiles.push("volume.json");
    updatedFields += bookUpdated + volUpdated;
  }

  return { updatedFields, syncedFiles };
}
