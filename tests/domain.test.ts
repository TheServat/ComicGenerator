import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BUBBLE_BORDERS_20,
  BUBBLE_SHAPES_40,
  BUBBLE_TYPES_META,
  buildBubbleBorderSvgDefs,
  buildBubbleShapeSvgPath,
} from "../src/domain/comic/bubbleShapes";
import { SFX_STYLES_20, detectSfxStyle, generateSfxStylesCss } from "../src/domain/comic/sfxStyles";
import { buildCharacterPrompts } from "../src/domain/comic/characterPrompts";
import {
  buildBookTrailerSpec,
  buildVolumeLocations,
  matchPanelLocation,
  selectPanelCameraShot,
} from "../src/domain/comic/cinematography";
import {
  ALL_LAYOUT_TYPES,
  LAYOUT_SPECS,
  formatCharacterFileName,
  formatCharacterPortraitFileName,
  formatPanelFileName,
} from "../src/domain/comic/layouts";
import { STANDARD_PDF_TRIMS, createCustomTrim } from "../src/domain/comic/pdfFormats";
import {
  PAPER_STOCKS,
  computeSpineWidthMm,
  computeWrapCoverSpec,
} from "../src/domain/comic/printProduction";
import { buildEan13BarcodeSvg, normalizeIsbn13 } from "../src/domain/comic/barcode";
import {
  DEFAULT_VOLUME_CHRONOLOGY_RULES,
  SHAHNAMEH_ERAS,
  auditPlanChronology,
  buildPlannerChronologyDirective,
} from "../src/domain/comic/chronology";
import { ComicHtmlRenderer } from "../src/infrastructure/renderer/ComicHtmlRenderer";
import { getComicFontStyles, GOOGLE_FONTS_LINK } from "../src/infrastructure/renderer/fonts";
import {
  renderColophonPageHtml,
  renderGlossaryPageHtml,
} from "../src/infrastructure/renderer/templates";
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

  it("computes wrap-around cover spine width and RTL zone offsets accurately", () => {
    const spineSoft = computeSpineWidthMm(62, PAPER_STOCKS.gloss_135, "softcover");
    const spineHard = computeSpineWidthMm(62, PAPER_STOCKS.gloss_170, "hardcover");
    assert.ok(spineSoft > 3 && spineSoft < 6);
    assert.ok(spineHard > spineSoft);

    const spec = computeWrapCoverSpec({
      trimWidthMm: 168.28,
      trimHeightMm: 260.35,
      pageCount: 62,
      paperKey: "gloss_135",
      binding: "softcover",
    });
    assert.ok(spec.zones.backStartMm < spec.zones.spineStartMm);
    assert.ok(spec.zones.spineStartMm < spec.zones.spineEndMm);
    assert.ok(spec.zones.spineEndMm < spec.zones.frontEndMm);
    assert.ok(spec.zones.frontEndMm < spec.totalWidthMm);
  });
});

describe("Comic Domain - Cinematography, Locations & 2x10s Trailer", () => {
  it("varies camera angles across consecutive panels and matches canonical locations", () => {
    const s1 = selectPanelCameraShot(2, 1, "3:4");
    const s2 = selectPanelCameraShot(2, 2, "3:4", s1.id);
    assert.notEqual(s1.id, s2.id);

    const loc = matchPanelLocation(
      "King Keyumars atop snow-capped Alborz mountain peaks",
      "Alborz dawn",
    );
    assert.equal(loc?.id, "loc_alborz");
  });

  it("generates an 8-part linked 64-second Veo cinema trailer with master prompt", () => {
    const plan: MasterPlan = {
      volumeTitle: "جلد اول: سپیده‌دم پادشاهی",
      storyGapsFixed: [],
      characterBible: [
        {
          id: "char_1",
          name: "King Keyumars",
          visualDescription: "Elder Persian king",
          flowIngredientPrompt: "Keyumars sheet",
        },
        {
          id: "char_2",
          name: "Ahriman",
          visualDescription: "Shadow demon",
          flowIngredientPrompt: "Ahriman sheet",
        },
      ],
      pages: [
        {
          sourceFile: "01-cover.md",
          pageNumber: 1,
          layoutType: "splash_cover",
          shahnamehPoem: {
            hemistich1: "به نام خداوند جان و خرد",
            hemistich2: "کزین برتر اندیشه برنگذرد",
          },
          panels: [
            {
              panelIndex: 1,
              fileName: "p01_1.png",
              aspectRatio: "3:4",
              charactersToTag: ["King Keyumars"],
              continuityNote: "Alborz cover",
              imagePrompt: "King Keyumars atop Alborz peaks",
              speechBubbles: [],
            },
          ],
        },
      ],
    };

    const locs = buildVolumeLocations(plan);
    assert.equal(locs[0].id, "loc_alborz");

    const trailer = buildBookTrailerSpec(
      plan,
      {
        seriesTitle: "شاهنامه",
        issueBadge: "جلد اول",
        publisherBadge: "Comic Studio",
        priceTag: "نسخه کلکسیونی",
        outputHtmlName: "volume-1.html",
        targetPages: 52,
        masterStyle: "Gritty modern epic comic book art",
        negativePrompt: "text, watermark",
        qaRules: {
          forbidText: true,
          forbidBorders: true,
          strictCharacterMatch: true,
          maxAutoRetries: 2,
        },
      },
      locs,
    );

    assert.equal(trailer.totalDurationSeconds, 64);
    assert.equal(trailer.clips.length, 8);
    assert.equal(trailer.clips[0].durationSeconds, 8);
    assert.equal(trailer.clips[7].durationSeconds, 8);
    assert.equal(trailer.clips[1].continuesFrom, "trailer_part_1");
    assert.equal(trailer.clips[7].continuesFrom, "trailer_part_7");
    assert.ok(trailer.masterVideoPrompt && trailer.masterVideoPrompt.includes("64-SECOND"));
    assert.ok(
      trailer.flowSceneBuilderGuide && trailer.flowSceneBuilderGuide.includes("Frames to Video"),
    );
    assert.ok(trailer.visualContinuityLock && trailer.audioProduction?.masterMusicPrompt);
    assert.ok(trailer.audioProduction?.masterVoiceoverScript.includes("[00:01–00:08]"));
    assert.ok(trailer.clips.every((c) => c.videoPrompt.includes("STRICTLY NO background music")));
  });
});

