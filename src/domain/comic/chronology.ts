import { MasterPlan } from "./types";

export interface ChronologyRule {
  beforePage: number;
  pattern: string;
  reason: string;
  excludePattern?: string;
}

export interface ChronologyViolation {
  pageNumber: number;
  fileName: string;
  matchedTerm: string;
  reason: string;
}

export interface HistoricalEraSpec {
  id: string;
  titleFa: string;
  span: string;
  clothing: string;
  architecture: string;
  lightingAndTools: string;
  forbiddenBeforeNext: string;
}

/**
 * Canonical Shahnameh historical-technological progression from primordial eras onward.
 * Used to keep AI storyboarding, documentation, and automated verification free of anachronisms.
 */
export const SHAHNAMEH_ERAS: HistoricalEraSpec[] = [
  {
    id: "era_primordial",
    titleFa: "دوره نخست: پیش از پناهگاه، پوشاک دوخته و آتش",
    span: "جلد ۱ — پیش از صفحه ۱۱",
    clothing: "پوستِ خامِ دباغی‌نشده و خزِ طبیعیِ ساده (بدون دوختِ ظریف و بدون پارچهٔ بافته)",
    architecture: "غارها و شکافِ صخره‌های طبیعی بدون خانه و سقفِ ساخته‌شده",
    lightingAndTools: "بدون آتش، بدون آتشدان، بدون فانوس، بدون ابزارِ فلزی",
    forbiddenBeforeNext: "خانه، دیوار سنگی-چوبی، آتشدان، فانوس، لباس بافته، کتان، ابریشم، فلز",
  },
  {
    id: "era_keyumars_settlement",
    titleFa: "دوره دوم: پناهگاه اولیه و جامهٔ پلنگینه (کیومرث و سیامک تا پیش از آتش)",
    span: "جلد ۱ — صفحات ۱۱ تا ۵۱",
    clothing: "جامه‌های دوخته‌شده از پوستِ پلنگ، گوزن، پوستین و چرم (بدون پارچهٔ کتان و ابریشم)",
    architecture:
      "کلبه‌های اولیهٔ سنگ‌چین و تیرک‌های نتراشیدهٔ سرو (بدون آجر، کاخ، سرستون آهکی و ایوان)",
    lightingAndTools: "روشنایی طبیعی روز، مهتاب و ستاره (بدون آتش و فانوس)؛ نیزهٔ چوبی و تبرِ سنگی",
    forbiddenBeforeNext: "آتش، مشعل، فانوس، آتشدان، ذوب آهن، زره فلزی، کتان، ابریشم، کاخ ستون‌دار",
  },
  {
    id: "era_fire_discovery",
    titleFa: "دوره سوم: کشفِ آتش و جشنِ سده (هوشنگ پیش از آهنگری)",
    span: "جلد ۱ — صفحات ۵۲ تا ۵۴",
    clothing: "پوستین، جامهٔ پلنگینه و چرمِ دباغی‌شده؛ نمدِ ساده",
    architecture: "همان آبادیِ اولیهٔ سنگ‌چین و چوبی پیش از اره و تیشهٔ آهنی",
    lightingAndTools: "آتش، مشعلِ چوبی و جشنِ سده پدید می‌آید؛ اما ذوبِ فلز هنوز اختراع نشده است",
    forbiddenBeforeNext: "ذوب آهن، تیغه و ارهٔ آهنی، خانه‌های آجریِ سقف‌سفالی، کاخ‌های سنگ‌تراش",
  },
  {
    id: "era_smelting_and_towns",
    titleFa: "دوره چهارم: ذوب آهن، ابزارسازی، شهرهای آجری و طهمورث",
    span: "جلد ۱ (از صفحه ۵۵) تا جلد ۲ (پیش از جمشید ص ۱۸–۲۱)",
    clothing: "چرم، پوستین، نمد و ریسندگیِ پشمِ آغازین؛ پدیدآمدن زره پولکی برای شاهان",
    architecture:
      "تخته‌چوبِ اره‌شده، خانه‌های آجری با بامِ سفالی، طاق‌های ساده و کاریز (هنوز کاخ‌های عظیم جمشیدی نیست)",
    lightingAndTools: "کوره و دمِ چرمی، اره، تبر و تیشهٔ آهنی، خط و نوشتن در زمان تهمورث",
    forbiddenBeforeNext:
      "بافتِ حریر و دیبا و کتانِ جمشیدی (تا ص ۱۹ جلد ۲)، کاخ‌های عظیمِ گچی و ستون‌دار جمشید (تا ص ۲۱ جلد ۲)",
  },
  {
    id: "era_jamshid_and_later",
    titleFa: "دوره پنجم: عصر طلایی جمشید و پهلوانان",
    span: "جلد ۲ (از صفحه ۱۸–۲۱ به بعد) تا جلد ۲۸",
    clothing: "حریر، دیبا، کتان، جامه‌های رنگارنگِ بافته و زره‌های فولادی",
    architecture: "خشت و گچ، کاخ‌های عظیم ستون‌دار، گرمابه‌ها، کشتی‌رانی و دژهای کهن",
    lightingAndTools: "تمامی ابزارها، سلاح‌ها و معماریِ اصیلِ ایرانِ باستان متناسب با هر جلد و سرزمین",
    forbiddenBeforeNext:
      "ممنوعیت مطلق فناوری‌های مدرن (لوله و ابزار امروزی، تفنگ، الکتریسیته، پوشاک معاصر)",
  },
];

