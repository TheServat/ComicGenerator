import {
  AspectRatio,
  FlowBundleLocation,
  FlowBundleTrailer,
  MasterPlan,
  ProjectConfig,
} from "./types";

interface CameraShotSpec {
  id: string;
  label: string;
  directive: string;
  preferredRatios?: AspectRatio[];
  requiresCharacters?: boolean;
}

const CAMERA_SHOTS: CameraShotSpec[] = [
  {
    id: "low_angle_hero",
    label: "Low-Angle Monumental Shot",
    directive: "Low-angle upward perspective emphasizing heroic scale and depth.",
    preferredRatios: ["3:4", "9:16"],
  },
  {
    id: "high_angle_aerial",
    label: "High-Angle Sweeping Vista",
    directive: "High-angle sweeping perspective with vast spatial depth and atmospheric haze.",
    preferredRatios: ["16:9", "4:3"],
  },
  {
    id: "dutch_angle_action",
    label: "Dynamic Tilted Angle",
    directive: "Subtle 14-degree tilted Dutch-angle framing adding dramatic momentum.",
    preferredRatios: ["16:9", "4:3", "3:4"],
  },
  {
    id: "macro_eyes_closeup",
    label: "Expressive Close-Up",
    directive: "Tight cinematic close-up with shallow depth of field and crisp rim lighting.",
    preferredRatios: ["1:1", "4:3"],
    requiresCharacters: true,
  },
  {
    id: "over_shoulder_tension",
    label: "Over-the-Shoulder Depth Shot",
    directive: "Over-the-shoulder framing with soft foreground depth leading to the focal subject.",
    preferredRatios: ["4:3", "16:9", "3:4"],
    requiresCharacters: true,
  },
  {
    id: "profile_silhouette",
    label: "Backlit Side-Profile Shot",
    directive: "Dramatic side-profile composition with crisp backlit rim-lighting.",
    preferredRatios: ["1:1", "3:4", "16:9"],
    requiresCharacters: true,
  },
  {
    id: "worms_eye_towering",
    label: "Ground-Level Upward Shot",
    directive: "Dramatic ground-level upward angle emphasizing towering vertical scale.",
    preferredRatios: ["9:16", "3:4"],
  },
  {
    id: "tracking_side_wide",
    label: "Cinematic Wide Tracking Shot",
    directive: "Wide lateral composition with layered foreground, midground, and distant horizon.",
    preferredRatios: ["16:9", "4:3"],
  },
  {
    id: "three_quarter_mid",
    label: "Three-Quarter Dramatic Medium",
    directive:
      "Three-quarter medium framing capturing expressive posture and environmental context.",
    preferredRatios: ["3:4", "1:1", "4:3"],
    requiresCharacters: true,
  },
  {
    id: "foreground_frame",
    label: "Foreground-Framed Depth Shot",
    directive: "Natural foreground elements framing the central scene for deep parallax.",
    preferredRatios: ["4:3", "3:4", "16:9"],
  },
];

interface LocationTemplate {
  id: string;
  name: string;
  keywords: RegExp;
  visualAnchor: string;
  shortAnchor: string;
  referencePrompt: string;
}

