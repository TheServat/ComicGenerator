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
 * Builds a 2-part seamless 20-second cinematic Book Trailer (2 x 10s linked Veo clips)
 * where Part 2 directly continues from Part 1's closing bridge frame.
 */
export function buildBookTrailerSpec(
  plan: MasterPlan,
  config: ProjectConfig,
  locations: FlowBundleLocation[],
): FlowBundleTrailer {
  const leadChars = plan.characterBible.slice(0, 3).map((c) => c.name);
  const antagonist = plan.characterBible.find((c) => /ahriman|demon|zahhak|div/i.test(c.name));
  const primaryLoc = locations[0];
  const openingPoem = plan.pages[0]?.shahnamehPoem;
  const closingPoem = plan.pages[plan.pages.length - 1]?.shahnamehPoem || openingPoem;

  const part1Chars = leadChars.slice(0, 2);
  const part2Chars = antagonist
    ? Array.from(new Set([leadChars[0], antagonist.name].filter(Boolean)))
    : leadChars;

  return {
    title: `${config.seriesTitle} — ${plan.volumeTitle} (Official Book Trailer)`,
    totalDurationSeconds: 20,
    aspectRatio: "16:9",
    clips: [
      {
        id: "trailer_part_1",
        partNumber: 1,
        durationSeconds: 10,
        aspectRatio: "16:9",
        title: "Part 1 (0–10s): World & Rising Shadow",
        startFramePanelId: "p1_1",
        locationId: primaryLoc?.id,
        charactersToUse: part1Chars,
        narrationVoiceover: openingPoem
          ? `${openingPoem.hemistich1} — ${openingPoem.hemistich2}`
          : plan.volumeTitle,
        endFrameCue:
          "At second 9–10, camera pushes rapidly through swirling golden embers and dark storm smoke into a dramatic backlit silhouette of the hero gripping their weapon — hold this exact composition as the bridge frame for Part 2.",
        videoPrompt: `${config.masterStyle} animated into a high-budget 2.5D graphic-novel motion trailer. Seconds 0–4: Sweeping aerial drone shot gliding over ${primaryLoc?.visualAnchor || "ancient snow-capped Persian mountain peaks at golden sunrise"}, mist parting to reveal ${part1Chars.join(" and ")}. Seconds 5–8: Smooth low-angle push-in as crimson storm clouds gather on the horizon and glowing embers drift past the lens. Seconds 9–10: Camera accelerates through swirling embers into a tense backlit silhouette of ${part1Chars[0] || "the hero"} raising their weapon. Deep orchestral Persian ney and war-drum build-up, zero on-screen text.`,
      },
      {
        id: "trailer_part_2",
        partNumber: 2,
        durationSeconds: 10,
        aspectRatio: "16:9",
        title: "Part 2 (10–20s): Clash & Title Reveal",
        continuesFrom: "trailer_part_1",
        locationId: primaryLoc?.id,
        charactersToUse: part2Chars,
        narrationVoiceover: closingPoem
          ? `${closingPoem.hemistich1} — ${closingPoem.hemistich2}`
          : `${config.seriesTitle} — ${config.issueBadge}`,
        endTitleCard: `${config.seriesTitle} | ${plan.volumeTitle}`,
        endFrameCue:
          "At second 8–10, embers clear into a rich dark obsidian backdrop for the metallic-gold book title card reveal.",
        videoPrompt: `Seamless direct continuation from the final silhouette frame of Part 1. ${config.masterStyle} animated into a dynamic graphic-novel motion trailer. Seconds 0–3: Explosive Dutch-angle whip-pan from the silhouette into a kinetic clash of light and shadow featuring ${part2Chars.join(" facing ")}, sparks and ink-style energy trails flying across the screen. Seconds 4–7: Intense macro close-up on ${part2Chars[0] || "the hero"}'s determined eyes reflecting golden fire, pulling back into an epic hero pose atop the ridge. Seconds 8–10: Blazing embers sweep across the frame and fade into a sleek dark obsidian finish ready for the book title overlay. Thundering epic Persian percussion crescendo ending on a resonant chime.`,
      },
    ],
  };
}
