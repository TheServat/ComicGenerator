import { BubbleType } from "./types";

export interface BubbleTypeMeta {
  type: BubbleType;
  labelFa: string;
  descriptionFa: string;
  sampleTextFa: string;
  defaultShapeId: string;
  fill: string;
  stroke: string;
  textColor: string;
  borderWidth: number;
  dashed?: boolean;
  thoughtDots?: boolean;
}

export interface BubbleShapeMeta {
  id: string;
  index: number;
  nameFa: string;
  category: string;
}

export interface BubbleBorderStyleMeta {
  id: string;
  index: number;
  nameFa: string;
  category: string;
  filterId?: string;
  baseFrequency?: string;
  numOctaves?: number;
  scale?: number;
  seed?: number;
  dasharray?: string;
  linecap?: "round" | "square" | "butt";
  widthMul?: number;
  doubleInk?: boolean;
  doubleOffsetX?: number;
  doubleOffsetY?: number;
}

export const BUBBLE_BORDERS_20: BubbleBorderStyleMeta[] = [
  {
    id: "ink_quill",
    index: 1,
    nameFa: "قلم‌نی خوشنویسی (لرزش ظریف)",
    category: "قلم و مرکب",
    filterId: "bb_ink_quill",
    baseFrequency: "0.035",
    numOctaves: 3,
    scale: 2.2,
    seed: 2,
    linecap: "round",
    widthMul: 1.25,
  },
  {
    id: "hand_sketch",
    index: 2,
    nameFa: "طراحی دستی مدادی",
    category: "قلم و مرکب",
    filterId: "bb_hand_sketch",
    baseFrequency: "0.055",
    numOctaves: 2,
    scale: 2.8,
    seed: 5,
    linecap: "round",
    doubleInk: true,
    doubleOffsetX: 1.5,
    doubleOffsetY: -1.2,
    widthMul: 1.1,
  },
  {
    id: "brush_calligraphy",
    index: 3,
    nameFa: "قلم‌موی مرکب ایرانی",
    category: "قلم و مرکب",
    filterId: "bb_brush_calligraphy",
    baseFrequency: "0.025",
    numOctaves: 4,
    scale: 3.4,
    seed: 9,
    linecap: "round",
    widthMul: 1.65,
  },
  {
    id: "charcoal_rough",
    index: 4,
    nameFa: "ذغال و کنتهٔ زبر",
    category: "قلم و مرکب",
    filterId: "bb_charcoal_rough",
    baseFrequency: "0.14",
    numOctaves: 4,
    scale: 3.6,
    seed: 11,
    linecap: "round",
    widthMul: 1.5,
  },
  {
    id: "fine_liner_wobble",
    index: 5,
    nameFa: "راپید دست‌کشیدهٔ لطیف",
    category: "قلم و مرکب",
    filterId: "bb_fine_liner",
    baseFrequency: "0.028",
    numOctaves: 2,
    scale: 1.6,
    seed: 14,
    linecap: "round",
    widthMul: 1.0,
  },
  {
    id: "watercolor_edge",
    index: 6,
    nameFa: "حاشیهٔ آبرنگی نرم",
    category: "هنری و نقاشی",
    filterId: "bb_watercolor",
    baseFrequency: "0.045",
    numOctaves: 5,
    scale: 4.2,
    seed: 17,
    linecap: "round",
    widthMul: 1.55,
  },
  {
    id: "parchment_deckle",
    index: 7,
    nameFa: "لبهٔ کاغذ دست‌ساز کهن",
    category: "هنری و نقاشی",
    filterId: "bb_parchment",
    baseFrequency: "0.085",
    numOctaves: 3,
    scale: 3.2,
    seed: 21,
    linecap: "round",
    widthMul: 1.35,
  },
  {
    id: "woodblock_carve",
    index: 8,
    nameFa: "حکاکی چوب و چاپ سنتی",
    category: "هنری و نقاشی",
    filterId: "bb_woodblock",
    baseFrequency: "0.06 0.02",
    numOctaves: 3,
    scale: 3.8,
    seed: 24,
    linecap: "square",
    widthMul: 1.75,
  },
  {
    id: "pastel_soft",
    index: 9,
    nameFa: "پاستل گچی لطیف",
    category: "هنری و نقاشی",
    filterId: "bb_pastel",
    baseFrequency: "0.18",
    numOctaves: 3,
    scale: 2.6,
    seed: 29,
    linecap: "round",
    widthMul: 1.45,
  },
  {
    id: "oil_impasto",
    index: 10,
    nameFa: "رنگ‌روغن بافت‌دار",
    category: "هنری و نقاشی",
    filterId: "bb_impasto",
    baseFrequency: "0.04",
    numOctaves: 4,
    scale: 4.5,
    seed: 33,
    linecap: "round",
    widthMul: 1.8,
  },
  {
    id: "double_sketch",
    index: 11,
    nameFa: "دوخطیِ اسکیس آزاد",
    category: "نامنظم و مدرن",
    filterId: "bb_double_sketch",
    baseFrequency: "0.032",
    numOctaves: 2,
    scale: 2.2,
    seed: 37,
    doubleInk: true,
    doubleOffsetX: -2.2,
    doubleOffsetY: 1.8,
    linecap: "round",
    widthMul: 1.15,
  },
  {
    id: "broken_ink",
    index: 12,
    nameFa: "مرکبِ مقطع و هنری",
    category: "نامنظم و مدرن",
    filterId: "bb_broken_ink",
    baseFrequency: "0.04",
    numOctaves: 3,
    scale: 2.5,
    seed: 41,
    dasharray: "14 4 6 3 22 4",
    linecap: "round",
    widthMul: 1.35,
  },
  {
    id: "stitched_thread",
    index: 13,
    nameFa: "کوک‌دوزیِ نامنظم",
    category: "نامنظم و مدرن",
    filterId: "bb_stitched",
    baseFrequency: "0.03",
    numOctaves: 2,
    scale: 1.8,
    seed: 45,
    dasharray: "7 4 3 4",
    linecap: "round",
    widthMul: 1.3,
  },
  {
    id: "bead_dots",
    index: 14,
    nameFa: "نقطه‌چینِ مرواریدی نامنظم",
    category: "نامنظم و مدرن",
    filterId: "bb_bead_dots",
    baseFrequency: "0.035",
    numOctaves: 2,
    scale: 2.0,
    seed: 49,
    dasharray: "2 5 6 4",
    linecap: "round",
    widthMul: 1.65,
  },
  {
    id: "wave_ribbon",
    index: 15,
    nameFa: "موجِ ابریشمی روان",
    category: "نامنظم و مدرن",
    filterId: "bb_wave_ribbon",
    baseFrequency: "0.018",
    numOctaves: 2,
    scale: 4.8,
    seed: 53,
    linecap: "round",
    widthMul: 1.3,
  },
  {
    id: "manga_speed_ink",
    index: 16,
    nameFa: "مرکبِ پرشتاب مانگا",
    category: "حماسی و پرانرژی",
    filterId: "bb_manga_ink",
    baseFrequency: "0.09 0.03",
    numOctaves: 3,
    scale: 3.6,
    seed: 57,
    doubleInk: true,
    doubleOffsetX: 2.4,
    doubleOffsetY: 1.4,
    linecap: "round",
    widthMul: 1.5,
  },
  {
    id: "stone_chisel",
    index: 17,
    nameFa: "تراشِ سنگِ کتیبه",
    category: "حماسی و پرانرژی",
    filterId: "bb_stone_chisel",
    baseFrequency: "0.07",
    numOctaves: 4,
    scale: 4.0,
    seed: 61,
    linecap: "square",
    widthMul: 1.85,
  },
  {
    id: "flame_flicker",
    index: 18,
    nameFa: "لرزشِ شعلهٔ آتش",
    category: "حماسی و پرانرژی",
    filterId: "bb_flame_flicker",
    baseFrequency: "0.03 0.08",
    numOctaves: 3,
    scale: 4.6,
    seed: 67,
    linecap: "round",
    widthMul: 1.45,
  },
  {
    id: "frost_crystal",
    index: 19,
    nameFa: "بلورِ یخ و تگرگ",
    category: "حماسی و پرانرژی",
    filterId: "bb_frost_crystal",
    baseFrequency: "0.12",
    numOctaves: 2,
    scale: 3.4,
    seed: 71,
    dasharray: "18 3 8 2",
    linecap: "square",
    widthMul: 1.4,
  },
  {
    id: "royal_double_gold",
    index: 20,
    nameFa: "دوقابِ دست‌کشیدهٔ شاهانه",
    category: "حماسی و پرانرژی",
    filterId: "bb_royal_double",
    baseFrequency: "0.022",
    numOctaves: 2,
    scale: 2.0,
    seed: 79,
    doubleInk: true,
    doubleOffsetX: 2.0,
    doubleOffsetY: 2.0,
    linecap: "round",
    widthMul: 1.35,
  },
];

