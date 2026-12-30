---
name: blocky-character-creator
description: Create, edit, validate, and preview Blocky 3D characters and episode-cast.json bundles for Three.js video production and Blender export using character.schema.json and blocky-cli.js. Use whenever the user asks to create a new character ("buatkan karakter X"), update a cast member, attach custom .GLB props to actor.sockets, or prepare an episode cast.
---

# Blocky Character Creator (Level 1 AI Workflow)

Use this workflow whenever the user asks to create or modify a Blocky 3D character for this project (`Blocky Character Studio 3D`).

## Rules
- **NEVER guess or invent enum values.** Always consult `node blocky-cli.js catalog` or `character.schema.json` first.
- **ALWAYS validate** generated characters through `node blocky-cli.js create` or `node blocky-cli.js validate` (exit code `0`) before reporting success.
- **Do NOT click around the Studio UI** to build characters—generate validated JSON directly and give the user the instant `#cfg=...` Studio preview URL.

## Step-by-Step Procedure

1. **Inspect Available Options (if unsure of exact enum keys):**
   ```sh
   node blocky-cli.js catalog
   ```
   Check `presets`, `facePresets`, `enums`, `swatches`, `sockets`, and `numericBounds`.

2. **Design the Character Thoughtfully:**
   - Start from the closest built-in `--preset` (`original12`, `host_edukasi`, `hijab_siswa`, `dokter_pro`, `cyber_gamer`, `astronot_space`, `street_skater`, `bapak_proyek`) or `DEFAULT_CONFIG`.
   - Set `hpStyle: "none"`, `num: ""`, and `showBackPrint: false` unless the character should look sporty/gamer/numbered.
   - Avoid visual conflicts:
     - When `hijab !== "none"`, keep `hat: "none"` (or only `mahkota`/`wisuda`/`baret`/`ikat_kepala`/`penyihir`) and `neckAcc: "none"` (unless `hijab === "turban"`).
     - When `hat === "helm_motor"`, omit glasses/mask and head-mounted headphones (`hpStyle: "leher"` still works).
     - If `eyeColorR` is customized, set `heterochromia: true`; if `hairHighlight` is customized, set `hairTwoTone: true`.
   - If the story needs an item outside the 17 built-in hand props or accessories, add an `attachments` entry pointing to a custom `.glb` on one of the 9 `actor.sockets` (`rightHand`, `leftHand`, `headTop`, `face`, `neck`, `chest`, `back`, `waist`, `overhead`).

3. **Create, Validate, and Save to Cast:**
   ```sh
   node blocky-cli.js create \
     --name "<Character Name>" \
     --face <facePreset> \
     --set "<key1=val1,key2=val2,...>" \
     --cast cast/episode-cast.json
   ```
   *(Or pipe a full JSON object via `--from-json <file>` / `--stdin`.)*

   Verify zero validation errors and review any non-blocking visual conflict warnings.

4. **Deliver to User:**
   - Report the character slug, saved file path (`cast/episode-cast.json`), and a concise outfit/expression summary.
   - Include the **clickable Studio Preview URL** (`http://127.0.0.1:4173/#cfg=...`) printed by `blocky-cli.js` so the user can inspect, fine-tune, or export `.GLB` for Blender in 1 click.
   - Include the Three.js `createBlockyActor` snippet if the user is integrating into a video scene.