const LOCATION_CATALOG: LocationTemplate[] = [
  {
    id: "loc_alborz",
    name: "Alborz Sacred Mountain Range",
    keywords: /alborz|mountain|peak|cliff|valley|snow|ridge|cedar/i,
    visualAnchor:
      "Alborz landmark: twin snow-capped peaks with a curved obsidian ridge on the left and terraced cedar valleys below.",
    shortAnchor: "Curved dark-obsidian ridge visible on the left side of Alborz.",
    referencePrompt:
      "Master environment concept art reference sheet (no characters, no text, no borders): Iconic Alborz Mountain range of ancient Persia — twin jagged snow-capped granite peaks with a distinctive curved obsidian ridge on the left, sunlit emerald cedar valleys below, golden mist drifting through the central pass, vibrant modern adventure graphic novel art for ages 10-16, crisp ink linework.",
  },
  {
    id: "loc_ahriman_chasm",
    name: "Shadow Chasm of Ahriman",
    keywords: /ahriman|demon|div|shadow|volcanic|obsidian|abyss/i,
    visualAnchor:
      "Shadow Chasm setting: cracked dark-basalt canyon with jagged obsidian spires and purple-dark mist.",
    shortAnchor: "Jagged obsidian spires and glowing amber fissures in the dark canyon.",
    referencePrompt:
      "Master environment concept art reference sheet (no characters, no text, no borders): Mythic shadow volcanic canyon of Ahriman — cracked dark-basalt gorge with dramatic jagged obsidian spires, glowing amber-crimson magma streams, swirling purple-dark mist and embers, vibrant modern adventure graphic novel art for ages 10-16, crisp ink linework.",
  },
  {
    id: "loc_persian_court",
    name: "Ancient Persian Royal Court",
    keywords: /throne|palace|court|royal terrace|columns|hall|council|jamshid|fereydun/i,
    visualAnchor:
      "Persian Royal Court setting: carved limestone terrace with bull-headed columns, bronze braziers, and crimson-gold banners.",
    shortAnchor: "Fluted bull-headed limestone columns and bronze braziers of the Royal Court.",
    referencePrompt:
      "Master environment concept art reference sheet (no characters, no text, no borders): Ancient Persian epic royal stone terrace palace with fluted bull-headed limestone columns, glowing bronze fire braziers, crimson-and-gold banners, sweeping mountain horizon behind, vibrant modern adventure graphic novel art for ages 10-16, crisp ink linework.",
  },
  {
    id: "loc_damavand",
    name: "Mount Damavand & Cavern",
    keywords: /damavand|chain|zahhak|cavern|forge|anvil|kaveh/i,
    visualAnchor:
      "Mount Damavand landmark: colossal solitary snow-crowned conical volcanic peak with craggy basalt cliffs.",
    shortAnchor: "Solitary snow-crowned conical silhouette of Mount Damavand on the horizon.",
    referencePrompt:
      "Master environment concept art reference sheet (no characters, no text, no borders): Colossal solitary snow-crowned volcanic peak of Mount Damavand piercing storm clouds, craggy dark basalt cliffs and ancient cavern entrance, dramatic lightning glow, vibrant modern adventure graphic novel art for ages 10-16, crisp ink linework.",
  },
];

const INDOOR_OR_MACRO_RE =
  /\b(macro|close-up|inside|chamber|dungeon|kitchen|tent|library|forge|workshop|shelter|armory|hallway|corridor|indoor|alcove|brazier|anvil|table|hearth|cradle)\b/i;

const FOREIGN_REGION_RE =
  /\b(yemen|desert|dunes|sea|ship|ocean|coastal|kabul|zabolestan|steppe|turan|arvand)\b/i;

const COSMIC_ONLY_RE = /\b(cosmic|universe|nebula|galaxy|starlight)\b/i;

/**
 * Selects a varied, non-repeating cinematic camera shot for a panel,
 * avoiding repeating the previous panel's camera angle and respecting whether characters appear.
 */
export function selectPanelCameraShot(
  pageNumber: number,
  panelIndex: number,
  aspectRatio: AspectRatio,
  previousShotId?: string,
  hasCharacters = true,
  rawPrompt = "",
): CameraShotSpec {
  const candidates = CAMERA_SHOTS.filter((s) => hasCharacters || !s.requiresCharacters);
  const ratioMatched = candidates.filter(
    (s) => !s.preferredRatios || s.preferredRatios.includes(aspectRatio),
  );
  const basePool = ratioMatched.length > 0 ? ratioMatched : candidates;

  const isFrontFacing =
    /(front-three-quarter|facing straight|facing forward|straight toward the viewer|front portrait|three-quarter)/i.test(
      rawPrompt,
    );
  const isCloseUpOrPortrait = /(close-up|macro|portrait)/i.test(rawPrompt);
  const isWideOrFullBody = /(wide|panorama|panoramic|vista|full-body)/i.test(rawPrompt);
  const isLowAngle = /(low-angle|ground-level)/i.test(rawPrompt);
  const isHighAngle = /(high-angle|aerial|looking down|facing downward)/i.test(rawPrompt);

  const compatible = basePool.filter((s) => {
    if (s.id === "profile_silhouette" && isFrontFacing) return false;
    if (s.id === "over_shoulder_tension" && isCloseUpOrPortrait) return false;
    if ((s.id === "tracking_side_wide" || s.id === "high_angle_aerial") && isCloseUpOrPortrait) {
      return false;
    }
    if (s.id === "macro_eyes_closeup" && isWideOrFullBody) return false;
    if (s.id === "high_angle_aerial" && isLowAngle) return false;
    if ((s.id === "low_angle_hero" || s.id === "worms_eye_towering") && isHighAngle) return false;
    return true;
  });

  const fallbackAll = candidates.filter((s) => {
    if (s.id === "profile_silhouette" && isFrontFacing) return false;
    if (s.id === "over_shoulder_tension" && isCloseUpOrPortrait) return false;
    if ((s.id === "tracking_side_wide" || s.id === "high_angle_aerial") && isCloseUpOrPortrait) {
      return false;
    }
    if (s.id === "macro_eyes_closeup" && isWideOrFullBody) return false;
    return true;
  });

  const pool = compatible.length > 0 ? compatible : fallbackAll.length > 0 ? fallbackAll : basePool;
  const seed = Math.abs(pageNumber * 7 + panelIndex * 3);
  let chosen = pool[seed % pool.length];
  if (previousShotId && chosen.id === previousShotId && pool.length > 1) {
    chosen = pool[(seed + 1) % pool.length];
  }
  return chosen;
}