export function getBubbleBorderMeta(borderId?: string): BubbleBorderStyleMeta | undefined {
  if (!borderId || borderId === "simple") return undefined;
  return BUBBLE_BORDERS_20.find((b) => b.id === borderId);
}

export function buildBubbleBorderSvgDefs(): string {
  const filters = BUBBLE_BORDERS_20.filter((b) => b.filterId)
    .map(
      (b) =>
        `<filter id="${b.filterId}" x="-18%" y="-18%" width="136%" height="136%" color-interpolation-filters="sRGB">` +
        `<feTurbulence type="fractalNoise" baseFrequency="${b.baseFrequency}" numOctaves="${b.numOctaves || 3}" seed="${b.seed || 1}" result="noise" />` +
        `<feDisplacementMap in="SourceGraphic" in2="noise" scale="${b.scale || 2.5}" xChannelSelector="R" yChannelSelector="G" />` +
        `</filter>`,
    )
    .join("");
  return `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none" aria-hidden="true"><defs>${filters}</defs></svg>`;
}

export const BUBBLE_TYPES_META: BubbleTypeMeta[] = [
  {
    type: "speech",
    labelFa: "گفتار (دیالوگ عادی)",
    descriptionFa: "سخنِ روزمره و گفتگوی آرام میان شخصیت‌ها در جریان داستان.",
    sampleTextFa: "بیایید با هم راهِ روشنایی را بسازیم!",
    defaultShapeId: "squircle_soft",
    fill: "#ffffff",
    stroke: "#334155",
    textColor: "#111827",
    borderWidth: 1.3,
  },
  {
    type: "shout",
    labelFa: "فریاد و نبرد",
    descriptionFa: "فریادهای حماسی، هشدارهای فوری و لحظه‌های اوجِ نبرد.",
    sampleTextFa: "ای دیوِ تاریکی، یک گام جلوتر نخواهی آمد!",
    defaultShapeId: "burst_14",
    fill: "#fffbeb",
    stroke: "#dc2626",
    textColor: "#7f1d1d",
    borderWidth: 2,
  },
  {
    type: "thought",
    labelFa: "اندیشه و فکر",
    descriptionFa: "گفتگوی درونیِ شخصیت با خودش که دیگران آن را نمی‌شنوند.",
    sampleTextFa: "آیا این آرامش برای همیشه پایدار خواهد ماند؟",
    defaultShapeId: "cloud_fluffy_12",
    fill: "#f8fafc",
    stroke: "#64748b",
    textColor: "#1e293b",
    borderWidth: 1.35,
    thoughtDots: true,
  },
  {
    type: "whisper",
    labelFa: "نجوا و راز",
    descriptionFa: "سخنِ آهسته، پچ‌پچِ محرمانه یا آخرین کلماتِ آرام و احساسی.",
    sampleTextFa: "آرام‌تر… سایه‌ای در تنگهٔ شمال کمین کرده است…",
    defaultShapeId: "pill_dashed",
    fill: "#f1f5f9",
    stroke: "#64748b",
    textColor: "#334155",
    borderWidth: 1.4,
    dashed: true,
  },
  {
    type: "royal",
    labelFa: "فرمانِ شاهانه و پندِ خرد",
    descriptionFa: "سخنانِ رسمی پادشاهان، پیمان‌های بزرگ و پندهای ماندگارِ خرد.",
    sampleTextFa: "از امروز داد و مهربانی قانونِ این سرزمین است!",
    defaultShapeId: "persian_cartouche",
    fill: "#fffbeb",
    stroke: "#b45309",
    textColor: "#451a03",
    borderWidth: 1.8,
  },
  {
    type: "magic",
    labelFa: "پیامِ سروش و جادوی نور",
    descriptionFa: "سخنِ فرشته سروش، سیمرغ و الهام‌های آسمانی و شگفت‌انگیز.",
    sampleTextFa: "برخیز ای شاه! نورِ یزدان پشتیبانِ توست!",
    defaultShapeId: "celestial_aura",
    fill: "#eff6ff",
    stroke: "#2563eb",
    textColor: "#1e3a8a",
    borderWidth: 1.7,
  },
  {
    type: "villain",
    labelFa: "سخنِ اهریمن و تاریکی",
    descriptionFa: "توطئه، تهدید و خروشِ اهریمن، دیوِ سیاه و ضحاک.",
    sampleTextFa: "این آرامش و نور را به خاکستر تبدیل خواهم کرد!",
    defaultShapeId: "jagged_dark",
    fill: "#181224",
    stroke: "#a855f7",
    textColor: "#f3e8ff",
    borderWidth: 1.8,
  },
  {
    type: "fear",
    labelFa: "هراس و شگفتی",
    descriptionFa: "لحظه‌های ترس، غافلگیری ناگهانی و بهتِ شخصیت‌ها.",
    sampleTextFa: "وای… آن دو چشمِ سرخ میانِ صخره‌ها چیست؟!",
    defaultShapeId: "tremble_wave",
    fill: "#ecfeff",
    stroke: "#0891b2",
    textColor: "#164e63",
    borderWidth: 1.6,
  },
  {
    type: "telepathy",
    labelFa: "پژواک و ندای دوردست",
    descriptionFa: "صدایی که از دوردست، کوهستان یا درونِ خواب به گوش می‌رسد.",
    sampleTextFa: "ای فرزندِ البرز… سرنوشت تو را فرا می‌خواند…",
    defaultShapeId: "echo_double",
    fill: "#f5f3ff",
    stroke: "#6d28d9",
    textColor: "#3b0764",
    borderWidth: 1.5,
  },
  {
    type: "narration",
    labelFa: "راوی و معرفی شخصیت",
    descriptionFa: "توضیحِ راوی برای پیوند صحنه‌ها و معرفی کاملِ قهرمانانِ داستان.",
    sampleTextFa: "در سپیده‌دمِ آفرینش، نورِ خرد جهان را روشن کرد.",
    defaultShapeId: "plaque_notched",
    fill: "#fffdf8",
    stroke: "#d97706",
    textColor: "#18181b",
    borderWidth: 1.6,
  },
];

