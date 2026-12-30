/* ==========================================================================
   Blocky Character Studio 3D v1.0 — Full Video-Ready Schema, Presets & Poses
   ========================================================================== */
(function (global) {
  'use strict';

  const BS = (global.BlockyStudio = global.BlockyStudio || {});
  const VERSION = '1.0';

  const DEFAULT_CONFIG = {
    name: 'Karakter #11',
    seed: 11,

    // 0. Tubuh, Rig & LOD
    rigMode: 'r15',          // r6 | r15
    lod: 'medium',           // high | medium | video
    heightScale: 1.0,        // 0.72 - 1.22
    widthScale: 1.0,         // 0.78 - 1.28
    headScale: 1.0,          // 0.78 - 1.30
    limbLength: 1.0,         // 0.80 - 1.20
    headShape: 'blocky',     // blocky | silinder | kotak | chibi
    earStyle: 'none',        // none | manusia | elf | kucing | kelinci | antena
    handShape: 'blocky',     // blocky | cgrip | jari

    // 1. Wajah, Mix & Match & Lip-Sync
    skin: '#f4b78f',
    eyeShape: 'bulat',       // bulat | sipit | anime | titik | led | bintang | ketawa | kedip
    eyeColor: '#5a2f1d',
    heterochromia: false,
    eyeColorR: '#2563eb',
    browStyle: 'normal',     // normal | tebal | tipis | galak | sedih | terkejut
    mouthShape: 'antusias',  // antusias | senyum | smirk | ketawa | marah | melet | kaget_o | sedih
    viseme: 'auto',          // auto | rest | A | I | U | E | O | MBP | FV | L | SZ | WQ
    eyelashes: 'none',       // none | halus | tebal
    eyeBags: false,
    facialHair: 'none',      // none | kumis | janggut | brewok
    mole: false,
    scar: false,
    facePaint: 'none',       // none | sport | tribal
    blushColor: '#eb5a5a',
    blushIntensity: 35,      // 0 - 100
    freckles: false,
    bandaid: 'none',         // none | pipi | hidung
    faceEmote: 'none',       // none | sweat | vein | tears | pout | shine

    // 2. Rambut, Hijab & Headwear
    hairStyle: 'poni',       // poni | pendek | spiky | belah_tengah | bob | ponytail | twintails | afro | cepol | double_buns | kepang | undercut | gondrong | belah_samping | botak
    hair: '#1b1820',
    hairTwoTone: false,
    hairHighlight: '#14b8b2',
    hijab: 'none',           // none | bergo | pashmina | syari
    hijabColor: '#1e293b',
    hat: 'none',             // none | cap_depan | cap_balik | beanie | mahkota | hood_up | helm_proyek | helm_motor | peci | wisuda | koki | polisi | jerami | astronot | baret
    hatColor: '#202c55',
    hatAccent: '#ffc41f',

    // 3. Outfit Berlapis, Kostum, Logo & Sepatu
    topStyle: 'kaos',        // kaos | hoodie | varsity | lengan_panjang
    outerLayer: 'none',      // none | blazer | jas_lab | flanel | rompi | jaket_kulit | kardigan | apron
    outerColor: '#1e293b',
    costume: 'none',         // none | seragam_sd | seragam_smp | seragam_sma | batik | koko | astronot | armor
    shirt: '#14b8b2',
    pattern: 'polos',        // polos | garis_h | garis_v | colorblock | checker | polkadot
    patternColor: '#0c7c79',
    num: '11',
    backText: 'BLOCKY',
    showBackPrint: true,
    numColor: '#ffffff',
    numOutline: '#17264f',
    chestIcon: 'none',       // none | bintang | petir | hati | mahkota | api
    customLogo: '',          // optional DataURL PNG/SVG
    logoTarget: 'dada',      // dada | punggung | keduanya
    bottomStyle: 'panjang',  // panjang | pendek | cargo | rok | training | overall | sarung | jeans_sobek | celana_kulot
    pants: '#202c55',
    socksColor: '#f2f0ea',
    shoeStyle: 'sneakers',   // sneakers | boots | pantofel | sandal | rollerblades | telanjang
    shoe: '#f2f0ea',
    sole: '#bfc3c8',
    laces: '#bfc3c8',
    shoeStripe: '#14b8b2',

    // 4. Aksesoris, Prop Dua Tangan & Overhead VFX
    hpStyle: 'klasik',       // none | klasik | cat_ear
    hpBody: '#14141a',
    hpAccent: '#ffc41f',
    glasses: 'none',         // none | bulat | kotak | hitam | visor | monocle
    glassesColor: '#1b1f2a',
    mask: false,
    maskColor: '#1e2433',
    neckAcc: 'none',         // none | dasi | dasi_kupu | syal | kalung | lanyard | stetoskop | bandana | kamera_kalung
    neckColor: '#dc2626',
    wristAcc: 'none',        // none | jam | gelang | sarung_tangan | fingerless | perban
    wristColor: '#1e2433',
    belt: false,
    backAcc: 'none',         // none | ransel | jubah | sayap | skateboard | gitar | jetpack | quiver | ekor_kucing | ekor_naga | perisai | ekor_rubah
    backColor: '#25315a',
    backAccent: '#ffc41f',
    rightProp: 'none',       // none | mikrofon | gamepad | pedang | boba | hp | laptop | buku | pointer | kamera | kopi | koper | senter | palu | signboard
    leftProp: 'none',        // same options
    propColor: '#14b8b2',
    signText: 'SUBSCRIBE!',
    vfx: 'none',             // none | idea | question | exclaim | loading | stars | fire | hati

    // 5. Pose, Animasi Aktor & Look-At
    pose: 'dinamis',         // dinamis | santai | hore | lompat | lari | duduk | peace | silang_tangan
    anim: 'idle',            // diam | idle | walk | walk_fast | run | sit_chair | sit_type | talk_1 | talk_2 | talk_3 | point | nod | shake_head | shock | sad | laugh | scroll_phone | melambai | joget | tepuk_tangan | tidur
    lookMode: 'free',        // free | camera | cursor
    headYaw: 0,
    headPitch: 0,
    headTilt: 0,
    leftArmOffset: 0,
    rightArmOffset: 0,
    autoBlink: true,
    autoRotate: false,

    // 6. Studio, Shader & Kamera
    lighting: 'studio',      // studio | cyberpunk | senja | dramatis
    stage: 'studio',         // studio | dark | light | podium | greenscreen | transparan
    finish: 'matte',         // matte | vinyl | neon | toon | clay | voxel
    outlineWidth: 0.035,     // 0.01 - 0.08 (for toon)
    orbitMode: 'camera',     // camera | turntable

    // 7. Custom 3D Socket Attachments (loaded via actor.loadAttachments in Three.js video!)
    attachments: []          // [{ socket, glb, name, pos:[x,y,z], rotDeg:[rx,ry,rz], scale, normalize }]
  };

  // Single Source of Truth for all valid enum values & numeric bounds (used by Schema, CLI & AI!)
  const ENUMS = {
    rigMode: ['r15', 'r6'],
    lod: ['video', 'medium', 'high'],
    headShape: ['blocky', 'silinder', 'kotak', 'chibi'],
    earStyle: ['none', 'manusia', 'elf', 'kucing', 'kelinci', 'antena', 'beruang', 'rubah', 'tanduk'],
    handShape: ['blocky', 'cgrip', 'jari'],
    eyeShape: ['bulat', 'anime', 'sipit', 'titik', 'led', 'bintang', 'ketawa', 'kedip', 'hati', 'spiral', 'silang', 'kucing'],
    browStyle: ['normal', 'tebal', 'tipis', 'galak', 'sedih', 'terkejut'],
    mouthShape: ['antusias', 'senyum', 'smirk', 'ketawa', 'marah', 'melet', 'kaget_o', 'sedih', 'kucing_w', 'datar', 'geram', 'siul'],
    viseme: ['auto', 'rest', 'A', 'I', 'U', 'E', 'O', 'MBP', 'FV', 'L', 'SZ', 'WQ'],
    eyelashes: ['none', 'halus', 'tebal'],
    facialHair: ['none', 'kumis', 'janggut', 'brewok'],
    facePaint: ['none', 'sport', 'tribal'],
    bandaid: ['none', 'pipi', 'hidung'],
    faceEmote: ['none', 'sweat', 'vein', 'tears', 'pout', 'shine', 'blush_lines', 'gloom', 'sparkle'],
    hairStyle: [
      'poni', 'pendek', 'spiky', 'belah_tengah', 'bob',
      'ponytail', 'twintails', 'afro', 'cepol', 'double_buns',
      'kepang', 'undercut', 'gondrong', 'belah_samping', 'botak',
      'mullet', 'mohawk', 'pompadour', 'koma', 'cepak',
      'panjang_lurus', 'kuncir_samping', 'kepang_satu', 'ikal'
    ],
    hijab: ['none', 'bergo', 'pashmina', 'syari', 'segi_empat', 'turban', 'sport', 'niqab'],
    hat: [
      'none', 'cap_depan', 'cap_balik', 'beanie', 'mahkota',
      'hood_up', 'helm_proyek', 'helm_motor', 'peci', 'wisuda',
      'koki', 'polisi', 'jerami', 'astronot', 'baret',
      'bucket', 'koboi', 'fedora', 'ikat_kepala', 'blangkon', 'penyihir'
    ],
    topStyle: ['kaos', 'hoodie', 'varsity', 'lengan_panjang', 'kemeja', 'turtleneck'],
    outerLayer: ['none', 'blazer', 'jas_lab', 'flanel', 'rompi', 'jaket_kulit', 'kardigan', 'apron', 'puffer', 'trench', 'kimono', 'rompi_rajut'],
    costume: ['none', 'seragam_sd', 'seragam_smp', 'seragam_sma', 'batik', 'koko', 'astronot', 'armor', 'polisi', 'koki', 'olahraga', 'ojol'],
    pattern: ['polos', 'garis_h', 'garis_v', 'colorblock', 'checker', 'polkadot', 'flanel_kotak', 'camo', 'gradasi'],
    chestIcon: ['none', 'bintang', 'petir', 'hati', 'mahkota', 'api', 'roket', 'musik', 'tengkorak'],
    logoTarget: ['dada', 'punggung', 'keduanya'],
    bottomStyle: ['panjang', 'pendek', 'cargo', 'rok', 'training', 'overall', 'sarung', 'jeans_sobek', 'celana_kulot', 'rok_panjang', 'chino', 'jogger'],
    shoeStyle: ['sneakers', 'boots', 'pantofel', 'sandal', 'rollerblades', 'telanjang', 'mary_jane', 'loafers', 'sandal_jepit'],
    hpStyle: ['none', 'klasik', 'cat_ear', 'bunny_ear', 'headset_mic', 'retro', 'cyber', 'earbud', 'leher'],
    glasses: ['none', 'bulat', 'kotak', 'hitam', 'visor', 'monocle', 'cat_eye', 'goggles', 'dahi'],
    neckAcc: ['none', 'dasi', 'dasi_kupu', 'syal', 'kalung', 'lanyard', 'stetoskop', 'bandana', 'kamera_kalung'],
    wristAcc: ['none', 'jam', 'gelang', 'sarung_tangan', 'fingerless', 'perban'],
    backAcc: ['none', 'ransel', 'jubah', 'sayap', 'skateboard', 'gitar', 'jetpack', 'quiver', 'ekor_kucing', 'ekor_naga', 'perisai', 'ekor_rubah', 'tas_selempang', 'tabung_oksigen', 'sayap_malaikat'],
    rightProp: ['none', 'mikrofon', 'gamepad', 'pedang', 'boba', 'hp', 'laptop', 'buku', 'pointer', 'kamera', 'kopi', 'koper', 'senter', 'palu', 'signboard', 'payung', 'tote_bag', 'piala'],
    leftProp: ['none', 'mikrofon', 'gamepad', 'pedang', 'boba', 'hp', 'laptop', 'buku', 'pointer', 'kamera', 'kopi', 'koper', 'senter', 'palu', 'signboard', 'payung', 'tote_bag', 'piala'],
    vfx: ['none', 'idea', 'question', 'exclaim', 'loading', 'stars', 'fire', 'hati', 'music', 'zzz', 'badai', 'halo'],
    pose: ['dinamis', 'santai', 'hore', 'lompat', 'lari', 'duduk', 'peace', 'silang_tangan'],
    anim: ['diam', 'idle', 'walk', 'walk_fast', 'run', 'sit_chair', 'sit_type', 'talk_1', 'talk_2', 'talk_3', 'point', 'nod', 'shake_head', 'shock', 'sad', 'laugh', 'scroll_phone', 'melambai', 'joget', 'tepuk_tangan', 'tidur'],
    lookMode: ['free', 'camera', 'cursor'],
    lighting: ['studio', 'cyberpunk', 'senja', 'dramatis'],
    stage: ['studio', 'dark', 'light', 'podium', 'greenscreen', 'transparan'],
    finish: ['matte', 'vinyl', 'neon', 'toon', 'clay', 'voxel'],
    orbitMode: ['camera', 'turntable'],
    socket: ['rightHand', 'leftHand', 'headTop', 'face', 'neck', 'chest', 'back', 'waist', 'overhead']
  };

  const NUMERIC_BOUNDS = {
    seed: [0, 999999],
    heightScale: [0.72, 1.22],
    widthScale: [0.78, 1.28],
    headScale: [0.78, 1.30],
    limbLength: [0.80, 1.20],
    blushIntensity: [0, 100],
    headYaw: [-45, 45],
    headPitch: [-30, 30],
    headTilt: [-25, 25],
    leftArmOffset: [-90, 90],
    rightArmOffset: [-90, 90],
    outlineWidth: [0.01, 0.08]
  };

  const COLOR_KEYS = [
    'skin', 'eyeColor', 'eyeColorR', 'blushColor',
    'hair', 'hairHighlight', 'hijabColor', 'hatColor', 'hatAccent',
    'outerColor', 'shirt', 'patternColor', 'numColor', 'numOutline',
    'pants', 'socksColor', 'shoe', 'sole', 'laces', 'shoeStripe',
    'hpBody', 'hpAccent', 'glassesColor', 'maskColor', 'neckColor',
    'wristColor', 'backColor', 'backAccent', 'propColor'
  ];

  const SWATCHES = {
    skin: ['#fff0e1', '#ffe6d4', '#fde0c9', '#f4b78f', '#e59d73', '#c67d53', '#a66843', '#8d5535', '#5a3420', '#3e2315'],
    hair: ['#1b1820', '#4a2e1b', '#a8652e', '#e2b857', '#e86a2c', '#d9485f', '#2463eb', '#14b8b2', '#8b5cf6', '#e8eef5'],
    vibrant: ['#14b8b2', '#202c55', '#ef4444', '#f59e0b', '#10b981', '#6366f1', '#ec4899', '#38bdf8', '#1e2433', '#f2f0ea'],
    eye: ['#5a2f1d', '#1f2937', '#2563eb', '#06b6d4', '#059669', '#9333ea', '#ec4899', '#dc2626', '#d97706', '#64748b']
  };

  // Quick expression presets (12 = 4×3 balanced grid!)
  const FACE_PRESETS = {
    antusias: { eyeShape: 'bulat', browStyle: 'normal', mouthShape: 'antusias', faceEmote: 'none', eyeBags: false },
    senyum: { eyeShape: 'bulat', browStyle: 'normal', mouthShape: 'senyum', faceEmote: 'none', eyeBags: false },
    kedip: { eyeShape: 'kedip', browStyle: 'normal', mouthShape: 'senyum', faceEmote: 'none', eyeBags: false },
    cool: { eyeShape: 'sipit', browStyle: 'tebal', mouthShape: 'smirk', faceEmote: 'none', eyeBags: false },
    ketawa: { eyeShape: 'ketawa', browStyle: 'normal', mouthShape: 'ketawa', faceEmote: 'none', eyeBags: false },
    marah: { eyeShape: 'anime', browStyle: 'galak', mouthShape: 'marah', faceEmote: 'vein', eyeBags: false },
    bintang: { eyeShape: 'bintang', browStyle: 'terkejut', mouthShape: 'antusias', faceEmote: 'none', eyeBags: false },
    melet: { eyeShape: 'kedip', browStyle: 'normal', mouthShape: 'melet', faceEmote: 'none', eyeBags: false },
    kaget: { eyeShape: 'bulat', browStyle: 'terkejut', mouthShape: 'kaget_o', faceEmote: 'sweat', eyeBags: false },
    sedih: { eyeShape: 'bulat', browStyle: 'sedih', mouthShape: 'sedih', faceEmote: 'tears', eyeBags: false },
    ngantuk: { eyeShape: 'sipit', browStyle: 'sedih', mouthShape: 'kaget_o', faceEmote: 'none', eyeBags: true },
    malu: { eyeShape: 'anime', browStyle: 'sedih', mouthShape: 'senyum', faceEmote: 'pout', blushIntensity: 78, eyeBags: false }
  };

  // Full R6 + R15 pose definitions (elbows & knees apply in R15 mode)
  const POSES = {
    dinamis: {
      label: 'Dinamis',
      rootY: 0,
      torsoRot: [0.02, 0.04, -0.02],
      headRot: [-0.03, 0.06, -0.07],
      leftArm: [-0.12, 0, -0.58],
      rightArm: [-0.30, 0, 2.22],
      leftElbow: -0.22,
      rightElbow: -0.28,
      leftLeg: [0.04, 0, -0.07],
      rightLeg: [-0.20, 0, 0.10],
      leftKnee: 0.08,
      rightKnee: 0.24
    },
    santai: {
      label: 'Santai',
      rootY: 0,
      torsoRot: [0, 0, 0],
      headRot: [0.02, 0, 0],
      leftArm: [0, 0, -0.14],
      rightArm: [0, 0, 0.14],
      leftElbow: -0.10,
      rightElbow: -0.10,
      leftLeg: [0, 0, -0.04],
      rightLeg: [0, 0, 0.04],
      leftKnee: 0,
      rightKnee: 0
    },
    hore: {
      label: 'Hore',
      rootY: 0.08,
      torsoRot: [-0.08, 0, 0],
      headRot: [-0.14, 0, 0],
      leftArm: [-0.22, 0, -2.42],
      rightArm: [-0.22, 0, 2.42],
      leftElbow: -0.20,
      rightElbow: -0.20,
      leftLeg: [-0.08, 0, -0.14],
      rightLeg: [-0.08, 0, 0.14],
      leftKnee: 0.12,
      rightKnee: 0.12
    },
    lompat: {
      label: 'Lompat',
      rootY: 0.62,
      torsoRot: [0.08, -0.08, 0.04],
      headRot: [-0.12, 0.08, -0.06],
      leftArm: [-0.45, 0, -1.95],
      rightArm: [0.25, 0, 1.45],
      leftElbow: -0.45,
      rightElbow: -0.35,
      leftLeg: [-0.62, 0, -0.14],
      rightLeg: [0.42, 0, 0.16],
      leftKnee: 0.85,
      rightKnee: 0.65
    },
    lari: {
      label: 'Lari',
      rootY: 0.18,
      torsoRot: [0.22, 0.08, 0],
      headRot: [-0.14, -0.06, 0],
      leftArm: [-0.82, 0, -0.22],
      rightArm: [0.78, 0, 0.22],
      leftElbow: -0.92,
      rightElbow: -0.82,
      leftLeg: [0.64, 0, -0.05],
      rightLeg: [-0.74, 0, 0.05],
      leftKnee: 0.78,
      rightKnee: 0.35
    },
    duduk: {
      label: 'Duduk',
      rootY: -1.12,
      torsoRot: [-0.04, 0, 0],
      headRot: [0.04, 0.04, -0.02],
      leftArm: [-0.48, 0, -0.18],
      rightArm: [-0.48, 0, 0.18],
      leftElbow: -0.62,
      rightElbow: -0.62,
      leftLeg: [-1.45, 0, -0.10],
      rightLeg: [-1.45, 0, 0.10],
      leftKnee: 1.38,
      rightKnee: 1.38
    },
    peace: {
      label: 'Peace',
      rootY: 0,
      torsoRot: [0, -0.12, 0.05],
      headRot: [-0.04, 0.14, 0.11],
      leftArm: [0.12, 0, -0.72],
      rightArm: [-0.65, -0.15, 2.02],
      leftElbow: -0.78,
      rightElbow: -0.45,
      leftLeg: [0.06, 0, -0.12],
      rightLeg: [-0.08, 0, 0.06],
      leftKnee: 0.10,
      rightKnee: 0.05
    },
    silang_tangan: {
      label: 'Tangan Silang',
      rootY: 0,
      torsoRot: [-0.03, 0.12, 0],
      headRot: [0.02, -0.10, -0.04],
      leftArm: [-0.68, 0.42, 0.34],
      rightArm: [-0.74, -0.42, -0.34],
      leftElbow: -1.18,
      rightElbow: -1.18,
      leftLeg: [0.02, 0, -0.08],
      rightLeg: [-0.04, 0, 0.08],
      leftKnee: 0.04,
      rightKnee: 0.04
    }
  };

  const LIGHTING_PRESETS = {
    studio: {
      label: 'Studio Siang',
      envBg: 0x586274,
      envBoxes: [[0xfff0dc, 4.0, -6, 5, 5], [0xcfe4ff, 2.5, 7, 2, 2], [0xffffff, 3.0, 0, 8, -2]],
      hemi: [0xdceeff, 0x4a3a35, 0.50],
      key: [0xffe8d2, 1.75, -5, 10, 8],
      rim1: [0x74d8ff, 1.45, 6, 6, -6],
      rim2: [0xffb26b, 0.80, -7, 4, -5],
      exposure: 1.0
    },
    cyberpunk: {
      label: 'Cyberpunk',
      envBg: 0x16122b,
      envBoxes: [[0x00f0ff, 5.5, -6, 4, 4], [0xff2bd6, 5.0, 6, 3, -3], [0x6b21a8, 3.0, 0, 8, 2]],
      hemi: [0x7dd3fc, 0x3b0764, 0.55],
      key: [0xd8f3ff, 1.35, -5, 9, 8],
      rim1: [0xff2bd6, 2.40, 7, 5, -5],
      rim2: [0x00f0ff, 2.10, -7, 5, -4],
      exposure: 1.08
    },
    senja: {
      label: 'Senja',
      envBg: 0x543843,
      envBoxes: [[0xff9b54, 5.0, -7, 4, 6], [0xff5e7e, 3.2, 6, 5, -4], [0xffe4b5, 2.8, 0, 8, 2]],
      hemi: [0xffd8b8, 0x3c233a, 0.52],
      key: [0xffb878, 1.95, -6, 7, 8],
      rim1: [0xff6b8b, 1.55, 6, 6, -6],
      rim2: [0x7c83ff, 0.90, 5, 3, 5],
      exposure: 1.02
    },
    dramatis: {
      label: 'Dramatis',
      envBg: 0x191d26,
      envBoxes: [[0xffffff, 4.5, -5, 8, 6], [0x38bdf8, 2.0, 7, 2, -6], [0x1e293b, 1.2, 0, -4, 0]],
      hemi: [0x94a3b8, 0x0f172a, 0.25],
      key: [0xfff6e8, 2.30, -4, 11, 7],
      rim1: [0x60a5fa, 1.85, 6, 6, -7],
      rim2: [0xf97316, 0.65, -7, 3, -6],
      exposure: 0.98
    }
  };

  const STAGE_PRESETS = {
    studio: { label: 'Gradasi Studio', cssBg: 'radial-gradient(circle at 50% 42%, var(--stage-a), var(--stage-b) 85%)', exportStops: ['#2b3950', '#0f1726'], lightStops: ['#eef3f4', '#b9cbd1'], showPodium: false, solidColor: null },
    dark: { label: 'Gelap Studio', cssBg: 'radial-gradient(circle at 50% 40%, #263147, #0b101b 85%)', exportStops: ['#263147', '#0b101b'], lightStops: ['#263147', '#0b101b'], showPodium: false, solidColor: null },
    light: { label: 'Terang Bersih', cssBg: 'radial-gradient(circle at 50% 42%, #f7fafb, #cad8df 85%)', exportStops: ['#f7fafb', '#cad8df'], lightStops: ['#f7fafb', '#cad8df'], showPodium: false, solidColor: null },
    podium: { label: 'Podium & Grid', cssBg: 'radial-gradient(circle at 50% 38%, #1f2b44, #0a0f1a 88%)', exportStops: ['#1f2b44', '#0a0f1a'], lightStops: ['#dce8f2', '#9fb6c9'], showPodium: true, solidColor: null },
    greenscreen: { label: 'Green Screen', cssBg: '#00ff00', exportStops: ['#00ff00', '#00ff00'], lightStops: ['#00ff00', '#00ff00'], showPodium: false, solidColor: '#00ff00' },
    transparan: { label: 'Transparan', cssBg: 'repeating-conic-gradient(var(--checker-a) 0% 25%, var(--checker-b) 0% 50%) 50% / 22px 22px', exportStops: null, lightStops: null, showPodium: false, solidColor: null }
  };

  const PRESETS = [
    {
      id: 'original12',
      title: 'Original',
      tag: 'Klasik',
      accent: '#14b8b2',
      data: { ...DEFAULT_CONFIG }
    },
    {
      id: 'cyber_gamer',
      title: 'Cyber Gamer',
      tag: 'Neon / Cat-Ear',
      accent: '#ec4899',
      data: {
        ...DEFAULT_CONFIG,
        name: 'Cyber Nova',
        skin: '#fde0c9',
        eyeShape: 'sipit',
        eyeColor: '#2563eb',
        heterochromia: true,
        eyeColorR: '#ec4899',
        browStyle: 'tebal',
        mouthShape: 'smirk',
        blushIntensity: 18,
        hairStyle: 'spiky',
        hair: '#151726',
        hairTwoTone: true,
        hairHighlight: '#00e5ff',
        topStyle: 'hoodie',
        shirt: '#1c2038',
        pattern: 'colorblock',
        patternColor: '#6d28d9',
        num: '99',
        backText: 'CYBER',
        numColor: '#00e5ff',
        numOutline: '#0d0f1a',
        chestIcon: 'petir',
        bottomStyle: 'cargo',
        pants: '#151828',
        shoe: '#151828',
        sole: '#00e5ff',
        laces: '#ec4899',
        shoeStripe: '#ec4899',
        hpStyle: 'cat_ear',
        hpBody: '#0f121f',
        hpAccent: '#00e5ff',
        glasses: 'visor',
        glassesColor: '#00e5ff',
        backAcc: 'sayap',
        backColor: '#1e1b4b',
        backAccent: '#00e5ff',
        rightProp: 'gamepad',
        propColor: '#ec4899',
        pose: 'dinamis',
        anim: 'idle',
        lighting: 'cyberpunk',
        stage: 'podium',
        finish: 'neon'
      }
    },
    {
      id: 'host_edukasi',
      title: 'Host Edukasi',
      tag: 'Video Explainer',
      accent: '#3b82f6',
      data: {
        ...DEFAULT_CONFIG,
        name: 'Kak Dimas',
        skin: '#e59d73',
        eyeShape: 'bulat',
        eyeColor: '#5a2f1d',
        browStyle: 'normal',
        mouthShape: 'senyum',
        hairStyle: 'belah_samping',
        hair: '#221c1a',
        topStyle: 'lengan_panjang',
        outerLayer: 'blazer',
        outerColor: '#1e3a5f',
        shirt: '#f8fafc',
        num: '',
        showBackPrint: false,
        bottomStyle: 'panjang',
        pants: '#1e293b',
        shoeStyle: 'pantofel',
        shoe: '#3b2416',
        sole: '#1c120c',
        hpStyle: 'none',
        glasses: 'kotak',
        glassesColor: '#1e293b',
        neckAcc: 'dasi',
        neckColor: '#ef4444',
        wristAcc: 'jam',
        rightProp: 'pointer',
        leftProp: 'buku',
        propColor: '#3b82f6',
        vfx: 'idea',
        pose: 'santai',
        anim: 'talk_1',
        lighting: 'studio',
        stage: 'light',
        finish: 'toon'
      }
    },
    {
      id: 'hijab_siswa',
      title: 'Siswi SMA',
      tag: 'Hijab / Cerita',
      accent: '#a855f7',
      data: {
        ...DEFAULT_CONFIG,
        name: 'Alya SMA',
        heightScale: 0.94,
        widthScale: 0.92,
        skin: '#f4b78f',
        eyeShape: 'anime',
        eyeColor: '#4a2e1b',
        eyelashes: 'halus',
        mouthShape: 'senyum',
        blushIntensity: 42,
        hijab: 'pashmina',
        hijabColor: '#f8fafc',
        topStyle: 'lengan_panjang',
        costume: 'seragam_sma',
        shirt: '#f8fafc',
        num: '',
        showBackPrint: false,
        bottomStyle: 'rok',
        pants: '#64748b',
        socksColor: '#ffffff',
        shoeStyle: 'sneakers',
        shoe: '#18181b',
        sole: '#f8fafc',
        laces: '#ffffff',
        shoeStripe: '#64748b',
        hpStyle: 'none',
        neckAcc: 'none',
        backAcc: 'ransel',
        backColor: '#6366f1',
        backAccent: '#475569',
        rightProp: 'buku',
        leftProp: 'hp',
        propColor: '#a855f7',
        pose: 'santai',
        anim: 'walk',
        lighting: 'studio',
        stage: 'studio',
        finish: 'matte'
      }
    },
    {
      id: 'dokter_pro',
      title: 'Dokter Lab',
      tag: 'Profesi',
      accent: '#22c55e',
      data: {
        ...DEFAULT_CONFIG,
        name: 'dr. Nadia',
        skin: '#fde0c9',
        eyeShape: 'bulat',
        eyeColor: '#1f2937',
        eyelashes: 'halus',
        mouthShape: 'senyum',
        hairStyle: 'cepol',
        hair: '#2b1e19',
        topStyle: 'lengan_panjang',
        outerLayer: 'jas_lab',
        outerColor: '#f8fafc',
        shirt: '#0d9488',
        num: '',
        showBackPrint: false,
        bottomStyle: 'panjang',
        pants: '#0f766e',
        shoeStyle: 'sneakers',
        shoe: '#f8fafc',
        sole: '#cbd5e1',
        hpStyle: 'none',
        glasses: 'bulat',
        glassesColor: '#475569',
        neckAcc: 'stetoskop',
        neckColor: '#1e293b',
        wristAcc: 'jam',
        rightProp: 'buku',
        propColor: '#10b981',
        pose: 'santai',
        anim: 'talk_2',
        lighting: 'studio',
        stage: 'light',
        finish: 'vinyl'
      }
    },
    {
      id: 'astronot_space',
      title: 'Astronot',
      tag: 'Sci-Fi',
      accent: '#ef4444',
      data: {
        ...DEFAULT_CONFIG,
        name: 'Kapten Astro',
        skin: '#e59d73',
        eyeShape: 'bintang',
        eyeColor: '#2563eb',
        mouthShape: 'antusias',
        hairStyle: 'pendek',
        hat: 'astronot',
        hatColor: '#f8fafc',
        hatAccent: '#f59e0b',
        topStyle: 'lengan_panjang',
        costume: 'astronot',
        shirt: '#f1f5f9',
        patternColor: '#f59e0b',
        num: '01',
        backText: 'SPACE',
        numColor: '#1e293b',
        numOutline: '#f59e0b',
        bottomStyle: 'cargo',
        pants: '#e2e8f0',
        shoeStyle: 'boots',
        shoe: '#334155',
        sole: '#f59e0b',
        hpStyle: 'none',
        belt: true,
        backAcc: 'jetpack',
        backColor: '#e2e8f0',
        backAccent: '#f59e0b',
        rightProp: 'senter',
        propColor: '#38bdf8',
        vfx: 'stars',
        pose: 'lompat',
        anim: 'idle',
        lighting: 'dramatis',
        stage: 'podium',
        finish: 'vinyl'
      }
    },
    {
      id: 'street_skater',
      title: 'Street Skater',
      tag: 'Streetwear',
      accent: '#f97316',
      data: {
        ...DEFAULT_CONFIG,
        name: 'Raka Skate',
        skin: '#e59d73',
        eyeShape: 'kedip',
        mouthShape: 'melet',
        bandaid: 'hidung',
        hairStyle: 'belah_tengah',
        hair: '#2b1e19',
        hairTwoTone: true,
        hairHighlight: '#f97316',
        hat: 'cap_balik',
        hatColor: '#18181b',
        hatAccent: '#f97316',
        topStyle: 'kaos',
        shirt: '#f4f4f5',
        pattern: 'checker',
        patternColor: '#18181b',
        num: '07',
        backText: 'SKATE',
        numColor: '#f97316',
        numOutline: '#18181b',
        bottomStyle: 'pendek',
        pants: '#27272a',
        shoeStyle: 'rollerblades',
        shoe: '#18181b',
        sole: '#f97316',
        laces: '#f97316',
        shoeStripe: '#f97316',
        hpStyle: 'none',
        glasses: 'hitam',
        glassesColor: '#18181b',
        backAcc: 'skateboard',
        backColor: '#f97316',
        backAccent: '#18181b',
        rightProp: 'boba',
        propColor: '#f97316',
        pose: 'peace',
        anim: 'joget',
        lighting: 'senja',
        stage: 'studio',
        finish: 'matte'
      }
    },
    {
      id: 'bapak_proyek',
      title: 'Insinyur Proyek',
      tag: 'Komedi / Edukasi',
      accent: '#facc15',
      data: {
        ...DEFAULT_CONFIG,
        name: 'Pak Budi',
        heightScale: 1.06,
        widthScale: 1.12,
        skin: '#c67d53',
        eyeShape: 'bulat',
        browStyle: 'tebal',
        mouthShape: 'senyum',
        facialHair: 'kumis',
        hairStyle: 'pendek',
        hair: '#1f2937',
        hat: 'helm_proyek',
        hatColor: '#facc15',
        hatAccent: '#18181b',
        topStyle: 'kaos',
        outerLayer: 'rompi',
        outerColor: '#f97316',
        shirt: '#1e3a8a',
        num: '',
        showBackPrint: false,
        bottomStyle: 'cargo',
        pants: '#334155',
        shoeStyle: 'boots',
        shoe: '#78350f',
        sole: '#1c1917',
        hpStyle: 'none',
        belt: true,
        wristAcc: 'sarung_tangan',
        wristColor: '#facc15',
        rightProp: 'palu',
        leftProp: 'signboard',
        signText: 'HATI-HATI!',
        propColor: '#facc15',
        pose: 'santai',
        anim: 'talk_1',
        lighting: 'studio',
        stage: 'studio',
        finish: 'clay'
      }
    }
  ];

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function generateRandomConfig(currentName) {
    const palettes = [
      { primary: '#14b8b2', secondary: '#0c7c79', pants: '#1f2b4d', accent: '#ffc41f', shoe: '#f2f0ea' },
      { primary: '#ef4444', secondary: '#991b1b', pants: '#1e293b', accent: '#fde047', shoe: '#f8fafc' },
      { primary: '#6366f1', secondary: '#3730a3', pants: '#18181b', accent: '#22d3ee', shoe: '#e2e8f0' },
      { primary: '#10b981', secondary: '#065f46', pants: '#1f2937', accent: '#fbbf24', shoe: '#f9fafb' },
      { primary: '#ec4899', secondary: '#9d174d', pants: '#1e1b4b', accent: '#38bdf8', shoe: '#fdf2f8' },
      { primary: '#f97316', secondary: '#9a3412', pants: '#27272a', accent: '#facc15', shoe: '#18181b' }
    ];
    const pal = pick(palettes);
    const useHijab = Math.random() < 0.16;
    const hat = !useHijab && Math.random() < 0.42
      ? pick(['cap_depan', 'cap_balik', 'beanie', 'mahkota', 'helm_proyek', 'peci', 'koki', 'jerami', 'baret', 'bucket', 'koboi', 'fedora', 'ikat_kepala', 'blangkon'])
      : 'none';
    const hpStyle = !useHijab && hat === 'none' && Math.random() < 0.58
      ? pick(['klasik', 'cat_ear', 'bunny_ear', 'headset_mic', 'retro', 'cyber', 'earbud', 'leher'])
      : (!useHijab && Math.random() < 0.22 ? pick(['earbud', 'leher']) : 'none');
    const numVal = String(Math.floor(Math.random() * 99) + 1).padStart(2, '0');
    const facePreset = pick(Object.values(FACE_PRESETS));
    const topStyle = pick(['kaos', 'hoodie', 'varsity', 'lengan_panjang', 'kemeja', 'turtleneck']);
    const outerLayer = Math.random() < 0.38
      ? pick(['blazer', 'flanel', 'rompi', 'jaket_kulit', 'kardigan', 'puffer', 'trench', 'kimono', 'rompi_rajut'])
      : 'none';
    const isCasualTop = ['kaos', 'hoodie', 'varsity', 'lengan_panjang'].includes(topStyle);
    const isFormalOuter = ['blazer', 'jas_lab', 'trench', 'rompi_rajut', 'apron', 'kimono'].includes(outerLayer);
    const canJerseyPrint = isCasualTop && !isFormalOuter;
    const showNum = canJerseyPrint && Math.random() < 0.25;
    const showBackPrint = showNum && Math.random() < 0.7;
    const chestIcon = !showNum && canJerseyPrint && Math.random() < 0.30
      ? pick(['bintang', 'petir', 'hati', 'mahkota', 'api', 'roket', 'musik', 'tengkorak'])
      : 'none';

    return {
      ...DEFAULT_CONFIG,
      name: currentName || `Blocky #${numVal}`,
      seed: Math.floor(Math.random() * 9999),
      rigMode: 'r15',
      lod: 'medium',
      heightScale: Number((0.92 + Math.random() * 0.18).toFixed(2)),
      widthScale: Number((0.92 + Math.random() * 0.18).toFixed(2)),
      headScale: Number((0.94 + Math.random() * 0.14).toFixed(2)),
      limbLength: 1.0,
      headShape: pick(['blocky', 'blocky', 'blocky', 'chibi', 'kotak']),
      earStyle: !useHijab && Math.random() < 0.25 ? pick(['manusia', 'elf', 'kucing', 'kelinci', 'antena', 'beruang', 'rubah', 'tanduk']) : 'none',
      handShape: pick(['blocky', 'blocky', 'cgrip']),

      skin: pick(SWATCHES.skin),
      eyeShape: Math.random() < 0.2 ? pick(['hati', 'kucing', 'bintang', 'anime']) : facePreset.eyeShape,
      eyeColor: pick(SWATCHES.eye),
      heterochromia: Math.random() < 0.15,
      eyeColorR: pick(SWATCHES.eye),
      browStyle: facePreset.browStyle,
      mouthShape: Math.random() < 0.2 ? pick(['kucing_w', 'datar', 'siul', 'senyum']) : facePreset.mouthShape,
      eyelashes: Math.random() < 0.3 ? 'halus' : 'none',
      facialHair: !useHijab && Math.random() < 0.14 ? pick(['kumis', 'janggut']) : 'none',
      blushIntensity: Math.floor(Math.random() * 45) + 15,
      freckles: Math.random() < 0.22,
      bandaid: Math.random() < 0.2 ? pick(['pipi', 'hidung']) : 'none',
      faceEmote: Math.random() < 0.2 ? pick(['sweat', 'vein', 'pout', 'blush_lines', 'sparkle']) : 'none',

      hairStyle: pick([
        'poni', 'pendek', 'spiky', 'belah_tengah', 'bob', 'ponytail', 'twintails',
        'afro', 'cepol', 'undercut', 'gondrong', 'mullet', 'mohawk', 'pompadour',
        'koma', 'cepak', 'panjang_lurus', 'kuncir_samping', 'kepang_satu', 'ikal'
      ]),
      hair: pick(SWATCHES.hair),
      hairTwoTone: Math.random() < 0.4,
      hairHighlight: pal.accent,
      hijab: useHijab ? pick(['bergo', 'pashmina', 'syari', 'segi_empat', 'turban', 'sport']) : 'none',
      hijabColor: pal.primary,
      hat,
      hatColor: pal.pants,
      hatAccent: pal.accent,

      topStyle,
      outerLayer,
      outerColor: pal.pants,
      costume: 'none',
      shirt: pal.primary,
      pattern: pick(['polos', 'polos', 'garis_h', 'garis_v', 'colorblock', 'checker', 'polkadot', 'flanel_kotak', 'camo', 'gradasi']),
      patternColor: pal.secondary,
      num: showNum ? numVal : '',
      backText: showBackPrint ? pick(['BLOCKY', 'HERO', 'STAR', 'NOVA', 'VIBE', 'PRO']) : '',
      showBackPrint,
      numColor: '#ffffff',
      numOutline: pal.pants,
      chestIcon,
      bottomStyle: useHijab
        ? pick(['rok_panjang', 'celana_kulot', 'panjang', 'rok'])
        : pick(['panjang', 'pendek', 'cargo', 'training', 'jeans_sobek', 'celana_kulot', 'chino', 'jogger']),
      pants: pal.pants,
      socksColor: '#f2f0ea',
      shoeStyle: pick(['sneakers', 'sneakers', 'boots', 'rollerblades', 'sandal', 'mary_jane', 'loafers', 'sandal_jepit']),
      shoe: pal.shoe,
      sole: '#bfc3c8',
      laces: pal.accent,
      shoeStripe: pal.primary,

      hpStyle,
      hpBody: '#14141a',
      hpAccent: pal.accent,
      glasses: Math.random() < 0.42 ? pick(['bulat', 'kotak', 'hitam', 'visor', 'monocle', 'cat_eye', 'goggles', 'dahi']) : 'none',
      glassesColor: Math.random() < 0.5 ? '#1b1f2a' : pal.accent,
      mask: Math.random() < 0.14,
      maskColor: '#1e2433',
      neckAcc: Math.random() < 0.32 ? pick(['dasi', 'syal', 'kalung', 'lanyard', 'bandana', 'kamera_kalung']) : 'none',
      neckColor: pal.accent,
      wristAcc: Math.random() < 0.35 ? pick(['jam', 'gelang', 'fingerless']) : 'none',
      wristColor: pal.pants,
      belt: Math.random() < 0.3,
      backAcc: Math.random() < 0.55 ? pick(['ransel', 'jubah', 'sayap', 'skateboard', 'gitar', 'jetpack', 'perisai', 'ekor_kucing', 'ekor_rubah', 'tas_selempang', 'sayap_malaikat']) : 'none',
      backColor: pal.pants,
      backAccent: pal.accent,
      rightProp: Math.random() < 0.55 ? pick(['mikrofon', 'gamepad', 'pedang', 'boba', 'hp', 'kopi', 'kamera', 'senter', 'pointer', 'payung', 'tote_bag', 'piala']) : 'none',
      leftProp: Math.random() < 0.25 ? pick(['buku', 'kopi', 'hp', 'tote_bag']) : 'none',
      propColor: pal.accent,
      signText: 'HALO!',
      vfx: Math.random() < 0.24 ? pick(['idea', 'question', 'exclaim', 'stars', 'hati', 'music', 'halo']) : 'none',

      pose: pick(['dinamis', 'santai', 'hore', 'lompat', 'peace', 'silang_tangan']),
      anim: pick(['idle', 'walk', 'talk_1', 'melambai', 'joget', 'tepuk_tangan']),
      lookMode: 'free',
      lighting: pick(['studio', 'studio', 'cyberpunk', 'senja', 'dramatis']),
      stage: pick(['studio', 'dark', 'podium', 'light']),
      finish: pick(['matte', 'matte', 'vinyl', 'toon', 'clay'])
    };
  }

  function sanitizeAttachment(item) {
    if (!item || typeof item !== 'object') return null;
    const socket = ENUMS.socket.includes(item.socket) ? item.socket : null;
    const glb = typeof item.glb === 'string' ? item.glb.trim().slice(0, 256) : '';
    if (!socket || !glb) return null;
    const vec3 = (v, def) => (Array.isArray(v) && v.length === 3
      ? v.map((n, i) => (Number.isFinite(Number(n)) ? Number(n) : def[i]))
      : [...def]);
    const scaleNum = Number(item.scale);
    return {
      socket,
      glb,
      name: typeof item.name === 'string' ? item.name.trim().slice(0, 48) : '',
      pos: vec3(item.pos, [0, 0, 0]),
      rotDeg: vec3(item.rotDeg, [0, 0, 0]),
      scale: Number.isFinite(scaleNum) ? Math.max(0.05, Math.min(10, scaleNum)) : 1.0,
      normalize: item.normalize !== false
    };
  }

  function sanitizeConfig(raw) {
    const out = { ...DEFAULT_CONFIG, attachments: [] };
    if (!raw || typeof raw !== 'object') return out;
    // Migrate legacy single-file keys (hp, handProp, face) gracefully
    if ('hp' in raw && !('hpStyle' in raw)) {
      raw.hpStyle = raw.hp ? 'klasik' : 'none';
    }
    if ('handProp' in raw && !('rightProp' in raw)) {
      raw.rightProp = raw.handProp;
    }
    if ('face' in raw && !('eyeShape' in raw) && FACE_PRESETS[raw.face]) {
      Object.assign(raw, FACE_PRESETS[raw.face]);
    }
    for (const k of Object.keys(DEFAULT_CONFIG)) {
      if (raw[k] === undefined || raw[k] === null) continue;
      if (k === 'attachments') {
        if (Array.isArray(raw.attachments)) {
          out.attachments = raw.attachments.map(sanitizeAttachment).filter(Boolean).slice(0, 12);
        }
        continue;
      }
      const defType = typeof DEFAULT_CONFIG[k];
      if (defType === 'boolean') out[k] = Boolean(raw[k]);
      else if (defType === 'number') {
        const n = Number(raw[k]);
        if (Number.isFinite(n)) {
          const b = NUMERIC_BOUNDS[k];
          out[k] = b ? Math.max(b[0], Math.min(b[1], n)) : n;
        }
      } else if (defType === 'string') {
        if (k === 'customLogo') {
          out[k] = String(raw[k]).startsWith('data:image/') ? String(raw[k]) : '';
        } else {
          const maxLen = k === 'name' ? 28 : k === 'signText' ? 60 : k === 'backText' ? 10 : k === 'num' ? 4 : 32;
          const val = String(raw[k]).slice(0, maxLen);
          if (ENUMS[k] && !ENUMS[k].includes(val)) continue;
          out[k] = val;
        }
      }
    }
    return out;
  }

  // Standard 9 attachment sockets (Three.js runtime + Blender Empty nodes)
  const SOCKET_DEFS = [
    { key: 'rightHand', nodeName: 'Socket_RightHand', label: 'Tangan Kanan', bone: 'Forearm.R' },
    { key: 'leftHand', nodeName: 'Socket_LeftHand', label: 'Tangan Kiri', bone: 'Forearm.L' },
    { key: 'headTop', nodeName: 'Socket_HeadTop', label: 'Atas Kepala', bone: 'Head' },
    { key: 'face', nodeName: 'Socket_Face', label: 'Wajah', bone: 'Head' },
    { key: 'neck', nodeName: 'Socket_Neck', label: 'Leher', bone: 'Torso' },
    { key: 'chest', nodeName: 'Socket_Chest', label: 'Dada', bone: 'Torso' },
    { key: 'back', nodeName: 'Socket_Back', label: 'Punggung', bone: 'Torso' },
    { key: 'waist', nodeName: 'Socket_Waist', label: 'Pinggang', bone: 'Torso' },
    { key: 'overhead', nodeName: 'Socket_Overhead', label: 'Atas VFX', bone: 'Head' }
  ];

  // 4×4 Face Expression & Lip-Sync Atlas layout (16 cells, index 0..15)
  const FACE_ATLAS_CELLS = [
    { id: 'antusias', label: 'Antusias', preset: 'antusias' },
    { id: 'senyum', label: 'Senyum', preset: 'senyum' },
    { id: 'kedip', label: 'Kedip', preset: 'kedip' },
    { id: 'ketawa', label: 'Ketawa', preset: 'ketawa' },
    { id: 'cool', label: 'Cool', preset: 'cool' },
    { id: 'marah', label: 'Marah', preset: 'marah' },
    { id: 'kaget', label: 'Kaget', preset: 'kaget' },
    { id: 'sedih', label: 'Sedih', preset: 'sedih' },
    { id: 'bintang', label: 'Bintang', preset: 'bintang' },
    { id: 'melet', label: 'Melet', preset: 'melet' },
    { id: 'ngantuk', label: 'Ngantuk', preset: 'ngantuk' },
    { id: 'malu', label: 'Malu', preset: 'malu' },
    { id: 'blink', label: 'Mata Tutup', blink: true },
    { id: 'viseme_A', label: 'Viseme A', viseme: 'A' },
    { id: 'viseme_I', label: 'Viseme I', viseme: 'I' },
    { id: 'viseme_O', label: 'Viseme O', viseme: 'O' }
  ];

  BS.VERSION = VERSION;
  BS.DEFAULT_CONFIG = DEFAULT_CONFIG;
  BS.ENUMS = ENUMS;
  BS.NUMERIC_BOUNDS = NUMERIC_BOUNDS;
  BS.COLOR_KEYS = COLOR_KEYS;
  BS.SWATCHES = SWATCHES;
  BS.FACE_PRESETS = FACE_PRESETS;
  BS.POSES = POSES;
  BS.LIGHTING_PRESETS = LIGHTING_PRESETS;
  BS.STAGE_PRESETS = STAGE_PRESETS;
  BS.PRESETS = PRESETS;
  BS.SOCKET_DEFS = SOCKET_DEFS;
  BS.FACE_ATLAS_CELLS = FACE_ATLAS_CELLS;
  BS._sanitizeAttachment = sanitizeAttachment;
  BS.generateRandomConfig = generateRandomConfig;
  BS.sanitizeConfig = sanitizeConfig;
})(typeof window !== 'undefined' ? window : globalThis);
