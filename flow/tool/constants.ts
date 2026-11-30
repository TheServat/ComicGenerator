import { FlowBundle } from './types';
export const AVAILABLE_IMAGE_MODELS = [
  "🍌 Nano Banana 2.1",
  "🍌 Nano Banana Pro",
  "🍌 Nano Banana 2 Lite"
];
export const DEFAULT_MODEL_NAME = "🍌 Nano Banana 2.1";
export const SAMPLE_FLOW_BUNDLE: FlowBundle = {
  projectTitle: "NEON SIGNAL: CHAPTER 1",
  artDirection: {
    masterStyle: "High-contrast graphic novel illustration, bold ink lineart, cinematic dramatic lighting, rich cel-shading, vibrant color palette with moody atmosphere, highly detailed comic book keyart",
    negativePrompt: "text, watermark, logo, speech bubble, signature, letterboxing, white margins, border frames, split screen, low resolution, blurry, duplicate limbs, distorted faces"
  },
  qaRules: {
    forbidText: true,
    forbidBorders: true,
    strictCharacterMatch: true,
    maxAutoRetries: 2
  },
  characters: [
    {
      id: "char_1",
      name: "Kaelen Vance",
      description: "Protagonist detective with sharp jawline, messy dark hair, glowing blue cybernetic eyepatch, dark leather trench coat.",
      referencePrompt: "Full-body character concept sheet of Kaelen Vance, protagonist detective with sharp jawline, messy dark hair, glowing blue cybernetic eyepatch on right eye, wearing dark leather trench coat over high-collar dark vest. Standing posture, neutral background, front and face view, full figure visible from head to toe, clean isolated artwork, no text"
    },
    {
      id: "char_2",
      name: "Lyra Shadow",
      description: "Infiltrator ally with asymmetric silver hair, violet eyes, high-tech tactical bodysuit with glowing yellow neon accents.",
      referencePrompt: "Full-body character concept sheet of Lyra Shadow, infiltrator warrior with asymmetric silver pixie haircut, vivid violet eyes, athletic build, wearing sleek black matte tactical bodysuit with thin glowing yellow neon conduit lines. Full figure standing from head to toe, neutral plain background, face close-up inset, no text"
    },
    {
      id: "char_3",
      name: "Dr. Apex",
      description: "Enigmatic informant with slicked white hair, gold wire glasses, tailored crimson suit jacket, holding a glowing data crystal.",
      referencePrompt: "Full-body character concept sheet of Dr. Apex, villainous mastermind with slicked back white hair, thin round golden spectacles, wearing sharp tailored crimson red three-piece suit jacket. Full figure visible head to toe, plain light neutral background, portrait detail, crisp line art, no text"
    }
  ],
  panels: [
    {
      id: "panel_1",
      pageNumber: 1,
      panelIndex: 1,
      fileName: "p01_1.png",
      layoutType: "splash_cover",
      aspectRatio: "16:9",
      charactersToUse: ["char_1"],
      continuityNote: "Establish the rain-slicked metropolis at midnight. Kaelen stands on a rooftop looking out over glowing skyscraper signs.",
      prompt: "Dramatic wide splash shot of Kaelen Vance standing on the edge of a high skyscraper rooftop at midnight during heavy rain. City lights and towering neon signs reflecting off wet pavement.",
      chainPreviousPanel: false,
      status: "idle",
      retryCount: 0,
      history: []
    },
    {
      id: "panel_2",
      pageNumber: 1,
      panelIndex: 2,
      fileName: "p01_2.png",
      layoutType: "asymmetric_story",
      aspectRatio: "3:4",
      charactersToUse: ["char_1", "char_2"],
      continuityNote: "Lyra drops down beside Kaelen from above. Close-up interaction with rain dripping down Kaelen's trenchcoat.",
      prompt: "Medium shot inside a dimly lit alleyway. Lyra Shadow crouching on a fire escape ladder landing, looking down at Kaelen Vance below. Neon lights reflecting off Lyra's violet eyes and silver hair.",
      chainPreviousPanel: true,
      status: "idle",
      retryCount: 0,
      history: []
    },
    {
      id: "panel_3",
      pageNumber: 1,
      panelIndex: 3,
      fileName: "p01_3.png",
      layoutType: "asymmetric_story",
      aspectRatio: "3:4",
      charactersToUse: ["char_2"],
      continuityNote: "Lyra displays a holographic map on her wrist comms console.",
      prompt: "Tight close-up of Lyra Shadow activating a glowing blue holographic projection map floating over her palm. Intense focused expression, neon rim lighting.",
      chainPreviousPanel: true,
      status: "idle",
      retryCount: 0,
      history: []
    },
    {
      id: "panel_4",
      pageNumber: 2,
      panelIndex: 1,
      fileName: "p02_1.png",
      layoutType: "cinematic_inset",
      aspectRatio: "16:9",
      charactersToUse: ["char_1", "char_3"],
      continuityNote: "Confrontation inside Dr. Apex's penthouse lounge overlooking the skyline.",
      prompt: "Wide shot of a luxurious high-floor lounge room. Dr. Apex sitting behind a mahogany desk holding a glowing data shard. Kaelen Vance stepping through open glass double doors into the room.",
      chainPreviousPanel: false,
      status: "idle",
      retryCount: 0,
      history: []
    },
    {
      id: "panel_5",
      pageNumber: 2,
      panelIndex: 2,
      fileName: "p02_2.png",
      layoutType: "diagonal_action",
      aspectRatio: "1:1",
      charactersToUse: ["char_3"],
      continuityNote: "Dr. Apex smirks as security alarms flare red.",
      prompt: "Dynamic close-up portrait of Dr. Apex smirking through gold glasses as red warning lights flash around him, high tension kinetic composition.",
      chainPreviousPanel: true,
      status: "idle",
      retryCount: 0,
      history: []
    }
  ]
};