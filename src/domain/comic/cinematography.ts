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
): CameraShotSpec {
  const candidates = CAMERA_SHOTS.filter((s) => hasCharacters || !s.requiresCharacters);
  const ratioMatched = candidates.filter(
    (s) => !s.preferredRatios || s.preferredRatios.includes(aspectRatio),
  );
  const pool = ratioMatched.length > 0 ? ratioMatched : candidates;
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

  for (const loc of LOCATION_CATALOG) {
    if (!loc.keywords.test(haystack)) continue;
    if ((loc.id === "loc_alborz" || loc.id === "loc_damavand") && isIndoorOrMacro) continue;
    if (loc.id === "loc_alborz" && isForeignRegion) continue;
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

  const styleLead = `${config.masterStyle} animated into a prestige 2.5D graphic-novel cinema trailer (zero on-screen text, zero speech bubbles, zero borders).`;

  const clips: FlowBundleTrailer["clips"] = [
    {
      id: "trailer_part_1",
      partNumber: 1,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 1 (00:00–00:08): Cosmic Dawn & Ancient Alborz",
      flowTransitionMode: "initial",
      startFramePanelId: "p01_1",
      locationId: primaryLoc?.id,
      charactersToUse: [hero],
      narrationVoiceover: poemAt(0),
      musicCue: "Solo haunting Persian ney flute over deep cosmic sub-bass swell.",
      endFrameCue:
        "Camera glides smoothly through golden dawn mist toward the terraced cedar ridge — hold horizon line steady for Part 2.",
      videoPrompt: `${styleLead} Seconds 0–4: Sweeping aerial drone shot parting sapphire starlight clouds to reveal ${primaryLoc?.visualAnchor || "snow-capped ancient Persian mountain peaks at golden sunrise"}. Seconds 5–8: Smooth forward push-in through drifting amber mist as golden sunbeams illuminate the terraced cedar valleys below. Natural cinematic motion, rich atmospheric depth.`,
    },
    {
      id: "trailer_part_2",
      partNumber: 2,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 2 (00:08–00:16): The Golden Age & Heroes",
      flowTransitionMode: "extend",
      continuesFrom: "trailer_part_1",
      locationId: courtLoc?.id,
      charactersToUse: Array.from(new Set([hero, ally])),
      narrationVoiceover: poemAt(0.16),
      musicCue: "Warm santur arpeggios and kamancheh strings join the ney with noble wonder.",
      endFrameCue:
        "Camera orbits slowly behind the hero looking out over the sunlit valley as a distant dark cloud creeps along the far horizon.",
      videoPrompt: `Seamless continuation from Part 1's golden mist. ${styleLead} Seconds 0–4: Camera emerges onto a sunlit stone terrace where ${hero} and ${ally} stand in radiant harmony with villagers and gentle mountain wildlife, cloaks swaying in the warm breeze. Seconds 5–8: Slow heroic arc-shot around ${hero}'s noble profile as a faint crimson-black storm cloud gathers on the distant horizon.`,
    },
    {
      id: "trailer_part_3",
      partNumber: 3,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 3 (00:16–00:24): Awakening of the Shadow",
      flowTransitionMode: "jump_to",
      continuesFrom: "trailer_part_2",
      locationId: darkLoc?.id,
      charactersToUse: [antagonist],
      narrationVoiceover: poemAt(0.32),
      musicCue:
        "Sudden low brass braaam, rumbling volcanic bass, and ominous whispering percussion.",
      endFrameCue:
        "Extreme close-up on glowing crimson eyes piercing through swirling dark ash — hold center frame for Part 4's light flash.",
      videoPrompt: `Dramatic match-cut from the dark horizon cloud of Part 2 into the depths of ${darkLoc?.visualAnchor || "a cavernous obsidian volcanic gorge"}. ${styleLead} Seconds 0–4: Tracking shot descending through rising violet-crimson smoke and crackling dark embers as ${antagonist} rises from shadow. Seconds 5–8: Slow menacing push-in to a tight close-up of ${antagonist}'s glowing eyes igniting with dark ambition.`,
    },
    {
      id: "trailer_part_4",
      partNumber: 4,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 4 (00:24–00:32): The Celestial Warning",
      flowTransitionMode: "jump_to",
      continuesFrom: "trailer_part_3",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([mentor, ally])),
      narrationVoiceover: poemAt(0.48),
      musicCue:
        "Ethereal choir shimmer breaking the dark bass, followed by tense rhythmic heartbeat drums.",
      endFrameCue:
        "Golden-blue feathers and starlight particles sweep across the foreground lens to bridge into Part 5.",
      videoPrompt: `Luminous flash transition from Part 3's dark ash. ${styleLead} Seconds 0–4: Radiant beam of silver-gold starlight descends through storm clouds as ${mentor} appears before ${ally} on a windswept ridge, robes and luminous aura billowing. Seconds 5–8: Emotional medium close-up as ${ally} clenches their fist in resolve while glowing starlight embers whip across the lens.`,
    },
    {
      id: "trailer_part_5",
      partNumber: 5,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 5 (00:32–00:40): Storm & Sacred Oath",
      flowTransitionMode: "extend",
      continuesFrom: "trailer_part_4",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([hero, successor])),
      narrationVoiceover: poemAt(0.62),
      musicCue:
        "Driving Persian daf and tombak war-drums accelerate beneath soaring cello ostinato.",
      endFrameCue:
        "Low-angle silhouette of the hero raising their hand toward the lightning-lit sky as wind surges forward.",
      videoPrompt: `Direct continuation as Part 4's starlight particles clear into a stormy mountain pass. ${styleLead} Seconds 0–4: Dynamic low-angle tracking shot of ${hero} and ${successor} standing firm against whipping wind and distant lightning, banners snapping heroically. Seconds 5–8: Rapid push-in as ${successor} steps forward in a solemn oath, eyes reflecting amber torchlight.`,
    },
    {
      id: "trailer_part_6",
      partNumber: 6,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 6 (00:40–00:48): The Spark of Fire & Courage",
      flowTransitionMode: "extend",
      continuesFrom: "trailer_part_5",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([successor, antagonist])),
      narrationVoiceover: poemAt(0.76),
      musicCue:
        "Explosive orchestral brass fanfare with blazing cymbal swell and crackling fire SFX.",
      endFrameCue:
        "A dazzling wave of golden-orange fire sparks explodes across the frame — bridge directly into Part 7's climax.",
      videoPrompt: `Seamless kinetic continuation from Part 5. ${styleLead} Seconds 0–4: High-energy Dutch-angle whip-pan as ${successor} leaps into action amid rocky crags, a blinding burst of golden sparks erupting from colliding flint and illuminating the canyon in warm orange light. Seconds 5–8: Slow-motion spectacle of swirling ribbons of golden fire pushing back the encroaching dark mist of ${antagonist}.`,
    },
    {
      id: "trailer_part_7",
      partNumber: 7,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 7 (00:48–00:56): Grand Epic Climax",
      flowTransitionMode: "extend",
      continuesFrom: "trailer_part_6",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([hero, successor, antagonist])),
      narrationVoiceover: poemAt(0.88),
      musicCue:
        "Full symphonic orchestra, heroic Persian horns, and thundering war-drums at peak crescendo.",
      endFrameCue:
        "Blazing golden sunrise pierces the storm clouds as the camera pulls up into an iconic mountain-crest silhouette.",
      videoPrompt: `Direct continuation from Part 6's golden fire wave. ${styleLead} Seconds 0–4: Sweeping cinematic crane shot over a monumental clash of golden light against swirling dark shadow, ${successor} and ${hero} leading the charge with luminous energy trails and dramatic ink-like motion arcs (heroic adventure tone, zero gore). Seconds 5–8: Storm clouds shatter as radiant golden dawn floods the valley and ${antagonist}'s shadows dissolve into the abyss.`,
    },
    {
      id: "trailer_part_8",
      partNumber: 8,
      durationSeconds: 8,
      aspectRatio: "16:9",
      title: "Act 8 (00:56–01:04): Iconic Finale & Title Reveal",
      flowTransitionMode: "extend",
      continuesFrom: "trailer_part_7",
      locationId: primaryLoc?.id,
      charactersToUse: Array.from(new Set([hero, successor])),
      narrationVoiceover: poemAt(1),
      musicCue: "Resonant Persian santur and solitary deep gong fading into a warm heroic chord.",
      endTitleCard: `${config.seriesTitle} | ${plan.volumeTitle}`,
      endFrameCue:
        "Golden embers swirl gracefully into a clean dark obsidian backdrop (seconds 6–8) ready for the metallic-gold book title and release card.",
      videoPrompt: `Seamless finale continuing from Part 7's triumphant dawn. ${styleLead} Seconds 0–4: Majestic slow pull-back revealing ${hero} and ${successor} standing victorious atop the sunlit twin peaks of ${primaryLoc?.name || "Mount Alborz"}, golden banners and celebration embers rising into a clear sapphire sky. Seconds 5–8: Camera tilts upward into swirling golden sparks that smoothly fade into a sleek dark obsidian finish ready for the book title overlay.`,
    },
  ];

  const masterVideoPrompt = [
    `64-SECOND EPIC GRAPHIC NOVEL TRAILER — ${config.seriesTitle}: ${plan.volumeTitle} (16:9, 8 x 8s seamless Google Flow Veo 3 SceneBuilder sequence).`,
    `Style: ${config.masterStyle} Zero on-screen text, zero speech bubbles.`,
    ...clips.map(
      (c) =>
        `[${c.title}] (${c.flowTransitionMode}) Characters: ${c.charactersToUse.join(", ")} | VO: "${c.narrationVoiceover}" | Music: ${c.musicCue}`,
    ),
    `End Title Card Overlay (added in edit at 01:01–01:04): ${config.seriesTitle} — ${plan.volumeTitle} (${config.issueBadge}).`,
  ].join("\n");

  return {
    title: `${config.seriesTitle} — ${plan.volumeTitle} (Official 64s Cinema Trailer)`,
    totalDurationSeconds: 64,
    aspectRatio: "16:9",
    flowSceneBuilderGuide:
      "In Google Flow (Veo 3 / SceneBuilder): 1) Start with Part 1 using 'Frames to Video' (upload p01_1.png or text-to-video, 16:9, 8s) and attach character Ingredients. 2) Click 'Add to Scene' → use 'Extend' for extend-mode parts (2, 5, 6, 7, 8) and 'Jump To' for dramatic cut parts (3, 4) so all 8 clips render as one seamless 64-second cinema trailer. 3) Add Persian voiceover + metallic-gold title card at 01:01–01:04 in post.",
    masterVideoPrompt,
    clips,
  };
}