describe("Comic Domain - Bubble Types & 40 SVG Shapes", () => {
  it("provides 10 distinct bubble types and 40 unique SVG bubble shapes with safe expanded paths", () => {
    assert.equal(BUBBLE_TYPES_META.length, 10);
    assert.equal(BUBBLE_SHAPES_40.length, 40);

    const uniqueShapeIds = new Set(BUBBLE_SHAPES_40.map((s) => s.id));
    assert.equal(uniqueShapeIds.size, 40);

    for (const meta of BUBBLE_TYPES_META) {
      assert.ok(
        uniqueShapeIds.has(meta.defaultShapeId),
        `Missing default shape ${meta.defaultShapeId}`,
      );
      // Solid opaque fills prevent semi-transparent tail overlap seam inside bubbles
      assert.ok(meta.fill.startsWith("#"), `Bubble type ${meta.type} fill must be solid hex`);
    }

    assert.equal(BUBBLE_BORDERS_20.length, 20);
    const uniqueBorderIds = new Set(BUBBLE_BORDERS_20.map((b) => b.id));
    assert.equal(uniqueBorderIds.size, 20);
    const defsSvg = buildBubbleBorderSvgDefs();
    assert.ok(defsSvg.includes('id="bb_ink_quill"') && defsSvg.includes('id="bb_royal_double"'));

    for (const shape of BUBBLE_SHAPES_40) {
      const pathD = buildBubbleShapeSvgPath(shape.id, 240, 110);
      assert.ok(pathD.startsWith("M "), `Shape ${shape.id} must produce valid SVG path`);
      assert.ok(pathD.endsWith("Z"), `Shape ${shape.id} must close SVG path`);
      assert.ok(!pathD.includes("NaN"), `Shape ${shape.id} must not contain NaN`);
    }

    // Ensure serialized browser function runs cleanly without external esbuild helpers
    const browserFn = new Function(
      "shapeId",
      "w",
      "h",
      `const __name = (fn) => fn;\n${buildBubbleShapeSvgPath.toString()}\nreturn buildBubbleShapeSvgPath(shapeId, w, h);`,
    );
    const runtimePath = browserFn("squircle_soft", 260, 120);
    assert.ok(typeof runtimePath === "string" && runtimePath.startsWith("M "));
  });

  it("provides 20 expressive SFX styles with smart Persian detection and CSS generation", () => {
    assert.equal(SFX_STYLES_20.length, 20);
    const uniqueIds = new Set(SFX_STYLES_20.map((s) => s.id));
    assert.equal(uniqueIds.size, 20);
    assert.equal(detectSfxStyle("غُرّش!").id, "fire_roar");
    assert.equal(detectSfxStyle("چکاچک!").id, "sword_clash");
    assert.equal(detectSfxStyle("فِس‌فِس!").id, "shadow_hiss");
    const css = generateSfxStylesCss();
    assert.ok(css.includes(".sfx-text.sfx-style-fire_roar"));
    assert.ok(css.includes(".sfx-text.sfx-style-bell_chime"));
  });

  it("renders Collector's Glossary page before Back Cover and includes editor power-ups", () => {
    const config = {
      seriesTitle: "شاهنامه",
      issueBadge: "جلد اول",
      publisherBadge: "نشر اسطوره",
      priceTag: "نسخه کلکسیونی",
      outputHtmlName: "volume-1.html",
      targetPages: 52,
      masterStyle: "Vibrant comic art",
      negativePrompt: "text",
      qaRules: {
        forbidText: true,
        forbidBorders: true,
        strictCharacterMatch: true,
        maxAutoRetries: 2,
      },
    };
    const glossary = [
      {
        term: "فَرّ ایزدی",
        category: "مفهوم اسطوره‌ای",
        explanation: "فروغ آسمانی که به فرمانروایانِ دادگر عطا می‌شود.",
      },
    ];
    const glossaryHtml = renderGlossaryPageHtml(config, "جلد اول", glossary);
    assert.ok(glossaryHtml.includes('class="comic-page glossary-page"'));
    assert.ok(glossaryHtml.includes("فَرّ ایزدی"));
    assert.ok(glossaryHtml.includes("مفهوم اسطوره‌ای"));

    const plan = {
      volumeTitle: "جلد اول",
      storyGapsFixed: [],
      characterBible: [],
      glossary,
      pages: [
        {
          sourceFile: "01-cover.md",
          pageNumber: 1,
          layoutType: "splash_cover" as const,
          shahnamehPoem: { hemistich1: "الف", hemistich2: "ب" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p01_1.png",
              aspectRatio: "3:4" as const,
              charactersToTag: [],
              continuityNote: "cover",
              imagePrompt: "cover",
              speechBubbles: [],
            },
          ],
        },
        {
          sourceFile: "99-back-cover.md",
          pageNumber: 2,
          layoutType: "splash_cover" as const,
          shahnamehPoem: { hemistich1: "ج", hemistich2: "د" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p02_1.png",
              aspectRatio: "3:4" as const,
              charactersToTag: [],
              continuityNote: "back cover",
              imagePrompt: "back cover",
              speechBubbles: [],
            },
          ],
        },
      ],
    };

    const fullHtml = new ComicHtmlRenderer().render(plan, config, () => false);
    const glossPos = fullHtml.indexOf('<section class="comic-page glossary-page"');
    const backPos = fullHtml.indexOf('<section class="comic-page cover-page back-cover-page"');
    assert.ok(glossPos > 0 && backPos > glossPos, "Glossary page must precede Back Cover");
    assert.ok(fullHtml.includes("copySelectedStyle"));
    assert.ok(fullHtml.includes("toggleLockSelected"));
    assert.ok(fullHtml.includes("togglePopoutSelected"));
    assert.ok(fullHtml.includes("toggleGuidedView"));
    assert.ok(fullHtml.includes('id="guided-nav"'));

    const multiGlossary = Array.from({ length: 10 }, (_, idx) => ({
      term: `اصطلاح ${idx + 1}`,
      category: "اسطوره‌شناسی",
      explanation: `توضیح کامل شماره ${idx + 1}.`,
    }));
    const pagedHtml = new ComicHtmlRenderer().render(
      { ...plan, glossary: multiGlossary },
      config,
      () => false,
    );
    const glossMatches = pagedHtml.match(/<section class="comic-page glossary-page"/g) || [];
    assert.equal(glossMatches.length, 2);
    assert.ok(pagedHtml.includes('data-id="gloss_term_9"'));
    assert.ok(pagedHtml.includes("بخش ۱ از ۲") && pagedHtml.includes("بخش ۲ از ۲"));
  });

  it("generates valid EAN-13 ISBN barcodes, Colophon pages, and offline/online font styles", () => {
    assert.equal(normalizeIsbn13("978-600-8450-01-6"), "9786008450016");
    assert.equal(normalizeIsbn13("978-600-8450-01"), "9786008450016");
    const svg = buildEan13BarcodeSvg("978-600-8450-01-6");
    assert.ok(svg.startsWith("<svg") && svg.includes("ISBN 978-600-8450-01-6"));

    const colophonHtml = renderColophonPageHtml(
      {
        seriesTitle: "شاهنامه",
        issueBadge: "جلد اول",
        publisherBadge: "نشر اسطوره",
        priceTag: "نسخه کلکسیونی",
        author: "سجاد ثروت‌جو",
        colophon: { isbn: "978-600-8450-01-6", edition: "چاپ نخست" },
        outputHtmlName: "volume-1.html",
        targetPages: 52,
        masterStyle: "Comic",
        negativePrompt: "text",
        qaRules: {
          forbidText: true,
          forbidBorders: true,
          strictCharacterMatch: true,
          maxAutoRetries: 2,
        },
      },
      "سپیده‌دم پادشاهی",
    );
    assert.ok(colophonHtml.includes('class="comic-page colophon-page"'));
    assert.ok(colophonHtml.includes("9786008450016"));
    assert.ok(colophonHtml.includes("چاپ نخست"));

    const fallbackFonts = getComicFontStyles("nonexistent-font-dir");
    assert.equal(fallbackFonts, GOOGLE_FONTS_LINK);
  });
});

