import { LAYOUT_SPECS, formatPanelFileName } from "./layouts";
import { ComicPage, MasterPlan } from "./types";

export interface ValidationIssue {
  pageNumber?: number;
  message: string;
}

/**
 * Normalizes and enforces comic domain invariants on a MasterPlan:
 * - Page numbers are sequential (1..N)
 * - Panel counts & aspect ratios match each page's LayoutSpec
 * - Filenames strictly follow pXX_Y.png
 * - Cover page (splash_cover) has no speech bubbles or narrationBox
 * - Character Bible entries have stable IDs
 */
export function normalizeAndValidatePlan(plan: MasterPlan): {
  plan: MasterPlan;
  warnings: ValidationIssue[];
} {
  const warnings: ValidationIssue[] = [];

  const characterBible = (plan.characterBible || []).map((c, idx) => ({
    ...c,
    id: c.id || `char_${idx + 1}`,
  }));

  const pages: ComicPage[] = (plan.pages || []).map((page, pageIdx) => {
    const pageNumber = page.pageNumber || pageIdx + 1;
    const spec = LAYOUT_SPECS[page.layoutType] || LAYOUT_SPECS.asymmetric_story;
    if (!LAYOUT_SPECS[page.layoutType]) {
      warnings.push({
        pageNumber,
        message: `Unknown layoutType "${page.layoutType}", defaulted to asymmetric_story.`,
      });
    }

    const isCover = spec.type === "splash_cover";
    const panels = (page.panels || []).slice(0, spec.panelCount).map((panel, pIdx) => {
      const panelIndex = pIdx + 1;
      const expectedRatio = spec.aspectRatios[pIdx] || panel.aspectRatio;
      const expectedFileName = formatPanelFileName(pageNumber, panelIndex);

      if (panel.aspectRatio !== expectedRatio) {
        warnings.push({
          pageNumber,
          message: `Panel ${panelIndex} aspectRatio "${panel.aspectRatio}" adjusted to "${expectedRatio}" for ${spec.type}.`,
        });
      }

      return {
        ...panel,
        panelIndex,
        fileName: expectedFileName,
        aspectRatio: expectedRatio,
        charactersToTag: Array.isArray(panel.charactersToTag) ? panel.charactersToTag : [],
        chainPreviousPanel: panel.chainPreviousPanel ?? (!isCover && panelIndex > 1),
        narrationBox: isCover ? "" : panel.narrationBox || "",
        speechBubbles: isCover ? [] : Array.isArray(panel.speechBubbles) ? panel.speechBubbles : [],
        sfx: isCover ? "" : panel.sfx || "",
      };
    });

    if (panels.length < spec.panelCount) {
      warnings.push({
        pageNumber,
        message: `Expected ${spec.panelCount} panels for ${spec.type}, got ${panels.length}.`,
      });
    }

    return {
      ...page,
      pageNumber,
      layoutType: spec.type,
      panels,
    };
  });

  return {
    plan: {
      ...plan,
      characterBible,
      pages,
    },
    warnings,
  };
}