/**
 * Detects the canonical recurring location for a panel while avoiding
 * mismatching indoor/macro, cosmic, or foreign-region scenes.
 */
export function matchPanelLocation(
  imagePrompt: string,
  continuityNote: string,
): LocationTemplate | undefined {
  const haystack = `${imagePrompt} ${continuityNote}`;

  if (
    COSMIC_ONLY_RE.test(haystack) &&
    !/\b(alborz|mountain|peak|palace|court|damavand)\b/i.test(haystack)
  ) {
    return undefined;
  }

  const isIndoorOrMacro = INDOOR_OR_MACRO_RE.test(imagePrompt);
  const isForeignRegion = FOREIGN_REGION_RE.test(haystack) && !/\balborz\b/i.test(continuityNote);
  const isPrimitiveSettlement =
    /\b(hut|huts|lodge|lodges|cabin|stacked-stone|rough-stone|primitive|boulder seat|unhewn|pioneer)\b/i.test(
      haystack,
    );

  for (const loc of LOCATION_CATALOG) {
    if (!loc.keywords.test(haystack)) continue;
    if ((loc.id === "loc_alborz" || loc.id === "loc_damavand") && isIndoorOrMacro) continue;
    if (loc.id === "loc_alborz" && isForeignRegion) continue;
    if (loc.id === "loc_persian_court" && isPrimitiveSettlement) continue;
    return loc;
  }
  return undefined;
}

/**
 * Extracts the set of recurring canonical locations used in a volume.
 */
export function buildVolumeLocations(plan: MasterPlan): FlowBundleLocation[] {
  const usedIds = new Set<string>();
  for (const page of plan.pages) {
    for (const panel of page.panels) {
      const loc = matchPanelLocation(panel.imagePrompt, panel.continuityNote);
      if (loc) usedIds.add(loc.id);
    }
  }
  if (usedIds.size === 0) {
    usedIds.add("loc_alborz");
  }
  return LOCATION_CATALOG.filter((loc) => usedIds.has(loc.id)).map((loc) => ({
    id: loc.id,
    name: loc.name,
    visualAnchor: loc.visualAnchor,
    referencePrompt: loc.referencePrompt,
  }));
}

/**
 * Strips generic repetitive shot phrasing and builds a crisp, scene-first,
 * non-redundant visual prompt with appropriate camera & location cues.
 */
export function enrichPanelPrompt(
  rawPrompt: string,
  shot: CameraShotSpec,
  location?: LocationTemplate,
  hasCharacters = true,
): string {
  const cleaned = rawPrompt
    .replace(
      /\b(Wide establishing comic shot|Medium dramatic over-the-shoulder shot|Tight emotional close-up|Medium comic shot)\.\s*/gi,
      "",
    )
    .trim();

  let locPart = "";
  if (location) {
    const alreadyDescribed =
      (location.id === "loc_alborz" &&
        /alborz/i.test(cleaned) &&
        /snow-capped|twin/i.test(cleaned)) ||
      (location.id === "loc_damavand" &&
        /damavand/i.test(cleaned) &&
        /snow|conical/i.test(cleaned)) ||
      (location.id === "loc_persian_court" &&
        /columns/i.test(cleaned) &&
        /terrace|palace|court/i.test(cleaned)) ||
      (location.id === "loc_ahriman_chasm" &&
        /obsidian/i.test(cleaned) &&
        /canyon|chasm|gorge/i.test(cleaned));
    locPart = ` ${alreadyDescribed ? location.shortAnchor : location.visualAnchor}`;
  }

  const isCloseUp = /\b(macro|close-up)\b/i.test(cleaned);
  const cameraPart = isCloseUp ? "" : ` ${shot.directive}`;
  const headroomPart = hasCharacters ? " Generous headroom above heads and crowns." : "";
  return `${cleaned}${cameraPart}${locPart}${headroomPart} Full-bleed borderless graphic novel artwork.`;
}