/** Built-in default chronology gates keyed by `bookSlug/volumeSlug`. */
export const DEFAULT_VOLUME_CHRONOLOGY_RULES: Record<string, ChronologyRule[]> = {
  "shahnameh/vol-1": [
    {
      beforePage: 11,
      pattern: "\\b(woven|homespun|linen|cotton|silk|embroidered|archways?|brick|terracotta)\\b",
      excludePattern: "woven reed",
      reason: "Tailored shelters and stitched pelts are introduced on Page 11 by King Keyumars.",
    },
    {
      beforePage: 52,
      pattern: "\\b(hearth|lantern|torch|bonfire|firelight|campfire)\\b",
      reason: "Fire is not discovered until Page 52 (King Hushang striking flint).",
    },
    {
      beforePage: 55,
      pattern:
        "\\b(bronze|iron|steel|scale-mail|metal|blade|brick|terracotta|colonnade|archways?|carved|courtyard|saw)\\b",
      reason:
        "Iron smelting, carpentry tools, baked-brick architecture, and metal armor begin on Pages 55–56.",
    },
    {
      beforePage: 999,
      pattern: "\\b(linen|silk|cotton|embroidered|homespun|trousers)\\b",
      reason:
        "Fine woven silk, linen, and cotton fabrics are introduced later by King Jamshid (Volume 2).",
    },
  ],
  "shahnameh/vol-2": [
    {
      beforePage: 18,
      pattern: "\\b(silk|linen|embroidered|steel helmet|steel sword|tempered sword)\\b",
      reason: "Steel weapons and fine silk/linen weaving are introduced by Jamshid on Pages 18–19.",
    },
    {
      beforePage: 21,
      pattern: "\\b(bull-headed limestone columns|palace steps|palace balustrade|bathhouse)\\b",
      reason: "Jamshid teaches grand masonry palaces and limestone columns on Page 21.",
    },
  ],
};

/**
 * Audits a volume's MasterPlan (and optional built bundle panels) against chronological tech/era gates.
 */
export function auditPlanChronology(
  plan: MasterPlan,
  rules: ChronologyRule[],
  bundlePanelPrompts?: Map<string, string>,
): ChronologyViolation[] {
  if (!rules.length) return [];
  const lastPageNum = plan.pages.length;
  const violations: ChronologyViolation[] = [];

  for (const page of plan.pages) {
    // Cover and editorial Meet-the-Cast intro / collector back-cover represent whole-volume icons
    if (page.pageNumber <= 3 || page.pageNumber === lastPageNum) continue;

    for (const rule of rules) {
      if (page.pageNumber >= rule.beforePage) continue;
      const re = new RegExp(rule.pattern, "i");
      const excludeRe = rule.excludePattern ? new RegExp(rule.excludePattern, "i") : null;

      for (const panel of page.panels) {
        const rawText = `${panel.imagePrompt} ${panel.continuityNote}`;
        const combined = bundlePanelPrompts?.get(panel.fileName)
          ? `${rawText} ${bundlePanelPrompts.get(panel.fileName)}`
          : rawText;
        const sanitized = excludeRe ? combined.replace(excludeRe, "") : combined;
        const match = sanitized.match(re);
        if (match) {
          violations.push({
            pageNumber: page.pageNumber,
            fileName: panel.fileName,
            matchedTerm: match[0],
            reason: rule.reason,
          });
        }
      }
    }
  }

  return violations;
}

/**
 * Generates strict chronological continuity instructions injected into Gemini planning/proofreading prompts.
 */
export function buildPlannerChronologyDirective(
  seriesTitle: string,
  issueBadge: string,
  storyBeatsContext: string,
): string {
  const eraSummary = SHAHNAMEH_ERAS.map(
    (e) =>
      `- ${e.titleFa} [${e.span}]: Clothing=${e.clothing} | Architecture=${e.architecture} | Avoid=${e.forbiddenBeforeNext}`,
  ).join("\n");

  const hasPrimordialContext = /کیومرث|سیامک|هوشنگ|طهمورث|جمشید|keyumars|hushang|jamshid/i.test(
    `${seriesTitle} ${issueBadge} ${storyBeatsContext}`,
  );

  return [
    `CHRONOLOGICAL TECH & ERA CONTINUITY (CRITICAL — ZERO ANACHRONISMS):`,
    `- Respect the exact historical timeline of what has and has not been invented YET on every single page:`,
    hasPrimordialContext
      ? eraSummary
      : `- Never depict clothing, weapons, architecture, lighting, or tools that are only invented or discovered on LATER pages of this volume or future volumes.`,
    `- Before an invention page occurs in the script (e.g., shelter, tailored pelts, fire/hearths/torches, iron/bronze smelting, brick masonry/limestone palaces, spinning/weaving silk & linen), explicitly stage the MORE PRIMITIVE predecessor (raw hides, dark/moonlit caves, rough stacked-fieldstone huts, flint/wooden spears) so the reader visually sees the breakthrough upgrade when it arrives!`,
    `- Every positive "imagePrompt" MUST explicitly include: 1) Season/Atmosphere, 2) Era-accurate Canonical Clothing, 3) Spatial Position (foreground/midground/background left/right/center), 4) Facing Direction & Gaze. NEVER put negative words (blood, gore, corpse, nude) or "border"/"no text" inside positive "imagePrompt".`,
  ].join("\n");
}
