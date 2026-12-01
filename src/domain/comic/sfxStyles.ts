export interface SfxStyleMeta {
  id: string;
  index: number;
  nameFa: string;
  category: string;
  sampleFa: string;
  keywords: string[];
  gradient: string;
  strokeColor: string;
  strokeWidth: string;
  filterShadow: string;
  transform: string;
  fontFamily?: string;
  letterSpacing?: string;
}

export const SFX_STYLES_20: SfxStyleMeta[] = [
  {
    id: "fire_roar",
    index: 1,
    nameFa: "شعلهٔ خشمگین",
    category: "آتش و انفجار",
    sampleFa: "غُرّش!",
    keywords: ["غرش", "غُرّش", "آتش", "شعله", "زبانه", "سوخت"],
    gradient: "linear-gradient(180deg, #fff9c4 0%, #fb923c 44%, #dc2626 82%, #7f1d1d 100%)",
    strokeColor: "#1a0704",
    strokeWidth: "2px",
    filterShadow:
      "drop-shadow(0 3px 0 #450a0a) drop-shadow(3px 6px 0 #0e1015) drop-shadow(0 0 14px rgba(249,115,22,0.75))",
    transform: "skewX(-9deg) rotate(-6deg)",
  },
  {
    id: "epic_boom",
    index: 2,
    nameFa: "انفجار سهمگین سه‌بعدی",
    category: "آتش و انفجار",
    sampleFa: "بوم!",
    keywords: ["بوم", "انفجار", "کوب", "غوغا", "مهیب", "ترک"],
    gradient: "linear-gradient(180deg, #fef08a 0%, #f59e0b 45%, #b91c1c 100%)",
    strokeColor: "#09090b",
    strokeWidth: "2.4px",
    filterShadow:
      "drop-shadow(2px 2px 0 #7f1d1d) drop-shadow(4px 5px 0 #09090b) drop-shadow(0 12px 22px rgba(0,0,0,0.68))",
    transform: "scale(1.06) skewX(-6deg) rotate(-4deg)",
  },
  {
    id: "dragon_flame",
    index: 3,
    nameFa: "گدازهٔ اژدها",
    category: "آتش و انفجار",
    sampleFa: "فوران!",
    keywords: ["فوران", "شراره", "گدازه", "اخگر", "سده", "تفت"],
    gradient: "linear-gradient(180deg, #ffffff 0%, #fde047 30%, #ea580c 68%, #9a3412 100%)",
    strokeColor: "#290d04",
    strokeWidth: "2px",
    filterShadow:
      "drop-shadow(0 4px 0 #7c2d12) drop-shadow(0 0 18px rgba(251,146,60,0.88)) drop-shadow(0 10px 16px rgba(0,0,0,0.55))",
    transform: "skewX(-11deg) rotate(-5deg)",
  },
  {
    id: "golden_flash",
    index: 4,
    nameFa: "جرقهٔ طلایی",
    category: "آتش و انفجار",
    sampleFa: "جرقه!",
    keywords: ["جرقه", "چرق", "درخش", "تابش", "پرتو", "برق"],
    gradient: "linear-gradient(180deg, #ffffff 0%, #fef9c3 38%, #facc15 72%, #ca8a04 100%)",
    strokeColor: "#422006",
    strokeWidth: "1.8px",
    filterShadow:
      "drop-shadow(0 2px 0 #713f12) drop-shadow(0 0 16px rgba(250,204,21,0.92)) drop-shadow(0 8px 14px rgba(0,0,0,0.45))",
    transform: "rotate(-8deg) scale(1.02)",
  },
  {
    id: "thunder_crack",
    index: 5,
    nameFa: "صاعقهٔ الکتریکی",
    category: "رعد و ضربه",
    sampleFa: "غُرِشِ رعد!",
    keywords: ["رعد", "صاعقه", "آذرخش", "تندر", "شکافت"],
    gradient: "linear-gradient(180deg, #ffffff 0%, #bae6fd 35%, #38bdf8 68%, #1d4ed8 100%)",
    strokeColor: "#0c1e3e",
    strokeWidth: "2px",
    filterShadow:
      "drop-shadow(2px 3px 0 #0f172a) drop-shadow(0 0 18px rgba(56,189,248,0.9)) drop-shadow(0 8px 16px rgba(0,0,0,0.55))",
    transform: "skewX(-14deg) rotate(-7deg)",
  },
  {
    id: "sword_clash",
    index: 6,
    nameFa: "چکاچک فولاد",
    category: "حماسه و فلز",
    sampleFa: "چکاچک!",
    keywords: ["چکاچک", "شمشیر", "تیغ", "خنجر", "فولاد", "نیزه", "برید"],
    gradient:
      "linear-gradient(180deg, #ffffff 0%, #e2e8f0 32%, #94a3b8 54%, #f8fafc 74%, #475569 100%)",
    strokeColor: "#0f172a",
    strokeWidth: "2px",
    filterShadow:
      "drop-shadow(2px 3px 0 #1e293b) drop-shadow(0 0 12px rgba(226,232,240,0.85)) drop-shadow(0 10px 18px rgba(0,0,0,0.6))",
    transform: "skewX(-12deg) rotate(-5deg)",
  },
  {
    id: "iron_forge",
    index: 7,
    nameFa: "پتک و سندان آهنگر",
    category: "حماسه و فلز",
    sampleFa: "دنگ! دنگ!",
    keywords: ["چکش", "پتک", "سندان", "آهن", "دنگ", "کوبش", "ضربه"],
    gradient: "linear-gradient(180deg, #fed7aa 0%, #fb923c 38%, #64748b 70%, #1e293b 100%)",
    strokeColor: "#09090b",
    strokeWidth: "2.2px",
    filterShadow:
      "drop-shadow(3px 4px 0 #09090b) drop-shadow(0 0 12px rgba(251,146,60,0.65)) drop-shadow(0 10px 18px rgba(0,0,0,0.65))",
    transform: "skewX(-5deg) rotate(-3deg)",
  },
  {
    id: "earth_quake",
    index: 8,
    nameFa: "لرزشِ صخره و کوه",
    category: "رعد و ضربه",
    sampleFa: "غُرُنب!",
    keywords: ["لرز", "تکان", "صخره", "سنگ", "غرنب", "غُرُنب", "فرو", "ریخت", "کوه"],
    gradient: "linear-gradient(180deg, #e7e5e4 0%, #a8a29e 42%, #78716c 74%, #44403c 100%)",
    strokeColor: "#1c1917",
    strokeWidth: "2.4px",
    filterShadow:
      "drop-shadow(3px 4px 0 #292524) drop-shadow(5px 7px 0 #0c0a09) drop-shadow(0 12px 20px rgba(0,0,0,0.7))",
    transform: "rotate(2deg) scale(1.04)",
  },
  {
    id: "stone_smash",
    index: 9,
    nameFa: "خُردشدنِ سنگ",
    category: "رعد و ضربه",
    sampleFa: "تَرَق!",
    keywords: ["ترق", "تَرَق", "شکست", "خرد", "خُرد", "کوبید", "پرتاب"],
    gradient: "linear-gradient(180deg, #fef3c7 0%, #d6d3d1 40%, #78716c 76%, #292524 100%)",
    strokeColor: "#0c0a09",
    strokeWidth: "2.2px",
    filterShadow:
      "drop-shadow(2px 4px 0 #44403c) drop-shadow(4px 6px 0 #0c0a09) drop-shadow(0 10px 18px rgba(0,0,0,0.62))",
    transform: "skewX(8deg) rotate(-6deg)",
  },
  {
    id: "magic_sparkle",
    index: 10,
    nameFa: "هالهٔ سروش و نور",
    category: "جادو و نور",
    sampleFa: "دِرَخشش!",
    keywords: ["سروش", "فرشته", "نور", "جادو", "افسون", "سیمرغ", "آسمان", "هاله"],
    gradient: "linear-gradient(180deg, #ffffff 0%, #f5d0fe 36%, #c084fc 70%, #7e22ce 100%)",
    strokeColor: "#3b0764",
    strokeWidth: "1.6px",
    filterShadow:
      "drop-shadow(0 2px 0 #581c87) drop-shadow(0 0 18px rgba(192,132,252,0.95)) drop-shadow(0 8px 16px rgba(59,7,100,0.5))",
    transform: "rotate(-4deg)",
  },
  {
    id: "mystic_echo",
    index: 11,
    nameFa: "پژواکِ فیروزه‌ای",
    category: "جادو و نور",
    sampleFa: "پژواک…",
    keywords: ["پژواک", "ندا", "آوا", "طنین", "زمزمه", "الهام"],
    gradient: "linear-gradient(180deg, #ecfeff 0%, #67e8f9 42%, #06b6d4 76%, #0e7490 100%)",
    strokeColor: "#083344",
    strokeWidth: "1.5px",
    filterShadow:
      "drop-shadow(0 2px 0 #155e75) drop-shadow(0 0 16px rgba(34,211,238,0.88)) drop-shadow(0 8px 14px rgba(0,0,0,0.45))",
    transform: "skewX(-6deg) rotate(-3deg)",
  },
  {
    id: "dark_void",
    index: 12,
    nameFa: "غُرّشِ اهریمنی",
    category: "تاریکی و دیو",
    sampleFa: "غُرّشِ سیاه!",
    keywords: ["اهریمن", "دیو", "تاریک", "دوزخ", "ظلمت", "نعره", "مهیب"],
    gradient: "linear-gradient(180deg, #fda4af 0%, #e11d48 42%, #4c0519 78%, #09090b 100%)",
    strokeColor: "#09090b",
    strokeWidth: "2.2px",
    filterShadow:
      "drop-shadow(3px 4px 0 #09090b) drop-shadow(0 0 16px rgba(225,29,72,0.85)) drop-shadow(0 12px 22px rgba(0,0,0,0.85))",
    transform: "skewX(10deg) rotate(4deg)",
  },
  {
    id: "shadow_hiss",
    index: 13,
    nameFa: "فِس‌فِسِ مار و سایه",
    category: "تاریکی و دیو",
    sampleFa: "فِس‌فِس!",
    keywords: ["فس", "فِس", "مار", "خز", "سایه", "خش", "زهر", "کمین"],
    gradient: "linear-gradient(180deg, #d9f99d 0%, #84cc16 42%, #3f6212 78%, #14532d 100%)",
    strokeColor: "#052e16",
    strokeWidth: "1.8px",
    filterShadow:
      "drop-shadow(2px 3px 0 #052e16) drop-shadow(0 0 14px rgba(132,204,22,0.75)) drop-shadow(0 8px 16px rgba(0,0,0,0.65))",
    transform: "skewX(-15deg) rotate(-4deg)",
  },
  {
    id: "wind_whoosh",
    index: 14,
    nameFa: "هوهوی تندباد",
    category: "طبیعت و باد",
    sampleFa: "هوُووو!",
    keywords: ["باد", "تندباد", "هو", "زوزه", "طوفان", "نسیم", "پرواز", "بال"],
    gradient: "linear-gradient(90deg, #ffffff 0%, #e0f2fe 35%, #7dd3fc 72%, #0284c7 100%)",
    strokeColor: "#0c4a6e",
    strokeWidth: "1.5px",
    filterShadow:
      "drop-shadow(-4px 2px 0 rgba(12,74,110,0.45)) drop-shadow(0 0 14px rgba(125,211,252,0.8))",
    transform: "skewX(-18deg) rotate(-5deg)",
  },
  {
    id: "water_splash",
    index: 15,
    nameFa: "شُرشُر و موجِ آب",
    category: "طبیعت و باد",
    sampleFa: "شِلَپ!",
    keywords: ["آب", "رود", "دریا", "موج", "باران", "شرشر", "شُرشُر", "چشمه", "شلپ"],
    gradient: "linear-gradient(180deg, #ffffff 0%, #7dd3fc 38%, #0ea5e9 72%, #0369a1 100%)",
    strokeColor: "#082f49",
    strokeWidth: "1.7px",
    filterShadow:
      "drop-shadow(0 3px 0 #0c4a6e) drop-shadow(0 0 14px rgba(56,189,248,0.78)) drop-shadow(0 8px 14px rgba(0,0,0,0.45))",
    transform: "rotate(-6deg)",
  },
  {
    id: "ice_shatter",
    index: 16,
    nameFa: "شکستِ یخ و بلور",
    category: "طبیعت و باد",
    sampleFa: "قِژژژ!",
    keywords: ["یخ", "برف", "سرما", "بلور", "قژ", "شیشه", "بوران"],
    gradient: "linear-gradient(180deg, #ffffff 0%, #e0f2fe 30%, #a5f3fc 60%, #0284c7 100%)",
    strokeColor: "#164e63",
    strokeWidth: "1.7px",
    filterShadow:
      "drop-shadow(2px 3px 0 #0e7490) drop-shadow(0 0 16px rgba(165,243,252,0.95)) drop-shadow(0 8px 14px rgba(0,0,0,0.42))",
    transform: "skewX(10deg) rotate(-7deg)",
  },
  {
    id: "arrow_zip",
    index: 17,
    nameFa: "سوتِ تیر و سرعت",
    category: "رعد و ضربه",
    sampleFa: "وِززز!",
    keywords: ["تیر", "کمان", "وز", "وِز", "سوت", "شیهه", "جهش", "پرش", "سریع"],
    gradient: "linear-gradient(90deg, #fef08a 0%, #fde047 35%, #f97316 75%, #dc2626 100%)",
    strokeColor: "#18181b",
    strokeWidth: "1.8px",
    filterShadow: "drop-shadow(-5px 2px 0 #18181b) drop-shadow(0 6px 12px rgba(0,0,0,0.5))",
    transform: "skewX(-20deg) rotate(-8deg)",
  },
  {
    id: "hoof_gallop",
    index: 18,
    nameFa: "تاخت و کوبشِ سُم",
    category: "حماسه و فلز",
    sampleFa: "تَق‌تَق!",
    keywords: ["اسب", "تاخت", "سم", "سُم", "تق", "گام", "لشکر", "طبل", "کوس"],
    gradient: "linear-gradient(180deg, #fde68a 0%, #d97706 46%, #92400e 82%, #451a03 100%)",
    strokeColor: "#1c1917",
    strokeWidth: "2px",
    filterShadow: "drop-shadow(3px 4px 0 #292524) drop-shadow(0 10px 18px rgba(0,0,0,0.62))",
    transform: "skewX(-10deg) rotate(-3deg)",
  },
  {
    id: "royal_trumpet",
    index: 19,
    nameFa: "شیپورِ شاهانه و پیروزی",
    category: "حماسه و فلز",
    sampleFa: "هلهله!",
    keywords: ["شیپور", "کرنا", "هلهله", "شادی", "جشن", "تاج", "پیروزی", "کف"],
    gradient: "linear-gradient(180deg, #fffbeb 0%, #fde68a 34%, #f59e0b 68%, #b45309 100%)",
    strokeColor: "#451a03",
    strokeWidth: "1.9px",
    filterShadow:
      "drop-shadow(0 3px 0 #78350f) drop-shadow(0 0 18px rgba(245,158,11,0.85)) drop-shadow(0 10px 18px rgba(0,0,0,0.55))",
    transform: "rotate(-4deg) scale(1.03)",
  },
  {
    id: "bell_chime",
    index: 20,
    nameFa: "زنگِ سپیده‌دم و آرامش",
    category: "جادو و نور",
    sampleFa: "دینگ…",
    keywords: ["زنگ", "دینگ", "سپیده", "صبح", "آواز", "پرنده", "چلچله", "خش‌خشِ برگ"],
    gradient: "linear-gradient(180deg, #ffffff 0%, #fce7f3 36%, #f472b6 72%, #be185d 100%)",
    strokeColor: "#500724",
    strokeWidth: "1.5px",
    filterShadow:
      "drop-shadow(0 2px 0 #831843) drop-shadow(0 0 16px rgba(244,114,182,0.85)) drop-shadow(0 8px 14px rgba(0,0,0,0.42))",
    transform: "rotate(-5deg)",
  },
];

export function getSfxStyleMeta(id?: string): SfxStyleMeta {
  return SFX_STYLES_20.find((s) => s.id === id) || SFX_STYLES_20[0];
}

export function detectSfxStyle(sfxText?: string): SfxStyleMeta {
  if (!sfxText) return SFX_STYLES_20[0];
  const normalized = sfxText.replace(/[\u064B-\u065F\u0670]/g, "").trim();
  for (const style of SFX_STYLES_20) {
    for (const kw of style.keywords) {
      const cleanKw = kw.replace(/[\u064B-\u065F\u0670]/g, "");
      if (normalized.includes(cleanKw)) {
        return style;
      }
    }
  }
  // Deterministic variety fallback based on text hash
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) | 0;
  }
  return SFX_STYLES_20[Math.abs(hash) % SFX_STYLES_20.length];
}

export function generateSfxStylesCss(): string {
  return SFX_STYLES_20.map(
    (s) =>
      `.sfx-text.sfx-style-${s.id} { background: ${s.gradient}; -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; -webkit-text-stroke: ${s.strokeWidth} ${s.strokeColor}; filter: ${s.filterShadow}; transform: ${s.transform}; }`,
  ).join("\n");
}