/**
 * Builds an 8-part seamless 64-second cinematic Book Trailer (8 x 8s native Google Veo 3 / Flow SceneBuilder clips)
 * where each clip chains smoothly from the previous clip via Extend / Jump To continuity, plus a unified 64s master prompt.
 */
export function buildBookTrailerSpec(
  plan: MasterPlan,
  config: ProjectConfig,
  locations: FlowBundleLocation[],
): FlowBundleTrailer {
  const allChars = plan.characterBible.map((c) => c.name);
  const hero = allChars[0] || "the Persian hero";
  const ally = allChars[1] || hero;
  const successor =
    plan.characterBible.find((c) => /hushang|tahmuras|feridun|rostam|zal/i.test(c.name))?.name ||
    allChars[2] ||
    ally;
  const mentor =
    plan.characterBible.find((c) => /soroush|angel|simurgh|mobed/i.test(c.name))?.name || ally;
  const antagonist =
    plan.characterBible.find((c) => /ahriman|demon|zahhak|div/i.test(c.name))?.name ||
    "the shadow force";

  const primaryLoc = locations[0];
  const darkLoc = locations.find((l) => /chasm|ahriman|volcanic|dark/i.test(l.id)) || primaryLoc;
  const courtLoc = locations.find((l) => /court|palace|hall/i.test(l.id)) || primaryLoc;

  const poemAt = (ratio: number) => {
    const idx = Math.min(plan.pages.length - 1, Math.max(0, Math.floor(plan.pages.length * ratio)));
    const p = plan.pages[idx]?.shahnamehPoem;
    return p ? `${p.hemistich1} — ${p.hemistich2}` : plan.volumeTitle;
  };

  // Pick real 16:9 (or matching story) panels so Google Flow "Frames to Video" stays 100% visually locked
  const allPanelRecords = plan.pages.flatMap((pg) =>
    pg.panels.map((pan) => ({
      id: pan.fileName.replace(/\.png$/i, ""),
      ratio: pan.aspectRatio,
      chars: pan.charactersToTag,
      text: `${pan.imagePrompt} ${pan.continuityNote}`,
    })),
  );
  const widePanels = allPanelRecords.filter((p) => p.ratio === "16:9");
  const panelPool = widePanels.length >= 8 ? widePanels : allPanelRecords;
  const startPanelAt = (ratio: number) => {
    if (!panelPool.length) return "p01_1";
    const idx = Math.min(
      panelPool.length - 1,
      Math.max(0, Math.floor((panelPool.length - 1) * ratio)),
    );
    return panelPool[idx].id;
  };
  const findActPanel = (textRe: RegExp, charName?: string, fallbackRatio = 0.5) => {
    for (const pool of [widePanels, allPanelRecords]) {
      const match = pool.find(
        (p) => textRe.test(p.text) && (!charName || p.chars.includes(charName)),
      );
      if (match) return match.id;
    }
    if (charName) {
      for (const pool of [widePanels, allPanelRecords]) {
        const byChar = pool.find((p) => p.chars.includes(charName));
        if (byChar) return byChar.id;
      }
    }
    return startPanelAt(fallbackRatio);
  };

  const part1Start = startPanelAt(0.02);
  const part2Start = findActPanel(/feast|harmony|terrace|throne|garden/i, ally, 0.16);
  const part3Start = findActPanel(/chasm|obsidian|volcanic|ember|abyss/i, antagonist, 0.32);
  const part4Start = findActPanel(/\b(soroush|angel)\b/i, undefined, 0.48);
  const part5Start = findActPanel(/council|map|oath|rally|banner|army/i, successor, 0.62);
  const part6Start = findActPanel(/\bflint\b/i, undefined, 0.76);
  const part7Start = findActPanel(/climax|charge|defeat|victory|thunder|clash/i, successor, 0.88);

  const visualContinuityLock =
    "Visual Continuity Lock: Identical 2.5D animated graphic-novel style across all 8 clips — warm golden-amber rim lighting, deep sapphire shadows, crisp ink linework, subtle 24fps filmic motion blur, matching 35mm anamorphic lens. Zero on-screen text, zero speech bubbles, zero borders.";
  const audioRule = (sfx: string) =>
    `Audio: subtle diegetic ambient sound only (${sfx}) — STRICTLY NO background music, NO soundtrack, NO narration, NO speech.`;
  const styleLead = `${config.masterStyle} ${visualContinuityLock}`;

  const clips: FlowBundleTrailer["clips"] = [
    {
      id: "trailer_part_1",
      partNumber: 1,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 1 (00:00–00:08): Cosmic Dawn & Ancient Alborz",
      flowTransitionMode: "frames_to_video",
      startFramePanelId: part1Start,
      locationId: primaryLoc?.id,
      charactersToUse: [hero],
      narrationVoiceover: poemAt(0),
      ambientSfxCue: "soft high-altitude mountain wind and distant eagle cry",
      musicCue: "00:00–00:08: Solo haunting Persian ney flute over deep cosmic sub-bass swell.",
      endFrameCue:
        "Smooth slow forward glide into golden mist (clean 0.4s dissolve out into Act 2).",
      videoPrompt: `Animate from the uploaded start keyframe panel (${part1Start}.png). ${styleLead} Seconds 0–4: Slow sweeping aerial drone glide parting sapphire dawn clouds over ${primaryLoc?.visualAnchor || "snow-capped ancient Persian mountain peaks at golden sunrise"}. Seconds 5–8: Gentle forward push-in through drifting amber mist as sunbeams illuminate the terraced cedar valleys below. ${audioRule("soft high-altitude mountain wind and distant birds")}`,
    },
    {
      id: "trailer_part_2",
      partNumber: 2,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 2 (00:08–00:16): The Golden Age & Heroes",
      flowTransitionMode: "frames_to_video",
      startFramePanelId: part2Start,
      continuesFrom: "trailer_part_1",
      locationId: courtLoc?.id,
      charactersToUse: Array.from(new Set([hero, ally])),
      narrationVoiceover: poemAt(0.16),
      ambientSfxCue: "gentle mountain breeze, rustling cedar leaves, warm distant hearth",
      musicCue:
        "00:08–00:16: Warm santur arpeggios and kamancheh strings join the ney with noble wonder.",
      endFrameCue:
        "Slow orbit behind hero looking toward darkening horizon (motivated cut on bass hit into Act 3).",
      videoPrompt: `Animate from the uploaded start keyframe panel (${part2Start}.png) with identical golden-hour lighting to Act 1. ${styleLead} Seconds 0–4: Subtle living-illustration camera drift across the sunlit terrace where ${hero} and ${ally} stand in radiant harmony, cloaks and hair swaying naturally in the breeze. Seconds 5–8: Slow heroic arc-shot around ${hero}'s noble profile as a distant dark cloud creeps across the far sky. ${audioRule("gentle breeze and soft cloth rustle")}`,
    },
    {
      id: "trailer_part_3",
      partNumber: 3,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 3 (00:16–00:24): Awakening of the Shadow",
      flowTransitionMode: "frames_to_video",
      startFramePanelId: part3Start,
      continuesFrom: "trailer_part_2",
      locationId: darkLoc?.id,
      charactersToUse: [antagonist],
      narrationVoiceover: poemAt(0.32),
      ambientSfxCue: "deep cavern rumble, crackling volcanic ash, distant low thunder",
      musicCue:
        "00:16–00:24: Sudden low brass braaam, rumbling volcanic bass, and ominous percussion.",
      endFrameCue:
        "Tight push-in on glowing crimson eyes piercing dark smoke (clean flash-cut into Act 4).",
      videoPrompt: `Animate from the uploaded start keyframe panel (${part3Start}.png). ${styleLead} Seconds 0–4: Slow descending tracking shot through rising crimson-violet embers in ${darkLoc?.visualAnchor || "a cavernous obsidian volcanic gorge"} as ${antagonist} looms out of shadow. Seconds 5–8: Tense slow push-in toward ${antagonist}'s glowing eyes igniting with dark resolve. ${audioRule("deep subterranean rumble and crackling embers")}`,
    },
    {
      id: "trailer_part_4",
      partNumber: 4,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 4 (00:24–00:32): The Celestial Warning",
      flowTransitionMode: "frames_to_video",
      startFramePanelId: part4Start,
      continuesFrom: "trailer_part_3",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([mentor, ally])),
      narrationVoiceover: poemAt(0.48),
      ambientSfxCue: "shimmering celestial wind chime, rushing storm gusts",
      musicCue:
        "00:24–00:32: Ethereal choir shimmer breaking the dark bass, followed by tense heartbeat drums.",
      endFrameCue:
        "Luminous starlight particles drift across foreground lens (0.4s light-wipe dissolve into Act 5).",
      videoPrompt: `Animate from the uploaded start keyframe panel (${part4Start}.png). ${styleLead} Seconds 0–4: Radiant beam of silver-gold starlight descends through storm clouds as ${mentor} appears before ${ally} on a windswept ridge, robes and luminous aura gently billowing. Seconds 5–8: Emotional medium push-in as ${ally} steels their gaze while glowing starlight particles drift past the camera. ${audioRule("shimmering wind and soft celestial chime")}`,
    },
    {
      id: "trailer_part_5",
      partNumber: 5,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 5 (00:32–00:40): Storm & Sacred Oath",
      flowTransitionMode: "frames_to_video",
      startFramePanelId: part5Start,
      continuesFrom: "trailer_part_4",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([hero, successor])),
      narrationVoiceover: poemAt(0.62),
      ambientSfxCue: "whipping mountain storm wind, flapping banners, distant thunder roll",
      musicCue:
        "00:32–00:40: Driving Persian daf and tombak war-drums accelerate beneath soaring cello ostinato.",
      endFrameCue:
        "Hero steps forward into amber torchlight (rhythmic cut on drum impact into Act 6).",
      videoPrompt: `Animate from the uploaded start keyframe panel (${part5Start}.png). ${styleLead} Seconds 0–4: Low-angle slow push-in on ${hero} and ${successor} standing resolute against whipping wind and distant lightning, banners snapping heroically. Seconds 5–8: Intense medium close-up as ${successor} raises their chin in a solemn oath, eyes reflecting warm amber torchlight. ${audioRule("whipping storm wind and snapping fabric banners")}`,
    },
    {
      id: "trailer_part_6",
      partNumber: 6,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 6 (00:40–00:48): The Spark of Fire & Courage",
      flowTransitionMode: "frames_to_video",
      startFramePanelId: part6Start,
      continuesFrom: "trailer_part_5",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([successor, antagonist])),
      narrationVoiceover: poemAt(0.76),
      ambientSfxCue: "sharp flint-stone strike, explosive whoosh of roaring golden flames",
      musicCue: "00:40–00:48: Explosive orchestral brass fanfare with blazing cymbal swell.",
      endFrameCue: "Golden fire wave sweeps across frame (clean flame-wipe transition into Act 7).",
      videoPrompt: `Animate from the uploaded start keyframe panel (${part6Start}.png). ${styleLead} Seconds 0–4: Dynamic slow-motion burst as ${successor} leaps into action amid rocky crags, a dazzling shower of golden sparks erupting from colliding flint and illuminating the canyon in warm orange light. Seconds 5–8: Swirling ribbons of luminous golden fire push back the encroaching dark mist of ${antagonist}. ${audioRule("sharp flint spark strike and roaring fire whoosh")}`,
    },
    {
      id: "trailer_part_7",
      partNumber: 7,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 7 (00:48–00:56): Grand Epic Climax",
      flowTransitionMode: "frames_to_video",
      startFramePanelId: part7Start,
      continuesFrom: "trailer_part_6",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([hero, successor, antagonist])),
      narrationVoiceover: poemAt(0.88),
      ambientSfxCue: "whoosh of heroic energy, breaking storm clouds, triumphant wind rush",
      musicCue:
        "00:48–00:56: Full symphonic orchestra, heroic Persian horns, and thundering war-drums at peak crescendo.",
      endFrameCue:
        "Storm clouds break into golden sunrise (0.5s smooth crossfade into Act 8 finale).",
      videoPrompt: `Animate from the uploaded start keyframe panel (${part7Start}.png). ${styleLead} Seconds 0–4: Sweeping cinematic crane shot over a monumental clash of golden light against swirling dark shadow, ${successor} and ${hero} leading the charge with luminous energy trails (heroic mythic adventure tone for young readers). Seconds 5–8: Dark storm clouds part as radiant golden dawn floods the valley and ${antagonist}'s shadows dissolve. ${audioRule("rushing wind and crackling light energy")}`,
    },
    {
      id: "trailer_part_8",
      partNumber: 8,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 8 (00:56–01:04): Iconic Finale & Title Reveal",
      flowTransitionMode: "frames_to_video",
      startFramePanelId: "p01_1",
      continuesFrom: "trailer_part_7",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([hero, successor])),
      narrationVoiceover: poemAt(1),
      ambientSfxCue: "gentle triumphant breeze and soft shimmering golden embers",
      musicCue:
        "00:56–01:04: Resonant Persian santur and solitary deep gong fading into a warm heroic chord.",
      endTitleCard: `${config.seriesTitle} | ${plan.volumeTitle}`,
      endFrameCue:
        "Golden embers drift upward into a clean dark obsidian backdrop (01:01–01:04) for the metallic-gold book title card.",
      videoPrompt: `Animate from the uploaded cover artwork (${startPanelAt(0.98)}.png or p01_1.png). ${styleLead} Seconds 0–4: Majestic slow pull-back revealing ${hero} and ${successor} standing victorious atop the sunlit twin peaks of ${primaryLoc?.name || "Mount Alborz"}, golden banners and embers rising into a clear sapphire sky. Seconds 5–8: Camera tilts gently upward into drifting golden sparks that darken smoothly into a sleek obsidian finish ready for the book title overlay. ${audioRule("soft triumphant mountain breeze")}`,
    },
  ];

  const masterMusicPrompt = [
    `64-second continuous cinematic Persian epic orchestral trailer soundtrack (100% seamless single track, no abrupt restarts, 96 BPM accelerating to 118 BPM, D minor to D major heroic resolution):`,
    `00:00–00:08: Haunting solo Persian ney flute over deep atmospheric sub-bass drone.`,
    `00:08–00:16: Warm santur arpeggios and emotional kamancheh strings enter with noble wonder.`,
    `00:16–00:24: Sudden deep cinematic brass braaam, dark cello ostinato, rumbling volcanic low percussion.`,
    `00:24–00:32: Ethereal shimmering choir chord pierces the darkness, joined by tense heartbeat daf pulses.`,
    `00:32–00:40: Driving Persian daf and tombak war-drums build momentum under soaring strings.`,
    `00:40–00:48: Explosive brass fanfare, blazing cymbal swell, heroic rhythmic energy.`,
    `00:48–00:56: Full symphonic orchestra, heroic Persian horns, and thundering war-drums at maximum emotional climax.`,
    `00:56–01:04: Grand resonant gong hit resolving into a warm triumphant santur chord and clean 2-second fade-out.`,
  ].join(" ");

  const masterVoiceoverScript = [
    `# Continuous 64-Second Persian Narrator Voiceover (record/generate as ONE single audio track so voice tone & acoustics never break)`,
    `[00:01–00:08] (آرام، اسطوره‌ای و پرشکوه): «${clips[0].narrationVoiceover}»`,
    `[00:09–00:15] (گرم و امیدوار): «در سپیده‌دمِ جهان، بر فرازِ البرزِ سپیدپوش، نخستین پادشاهیِ داد و دوستی آغاز شد…»`,
    `[00:17–00:23] (تیره، بم و رازآلود): «اما در ژرفای تاریکی، حسدِ اهریمن بیدار شد تا نورِ جهان را خاموش کند!»`,
    `[00:25–00:31] (نورانی و پرهیجان): «تا آنکه فرشتهٔ سروش از آسمان فرود آمد و زنگِ خطر را به صدا درآورد…»`,
    `[00:33–00:39] (استوار و حماسی): «سوگند بر قلهٔ کوه بسته شد؛ نبردِ روشنایی و تاریکی آغاز گردید!»`,
    `[00:41–00:48] (پرشتاب و پرانرژی): «جرقه‌ای از دلِ سنگ جهید… و آتش، هدیهٔ جاودانِ خرد، شب را شکافت!»`,
    `[00:49–00:55] (اوج حماسی): «${clips[6].narrationVoiceover}»`,
    `[00:57–01:03] (باوقار و ماندگار): «${config.seriesTitle} — ${plan.volumeTitle}. حماسهٔ جاودانِ ایران، این‌بار به شکلی که هرگز ندیده‌اید!»`,
  ].join("\n");

  const ffmpegAssemblyTemplate =
    `# Step 1: Concatenate 8 Veo clips with smooth 0.4s cinematic crossfades (strip Veo's choppy audio)\n` +
    `# Step 2: Mix ONE continuous 64s master_music.mp3 (at 38% volume) + ONE continuous 64s master_vo.mp3 (at 100%)\n` +
    `ffmpeg -i clip1.mp4 -i clip2.mp4 -i clip3.mp4 -i clip4.mp4 -i clip5.mp4 -i clip6.mp4 -i clip7.mp4 -i clip8.mp4 -i master_music.mp3 -i master_vo.mp3 ` +
    `-filter_complex "[0:v][1:v]xfade=transition=fade:duration=0.4:offset=7.6[v1];[v1][2:v]xfade=transition=fade:duration=0.4:offset=15.2[v2];[v2][3:v]xfade=transition=fade:duration=0.4:offset=22.8[v3];[v3][4:v]xfade=transition=fade:duration=0.4:offset=30.4[v4];[v4][5:v]xfade=transition=fade:duration=0.4:offset=38.0[v5];[v5][6:v]xfade=transition=fade:duration=0.4:offset=45.6[v6];[v6][7:v]xfade=transition=fade:duration=0.4:offset=53.2[vout];[8:a]volume=0.38[bgm];[9:a]volume=1.0[vo];[bgm][vo]amix=inputs=2:duration=longest:normalize=0[aout]" ` +
    `-map "[vout]" -map "[aout]" -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k trailer_64s_master.mp4`;

  const masterVideoPrompt = [
    `64-SECOND SEAMLESS GRAPHIC NOVEL TRAILER — ${config.seriesTitle}: ${plan.volumeTitle} (16:9, 8 x 8s Frames-to-Video Google Flow Veo 3 sequence + 1 continuous 64s music track + 1 continuous 64s Persian VO).`,
    visualContinuityLock,
    ...clips.map(
      (c) =>
        `[${c.title}] StartFrame: ${c.startFramePanelId}.png | Characters: ${c.charactersToUse.join(", ")} | AmbientSFX: ${c.ambientSfxCue}`,
    ),
    `End Title Card Overlay (added in edit at 01:01–01:04): ${config.seriesTitle} — ${plan.volumeTitle} (${config.issueBadge}).`,
  ].join("\n");

  return {
    title: `${config.seriesTitle} — ${plan.volumeTitle} (Official 64s Cinema Trailer)`,
    totalDurationSeconds: 64,
    aspectRatio: "16:9",
    visualContinuityLock,
    flowSceneBuilderGuide:
      "HOW TO PREVENT ARTIFICIAL CUTS & BROKEN AUDIO: 1) VISUAL LOCK: In Google Flow, use 'Frames to Video' and upload each clip's exact `startFramePanelId` PNG (from output/panels/) + Character Ingredients so lighting, faces, and art style stay 100% identical across all 8 clips. 2) AUDIO LOCK: Every clip prompt forbids Veo from generating music/speech (subtle ambient only). Instead, generate ONE continuous 64s soundtrack using `audioProduction.masterMusicPrompt` (Google Lyria / MusicFX / Suno) and ONE continuous 64s Persian voiceover using `audioProduction.masterVoiceoverScript` (Gemini TTS / ElevenLabs / studio). 3) FINAL FUSION: Combine the 8 clips (0.4s crossfades) + 1 continuous music track + 1 continuous VO in CapCut/Premiere or with `audioProduction.ffmpegAssemblyTemplate`.",
    audioProduction: {
      strategy:
        "Never rely on Veo's per-clip 8s auto-music. Generate 8 visually-locked Frames-to-Video clips (ambient SFX only), lay ONE continuous 64s orchestral soundtrack underneath, and ONE continuous 64s Persian voiceover on top so audio never resets at 8s boundaries.",
      masterMusicPrompt,
      masterVoiceoverScript,
      ffmpegAssemblyTemplate,
    },
    masterVideoPrompt,
    clips,
  };
}