export const BUBBLE_SHAPES_40: BubbleShapeMeta[] = [
  // 1-8: Soft Storybook & Classic
  { id: "squircle_soft", index: 1, nameFa: "ابری نرم کتابی (پیش‌فرض)", category: "کلاسیک" },
  { id: "pill_smooth", index: 2, nameFa: "کپسولی صاف", category: "کلاسیک" },
  { id: "oval_generous", index: 3, nameFa: "بیضی عریض امن", category: "کلاسیک" },
  { id: "pebble_organic", index: 4, nameFa: "سنگ‌ریزه طبیعی", category: "کلاسیک" },
  { id: "cushion_pillow", index: 5, nameFa: "بالشتی نرم", category: "کلاسیک" },
  { id: "rounded_rect_clean", index: 6, nameFa: "مستطیل گوشه‌گرد مدرن", category: "کلاسیک" },
  { id: "double_soft", index: 7, nameFa: "دوحاشیه لطیف", category: "کلاسیک" },
  { id: "arch_dome", index: 8, nameFa: "طاقِ نرم بالا", category: "کلاسیک" },
  // 9-14: Clouds & Dream
  { id: "cloud_fluffy_12", index: 9, nameFa: "ابر پفکی ۱۲ موج", category: "فکر و رویا" },
  { id: "cloud_fluffy_16", index: 10, nameFa: "ابر پفکی ۱۶ موج", category: "فکر و رویا" },
  { id: "cloud_gentle_8", index: 11, nameFa: "ابر لطیف ۸ موج", category: "فکر و رویا" },
  { id: "petal_scallop", index: 12, nameFa: "گلبرگی ظریف", category: "فکر و رویا" },
  { id: "mist_wavy", index: 13, nameFa: "مهِ مواج رویایی", category: "فکر و رویا" },
  { id: "starlight_cloud", index: 14, nameFa: "ابر ستاره‌ای", category: "فکر و رویا" },
  // 15-22: Action & Shout
  { id: "burst_14", index: 15, nameFa: "انفجار حماسی ۱۴ شاخه", category: "اکشن و فریاد" },
  { id: "burst_20", index: 16, nameFa: "انفجار تند ۲۰ شاخه", category: "اکشن و فریاد" },
  { id: "jagged_flash", index: 17, nameFa: "برقِ تیز", category: "اکشن و فریاد" },
  { id: "thunder_spike", index: 18, nameFa: "صاعقه دندانه‌دار", category: "اکشن و فریاد" },
  { id: "impact_asym", index: 19, nameFa: "ضربه نامتقارن", category: "اکشن و فریاد" },
  { id: "star_roar", index: 20, nameFa: "ستاره غرش", category: "اکشن و فریاد" },
  { id: "shockwave_box", index: 21, nameFa: "موجِ انفجار", category: "اکشن و فریاد" },
  { id: "zigzag_shout", index: 22, nameFa: "زیگزاگ خشم", category: "اکشن و فریاد" },
  // 23-28: Persian Royal & Editorial
  { id: "persian_cartouche", index: 23, nameFa: "کتیبه ایرانی", category: "شاهانه و حماسی" },
  { id: "plaque_notched", index: 24, nameFa: "لوح گوشه‌بریده", category: "شاهانه و حماسی" },
  { id: "royal_scroll", index: 25, nameFa: "طومار شاهی", category: "شاهانه و حماسی" },
  { id: "chamfer_octagon", index: 26, nameFa: "هشت‌ضلعی برش‌خورده", category: "شاهانه و حماسی" },
  { id: "diamond_frame", index: 27, nameFa: "قاب الماسی", category: "شاهانه و حماسی" },
  { id: "crest_shield", index: 28, nameFa: "سپر پهلوانی", category: "شاهانه و حماسی" },
  // 29-34: Whisper, Fear & Shadow
  { id: "pill_dashed", index: 29, nameFa: "کپسولی خط‌چین نجوا", category: "نجوا و هراس" },
  { id: "tremble_wave", index: 30, nameFa: "لرزانِ هراس", category: "نجوا و هراس" },
  { id: "ghost_ripple", index: 31, nameFa: "موجِ شبح‌وار", category: "نجوا و هراس" },
  { id: "jagged_dark", index: 32, nameFa: "دندانه‌دارِ اهریمنی", category: "نجوا و هراس" },
  { id: "shadow_drip", index: 33, nameFa: "سایه چکنده", category: "نجوا و هراس" },
  { id: "dotted_soft", index: 34, nameFa: "نقطه‌چین آرام", category: "نجوا و هراس" },
  // 35-40: Magic, Cosmic & Echo
  { id: "celestial_aura", index: 35, nameFa: "هالهٔ سروش", category: "جادو و پژواک" },
  { id: "echo_double", index: 36, nameFa: "پژواک دوحلقه‌ای", category: "جادو و پژواک" },
  { id: "sunburst_soft", index: 37, nameFa: "خورشید نرم", category: "جادو و پژواک" },
  { id: "magic_rune", index: 38, nameFa: "قابِ افسون", category: "جادو و پژواک" },
  { id: "electric_pill", index: 39, nameFa: "الکتریکی پرانرژی", category: "جادو و پژواک" },
  { id: "cosmic_crest", index: 40, nameFa: "تاجِ کیهانی", category: "جادو و پژواک" },
];