describe("Comic Domain - Chronological Era Continuity", () => {
  it("builds primordial and general planner directives from canonical Shahnameh eras", () => {
    assert.equal(SHAHNAMEH_ERAS.length, 5);

    const primordialDirective = buildPlannerChronologyDirective("شاهنامه", "جلد اول", "کیومرث");
    assert.ok(primordialDirective.includes("CHRONOLOGICAL TECH & ERA CONTINUITY"));
    assert.ok(primordialDirective.includes("دوره نخست"));

    const laterDirective = buildPlannerChronologyDirective("شاهنامه", "جلد دهم", "نبرد رستم");
    assert.ok(laterDirective.includes("CHRONOLOGICAL TECH & ERA CONTINUITY"));
    assert.ok(!laterDirective.includes("دوره نخست"));
  });

  it("audits anachronisms against rules, honors excludePattern, and skips cover/cast spreads", () => {
    const plan = {
      volumeTitle: "تست تسلسل تاریخی",
      storyGapsFixed: [],
      characterBible: [],
      pages: [
        {
          sourceFile: "01-cover.md",
          pageNumber: 1,
          layoutType: "splash_cover" as const,
          shahnamehPoem: { hemistich1: "مصرع یک", hemistich2: "مصرع دو" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p01_1.png",
              aspectRatio: "3:4" as const,
              charactersToTag: [],
              continuityNote: "Front cover",
              imagePrompt: "Hero standing beside a bright hearth in silk.",
              speechBubbles: [],
            },
          ],
        },
        {
          sourceFile: "02-meet-the-cast.md",
          pageNumber: 2,
          layoutType: "grid_quad" as const,
          shahnamehPoem: { hemistich1: "مصرع سه", hemistich2: "مصرع چهار" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p02_1.png",
              aspectRatio: "3:4" as const,
              charactersToTag: [],
              continuityNote: "Meet the cast",
              imagePrompt: "Signature look beside a warm hearth.",
              speechBubbles: [],
            },
          ],
        },
        {
          sourceFile: "03-primordial.md",
          pageNumber: 6,
          layoutType: "bleed_merge" as const,
          shahnamehPoem: { hemistich1: "مصرع پنج", hemistich2: "مصرع شش" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p06_1.png",
              aspectRatio: "16:9" as const,
              charactersToTag: [],
              continuityNote: "Natural rock cave before shelter",
              imagePrompt: "Early humans sitting around a glowing hearth in moonlight.",
              speechBubbles: [],
            },
            {
              panelIndex: 2,
              fileName: "p06_2.png",
              aspectRatio: "16:9" as const,
              charactersToTag: [],
              continuityNote: "Simple riverbank gathering",
              imagePrompt: "Carrying berries in a simple woven reed basket.",
              speechBubbles: [],
            },
          ],
        },
        {
          sourceFile: "04-settlement.md",
          pageNumber: 20,
          layoutType: "bleed_merge" as const,
          shahnamehPoem: { hemistich1: "مصرع هفت", hemistich2: "مصرع هشت" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p20_1.png",
              aspectRatio: "16:9" as const,
              charactersToTag: [],
              continuityNote: "Rough stacked-stone hut",
              imagePrompt: "Keyumars in leopard pelts under cypress timber.",
              speechBubbles: [],
            },
          ],
        },
        {
          sourceFile: "99-back-cover.md",
          pageNumber: 5,
          layoutType: "splash_cover" as const,
          shahnamehPoem: { hemistich1: "مصرع نه", hemistich2: "مصرع ده" },
          panels: [
            {
              panelIndex: 1,
              fileName: "p99_1.png",
              aspectRatio: "3:4" as const,
              charactersToTag: [],
              continuityNote: "Back cover",
              imagePrompt: "Collector back cover glowing hearth.",
              speechBubbles: [],
            },
          ],
        },
      ],
    };

    const bundlePrompts = new Map<string, string>([
      ["p20_1.png", "Ancient stone colonnade behind the hut."],
    ]);

    const violations = auditPlanChronology(
      plan,
      DEFAULT_VOLUME_CHRONOLOGY_RULES["shahnameh/vol-1"],
      bundlePrompts,
    );

    assert.equal(violations.length, 2);
    assert.deepEqual(
      violations.map((v) => ({ fileName: v.fileName, term: v.matchedTerm.toLowerCase() })),
      [
        { fileName: "p06_1.png", term: "hearth" },
        { fileName: "p20_1.png", term: "colonnade" },
      ],
    );
  });
});
