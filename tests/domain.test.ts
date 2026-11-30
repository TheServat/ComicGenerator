import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCharacterPrompts } from "../src/domain/comic/characterPrompts";
import {
  ALL_LAYOUT_TYPES,
  LAYOUT_SPECS,
  formatCharacterFileName,
  formatCharacterPortraitFileName,
  formatPanelFileName,
} from "../src/domain/comic/layouts";
import { STANDARD_PDF_TRIMS, createCustomTrim } from "../src/domain/comic/pdfFormats";
import { MasterPlan } from "../src/domain/comic/types";
import { normalizeAndValidatePlan } from "../src/domain/comic/validation";

describe("Comic Domain - Layouts & Filenames", () => {
  it("defines all 7 comic layout specs with matching panel counts and aspect ratios", () => {
    assert.equal(ALL_LAYOUT_TYPES.length, 7);
    for (const type of ALL_LAYOUT_TYPES) {
      const spec = LAYOUT_SPECS[type];
      assert.equal(spec.aspectRatios.length, spec.panelCount);
    }
  });

  it("formats panel and character filenames consistently", () => {
    assert.equal(formatPanelFileName(1, 1), "p01_1.png");
    assert.equal(formatPanelFileName(12, 3), "p12_3.png");
    assert.equal(formatCharacterFileName("King Keyumars"), "king_keyumars.png");
    assert.equal(formatCharacterPortraitFileName("King Keyumars"), "king_keyumars_portrait.png");
    assert.equal(formatCharacterFileName("Black Demon (Div)"), "black_demon_div.png");
    assert.equal(
      formatCharacterPortraitFileName("Black Demon (Div)"),
      "black_demon_div_portrait.png",
    );
  });

  it("builds separate portrait and full-body character prompts alongside referencePrompt", () => {
    const prompts = buildCharacterPrompts({
      name: "King Keyumars",
      visualDescription: "Elder Persian king with white beard and leopard-skin robes.",
      flowIngredientPrompt: "Epic reference sheet of King Keyumars.",
    });
    assert.ok(prompts.portraitPrompt.includes("Close-up front-facing"));
    assert.ok(prompts.portraitPrompt.includes("King Keyumars"));
    assert.ok(prompts.fullBodyPrompt.includes("Full-body standing"));
    assert.ok(prompts.fullBodyPrompt.includes("King Keyumars"));
    assert.ok(prompts.referencePrompt.includes("Epic reference sheet"));
  });
});

describe("Comic Domain - Plan Normalization & Validation", () => {
  it("strips bubbles from splash_cover and enforces exact aspect ratios and filenames", () => {
    const draft: MasterPlan = {
      volumeTitle: "جلد آزمایشی",
      storyGapsFixed: [],
      characterBible: [
        {
          name: "Hero",
          visualDescription: "Brave warrior",
          flowIngredientPrompt: "Full body portrait",
        },
      ],
      pages: [
        {
          sourceFile: "01-cover.md",
          pageNumber: 1,
          layoutType: "splash_cover",
          shahnamehPoem: { hemistich1: "مصرع اول", hemistich2: "مصرع دوم" },
          panels: [
            {
              panelIndex: 1,
              fileName: "wrong.png",
              aspectRatio: "16:9",
              charactersToTag: ["Hero"],
              continuityNote: "Cover",
              imagePrompt: "Epic hero",
              narrationBox: "Should be removed",
              speechBubbles: [
                {
                  speaker: "Hero",
                  text: "Should be removed",
                  type: "speech",
                  position: "top-right",
                  tailDirection: "right",
                },
              ],
              sfx: "BOOM",
            },
          ],
        },
      ],
    };

    const { plan, warnings } = normalizeAndValidatePlan(draft);
    assert.equal(plan.characterBible[0].id, "char_1");
    assert.equal(plan.pages[0].panels[0].fileName, "p01_1.png");
    assert.equal(plan.pages[0].panels[0].aspectRatio, "3:4");
    assert.equal(plan.pages[0].panels[0].speechBubbles.length, 0);
    assert.equal(plan.pages[0].panels[0].narrationBox, "");
    assert.equal(warnings.length > 0, true);
  });
});

describe("Comic Domain - PDF Trim Formats", () => {
  it("provides standard book trim sizes and validates custom dimensions", () => {
    assert.equal(STANDARD_PDF_TRIMS.a4.widthMm, 210);
    assert.equal(STANDARD_PDF_TRIMS.us_comic.key, "us_comic");

    const custom = createCustomTrim(175, 245);
    assert.equal(custom.key, "custom");
    assert.equal(custom.widthMm, 175);
    assert.equal(custom.heightMm, 245);

    assert.throws(() => createCustomTrim(20, 100));
  });
});