/**
 * Generates a safe SVG path string for any of the 40 bubble shapes around box (w x h)
 * with generous outer padding (padX, padY) so multi-line Persian text NEVER clips outside!
 */
export function buildBubbleShapeSvgPath(shapeId: string, w: number, h: number): string {
  const padX = 6;
  const padY = 4;
  const x0 = -padX;
  const y0 = -padY;
  const bw = w + padX * 2;
  const bh = h + padY * 2;
  const cx = w / 2;
  const cy = h / 2;
  const rx = bw / 2;
  const ry = bh / 2;

  function polyPath(pts: [number, number][]) {
    return "M " + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L ") + " Z";
  }

  function roundedRect(x: number, y: number, rw: number, rh: number, r: number) {
    const cr = Math.min(r, rw / 2, rh / 2);
    return `M ${x + cr},${y} L ${x + rw - cr},${y} Q ${x + rw},${y} ${x + rw},${y + cr} L ${x + rw},${y + rh - cr} Q ${x + rw},${y + rh} ${x + rw - cr},${y + rh} L ${x + cr},${y + rh} Q ${x},${y + rh} ${x},${y + rh - cr} L ${x},${y + cr} Q ${x},${y} ${x + cr},${y} Z`;
  }

  function superEllipse(exp: number, steps = 48, rxMul = 1, ryMul = 1) {
    const pts: [number, number][] = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const px = cx + Math.sign(ca) * Math.pow(Math.abs(ca), 2 / exp) * rx * rxMul;
      const py = cy + Math.sign(sa) * Math.pow(Math.abs(sa), 2 / exp) * ry * ryMul;
      pts.push([px, py]);
    }
    return polyPath(pts);
  }

  function radialWave(lobes: number, amp: number, sharp = false, exp = 2.8) {
    const steps = lobes * (sharp ? 2 : 6);
    const pts: [number, number][] = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const baseX = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / exp) * rx;
      const baseY = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / exp) * ry;
      const wave = sharp
        ? i % 2 === 0
          ? 1 + amp
          : 1 - amp * 0.35
        : 1 + Math.abs(Math.sin((a * lobes) / 2)) * amp;
      pts.push([cx + baseX * wave, cy + baseY * wave]);
    }
    return polyPath(pts);
  }

  switch (shapeId) {
    case "squircle_soft":
      return superEllipse(3.4);
    case "pill_smooth":
    case "pill_dashed":
    case "dotted_soft":
      return roundedRect(x0, y0, bw, bh, Math.min(34, bh / 2));
    case "oval_generous":
      return superEllipse(2.5, 48, 1.08, 1.1);
    case "pebble_organic":
      return superEllipse(3.0, 48, 1.04, 1.03);
    case "cushion_pillow":
      return superEllipse(4.2, 48, 1.02, 1.02);
    case "rounded_rect_clean":
    case "double_soft":
    case "echo_double":
      return roundedRect(x0, y0, bw, bh, 18);
    case "arch_dome":
      return `M ${x0},${y0 + bh - 14} L ${x0},${y0 + 26} Q ${x0},${y0 - 4} ${cx},${y0 - 4} Q ${x0 + bw},${y0 - 4} ${x0 + bw},${y0 + 26} L ${x0 + bw},${y0 + bh - 14} Q ${x0 + bw},${y0 + bh} ${x0 + bw - 14},${y0 + bh} L ${x0 + 14},${y0 + bh} Q ${x0},${y0 + bh} ${x0},${y0 + bh - 14} Z`;
    case "cloud_fluffy_12":
      return radialWave(12, 0.11, false, 3.2);
    case "cloud_fluffy_16":
      return radialWave(16, 0.09, false, 3.4);
    case "cloud_gentle_8":
      return radialWave(8, 0.1, false, 3.0);
    case "petal_scallop":
      return radialWave(14, 0.08, false, 3.6);
    case "mist_wavy":
      return radialWave(10, 0.07, false, 2.8);
    case "starlight_cloud":
      return radialWave(18, 0.1, false, 3.3);
    case "burst_14":
      return radialWave(14, 0.16, true, 3.4);
    case "burst_20":
      return radialWave(20, 0.15, true, 3.6);
    case "jagged_flash":
      return radialWave(16, 0.18, true, 3.0);
    case "thunder_spike":
      return radialWave(12, 0.19, true, 3.2);
    case "impact_asym":
      return radialWave(15, 0.17, true, 3.1);
    case "star_roar":
      return radialWave(10, 0.18, true, 2.9);
    case "shockwave_box":
      return radialWave(24, 0.11, true, 4.0);
    case "zigzag_shout":
      return radialWave(22, 0.13, true, 3.8);
    case "persian_cartouche":
      return `M ${x0 + 20},${y0} L ${x0 + bw - 20},${y0} Q ${x0 + bw},${y0 + bh * 0.25} ${x0 + bw + 6},${cy} Q ${x0 + bw},${y0 + bh * 0.75} ${x0 + bw - 20},${y0 + bh} L ${x0 + 20},${y0 + bh} Q ${x0},${y0 + bh * 0.75} ${x0 - 6},${cy} Q ${x0},${y0 + bh * 0.25} ${x0 + 20},${y0} Z`;
    case "plaque_notched": {
      const n = 12;
      return `M ${x0 + n},${y0} L ${x0 + bw - n},${y0} Q ${x0 + bw - n},${y0 + n} ${x0 + bw},${y0 + n} L ${x0 + bw},${y0 + bh - n} Q ${x0 + bw - n},${y0 + bh - n} ${x0 + bw - n},${y0 + bh} L ${x0 + n},${y0 + bh} Q ${x0 + n},${y0 + bh - n} ${x0},${y0 + bh - n} L ${x0},${y0 + n} Q ${x0 + n},${y0 + n} ${x0 + n},${y0} Z`;
    }
    case "royal_scroll":
      return roundedRect(x0 - 4, y0, bw + 8, bh, 12);
    case "chamfer_octagon": {
      const c = 16;
      return polyPath([
        [x0 + c, y0],
        [x0 + bw - c, y0],
        [x0 + bw, y0 + c],
        [x0 + bw, y0 + bh - c],
        [x0 + bw - c, y0 + bh],
        [x0 + c, y0 + bh],
        [x0, y0 + bh - c],
        [x0, y0 + c],
      ]);
    }
    case "diamond_frame": {
      const c = 22;
      return polyPath([
        [cx, y0 - 6],
        [x0 + bw - c, y0 + 4],
        [x0 + bw + 4, cy],
        [x0 + bw - c, y0 + bh - 4],
        [cx, y0 + bh + 6],
        [x0 + c, y0 + bh - 4],
        [x0 - 4, cy],
        [x0 + c, y0 + 4],
      ]);
    }
    case "crest_shield":
      return `M ${x0 + 16},${y0} L ${x0 + bw - 16},${y0} Q ${x0 + bw},${y0} ${x0 + bw},${y0 + 18} L ${x0 + bw},${y0 + bh - 22} Q ${x0 + bw},${y0 + bh} ${cx},${y0 + bh + 8} Q ${x0},${y0 + bh} ${x0},${y0 + bh - 22} L ${x0},${y0 + 18} Q ${x0},${y0} ${x0 + 16},${y0} Z`;
    case "tremble_wave":
      return radialWave(22, 0.06, false, 3.6);
    case "ghost_ripple":
      return radialWave(14, 0.07, false, 3.0);
    case "jagged_dark":
      return radialWave(18, 0.14, true, 3.5);
    case "shadow_drip":
      return radialWave(12, 0.09, false, 3.5);
    case "celestial_aura":
      return radialWave(16, 0.06, false, 3.4);
    case "sunburst_soft":
      return radialWave(24, 0.08, false, 3.2);
    case "magic_rune":
      return polyPath([
        [x0 + 14, y0],
        [cx, y0 - 5],
        [x0 + bw - 14, y0],
        [x0 + bw, y0 + 14],
        [x0 + bw + 5, cy],
        [x0 + bw, y0 + bh - 14],
        [x0 + bw - 14, y0 + bh],
        [cx, y0 + bh + 5],
        [x0 + 14, y0 + bh],
        [x0, y0 + bh - 14],
        [x0 - 5, cy],
        [x0, y0 + 14],
      ]);
    case "electric_pill":
      return radialWave(26, 0.09, true, 3.9);
    case "cosmic_crest":
      return radialWave(8, 0.09, false, 3.3);
    default:
      return superEllipse(3.4);
  }
}
