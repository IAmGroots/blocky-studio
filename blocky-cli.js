#!/usr/bin/env node
/* ==========================================================================
   Blocky Character Studio 3D v1.0 — Zero-Dependency AI & Video Production CLI
   Usage:
     node blocky-cli.js catalog [--json]
     node blocky-cli.js create --name "Pak RT" [--preset <id>] [--face <id>] [--set "k=v,..."] [--attach "socket=...,glb=..."] [--cast cast/episode.json] [--out file.json]
     node blocky-cli.js create --from-json spec.json --cast cast/episode.json
     node blocky-cli.js validate <file.json>
     node blocky-cli.js link <file.json> [--slug <id>] [--base http://127.0.0.1:4173/]
     node blocky-cli.js cast-list <episode-cast.json> [--base http://127.0.0.1:4173/]
     node blocky-cli.js snippet <file.json> [--slug <id>]
     node blocky-cli.js sync-schema [--out character.schema.json]
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

// Load shared runtime schema directly from js/config.js (Single Source of Truth!)
require(path.join(__dirname, 'js', 'config.js'));
const BS = globalThis.BlockyStudio;

const DEFAULT_STUDIO_URL = 'http://127.0.0.1:4173/';
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

const FIELD_DESCRIPTIONS = {
  name: 'Display name of the character (max 28 chars).',
  seed: 'Deterministic integer seed for eye blinking & procedural details.',
  rigMode: 'Joint rig type: r15 (articulated elbows & knees, recommended) or r6 (classic stiff limbs).',
  lod: 'Geometry polygon detail: video (lightest for crowds), medium (default hero), high (close-up).',
  heightScale: 'Overall height multiplier (0.72–1.22).',
  widthScale: 'Torso/shoulder width multiplier (0.78–1.28).',
  headScale: 'Chibi head scale multiplier (0.78–1.30).',
  limbLength: 'Arm and leg length multiplier (0.80–1.20).',
  headShape: '3D head silhouette style.',
  earStyle: '3D ears or robot antennas.',
  handShape: '3D hand geometry (blocky, cgrip, or jari).',
  skin: 'Skin base hex color (#RRGGBB).',
  eyeShape: 'Eye drawing style on face canvas.',
  eyeColor: 'Primary/left eye iris color (#RRGGBB).',
  heterochromia: 'Enable distinct right eye iris color.',
  eyeColorR: 'Right eye iris color when heterochromia is true (#RRGGBB).',
  browStyle: 'Eyebrow shape & mood.',
  mouthShape: 'Default expression mouth shape (used when viseme is auto).',
  viseme: 'Lip-sync phoneme mouth override (auto uses mouthShape).',
  eyelashes: 'Eyelash thickness.',
  eyeBags: 'Tired/sleepy under-eye lines.',
  facialHair: 'Mustache / beard style.',
  mole: 'Small beauty mark near cheek/mouth.',
  scar: 'Anime cheek scar.',
  facePaint: 'Sport under-eye stripes or tribal cheek paint.',
  blushColor: 'Cheek blush tint (#RRGGBB).',
  blushIntensity: 'Cheek blush opacity percentage (0–100).',
  freckles: 'Cute nose/cheek freckles.',
  bandaid: 'Adhesive bandage on cheek or nose.',
  faceEmote: '2D storytelling comic emote painted on face.',
  hairStyle: '24 3D hairstyle geometries (hidden when hijab/hood_up/helm_motor is worn).',
  hair: 'Primary hair color (#RRGGBB).',
  hairTwoTone: 'Enable secondary highlight hair tips.',
  hairHighlight: 'Two-tone hair tip highlight color (#RRGGBB).',
  hijab: '3D hijab / headwrap style (bergo, pashmina, segi_empat & sport auto-tuck neatly inside open outer jackets; turban leaves neck open; niqab adds lower-face veil).',
  hijabColor: 'Hijab fabric color (#RRGGBB).',
  hat: 'Headwear / helmet / traditional / fantasy hat style (20 styles + none).',
  hatColor: 'Primary headwear color (#RRGGBB).',
  hatAccent: 'Headwear accent / brim / gem color (#RRGGBB).',
  topStyle: 'Base shirt cut (kaos, hoodie, varsity, lengan_panjang, kemeja, turtleneck).',
  outerLayer: 'Layered outer jacket / coat / kimono / knit vest / apron over base shirt.',
  outerColor: 'Outer layer fabric color (#RRGGBB).',
  costume: 'Themed Indonesian school uniforms, batik, koko, astronaut, armor, polisi, koki, olahraga, or ojol jacket.',
  shirt: 'Primary shirt color (#RRGGBB).',
  pattern: '2D fabric pattern printed on shirt (used when costume is none).',
  patternColor: 'Secondary pattern / batik / accent color (#RRGGBB).',
  num: 'Short jersey number or code printed on chest/back (max 4 chars, empty to hide).',
  backText: 'Uppercase label printed above back number (max 10 chars).',
  showBackPrint: 'Toggle back text & number print.',
  numColor: 'Chest/back text & icon fill color (#RRGGBB).',
  numOutline: 'Chest/back text & icon outline color (#RRGGBB).',
  chestIcon: '2D emblem icon drawn on chest.',
  customLogo: 'Optional data:image/... DataURL logo stamped on shirt.',
  logoTarget: 'Placement of customLogo (dada, punggung, keduanya).',
  bottomStyle: 'Pants, shorts, cargo, pleated skirt, training, overall, sarung, ripped jeans, or culottes.',
  pants: 'Pants / skirt / sarung primary color (#RRGGBB).',
  socksColor: 'Socks color visible with shorts/skirt (#RRGGBB).',
  shoeStyle: 'Footwear 3D geometry.',
  shoe: 'Shoe upper color (#RRGGBB).',
  sole: 'Shoe sole color (#RRGGBB).',
  laces: 'Shoe laces color (#RRGGBB).',
  shoeStripe: 'Shoe side stripe / rollerblade wheel / sock stripe color (#RRGGBB).',
  hpStyle: 'Headphones & audio style (6 on-head models: klasik, cat_ear, bunny_ear, headset_mic, retro, cyber; plus earbud & leher).',
  hpBody: 'Headphone body color (#RRGGBB).',
  hpAccent: 'Headphone accent ring / ear glow color (#RRGGBB).',
  glasses: 'Eyewear / visor / monocle style.',
  glassesColor: 'Eyewear frame or cyber visor glow color (#RRGGBB).',
  mask: 'Wear street face mask over lower face.',
  maskColor: 'Face mask color (#RRGGBB).',
  neckAcc: 'Neck accessory (tie, bow tie, scarf, necklace, lanyard, stethoscope, bandana, neck camera).',
  neckColor: 'Neck accessory primary color (#RRGGBB).',
  wristAcc: 'Wrist / hand accessory (smartwatch, bracelets, gloves, fingerless, bandage).',
  wristColor: 'Wrist accessory color (#RRGGBB).',
  belt: 'Wear waist belt with gold buckle.',
  backAcc: 'Back accessory or animated spring tail.',
  backColor: 'Back accessory / tail primary color (#RRGGBB).',
  backAccent: 'Back accessory / tail accent color (#RRGGBB).',
  rightProp: 'Built-in 3D prop held in right hand.',
  leftProp: 'Built-in 3D prop held in left hand.',
  propColor: 'Accent color applied to held props & signboard border (#RRGGBB).',
  signText: 'Custom text rendered on signboard prop (supports multiple lines with \\n, max 60 chars).',
  vfx: 'Animated 3D storytelling VFX floating above head.',
  pose: 'Base resting pose blended with non-override animations.',
  anim: 'Deterministic looping Three.js video actor animation.',
  lookMode: 'Default studio eye/head look-at mode.',
  headYaw: 'Manual head left/right turn angle in degrees (-45..45).',
  headPitch: 'Manual head up/down nod angle in degrees (-30..30).',
  headTilt: 'Manual head side tilt angle in degrees (-25..25).',
  leftArmOffset: 'Manual left arm elevation offset in degrees (-90..90).',
  rightArmOffset: 'Manual right arm elevation offset in degrees (-90..90).',
  autoBlink: 'Enable deterministic automatic eye blinking.',
  autoRotate: 'Auto-spin character 360 degrees in Studio preview.',
  lighting: 'Studio lighting mood preset.',
  stage: 'Studio background / podium / green screen preset.',
  finish: 'Material shader style (matte, vinyl, neon, toon, clay, voxel).',
  outlineWidth: 'Inverted-hull outline thickness when finish is toon (0.01–0.08).',
  orbitMode: 'Mouse drag mode in Studio preview.',
  attachments: 'Optional external custom .GLB 3D props mounted to actor.sockets via actor.loadAttachments().'
};

function safeSlug(name) {
  return String(name || 'karakter-blocky')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'karakter-blocky';
}

function encodePreviewHash(cfg) {
  const slim = { ...cfg, customLogo: '' };
  const b64 = Buffer.from(JSON.stringify(slim), 'utf8').toString('base64');
  return encodeURIComponent(b64);
}

function buildPreviewUrl(cfg, baseUrl = DEFAULT_STUDIO_URL) {
  const cleanBase = baseUrl.split('#')[0];
  return `${cleanBase}#cfg=${encodePreviewHash(cfg)}`;
}

function closestMatch(val, choices) {
  if (!val || !choices || !choices.length) return null;
  const s = String(val).toLowerCase();
  const prefix = choices.find((c) => c.toLowerCase().startsWith(s) || s.startsWith(c.toLowerCase()));
  if (prefix) return prefix;
  const sub = choices.find((c) => c.toLowerCase().includes(s) || s.includes(c.toLowerCase()));
  return sub || null;
}

function validateCharacter(raw, label = 'character') {
  const errors = [];
  const warnings = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: [`${label}: must be a JSON object`], warnings };
  }

  const validKeys = new Set(Object.keys(BS.DEFAULT_CONFIG));
  for (const k of Object.keys(raw)) {
    if (!validKeys.has(k)) {
      const hint = closestMatch(k, Array.from(validKeys));
      warnings.push(`${label}.${k}: unknown property${hint ? ` (did you mean "${hint}"?)` : ''}`);
    }
  }

  for (const [k, defVal] of Object.entries(BS.DEFAULT_CONFIG)) {
    if (raw[k] === undefined || raw[k] === null) continue;
    const v = raw[k];

    if (k === 'attachments') {
      if (!Array.isArray(v)) {
        errors.push(`${label}.attachments: must be an array`);
      } else {
        v.forEach((item, idx) => {
          if (!item || typeof item !== 'object') {
            errors.push(`${label}.attachments[${idx}]: must be an object`);
            return;
          }
          if (!BS.ENUMS.socket.includes(item.socket)) {
            errors.push(`${label}.attachments[${idx}].socket: invalid "${item.socket}". Valid: ${BS.ENUMS.socket.join(', ')}`);
          }
          if (typeof item.glb !== 'string' || !item.glb.trim()) {
            errors.push(`${label}.attachments[${idx}].glb: non-empty string path/URL required`);
          }
          if (item.pos !== undefined && (!Array.isArray(item.pos) || item.pos.length !== 3 || !item.pos.every((n) => Number.isFinite(Number(n))))) {
            errors.push(`${label}.attachments[${idx}].pos: must be [x, y, z] numbers`);
          }
          if (item.rotDeg !== undefined && (!Array.isArray(item.rotDeg) || item.rotDeg.length !== 3 || !item.rotDeg.every((n) => Number.isFinite(Number(n))))) {
            errors.push(`${label}.attachments[${idx}].rotDeg: must be [rx, ry, rz] degrees`);
          }
          if (item.scale !== undefined && (!Number.isFinite(Number(item.scale)) || Number(item.scale) < 0.05 || Number(item.scale) > 10)) {
            errors.push(`${label}.attachments[${idx}].scale: must be a number between 0.05 and 10`);
          }
        });
      }
      continue;
    }

    if (typeof defVal === 'boolean') {
      if (typeof v !== 'boolean') errors.push(`${label}.${k}: expected boolean, got ${typeof v}`);
      continue;
    }

    if (typeof defVal === 'number') {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        errors.push(`${label}.${k}: expected finite number, got ${JSON.stringify(v)}`);
      } else if (BS.NUMERIC_BOUNDS[k]) {
        const [lo, hi] = BS.NUMERIC_BOUNDS[k];
        if (v < lo || v > hi) errors.push(`${label}.${k}: ${v} out of range [${lo}, ${hi}]`);
      }
      continue;
    }

    if (typeof defVal === 'string') {
      if (typeof v !== 'string') {
        errors.push(`${label}.${k}: expected string, got ${typeof v}`);
        continue;
      }
      if (BS.ENUMS[k] && !BS.ENUMS[k].includes(v)) {
        const hint = closestMatch(v, BS.ENUMS[k]);
        errors.push(`${label}.${k}: invalid value "${v}"${hint ? ` (did you mean "${hint}"?)` : ''}. Valid: ${BS.ENUMS[k].join(', ')}`);
      }
      if (BS.COLOR_KEYS.includes(k) && !HEX_RE.test(v)) {
        errors.push(`${label}.${k}: invalid hex color "${v}" (expected #RRGGBB, e.g. #14b8b2)`);
      }
      if (k === 'name' && v.length > 28) warnings.push(`${label}.name: exceeds 28 chars and will be truncated`);
      if (k === 'num' && v.length > 4) warnings.push(`${label}.num: exceeds 4 chars and will be truncated`);
      if (k === 'backText' && v.length > 10) warnings.push(`${label}.backText: exceeds 10 chars and will be truncated`);
      if (k === 'signText' && v.length > 60) warnings.push(`${label}.signText: exceeds 60 chars and will be truncated`);
    }
  }

  // Aesthetic & visual conflict hints (non-blocking)
  const merged = BS.sanitizeConfig(raw);
  if (merged.hijab !== 'none' && merged.hat !== 'none' && !['mahkota', 'wisuda', 'baret', 'astronot', 'ikat_kepala', 'penyihir'].includes(merged.hat)) {
    warnings.push(`${label}: hijab="${merged.hijab}" combined with hat="${merged.hat}" may overlap on crown`);
  }
  if (merged.hat === 'helm_motor' && (merged.glasses !== 'none' || merged.mask || !['none', 'leher'].includes(merged.hpStyle))) {
    warnings.push(`${label}: hat="helm_motor" automatically hides glasses, mask, and head-mounted headphones`);
  }
  if (merged.hijab !== 'none' && merged.hijab !== 'turban' && merged.neckAcc !== 'none') {
    warnings.push(`${label}: hijab="${merged.hijab}" automatically hides neckAcc="${merged.neckAcc}"`);
  }
  if (['ransel', 'jubah', 'jetpack', 'perisai', 'tabung_oksigen'].includes(merged.backAcc) && raw.showBackPrint === true && raw.backText) {
    warnings.push(`${label}: backAcc="${merged.backAcc}" automatically hides back print`);
  }
  if (raw.eyeColorR && String(raw.eyeColorR).toLowerCase() !== BS.DEFAULT_CONFIG.eyeColorR.toLowerCase() && !merged.heterochromia) {
    warnings.push(`${label}: custom eyeColorR="${raw.eyeColorR}" is set while heterochromia is false`);
  }
  if (raw.hairHighlight && String(raw.hairHighlight).toLowerCase() !== BS.DEFAULT_CONFIG.hairHighlight.toLowerCase() && !merged.hairTwoTone) {
    warnings.push(`${label}: custom hairHighlight="${raw.hairHighlight}" is set while hairTwoTone is false`);
  }

  return { valid: errors.length === 0, errors, warnings, sanitized: merged };
}

function generateJsonSchema() {
  const properties = {};
  for (const [k, defVal] of Object.entries(BS.DEFAULT_CONFIG)) {
    const desc = FIELD_DESCRIPTIONS[k] || '';
    if (k === 'attachments') {
      properties[k] = {
        type: 'array',
        description: desc,
        default: [],
        maxItems: 12,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['socket', 'glb'],
          properties: {
            socket: { type: 'string', enum: BS.ENUMS.socket, description: 'Target attachment socket on actor.sockets.' },
            glb: { type: 'string', minLength: 1, maxLength: 256, description: 'Relative path or URL to external .glb/.gltf prop file.' },
            name: { type: 'string', maxLength: 48, default: '', description: 'Optional human-readable label for the prop.' },
            pos: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3, default: [0, 0, 0], description: 'Local [x, y, z] offset in socket space.' },
            rotDeg: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3, default: [0, 0, 0], description: 'Local [rx, ry, rz] Euler rotation in degrees.' },
            scale: { type: 'number', minimum: 0.05, maximum: 10, default: 1.0, description: 'Uniform scale multiplier.' },
            normalize: { type: 'boolean', default: true, description: 'Auto-normalize bounding box max dimension to 1.05 studio units.' }
          }
        }
      };
      continue;
    }

    if (typeof defVal === 'boolean') {
      properties[k] = { type: 'boolean', default: defVal, description: desc };
    } else if (typeof defVal === 'number') {
      const prop = { type: k === 'seed' || k === 'blushIntensity' ? 'integer' : 'number', default: defVal, description: desc };
      if (BS.NUMERIC_BOUNDS[k]) {
        prop.minimum = BS.NUMERIC_BOUNDS[k][0];
        prop.maximum = BS.NUMERIC_BOUNDS[k][1];
      }
      properties[k] = prop;
    } else if (typeof defVal === 'string') {
      const prop = { type: 'string', default: defVal, description: desc };
      if (BS.ENUMS[k]) prop.enum = BS.ENUMS[k];
      if (BS.COLOR_KEYS.includes(k)) prop.pattern = '^#[0-9a-fA-F]{6}$';
      if (k === 'name') prop.maxLength = 28;
      if (k === 'num') prop.maxLength = 4;
      if (k === 'backText') prop.maxLength = 10;
      if (k === 'signText') prop.maxLength = 60;
      properties[k] = prop;
    }
  }

  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://blocky-character-studio.local/character.schema.json',
    title: `Blocky Character Studio 3D v${BS.VERSION || '1.0'} — Character & Episode Cast Schema`,
    description: 'Official JSON contract for creating validated Blocky 3D characters and episode-cast.json bundles for Three.js video production and Blender export.',
    oneOf: [
      { $ref: '#/$defs/CharacterConfig' },
      { $ref: '#/$defs/EpisodeCast' }
    ],
    $defs: {
      CharacterConfig: {
        type: 'object',
        description: 'Single Blocky 3D character configuration (~2 KB JSON). Any omitted fields fall back to DEFAULT_CONFIG.',
        additionalProperties: false,
        properties
      },
      EpisodeCast: {
        type: 'object',
        description: 'Multi-character episode cast bundle (episode-cast.json).',
        additionalProperties: false,
        required: ['version', 'cast'],
        properties: {
          version: { type: 'string', const: BS.VERSION || '1.0', description: 'Episode cast bundle version.' },
          exportedAt: { type: 'string', format: 'date-time' },
          cast: {
            type: 'object',
            minProperties: 1,
            additionalProperties: { $ref: '#/$defs/CharacterConfig' }
          }
        }
      }
    }
  };
}

function buildThreeSnippet(cfg, slug, castPath = './episode-cast.json') {
  const hasAtt = Array.isArray(cfg.attachments) && cfg.attachments.length > 0;
  return [
    `// Muat Three.js + BlockyActor.bundle.js (+ GLTFLoader.js jika pakai attachments .GLB)`,
    `const castData = await fetch('${castPath}').then(r => r.json());`,
    `const cfg = castData.cast['${slug}'];`,
    `const actor = BlockyStudio.createBlockyActor(THREE, cfg);`,
    `scene.add(actor.root);`,
    hasAtt ? `await actor.loadAttachments(cfg.attachments, { baseUrl: './' });` : `// Opsional: actor.attach('rightHand', customMesh, { pos: [0, 0, 0], scale: 1 });`,
    `actor.setAnimation(cfg.anim || 'idle');`,
    ``,
    `// Di loop render frame video (deterministik 30 FPS):`,
    `function renderFrame(frame) {`,
    `  const t = frame / 30;`,
    `  actor.lookAt(camera.position);`,
    `  actor.setViseme(BlockyStudio.syntheticSpeechViseme(t));`,
    `  actor.setTime(t);`,
    `  renderer.render(scene, camera);`,
    `}`
  ].join('\n');
}

function parseArgs(argv) {
  const args = { _: [], set: [], attach: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      if (key === 'json' || key === 'stdin' || key === 'help' || key === 'version') {
        args[key] = true;
      } else if (i + 1 < argv.length) {
        const val = argv[++i];
        if (key === 'set' || key === 'attach') args[key].push(val);
        else args[key] = val;
      }
    } else {
      args._.push(a);
    }
  }
  return args;
}

function coerceValue(key, rawStr) {
  const def = BS.DEFAULT_CONFIG[key];
  if (typeof def === 'boolean') {
    if (rawStr === 'true' || rawStr === '1') return true;
    if (rawStr === 'false' || rawStr === '0') return false;
    return rawStr;
  }
  if (typeof def === 'number') {
    const n = Number(rawStr);
    return Number.isFinite(n) ? n : rawStr;
  }
  return rawStr;
}

function parseAttachString(str) {
  const obj = { pos: [0, 0, 0], rotDeg: [0, 0, 0], scale: 1.0, normalize: true };
  str.split(',').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k === 'socket' || k === 'glb' || k === 'name') obj[k] = v;
    else if (k === 'scale') obj.scale = Number(v);
    else if (k === 'normalize') obj.normalize = v !== 'false' && v !== '0';
    else if (k === 'pos' || k === 'rotDeg') obj[k] = v.split(':').map(Number);
  });
  return obj;
}

function readJsonFile(filePath) {
  const abs = path.resolve(filePath);
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function pickCharacterFromData(data, slug) {
  if (data && data.cast && typeof data.cast === 'object') {
    const keys = Object.keys(data.cast);
    const chosen = slug && data.cast[slug] ? slug : keys[0];
    if (!chosen) throw new Error('episode-cast.json has empty cast object');
    return { slug: chosen, cfg: data.cast[chosen], isCast: true };
  }
  return { slug: slug || safeSlug(data.name), cfg: data, isCast: false };
}

function printHelp() {
  console.log(`Blocky Character Studio 3D v${BS.VERSION || '1.0'} — CLI (Level 1 AI Access)

Commands:
  catalog [--json]
      Show all valid enums, presets, face presets, swatches, sockets, and morph bounds.

  create [options]
      Create a strictly validated character JSON (and optionally merge into episode-cast.json).
      Options:
        --name <text>         Character display name (e.g. "Pak RT")
        --preset <id>         Base preset (${BS.PRESETS.map((p) => p.id).join(', ')})
        --face <id>           Quick face preset (${Object.keys(BS.FACE_PRESETS).join(', ')})
        --set "k=v,k2=v2"     Override fields (repeatable)
        --attach "socket=rightHand,glb=props/item.glb,scale=1,pos=0:0:0,rotDeg=0:0:0"
        --from-json <file>    Read partial/full JSON spec from file
        --stdin               Read partial/full JSON spec from stdin
        --out <file.json>     Write standalone character JSON file
        --cast <cast.json>    Insert/update character inside an episode-cast.json bundle
        --slug <id>           Custom key inside episode-cast.json (default: slug of name)
        --base <url>          Studio base URL for preview link (default: ${DEFAULT_STUDIO_URL})
        --json                Output machine-readable JSON result

  validate <file.json>
      Validate a single character JSON or episode-cast.json (strict enums + visual lint).

  link <file.json> [--slug <id>] [--base <url>]
      Print instant clickable Blocky Studio #cfg=... preview URL.

  cast-list <episode-cast.json> [--base <url>]
      List every character inside an episode-cast.json with preview links.

  snippet <file.json> [--slug <id>]
      Generate Three.js video production code snippet for the character.

  sync-schema [--out character.schema.json]
      Regenerate character.schema.json directly from js/config.js.`);
}

function main() {
  const parsed = parseArgs(process.argv.slice(2));
  const cmd = parsed._[0];

  if (parsed.version || cmd === 'version' || cmd === '-v') {
    console.log(BS.VERSION || '1.0');
    process.exit(0);
  }

  if (!cmd || parsed.help || cmd === 'help') {
    printHelp();
    process.exit(0);
  }

  if (cmd === 'sync-schema') {
    const outPath = path.resolve(parsed.out || path.join(__dirname, 'character.schema.json'));
    const schema = generateJsonSchema();
    fs.writeFileSync(outPath, JSON.stringify(schema, null, 2) + '\n', 'utf8');
    console.log(`Synced JSON Schema -> ${outPath} (${Object.keys(BS.DEFAULT_CONFIG).length} properties)`);
    return;
  }

  if (cmd === 'catalog') {
    const catalog = {
      version: BS.VERSION || '1.0',
      presets: BS.PRESETS.map((p) => ({ id: p.id, title: p.title, tag: p.tag })),
      facePresets: Object.keys(BS.FACE_PRESETS),
      swatches: BS.SWATCHES,
      sockets: BS.SOCKET_DEFS,
      numericBounds: BS.NUMERIC_BOUNDS,
      enums: BS.ENUMS
    };
    if (parsed.json) {
      console.log(JSON.stringify(catalog, null, 2));
      return;
    }
    console.log(`=== BLOCKY CHARACTER STUDIO 3D v${BS.VERSION || '1.0'} — CATALOG ===`);
    console.log(`Presets (${catalog.presets.length}): ${catalog.presets.map((p) => `${p.id} (${p.title})`).join(', ')}`);
    console.log(`Face Presets (${catalog.facePresets.length}): ${catalog.facePresets.join(', ')}`);
    console.log(`Sockets (${catalog.sockets.length}): ${catalog.sockets.map((s) => `${s.key} [${s.nodeName}]`).join(', ')}`);
    console.log('\n--- ENUMS ---');
    for (const [k, vals] of Object.entries(BS.ENUMS)) {
      console.log(`  ${k} (${vals.length}): ${vals.join(' | ')}`);
    }
    console.log('\n--- NUMERIC BOUNDS ---');
    for (const [k, [lo, hi]] of Object.entries(BS.NUMERIC_BOUNDS)) {
      console.log(`  ${k}: ${lo} .. ${hi} (default ${BS.DEFAULT_CONFIG[k]})`);
    }
    console.log('\n--- SWATCHES ---');
    for (const [k, cols] of Object.entries(BS.SWATCHES)) {
      console.log(`  ${k}: ${cols.join(' ')}`);
    }
    return;
  }

  if (cmd === 'validate') {
    const target = parsed._[1];
    if (!target) {
      console.error('Error: validate requires a JSON file path.');
      process.exit(1);
    }
    const data = readJsonFile(target);
    let allValid = true;
    const report = [];

    if (data && data.cast && typeof data.cast === 'object') {
      const entries = Object.entries(data.cast);
      if (!entries.length) {
        console.error('ERROR: cast object is empty.');
        process.exit(1);
      }
      for (const [slug, charData] of entries) {
        const res = validateCharacter(charData, `cast.${slug}`);
        if (!res.valid) allValid = false;
        report.push({ slug, ...res });
      }
    } else {
      const res = validateCharacter(data, path.basename(target));
      if (!res.valid) allValid = false;
      report.push({ slug: safeSlug(data.name), ...res });
    }

    if (parsed.json) {
      console.log(JSON.stringify({ valid: allValid, results: report.map(({ sanitized, ...r }) => r) }, null, 2));
    } else {
      report.forEach((r) => {
        console.log(`${r.valid ? 'OK' : 'FAIL'} [${r.slug}] — ${r.errors.length} error(s), ${r.warnings.length} warning(s)`);
        r.errors.forEach((e) => console.error(`  ERROR: ${e}`));
        r.warnings.forEach((w) => console.warn(`  WARN : ${w}`));
      });
    }
    process.exit(allValid ? 0 : 1);
  }

  if (cmd === 'create') {
    let draft = { ...BS.DEFAULT_CONFIG, attachments: [] };

    if (parsed.preset) {
      const found = BS.PRESETS.find((p) => p.id === parsed.preset || p.title.toLowerCase() === parsed.preset.toLowerCase());
      if (!found) {
        console.error(`ERROR: unknown preset "${parsed.preset}". Valid: ${BS.PRESETS.map((p) => p.id).join(', ')}`);
        process.exit(1);
      }
      draft = { ...draft, ...found.data, attachments: [...(found.data.attachments || [])] };
    }

    if (parsed['from-json']) {
      const incoming = readJsonFile(parsed['from-json']);
      Object.assign(draft, incoming);
    } else if (parsed.stdin) {
      const rawStdin = fs.readFileSync(0, 'utf8').trim();
      if (rawStdin) Object.assign(draft, JSON.parse(rawStdin));
    }

    if (parsed.face) {
      const fp = BS.FACE_PRESETS[parsed.face];
      if (!fp) {
        console.error(`ERROR: unknown face preset "${parsed.face}". Valid: ${Object.keys(BS.FACE_PRESETS).join(', ')}`);
        process.exit(1);
      }
      Object.assign(draft, fp, { viseme: 'auto' });
    }

    if (parsed.name) draft.name = parsed.name;

    for (const chunk of parsed.set) {
      chunk.split(',').forEach((pair) => {
        const idx = pair.indexOf('=');
        if (idx === -1) return;
        const k = pair.slice(0, idx).trim();
        const v = pair.slice(idx + 1).trim();
        if (!k) return;
        draft[k] = coerceValue(k, v);
      });
    }

    for (const attStr of parsed.attach) {
      draft.attachments = Array.isArray(draft.attachments) ? draft.attachments : [];
      draft.attachments.push(parseAttachString(attStr));
    }

    // Auto-enable paired flags if color was explicitly set via --set
    if (draft.eyeColorR !== BS.DEFAULT_CONFIG.eyeColorR && parsed.set.some((s) => s.includes('eyeColorR=')) && !parsed.set.some((s) => s.includes('heterochromia='))) {
      draft.heterochromia = true;
    }
    if (draft.hairHighlight !== BS.DEFAULT_CONFIG.hairHighlight && parsed.set.some((s) => s.includes('hairHighlight=')) && !parsed.set.some((s) => s.includes('hairTwoTone='))) {
      draft.hairTwoTone = true;
    }

    const check = validateCharacter(draft, draft.name || 'character');
    if (!check.valid) {
      if (parsed.json) {
        console.log(JSON.stringify({ ok: false, errors: check.errors, warnings: check.warnings }, null, 2));
      } else {
        console.error('Character validation FAILED:');
        check.errors.forEach((e) => console.error(`  ERROR: ${e}`));
      }
      process.exit(1);
    }

    const finalCfg = check.sanitized;
    const slug = parsed.slug ? safeSlug(parsed.slug) : safeSlug(finalCfg.name);
    const savedFiles = [];

    if (parsed.out) {
      const outPath = path.resolve(parsed.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, JSON.stringify(finalCfg, null, 2) + '\n', 'utf8');
      savedFiles.push(outPath);
    }

    if (parsed.cast) {
      const castPath = path.resolve(parsed.cast);
      fs.mkdirSync(path.dirname(castPath), { recursive: true });
      let bundle = { version: BS.VERSION || '1.0', exportedAt: new Date().toISOString(), cast: {} };
      if (fs.existsSync(castPath)) {
        try {
          const existing = JSON.parse(fs.readFileSync(castPath, 'utf8'));
          if (existing && existing.cast && typeof existing.cast === 'object') bundle = existing;
        } catch (e) {}
      }
      bundle.version = BS.VERSION || '1.0';
      bundle.exportedAt = new Date().toISOString();
      bundle.cast[slug] = finalCfg;
      fs.writeFileSync(castPath, JSON.stringify(bundle, null, 2) + '\n', 'utf8');
      savedFiles.push(castPath);
    }

    const previewUrl = buildPreviewUrl(finalCfg, parsed.base || DEFAULT_STUDIO_URL);
    const snippet = buildThreeSnippet(finalCfg, slug, parsed.cast ? ('./' + path.relative(process.cwd(), path.resolve(parsed.cast)).replace(/\\/g, '/')) : './episode-cast.json');

    if (parsed.json) {
      console.log(JSON.stringify({
        ok: true,
        slug,
        name: finalCfg.name,
        savedFiles,
        warnings: check.warnings,
        previewUrl,
        character: finalCfg
      }, null, 2));
      return;
    }

    console.log(`Created character "${finalCfg.name}" (slug: ${slug})`);
    if (savedFiles.length) savedFiles.forEach((f) => console.log(`  Saved : ${f}`));
    else console.log('  Note  : No --out or --cast specified (dry run).');
    check.warnings.forEach((w) => console.warn(`  WARN  : ${w}`));
    console.log(`  Preview Studio URL:\n  ${previewUrl}`);
    console.log(`\n  Three.js Snippet:\n${snippet.split('\n').map((l) => '  ' + l).join('\n')}`);
    return;
  }

  if (cmd === 'link') {
    const target = parsed._[1];
    if (!target) { console.error('Error: link requires a JSON file path.'); process.exit(1); }
    const { cfg } = pickCharacterFromData(readJsonFile(target), parsed.slug);
    const sanitized = BS.sanitizeConfig(cfg);
    console.log(buildPreviewUrl(sanitized, parsed.base || DEFAULT_STUDIO_URL));
    return;
  }

  if (cmd === 'snippet') {
    const target = parsed._[1];
    if (!target) { console.error('Error: snippet requires a JSON file path.'); process.exit(1); }
    const { slug, cfg } = pickCharacterFromData(readJsonFile(target), parsed.slug);
    console.log(buildThreeSnippet(BS.sanitizeConfig(cfg), slug, './' + path.basename(target)));
    return;
  }

  if (cmd === 'cast-list') {
    const target = parsed._[1];
    if (!target) { console.error('Error: cast-list requires an episode-cast.json path.'); process.exit(1); }
    const data = readJsonFile(target);
    const cast = data && data.cast ? data.cast : { [safeSlug(data.name)]: data };
    const entries = Object.entries(cast);
    console.log(`=== CAST LIST (${entries.length} character(s)) ===`);
    entries.forEach(([slug, raw], idx) => {
      const c = BS.sanitizeConfig(raw);
      const att = (c.attachments || []).length;
      const summary = [
        c.rigMode.toUpperCase(),
        c.hijab !== 'none' ? `hijab:${c.hijab}` : `hair:${c.hairStyle}`,
        c.hat !== 'none' ? `hat:${c.hat}` : null,
        c.costume !== 'none' ? `costume:${c.costume}` : `top:${c.topStyle}`,
        c.outerLayer !== 'none' ? `outer:${c.outerLayer}` : null,
        `anim:${c.anim}`,
        att ? `attachments:${att}` : null
      ].filter(Boolean).join(' | ');
      console.log(`${idx + 1}. [${slug}] ${c.name} — ${summary}`);
      console.log(`   Preview: ${buildPreviewUrl(c, parsed.base || DEFAULT_STUDIO_URL)}`);
    });
    return;
  }

  console.error(`Unknown command: "${cmd}". Run "node blocky-cli.js --help".`);
  process.exit(1);
}

main();
