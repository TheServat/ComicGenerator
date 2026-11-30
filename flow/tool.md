Build a genre-agnostic, professional "Universal Comic Studio" tool that imports a `flow-bundle.json` file and automates consistent character creation, chained panel generation, and automated visual QA.

Do NOT hardcode any specific art style, genre, or story theme. All art direction, negative prompts, and QA rules must be dynamically loaded from the imported JSON.

Organize the dark-themed UI into 4 tabs:

### Tab 1: Import & Art Direction
- File upload + JSON paste area for `flow-bundle.json` (parses `projectTitle`, `artDirection`, `qaRules`, `characters`, and `panels`).
- Editable fields populated from JSON:
  - **Master Style Prompt** (`artDirection.masterStyle`)
  - **Negative Prompt** (`artDirection.negativePrompt`)
  - **QA Rules toggles**: `forbidText`, `forbidBorders` (no white margins, no frames, full-bleed artwork), `strictCharacterMatch`, and `maxAutoRetries` (default: 2).
- **Global Style Reference**: Slot to attach an existing image from the Flow project or lock any generated image as the global style anchor for all panels.

### Tab 2: Precision Character Engine
- Display a card for each item in `characters`.
- For each character, allow:
  1) Selecting an existing character asset from the current Flow project (or uploading one).
  2) Generating a clean, full-body + close-up face **Character Reference Sheet** (3:4, neutral plain background, full figure visible from head to toe, zero text/labels) using `masterStyle + character.referencePrompt`.
- Run an automatic visual check to ensure the character is complete (not cropped) and clean before allowing **Lock Character**.
- Include a "Generate All Unlocked Characters" button.

### Tab 3: Chained Panel Producer & Auto-QA
- Group panels by `pageNumber` (showing `layoutType` badge).
- Each panel card displays: `fileName`, `aspectRatio`, `charactersToUse`, `continuityNote`, editable `prompt`, and a **"Chain Previous Panel"** toggle.
- Generation logic:
  - Strictly inject the locked reference images of every character in `charactersToUse`, plus the Global Style Reference (and Previous Panel if toggled).
  - Combine `masterStyle + panel.prompt` and apply `negativePrompt` and exact `aspectRatio`.
- **Automated Visual QA Check (Post-Generation)**:
  - After each image is generated, inspect it against `qaRules`:
    1. If `forbidText` is true: verify there is NO text, letters, watermarks, or speech bubbles.
    2. If `forbidBorders` is true: verify the image is full-bleed with NO white margins, black frames, or accidental multi-panel splits inside the single image.
    3. If `strictCharacterMatch` is true: verify the characters' faces, hair, and outfits accurately match their locked reference sheets.
  - Display a QA badge (`QA Passed` or `QA Failed: [reason]`).
  - If QA fails and retries remain (`maxAutoRetries`), automatically regenerate with stronger corrective constraints; otherwise flag for manual regeneration.
- Keep a thumbnail history per panel so the user can pick and **Lock Best**.
- Batch controls: **Generate All Unlocked**, **Pause / Resume**, **Retry Failed**, and progress bar.

### Tab 4: Live Layout Preview & Exact Export
- Visual preview of each page using its `layoutType` (`splash_cover`, `bleed_merge`, `cinematic_inset`, `diagonal_action`, `asymmetric_story`) with locked panels.
- Save all locked images to the current Flow project and provide a **"Download All Locked Panels (ZIP)"** button preserving exact `fileName`s (e.g., `p01_1.png`, `p02_1.png`).