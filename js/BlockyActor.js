/* ==========================================================================
   Blocky Character Studio v2 — Universal Three.js BlockyActor Runtime
   Exportable directly for Three.js video production:
     const actor = BlockyStudio.createBlockyActor(THREE, config);
     actor.setTime(t);             // deterministic video frame evaluation
     actor.setViseme('A');         // real-time lip-sync
     actor.lookAt(camera.position);// 3D head + 2D pupil eye tracking
     actor.setVFX('idea');         // overhead storytelling VFX
   ========================================================================== */
(function (global) {
  'use strict';

  const BS = (global.BlockyStudio = global.BlockyStudio || {});

  // Cache shared procedural bump/toon textures per THREE instance
  let sharedTextures = null;
  function getTextures(T) {
    if (!sharedTextures) sharedTextures = BS.createProceduralTextures(T);
    return sharedTextures;
  }

  function createBlockyActor(T, initialCfg) {
    const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
    const BSRef = (typeof window !== 'undefined' ? window : globalThis).BlockyStudio;
    if (!BSRef._texCache) BSRef._texCache = BSRef.createProceduralTextures(T);
    const tex = BSRef._texCache;

    let cfg = BS.sanitizeConfig(initialCfg || BS.DEFAULT_CONFIG);
    let currentLod = cfg.lod || 'medium';
    const root = new T.Group();
    root.name = cfg.name || 'BlockyActor';

    // Dynamic canvas textures (kept across rebuilds)
    const torsoTex = BS.makeCanvasTex(T, 512, 512, () => {}, true);
    const frontTex = BS.makeCanvasTex(T, 512, 512, () => {}, true);
    const backTex = BS.makeCanvasTex(T, 512, 512, () => {}, true);
    const faceTex = BS.makeCanvasTex(T, 1024, 1024, () => {}, true);
    const signTex = BS.makeCanvasTex(T, 512, 256, () => {}, true);

    // Custom logo image cache
    let cachedLogoSrc = '';
    let cachedLogoImg = null;

    // Materials pair (PBR Standard + Cel-Shaded Toon twin for instant shader switch)
    const mats = {};
    const toonMats = {};
    const baseMeta = new Map();

    const MAT_NAMES = {
      skin: 'Mat_Skin', hair: 'Mat_Hair', hairTip: 'Mat_HairTip', hijab: 'Mat_Hijab',
      shirt: 'Mat_Shirt', shirtBody: 'Mat_ShirtBody', sleeve: 'Mat_Sleeve', trim: 'Mat_Trim',
      outer: 'Mat_Outer', pants: 'Mat_Pants', socks: 'Mat_Socks', shoe: 'Mat_Shoe',
      sole: 'Mat_Sole', laces: 'Mat_Laces', shoeStripe: 'Mat_ShoeStripe',
      hpBody: 'Mat_HeadphoneBody', hpAccent: 'Mat_HeadphoneAccent',
      hat: 'Mat_Hat', hatAccent: 'Mat_HatAccent', glassesFrame: 'Mat_GlassesFrame',
      mask: 'Mat_Mask', neck: 'Mat_Neck', wrist: 'Mat_Wrist',
      backMain: 'Mat_BackMain', backAccent: 'Mat_BackAccent', propMain: 'Mat_PropMain',
      metal: 'Mat_Metal', gold: 'Mat_Gold', dark: 'Mat_Dark', white: 'Mat_White',
      pinkInner: 'Mat_PinkInner', tea: 'Mat_Tea', bobaPearl: 'Mat_BobaPearl', wood: 'Mat_Wood'
    };

    function regMat(key, color, rough, bumpTex = tex.fine, bump = 0.004, extra = {}) {
      const mName = MAT_NAMES[key] || ('Mat_' + key);
      const m = new T.MeshStandardMaterial({
        name: mName,
        color,
        roughness: rough,
        roughnessMap: bumpTex,
        bumpMap: bumpTex,
        bumpScale: bump,
        vertexColors: true,
        envMapIntensity: 0.72,
        ...extra
      });
      const tm = new T.MeshToonMaterial({
        name: mName + '_Toon',
        color,
        gradientMap: tex.toonGrad,
        vertexColors: true,
        map: extra.map || null
      });
      mats[key] = m;
      toonMats[key] = tm;
      baseMeta.set(key, { rough, bumpTex, bump, extra });
      return m;
    }

    regMat('skin', 0xf4b78f, 0.65);
    regMat('hair', 0x1b1820, 0.48);
    regMat('hairTip', 0x1b1820, 0.46);
    regMat('hijab', 0x1e293b, 0.88, tex.cloth, 0.011);
    regMat('shirt', 0x14b8b2, 0.94, tex.cloth, 0.012);
    regMat('shirtBody', 0xffffff, 0.94, tex.cloth, 0.012, { map: torsoTex });
    regMat('sleeve', 0x14b8b2, 0.94, tex.cloth, 0.012);
    regMat('trim', 0x0d918e, 0.94, tex.cloth, 0.012);
    regMat('outer', 0x1e293b, 0.86, tex.cloth, 0.011);
    regMat('pants', 0x202c55, 0.94, tex.cloth, 0.012);
    regMat('socks', 0xf2f0ea, 0.90, tex.cloth, 0.010);
    regMat('shoe', 0xf2f0ea, 0.55);
    regMat('sole', 0xbfc3c8, 0.80);
    regMat('laces', 0xbfc3c8, 0.78);
    regMat('shoeStripe', 0x14b8b2, 0.55);
    regMat('hpBody', 0x14141a, 0.38);
    regMat('hpAccent', 0xffc41f, 0.36);
    regMat('hat', 0x202c55, 0.85, tex.cloth, 0.010);
    regMat('hatAccent', 0xffc41f, 0.40);
    regMat('glassesFrame', 0x1b1f2a, 0.35);
    regMat('mask', 0x1e2433, 0.88, tex.cloth, 0.010);
    regMat('neck', 0xdc2626, 0.78, tex.cloth, 0.010);
    regMat('wrist', 0x1e2433, 0.45);
    regMat('backMain', 0x25315a, 0.85, tex.cloth, 0.010);
    regMat('backAccent', 0xffc41f, 0.38);
    regMat('propMain', 0x14b8b2, 0.38);
    regMat('metal', 0xd4dce6, 0.25, tex.fine, 0.002, { metalness: 0.75 });
    regMat('gold', 0xf5c542, 0.28, tex.fine, 0.002, { metalness: 0.65 });
    regMat('dark', 0x1a1d26, 0.48);
    regMat('white', 0xf5f7fa, 0.52);
    regMat('pinkInner', 0xf9a8d4, 0.65);
    regMat('tea', 0xd99b66, 0.35);
    regMat('bobaPearl', 0x1c120d, 0.25);
    regMat('wood', 0x9a5b2c, 0.65);

    // Special translucent / emissive / screen materials (stay standard/basic)
    const specMats = {
      glassesLens: new T.MeshStandardMaterial({ name: 'Mat_GlassesLens', color: 0xaad8ff, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.32 }),
      darkLens: new T.MeshStandardMaterial({ name: 'Mat_DarkLens', color: 0x0d1117, roughness: 0.15, metalness: 0.5 }),
      visor: new T.MeshStandardMaterial({ name: 'Mat_Visor', color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 0.5, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.76 }),
      astroGlass: new T.MeshStandardMaterial({ name: 'Mat_AstroGlass', color: 0xcbeeff, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.30 }),
      cupGlass: new T.MeshStandardMaterial({ name: 'Mat_CupGlass', color: 0xffffff, roughness: 0.12, transparent: true, opacity: 0.36 }),
      screenGlow: new T.MeshStandardMaterial({ name: 'Mat_ScreenGlow', color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.18 }),
      flameGlow: new T.MeshBasicMaterial({ name: 'Mat_FlameGlow', color: 0xff8c1a }),
      vfxYellow: new T.MeshStandardMaterial({ name: 'Mat_VfxYellow', color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.85, roughness: 0.2 }),
      vfxRed: new T.MeshStandardMaterial({ name: 'Mat_VfxRed', color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.6, roughness: 0.25 }),
      vfxCyan: new T.MeshStandardMaterial({ name: 'Mat_VfxCyan', color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.75, roughness: 0.2 }),
      beamCone: new T.MeshBasicMaterial({ name: 'Mat_BeamCone', color: 0xfff3b0, transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide }),
      signFace: new T.MeshStandardMaterial({ name: 'Mat_SignFace', map: signTex, roughness: 0.5 }),
      outline: new T.MeshBasicMaterial({ name: 'Mat_ToonOutline', color: 0x0a0d14, side: T.BackSide })
    };

    // ---- Persistent 9 Standard Attachment Sockets (Survive LOD Rebuilds & Export to Blender!) ----
    const SOCKET_SPEC = (BS.SOCKET_DEFS && BS.SOCKET_DEFS.length) ? BS.SOCKET_DEFS : [
      { key: 'rightHand', nodeName: 'Socket_RightHand' },
      { key: 'leftHand', nodeName: 'Socket_LeftHand' },
      { key: 'headTop', nodeName: 'Socket_HeadTop' },
      { key: 'face', nodeName: 'Socket_Face' },
      { key: 'neck', nodeName: 'Socket_Neck' },
      { key: 'chest', nodeName: 'Socket_Chest' },
      { key: 'back', nodeName: 'Socket_Back' },
      { key: 'waist', nodeName: 'Socket_Waist' },
      { key: 'overhead', nodeName: 'Socket_Overhead' }
    ];

    const gizmoAssets = {
      geoms: [
        new T.OctahedronGeometry(0.11, 0),
        new T.CylinderGeometry(0.022, 0.022, 0.52, 8),
        new T.ConeGeometry(0.058, 0.14, 8)
      ],
      mats: {
        core: new T.MeshBasicMaterial({ color: 0x14b8b2, depthTest: false, transparent: true, opacity: 0.94 }),
        coreActive: new T.MeshBasicMaterial({ color: 0xfacc15, depthTest: false, transparent: true, opacity: 0.98 }),
        x: new T.MeshBasicMaterial({ color: 0xef4444, depthTest: false, transparent: true, opacity: 0.94 }),
        y: new T.MeshBasicMaterial({ color: 0x22c55e, depthTest: false, transparent: true, opacity: 0.94 }),
        z: new T.MeshBasicMaterial({ color: 0x3b82f6, depthTest: false, transparent: true, opacity: 0.94 })
      }
    };

    const sockets = {};
    const socketGizmos = {};
    const socketGizmoCores = {};
    let showSocketsFlag = false;
    let highlightedSocketKey = 'rightHand';

    function createSocketGizmo(key) {
      const g = new T.Group();
      g.name = '__socket_gizmo';
      g.userData.isSocketGizmo = true;
      g.visible = false;

      const core = new T.Mesh(gizmoAssets.geoms[0], gizmoAssets.mats.core);
      core.userData.isSocketGizmo = true;
      core.renderOrder = 999;
      g.add(core);
      socketGizmoCores[key] = core;

      const makeAxis = (mat, rx, rz, tx, ty, tz, tipX, tipY, tipZ) => {
        const stem = new T.Mesh(gizmoAssets.geoms[1], mat);
        stem.position.set(tx, ty, tz);
        stem.rotation.set(rx, 0, rz);
        stem.userData.isSocketGizmo = true;
        stem.renderOrder = 999;
        const tip = new T.Mesh(gizmoAssets.geoms[2], mat);
        tip.position.set(tipX, tipY, tipZ);
        tip.rotation.set(rx, 0, rz);
        tip.userData.isSocketGizmo = true;
        tip.renderOrder = 999;
        g.add(stem, tip);
      };
      // +X Red, +Y Green, +Z Blue
      makeAxis(gizmoAssets.mats.x, 0, -Math.PI / 2, 0.26, 0, 0, 0.56, 0, 0);
      makeAxis(gizmoAssets.mats.y, 0, 0, 0, 0.26, 0, 0, 0.56, 0);
      makeAxis(gizmoAssets.mats.z, Math.PI / 2, 0, 0, 0, 0.26, 0, 0, 0.56);
      return g;
    }

    SOCKET_SPEC.forEach((def) => {
      const sg = new T.Group();
      sg.name = def.nodeName;
      sg.userData.blockySocket = def.key;
      const gz = createSocketGizmo(def.key);
      sg.add(gz);
      sockets[def.key] = sg;
      socketGizmos[def.key] = gz;
    });

    function refreshSocketGizmos() {
      Object.entries(socketGizmos).forEach(([k, gz]) => {
        gz.visible = showSocketsFlag;
        const isHi = k === highlightedSocketKey;
        gz.scale.setScalar(isHi ? 1.32 : 0.86);
        if (socketGizmoCores[k]) {
          socketGizmoCores[k].material = isHi ? gizmoAssets.mats.coreActive : gizmoAssets.mats.core;
        }
      });
    }

    // Live joint reference map (populated/refreshed on every rig build)
    const joints = {};

    // Runtime rig & mesh registries (rebuilt cleanly if LOD changes)
    let buildState = null;

    function buildGeometryRig(lod) {
      // Detach persistent sockets safely before clearing old rig so custom props survive LOD rebuilds!
      Object.values(sockets).forEach((sg) => {
        if (sg.parent) sg.parent.remove(sg);
      });

      // Clear previous rig if rebuilding
      if (buildState) {
        disposeBuild(buildState);
        root.remove(buildState.rig);
      }

      const bSeg = lod === 'video' ? 2 : lod === 'high' ? 4 : 3;
      const cylSeg = lod === 'video' ? 12 : lod === 'high' ? 28 : 18;
      const tubeSeg = lod === 'video' ? 8 : lod === 'high' ? 16 : 12;

      const parts = [];
      const matBindings = []; // { mesh, matKey } for instant Toon/PBR switch
      const outlineEntries = []; // { mesh, outlineMesh, basePos, baseNorm }
      const disposables = [];

      function trackGeom(g) {
        disposables.push(g);
        return g;
      }

      function ensureVC(g) {
        if (!g.attributes.color) {
          g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
        }
        return g;
      }

      function add(parent, geom, matOrKey, x = 0, y = 0, z = 0, occ = true, outline = false) {
        trackGeom(geom);
        const isKey = typeof matOrKey === 'string';
        const material = isKey ? mats[matOrKey] : matOrKey;
        if (material && material.vertexColors) ensureVC(geom);
        const mesh = new T.Mesh(geom, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = !material?.transparent;
        mesh.receiveShadow = true;
        mesh.userData.occ = occ;
        parent.add(mesh);
        if (material && material.vertexColors) parts.push(mesh);
        if (isKey) matBindings.push({ mesh, matKey: matOrKey });
        if (outline && geom.attributes.position && geom.attributes.normal) {
          outlineEntries.push({ mesh, outlineMesh: null });
        }
        return mesh;
      }

      const rbox = (w, h, d, r, segOverride) =>
        BS.createBevelBox(T, w, h, d, r, segOverride || bSeg);

      const box = (p, w, h, d, r, m, x = 0, y = 0, z = 0, occ = true, outline = false, segOvr) =>
        add(p, rbox(w, h, d, r, segOvr), m, x, y, z, occ, outline);

      const grp = (p, x = 0, y = 0, z = 0) => {
        const g = new T.Group();
        g.position.set(x, y, z);
        p.add(g);
        return g;
      };

      function lock(p, a, b, c, r, matKey = 'hair') {
        const curve = new T.QuadraticBezierCurve3(V(...a), V(...b), V(...c));
        const radSeg = lod === 'video' ? 6 : 8;
        const g = new T.TubeGeometry(curve, tubeSeg, r, radSeg);
        const q = g.attributes.position;
        const v = V();
        for (let i = 0; i <= tubeSeg; i++) {
          const o = curve.getPointAt(i / tubeSeg);
          const k = Math.max(0.05, 1 - Math.pow(i / tubeSeg, 1.55));
          for (let j = 0; j <= radSeg; j++) {
            const idx = i * (radSeg + 1) + j;
            v.fromBufferAttribute(q, idx).sub(o).multiplyScalar(k).add(o);
            q.setXYZ(idx, v.x, v.y, v.z);
          }
        }
        g.computeVertexNormals();
        return add(p, g, matKey, 0, 0, 0, false, false);
      }

      function makeDecal(p, mapTex, w, h, fn, seg = 20, meshName = 'Decal', matName = 'Mat_Decal') {
        const g = trackGeom(new T.PlaneGeometry(w, h, seg, seg));
        const q = g.attributes.position;
        for (let i = 0; i < q.count; i++) {
          const pos = fn(q.getX(i), q.getY(i));
          q.setXYZ(i, pos[0], pos[1], pos[2]);
        }
        g.computeVertexNormals();
        const dm = new T.MeshStandardMaterial({
          name: matName,
          map: mapTex,
          transparent: true,
          roughness: 0.55,
          polygonOffset: true,
          polygonOffsetFactor: -2
        });
        disposables.push(dm);
        const m = new T.Mesh(g, dm);
        m.name = meshName;
        p.add(m);
        return m;
      }

      // ====================================================================
      // ROOT RIG (R6 + R15 ARTICULATED JOINTS — Blender-Ready Named Hierarchy!)
      // ====================================================================
      const rig = grp(root, 0, 0, 0);
      rig.name = 'Rig_Root';
      const bodyBounce = grp(rig, 0, 0, 0);
      bodyBounce.name = 'Body_Bounce';

      // ---- PELVIS & LEGS (Chibi Tinggi ~4.0 Kepala — tetap berisi & imut, kaki lebih jenjang!) ----
      const hipYBase = 2.56;
      const pelvisBlock = box(bodyBounce, 1.82, 0.36, 1.04, 0.12, 'pants', 0, hipYBase + 0.04, 0, true, true);
      pelvisBlock.name = 'Pelvis';

      const legs = [];
      const knees = [];
      const footAnchors = [];
      const legVisuals = {
        upperLong: [], lowerLong: [], cargoPockets: [],
        rippedPatches: [], upperKulot: [], lowerKulot: [],
        upperShort: [], lowerShort: [],
        upperTrack: [], lowerTrack: [],
        lowerRok: [], lowerSarung: [],
        shoes: { sneakers: [], boots: [], pantofel: [], sandal: [], rollerblades: [], telanjang: [] }
      };

      [-0.48, 0.48].forEach((lx, idx) => {
        const side = idx === 0 ? -1 : 1;
        const hip = grp(bodyBounce, lx, hipYBase, 0);
        hip.name = idx === 0 ? 'Leg_L' : 'Leg_R';
        legs.push(hip);

        // Upper thigh (0.04 .. -1.14)
        const uLong = grp(hip, 0, 0, 0);
        box(uLong, 0.86, 1.18, 0.90, 0.13, 'pants', 0, -0.55, 0, true, true);
        legVisuals.upperLong.push(uLong);

        const uTrack = grp(hip, 0, 0, 0);
        box(uTrack, 0.055, 1.10, 0.11, 0.02, 'white', side * 0.44, -0.54, 0.08, false);
        box(uTrack, 0.055, 1.10, 0.11, 0.02, 'white', side * 0.44, -0.54, -0.08, false);
        legVisuals.upperTrack.push(uTrack);

        const cPock = grp(hip, 0, 0, 0);
        box(cPock, 0.17, 0.50, 0.46, 0.06, 'pants', side * 0.45, -0.68, 0.02, false);
        box(cPock, 0.20, 0.14, 0.50, 0.04, 'trim', side * 0.45, -0.45, 0.02, false);
        legVisuals.cargoPockets.push(cPock);

        const uShort = grp(hip, 0, 0, 0);
        box(uShort, 0.90, 1.10, 0.94, 0.13, 'pants', 0, -0.50, 0, true, true);
        box(uShort, 0.93, 0.11, 0.97, 0.05, 'trim', 0, -1.02, 0, false);
        legVisuals.upperShort.push(uShort);

        // Jeans Sobek (ripped knee skin cutouts + frayed white threads!)
        const rPatch = grp(hip, 0, 0, 0);
        box(rPatch, 0.56, 0.24, 0.10, 0.03, 'skin', 0, -0.94, 0.42, false);
        box(rPatch, 0.60, 0.04, 0.11, 0.01, 'white', 0, -0.83, 0.43, false);
        box(rPatch, 0.60, 0.04, 0.11, 0.01, 'white', 0, -1.05, 0.43, false);
        box(rPatch, 0.54, 0.025, 0.11, 0.008, 'white', 0, -0.94, 0.44, false);
        legVisuals.rippedPatches.push(rPatch);

        // Kulot / Baggy wide-leg upper trouser
        const uKul = grp(hip, 0, 0, 0);
        box(uKul, 1.02, 1.20, 1.06, 0.14, 'pants', 0, -0.56, 0, true, true);
        legVisuals.upperKulot.push(uKul);

        // Knee Pivot at y = -1.08
        const knee = grp(hip, 0, -1.08, 0);
        knee.name = idx === 0 ? 'Knee_L' : 'Knee_R';
        knees.push(knee);

        // Lower leg — long pants
        const lLong = grp(knee, 0, 0, 0);
        box(lLong, 0.83, 1.14, 0.87, 0.13, 'pants', 0, -0.53, 0, true, true);
        box(lLong, 0.89, 0.18, 0.93, 0.06, 'pants', 0, -1.02, 0, true);
        legVisuals.lowerLong.push(lLong);

        const lTrack = grp(knee, 0, 0, 0);
        box(lTrack, 0.055, 1.04, 0.11, 0.02, 'white', side * 0.43, -0.50, 0.08, false);
        box(lTrack, 0.055, 1.04, 0.11, 0.02, 'white', side * 0.43, -0.50, -0.08, false);
        legVisuals.lowerTrack.push(lTrack);

        // Lower leg — shorts / rok (exposed calf + tall striped sock)
        const lShort = grp(knee, 0, 0, 0);
        box(lShort, 0.76, 0.56, 0.78, 0.11, 'skin', 0, -0.24, 0, true, true);
        box(lShort, 0.81, 0.62, 0.83, 0.11, 'socks', 0, -0.80, 0, true, true);
        box(lShort, 0.84, 0.055, 0.86, 0.02, 'shoeStripe', 0, -0.58, 0, false);
        box(lShort, 0.84, 0.055, 0.86, 0.02, 'shoeStripe', 0, -0.68, 0, false);
        legVisuals.lowerShort.push(lShort);

        // Lower leg — bare lower calf for sarung
        const lSarung = grp(knee, 0, 0, 0);
        box(lSarung, 0.76, 1.02, 0.78, 0.11, 'skin', 0, -0.50, 0, true);
        legVisuals.lowerSarung.push(lSarung);

        // Lower leg — Kulot / Baggy wide flared cuff
        const lKul = grp(knee, 0, 0, 0);
        box(lKul, 1.06, 1.16, 1.10, 0.13, 'pants', 0, -0.54, 0, true, true);
        legVisuals.lowerKulot.push(lKul);

        // ---- 6 Footwear Styles (anchored at y = -1.24, scaled 0.91 -> sole bottom strictly y = 0.00!) ----
        const footAnchor = grp(knee, 0, -1.24, 0);
        footAnchor.name = idx === 0 ? 'Foot_L' : 'Foot_R';
        footAnchor.scale.set(0.91, 0.92, 0.94);
        footAnchors.push(footAnchor);

        // 1. Sneakers
        const sSneak = grp(footAnchor, 0, 0, 0);
        box(sSneak, 1.03, 0.42, 1.25, 0.18, 'shoe', 0, 0, 0.13, true, true);
        box(sSneak, 1.08, 0.15, 1.31, 0.06, 'sole', 0, -0.18, 0.13, true);
        box(sSneak, 1.05, 0.09, 0.70, 0.04, 'shoeStripe', 0, -0.03, -0.02, false);
        for (let i = 0; i < 3; i++) box(sSneak, 0.50, 0.045, 0.07, 0.02, 'laces', 0, 0.215, 0.38 + i * 0.13, false);
        legVisuals.shoes.sneakers.push(sSneak);

        // 2. Boots
        const sBoot = grp(footAnchor, 0, 0, 0);
        box(sBoot, 1.05, 0.56, 1.28, 0.16, 'shoe', 0, 0.06, 0.12, true, true);
        box(sBoot, 1.02, 0.48, 1.04, 0.12, 'shoe', 0, 0.42, 0.0, true);
        box(sBoot, 1.12, 0.20, 1.34, 0.06, 'sole', 0, -0.18, 0.12, true);
        box(sBoot, 1.05, 0.08, 1.07, 0.03, 'laces', 0, 0.58, 0.0, false);
        legVisuals.shoes.boots.push(sBoot);

        // 3. Pantofel formal
        const sFormal = grp(footAnchor, 0, 0, 0);
        box(sFormal, 0.96, 0.34, 1.30, 0.14, 'shoe', 0, -0.03, 0.15, true, true);
        box(sFormal, 1.00, 0.12, 1.32, 0.04, 'sole', 0, -0.19, 0.15, true);
        box(sFormal, 0.42, 0.05, 0.10, 0.02, 'gold', 0, 0.14, 0.42, false);
        legVisuals.shoes.pantofel.push(sFormal);

        // 4. Sandal
        const sSandal = grp(footAnchor, 0, 0, 0);
        box(sSandal, 0.94, 0.28, 1.14, 0.13, 'skin', 0, -0.01, 0.10, true, true);
        box(sSandal, 1.04, 0.13, 1.26, 0.05, 'sole', 0, -0.19, 0.12, true);
        box(sSandal, 1.00, 0.08, 0.22, 0.03, 'shoe', 0, 0.12, 0.32, false);
        box(sSandal, 1.00, 0.08, 0.22, 0.03, 'shoe', 0, 0.12, -0.04, false);
        legVisuals.shoes.sandal.push(sSandal);

        // 5. Rollerblades
        const sSkate = grp(footAnchor, 0, 0.14, 0);
        box(sSkate, 1.02, 0.44, 1.24, 0.16, 'shoe', 0, 0.04, 0.12, true, true);
        box(sSkate, 0.28, 0.14, 1.18, 0.04, 'metal', 0, -0.22, 0.12, false);
        [-0.26, 0.12, 0.50].forEach((wz) => {
          const wh = add(sSkate, new T.CylinderGeometry(0.14, 0.14, 0.12, 12), 'shoeStripe', 0, -0.26, wz, false);
          wh.rotation.z = Math.PI / 2;
        });
        legVisuals.shoes.rollerblades.push(sSkate);

        // 6. Barefoot (Telanjang)
        const sBare = grp(footAnchor, 0, 0, 0);
        box(sBare, 0.96, 0.34, 1.18, 0.15, 'skin', 0, -0.06, 0.10, true, true);
        legVisuals.shoes.telanjang.push(sBare);
      });

      // Skirt (Rok Lipit) & Sarung waist wraps (calibrated to Chibi Tinggi legs!)
      const skirtGroup = grp(bodyBounce, 0, hipYBase - 0.08, 0);
      skirtGroup.name = 'Skirt_Group';
      const skirtMesh = add(skirtGroup, new T.CylinderGeometry(0.96, 1.44, 1.24, cylSeg), 'pants', 0, -0.48, 0, true, true);
      skirtMesh.scale.set(1.05, 1, 0.86);
      const skirtBand = add(skirtGroup, new T.CylinderGeometry(0.98, 1.00, 0.16, cylSeg), 'trim', 0, 0.06, 0, false);
      skirtBand.scale.set(1.05, 1, 0.78);

      const sarungGroup = grp(bodyBounce, 0, hipYBase - 0.04, 0);
      sarungGroup.name = 'Sarung_Group';
      box(sarungGroup, 1.94, 1.88, 1.14, 0.16, 'pants', 0, -0.92, 0, true, true);
      box(sarungGroup, 1.98, 0.24, 1.18, 0.08, 'trim', 0, -1.72, 0, false);
      box(sarungGroup, 1.98, 0.16, 1.18, 0.06, 'white', 0, -0.04, 0, false);

      // ====================================================================
      // TORSO PIVOT (waist y = 2.64, center y = +1.00 -> world y = 3.64)
      // ====================================================================
      const torsoPivot = grp(bodyBounce, 0, hipYBase + 0.08, 0);
      torsoPivot.name = 'Torso_Pivot';
      const torso = grp(torsoPivot, 0, 1.00, 0);
      torso.name = 'Torso';
      const flare = (y) => 1 + 0.045 * (0.5 - y / 2.02);

      const tg = rbox(1.94, 2.02, 1.10, 0.20, Math.max(bSeg, 3));
      const tp = tg.attributes.position;
      for (let i = 0; i < tp.count; i++) {
        const k = flare(tp.getY(i));
        tp.setX(i, tp.getX(i) * k);
        tp.setZ(i, tp.getZ(i) * k);
      }
      tg.computeVertexNormals();
      const torsoMesh = add(torso, tg, 'shirtBody', 0, 0, 0, true, true);
      torsoMesh.name = 'Torso_Mesh';

      box(torso, 2.04, 0.13, 1.16, 0.06, 'trim', 0, -0.94, 0, true);
      const collar = add(torso, new T.TorusGeometry(0.41, 0.078, 10, cylSeg), 'trim', 0, 1.01, 0, false);
      collar.rotation.x = Math.PI / 2;
      add(torso, new T.CylinderGeometry(0.36, 0.36, 0.34, cylSeg), 'skin', 0, 1.08, 0, true);

      // Proportional clothing fit container (matches 1.94×2.02×1.10 vs 2.18×2.10×1.22 cleanly!)
      const torsoFit = grp(torso, 0, 0, 0);
      torsoFit.scale.set(0.89, 0.96, 0.90);

      // Overall straps & bib (when bottomStyle === 'overall')
      const overallBib = grp(torsoFit, 0, 0, 0);
      box(overallBib, 1.48, 0.98, 0.12, 0.05, 'pants', 0, -0.34, 0.65, false);
      [-0.58, 0.58].forEach((sx) => {
        box(overallBib, 0.24, 1.16, 0.10, 0.04, 'pants', sx, 0.48, 0.64, false);
        box(overallBib, 0.24, 0.12, 1.26, 0.04, 'pants', sx, 1.06, 0, false);
        add(overallBib, new T.CylinderGeometry(0.065, 0.065, 0.06, 12), 'gold', sx, 0.12, 0.72, false).rotation.x = Math.PI / 2;
      });

      // Belt
      const beltGroup = grp(torsoFit, 0, -0.94, 0);
      box(beltGroup, 2.36, 0.22, 1.36, 0.06, 'dark', 0, 0, 0, false);
      box(beltGroup, 0.38, 0.28, 0.12, 0.04, 'gold', 0, 0, 0.69, false);

      // Hoodie Extras
      const hoodieGroup = grp(torsoFit, 0, 0, 0);
      box(hoodieGroup, 1.48, 0.68, 0.56, 0.24, 'shirt', 0, 0.80, -0.64, false);
      box(hoodieGroup, 1.16, 0.42, 0.28, 0.12, 'trim', 0, 0.86, -0.78, false);
      box(hoodieGroup, 1.38, 0.56, 0.22, 0.10, 'trim', 0, -0.58, 0.61, false);
      box(hoodieGroup, 1.28, 0.46, 0.24, 0.09, 'shirt', 0, -0.58, 0.62, false);
      [-0.24, 0.24].forEach((dx) => {
        add(hoodieGroup, new T.CylinderGeometry(0.032, 0.032, 0.66, 8), 'white', dx, 0.62, 0.65, false);
        add(hoodieGroup, new T.CylinderGeometry(0.042, 0.038, 0.10, 8), 'metal', dx, 0.26, 0.65, false);
      });

      // Varsity Extras
      const varsityGroup = grp(torsoFit, 0, 0, 0);
      box(varsityGroup, 0.20, 2.02, 0.08, 0.03, 'trim', 0, 0.02, 0.62, false);
      for (let i = 0; i < 5; i++) {
        add(varsityGroup, new T.CylinderGeometry(0.052, 0.052, 0.05, 10), 'white', 0, 0.72 - i * 0.36, 0.67, false).rotation.x = Math.PI / 2;
      }
      box(varsityGroup, 2.34, 0.06, 1.34, 0.025, 'white', 0, -0.97, 0, false);

      // ---- 7 Outer Layered Jackets (wrap cleanly over inner shirt!) ----
      const outerGroups = {};

      function makeOpenJacket(height, yOff, hasLapels, hasZip, hasPocket, hasReflective) {
        const g = grp(torsoFit, 0, 0, 0);
        // Back panel
        box(g, 2.32, height, 0.22, 0.09, 'outer', 0, yOff, -0.60, false, true);
        // Left & Right side + open front panels
        [-1, 1].forEach((s) => {
          box(g, 0.80, height, 1.34, 0.10, 'outer', s * 0.80, yOff, 0.02, false, true);
          if (hasLapels) {
            const lap = box(g, 0.26, 0.72, 0.14, 0.04, 'outer', s * 0.44, 0.56, 0.68, false);
            lap.rotation.z = -s * 0.24;
          }
          if (hasPocket) {
            box(g, 0.44, 0.38, 0.08, 0.03, 'trim', s * 0.76, -0.62, 0.70, false);
          }
          if (hasReflective) {
            box(g, 0.78, 0.14, 1.38, 0.03, 'white', s * 0.80, -0.35, 0.02, false);
            box(g, 0.78, 0.14, 1.38, 0.03, 'white', s * 0.80, -0.65, 0.02, false);
          }
        });
        if (hasZip) {
          box(g, 0.07, 1.78, 0.10, 0.02, 'metal', 0.42, 0.02, 0.70, false);
        }
        return g;
      }

      outerGroups.blazer = makeOpenJacket(2.14, -0.02, true, false, true, false);
      outerGroups.jas_lab = makeOpenJacket(2.74, -0.32, true, false, true, false);
      outerGroups.flanel = makeOpenJacket(2.10, 0.0, false, false, false, false);
      outerGroups.rompi = makeOpenJacket(1.96, 0.02, false, false, false, true);
      outerGroups.jaket_kulit = makeOpenJacket(2.04, 0.02, true, true, false, false);
      outerGroups.kardigan = makeOpenJacket(2.26, -0.08, false, false, true, false);

      // Barista/Chef Apron
      const gApron = grp(torsoFit, 0, 0, 0);
      box(gApron, 1.56, 2.02, 0.12, 0.05, 'outer', 0, -0.30, 0.67, false, true);
      box(gApron, 0.86, 0.48, 0.10, 0.04, 'trim', 0, -0.62, 0.73, false);
      const aNeck = add(gApron, new T.TorusGeometry(0.48, 0.05, 8, 22), 'outer', 0, 1.02, 0.05, false);
      aNeck.rotation.x = Math.PI / 2;
      box(gApron, 2.34, 0.14, 1.36, 0.04, 'outer', 0, -0.42, 0, false);
      outerGroups.apron = gApron;

      // Front & Back Decals (projected onto 1.94×2.02×1.10 Chibi Tinggi torso!)
      const frontDecal = makeDecal(torso, frontTex, 1.24, 1.24, (x, y) => [x, y - 0.02, 0.564 * flare(y)], 18, 'Front_Decal', 'Mat_DecalFront');
      const backDecal = makeDecal(torso, backTex, 1.34, 1.34, (x, y) => [-x, y + 0.02, -0.564 * flare(y)], 18, 'Back_Decal', 'Mat_DecalBack');

      // ---- Neck Accessories (6) ----
      const neckGroups = {};
      // Dasi
      const gTie = grp(torsoFit, 0, 0.94, 0.64);
      box(gTie, 0.24, 0.22, 0.12, 0.04, 'neck', 0, 0, 0.02, false);
      box(gTie, 0.22, 1.12, 0.09, 0.03, 'neck', 0, -0.62, 0.03, false);
      neckGroups.dasi = gTie;
      // Dasi Kupu-kupu
      const gBow = grp(torsoFit, 0, 0.96, 0.65);
      box(gBow, 0.16, 0.16, 0.12, 0.04, 'neck', 0, 0, 0.02, false);
      [-1, 1].forEach((s) => {
        const w = add(gBow, new T.ConeGeometry(0.18, 0.34, 4), 'neck', s * 0.22, 0, 0.02, false);
        w.rotation.z = s * Math.PI / 2;
      });
      neckGroups.dasi_kupu = gBow;
      // Syal
      const gScarf = grp(torsoFit, 0, 1.02, 0);
      add(gScarf, new T.TorusGeometry(0.62, 0.22, 10, 24), 'neck', 0, 0, 0, false).rotation.x = Math.PI / 2;
      box(gScarf, 0.38, 1.06, 0.16, 0.06, 'neck', 0.34, -0.58, 0.66, false).rotation.z = 0.08;
      neckGroups.syal = gScarf;
      // Kalung
      const gChain = grp(torsoFit, 0, 0.94, 0.02);
      const ch = add(gChain, new T.TorusGeometry(0.56, 0.045, 8, 26), 'gold', 0, -0.06, 0.12, false);
      ch.rotation.x = Math.PI / 2 + 0.35;
      add(gChain, new T.OctahedronGeometry(0.16, 0), 'neck', 0, -0.26, 0.68, false);
      neckGroups.kalung = gChain;
      // Lanyard ID Card
      const gLan = grp(torsoFit, 0, 0.94, 0.65);
      [-0.24, 0.24].forEach((lx) => {
        box(gLan, 0.08, 0.72, 0.05, 0.01, 'neck', lx * 0.65, -0.28, 0.01, false).rotation.z = lx > 0 ? -0.32 : 0.32;
      });
      box(gLan, 0.36, 0.50, 0.06, 0.02, 'white', 0, -0.82, 0.03, false);
      box(gLan, 0.30, 0.14, 0.07, 0.01, 'neck', 0, -0.66, 0.03, false);
      neckGroups.lanyard = gLan;
      // Stetoskop
      const gSteth = grp(torsoFit, 0, 0.98, 0);
      const stArc = add(gSteth, new T.TorusGeometry(0.56, 0.065, 8, 24, Math.PI * 1.4), 'neck', 0, 0.02, -0.02, false);
      stArc.rotation.x = Math.PI / 2;
      stArc.rotation.z = Math.PI * 0.8;
      box(gSteth, 0.09, 0.86, 0.09, 0.04, 'neck', -0.44, -0.42, 0.64, false);
      box(gSteth, 0.09, 0.72, 0.09, 0.04, 'neck', 0.44, -0.36, 0.64, false);
      add(gSteth, new T.CylinderGeometry(0.14, 0.14, 0.08, 14), 'metal', -0.44, -0.86, 0.68, false).rotation.x = Math.PI / 2;
      neckGroups.stetoskop = gSteth;
      // Bandana Leher
      const gBand = grp(torsoFit, 0, 0.98, 0);
      add(gBand, new T.TorusGeometry(0.56, 0.14, 8, 24), 'neck', 0, 0.02, 0, false).rotation.x = Math.PI / 2;
      const tri = add(gBand, new T.ConeGeometry(0.46, 0.66, 3), 'neck', 0, -0.34, 0.65, false);
      tri.rotation.x = Math.PI;
      tri.scale.set(1.15, 1, 0.25);
      neckGroups.bandana = gBand;
      // Kamera Leher (hanging DSLR!)
      const gCamNeck = grp(torsoFit, 0, 0.94, 0.65);
      [-0.28, 0.28].forEach((lx) => {
        box(gCamNeck, 0.07, 0.76, 0.04, 0.01, 'neck', lx * 0.72, -0.30, 0.01, false).rotation.z = lx > 0 ? -0.26 : 0.26;
      });
      box(gCamNeck, 0.64, 0.42, 0.28, 0.06, 'dark', 0, -0.78, 0.10, false);
      box(gCamNeck, 0.24, 0.12, 0.20, 0.03, 'dark', 0, -0.54, 0.10, false);
      add(gCamNeck, new T.CylinderGeometry(0.16, 0.17, 0.22, 14), 'metal', 0, -0.78, 0.30, false).rotation.x = Math.PI / 2;
      add(gCamNeck, new T.CylinderGeometry(0.11, 0.11, 0.04, 12), specMats.darkLens, 0, -0.78, 0.41, false).rotation.x = Math.PI / 2;
      neckGroups.kamera_kalung = gCamNeck;

      // ====================================================================
      // ARMS (Shoulder -> UpperArm -> ElbowPivot -> Forearm -> Hand & Dual Props)
      // ====================================================================
      const arms = [];
      const elbows = [];
      const longSleeveGroups = [];
      const shortSleeveCuffs = [];
      const handVisuals = { blocky: [], cgrip: [], jari: [] };
      const wristVisuals = { jam: [], gelang: [], sarung_tangan: [], fingerless: [], perban: [] };
      const propMaps = [null, null]; // [leftHandProps, rightHandProps]
      let flashlightSpot = null;

      function buildPropSet(mount, isLeft) {
        const s = isLeft ? -1 : 1;
        const map = {};

        // 1. Mikrofon
        const gMic = grp(mount, 0, 0, 0);
        gMic.rotation.set(Math.PI / 2 - 0.35, 0, 0);
        add(gMic, new T.CylinderGeometry(0.11, 0.08, 0.92, 12), 'dark', 0, 0.18, 0, false);
        add(gMic, new T.CylinderGeometry(0.125, 0.125, 0.09, 12), 'propMain', 0, 0.48, 0, false);
        add(gMic, new T.SphereGeometry(0.24, 14, 12), 'metal', 0, 0.74, 0, false);
        map.mikrofon = gMic;

        // 2. Gamepad
        const gPad = grp(mount, -0.05 * s, -0.04, 0.22);
        gPad.rotation.set(0.35, -0.15 * s, 0.1 * s);
        box(gPad, 1.05, 0.44, 0.26, 0.11, 'dark', 0, 0, 0, false);
        box(gPad, 0.30, 0.42, 0.24, 0.10, 'dark', -0.42, -0.22, 0, false).rotation.z = 0.28;
        box(gPad, 0.30, 0.42, 0.24, 0.10, 'dark', 0.42, -0.22, 0, false).rotation.z = -0.28;
        box(gPad, 0.22, 0.07, 0.07, 0.015, 'white', -0.30, 0.04, 0.14, false);
        box(gPad, 0.07, 0.22, 0.07, 0.015, 'white', -0.30, 0.04, 0.14, false);
        [[0.26, 0.11], [0.36, 0.02], [0.26, -0.07], [0.16, 0.02]].forEach(([bx, by]) => {
          add(gPad, new T.SphereGeometry(0.045, 8, 6), 'propMain', bx, by, 0.14, false);
        });
        map.gamepad = gPad;

        // 3. Pedang Blocky
        const gSword = grp(mount, 0, 0, 0.05);
        gSword.rotation.set(Math.PI / 2 - 0.18, 0, 0);
        box(gSword, 0.16, 0.56, 0.16, 0.04, 'dark', 0, 0.05, 0, false);
        box(gSword, 0.26, 0.18, 0.24, 0.05, 'gold', 0, -0.25, 0, false);
        box(gSword, 0.78, 0.18, 0.24, 0.05, 'gold', 0, 0.38, 0, false);
        box(gSword, 0.32, 1.85, 0.12, 0.03, 'metal', 0, 1.38, 0, false);
        box(gSword, 0.14, 1.72, 0.15, 0.02, 'propMain', 0, 1.36, 0, false);
        box(gSword, 0.20, 0.28, 0.11, 0.02, 'metal', 0, 2.38, 0, false);
        map.pedang = gSword;

        // 4. Minuman Boba
        const gBoba = grp(mount, 0, -0.02, 0.18);
        gBoba.rotation.set(0.18, 0, 0);
        add(gBoba, new T.CylinderGeometry(0.28, 0.21, 0.74, 14), specMats.cupGlass, 0, 0.06, 0, false);
        add(gBoba, new T.CylinderGeometry(0.25, 0.19, 0.60, 14), 'tea', 0, 0.01, 0, false);
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          add(gBoba, new T.SphereGeometry(0.05, 6, 6), 'bobaPearl', Math.cos(ang) * 0.11, -0.22 + (i % 2) * 0.05, Math.sin(ang) * 0.11, false);
        }
        add(gBoba, new T.SphereGeometry(0.285, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), specMats.cupGlass, 0, 0.43, 0, false);
        add(gBoba, new T.CylinderGeometry(0.048, 0.048, 0.85, 10), 'propMain', 0.03, 0.56, 0, false).rotation.z = -0.14;
        map.boba = gBoba;

        // 5. Smartphone (glowing screen + colored case accent!)
        const gHP = grp(mount, 0, 0.06, 0.14);
        gHP.rotation.set(-0.35, 0, 0);
        box(gHP, 0.42, 0.78, 0.07, 0.03, 'propMain', 0, 0.14, 0, false);
        box(gHP, 0.38, 0.74, 0.06, 0.025, 'dark', 0, 0.14, 0.01, false);
        box(gHP, 0.35, 0.68, 0.08, 0.02, specMats.screenGlow, 0, 0.14, 0.012, false);
        map.hp = gHP;

        // 6. Laptop (open + colored accent lid!)
        const gLap = grp(mount, 0, -0.04, 0.38);
        box(gLap, 1.15, 0.08, 0.78, 0.03, 'metal', 0, 0, 0, false);
        const lid = grp(gLap, 0, 0.04, -0.36);
        lid.rotation.x = -0.35;
        box(lid, 1.15, 0.74, 0.06, 0.025, 'metal', 0, 0.36, 0, false);
        box(lid, 0.36, 0.10, 0.07, 0.02, 'propMain', 0, 0.36, -0.012, false);
        box(lid, 1.04, 0.62, 0.07, 0.015, specMats.screenGlow, 0, 0.36, 0.01, false);
        map.laptop = gLap;

        // 7. Buku / Clipboard (clear of thumb!)
        const gBook = grp(mount, 0, -0.02, 0.26);
        gBook.rotation.set(0.22, 0, 0);
        box(gBook, 0.72, 0.92, 0.16, 0.04, 'propMain', 0, 0.08, 0, false);
        box(gBook, 0.66, 0.86, 0.12, 0.02, 'white', 0.04, 0.08, 0, false);
        map.buku = gBook;

        // 8. Pointer Presentasi (ideal for explainer videos!)
        const gPtr = grp(mount, 0, 0, 0.04);
        gPtr.rotation.set(Math.PI / 2 - 0.1, 0, 0);
        add(gPtr, new T.CylinderGeometry(0.06, 0.06, 0.45, 10), 'dark', 0, 0.05, 0, false);
        add(gPtr, new T.CylinderGeometry(0.028, 0.045, 1.85, 10), 'metal', 0, 1.18, 0, false);
        add(gPtr, new T.SphereGeometry(0.08, 10, 8), 'propMain', 0, 2.12, 0, false);
        map.pointer = gPtr;

        // 9. Kamera Vlog
        const gCam = grp(mount, 0, 0.08, 0.24);
        box(gCam, 0.72, 0.46, 0.40, 0.07, 'dark', 0, 0.14, 0, false);
        box(gCam, 0.74, 0.09, 0.42, 0.02, 'propMain', 0, 0.24, 0, false);
        add(gCam, new T.CylinderGeometry(0.18, 0.20, 0.28, 14), 'metal', 0, 0.14, 0.28, false).rotation.x = Math.PI / 2;
        add(gCam, new T.SphereGeometry(0.05, 8, 8), specMats.vfxRed, 0.24, 0.28, 0.21, false);
        add(gCam, new T.CylinderGeometry(0.06, 0.06, 0.36, 10), 'dark', 0, -0.22, 0, false);
        map.kamera = gCam;

        // 10. Cangkir Kopi
        const gKop = grp(mount, 0, -0.02, 0.16);
        add(gKop, new T.CylinderGeometry(0.24, 0.18, 0.56, 14), 'white', 0, 0.04, 0, false);
        add(gKop, new T.CylinderGeometry(0.225, 0.205, 0.22, 14), 'propMain', 0, 0.04, 0, false);
        add(gKop, new T.CylinderGeometry(0.26, 0.25, 0.10, 14), 'dark', 0, 0.34, 0, false);
        map.kopi = gKop;

        // 11. Koper Kerja
        const gCase = grp(mount, 0, -0.46, 0.04);
        gCase.rotation.y = Math.PI / 2;
        box(gCase, 1.18, 0.84, 0.34, 0.08, 'dark', 0, 0, 0, false);
        box(gCase, 1.20, 0.12, 0.36, 0.03, 'propMain', 0, 0, 0, false);
        box(gCase, 0.42, 0.12, 0.10, 0.03, 'metal', 0, 0.48, 0, false);
        box(gCase, 0.14, 0.12, 0.38, 0.02, 'gold', -0.28, 0.36, 0, false);
        box(gCase, 0.14, 0.12, 0.38, 0.02, 'gold', 0.28, 0.36, 0, false);
        map.koper = gCase;

        // 12. Senter (dengan SpotLight nyata & cone cahaya!)
        const gFlash = grp(mount, 0, 0, 0.08);
        gFlash.rotation.set(Math.PI / 2, 0, 0);
        add(gFlash, new T.CylinderGeometry(0.11, 0.10, 0.68, 12), 'dark', 0, 0.14, 0, false);
        add(gFlash, new T.CylinderGeometry(0.19, 0.12, 0.22, 14), 'propMain', 0, 0.56, 0, false);
        add(gFlash, new T.CylinderGeometry(0.16, 0.16, 0.04, 12), specMats.vfxYellow, 0, 0.67, 0, false);
        add(gFlash, new T.ConeGeometry(0.75, 2.4, 14, 1, true), specMats.beamCone, 0, 1.88, 0, false).rotation.x = Math.PI;
        if (!isLeft) {
          const spot = new T.SpotLight(0xfff4c2, 2.2, 12, Math.PI / 5, 0.55);
          spot.position.set(0, 0.68, 0);
          const starget = new T.Object3D();
          starget.position.set(0, 4.5, 0);
          gFlash.add(spot, starget);
          spot.target = starget;
          flashlightSpot = spot;
        }
        map.senter = gFlash;

        // 13. Palu / Perkakas (clean forward grip clear of forearm!)
        const gHam = grp(mount, 0, -0.02, 0.24);
        gHam.rotation.set(Math.PI / 2 + 0.25, 0, 0);
        box(gHam, 0.13, 1.08, 0.13, 0.03, 'wood', 0, 0.44, 0, false);
        box(gHam, 0.16, 0.32, 0.16, 0.04, 'propMain', 0, 0.06, 0, false);
        box(gHam, 0.78, 0.30, 0.28, 0.06, 'metal', 0.06, 1.00, 0, false);
        map.palu = gHam;

        // 14. Signboard (Papan Teks Custom held clearly forward facing +Z!)
        const gSign = grp(mount, 0.08 * s, 0.08, 0.30);
        gSign.rotation.set(0.75, 0, 0);
        box(gSign, 0.12, 1.48, 0.12, 0.03, 'wood', 0, 0.50, 0, false);
        box(gSign, 1.98, 0.98, 0.12, 0.04, 'propMain', 0, 1.50, 0, false);
        add(gSign, new T.PlaneGeometry(1.82, 0.84), specMats.signFace, 0, 1.50, 0.068, false);
        map.signboard = gSign;

        return map;
      }

      const handFits = [];
      [-1.29, 1.29].forEach((ax, idx) => {
        const side = idx === 0 ? -1 : 1;
        const shoulder = grp(torso, ax, 0.64, 0);
        shoulder.name = idx === 0 ? 'Arm_L' : 'Arm_R';
        arms.push(shoulder);

        // Upper arm centered high around shoulder pivot (+0.20 above pivot -> zero gap when arm raises 130°!)
        box(shoulder, 0.72, 1.08, 0.76, 0.15, 'sleeve', 0, -0.34, 0, true, true);
        const sCuff = box(shoulder, 0.76, 0.14, 0.80, 0.055, 'trim', 0, -0.82, 0, true);
        shortSleeveCuffs.push(sCuff);

        // Elbow pivot at y = -0.88
        const elbow = grp(shoulder, 0, -0.88, 0);
        elbow.name = idx === 0 ? 'Elbow_L' : 'Elbow_R';
        elbows.push(elbow);

        // Long sleeve forearm extension
        const ls = grp(elbow, 0, 0, 0);
        box(ls, 0.68, 1.02, 0.72, 0.13, 'sleeve', 0, -0.45, 0, true, true);
        box(ls, 0.72, 0.15, 0.76, 0.055, 'trim', 0, -0.90, 0, true);
        longSleeveGroups.push(ls);

        // Skin forearm
        box(elbow, 0.62, 1.06, 0.66, 0.13, 'skin', 0, -0.48, 0, true, true);

        // Wrist, Hands & Dual Props cleanly proportioned (0.92×) at full Chibi-Tinggi reach!
        const handFit = grp(elbow, 0, -0.24, 0);
        handFit.name = idx === 0 ? 'Hand_L' : 'Hand_R';
        handFit.scale.setScalar(0.92);
        handFits.push(handFit);

        // Wrist accessories
        const gJam = grp(handFit, 0, -0.68, 0);
        box(gJam, 0.74, 0.16, 0.78, 0.05, 'wrist', 0, 0, 0, false);
        if (idx === 0) box(gJam, 0.30, 0.24, 0.10, 0.04, specMats.screenGlow, -0.26, 0, 0.38, false);
        wristVisuals.jam.push(gJam);

        const gGel = grp(handFit, 0, -0.66, 0);
        box(gGel, 0.74, 0.12, 0.78, 0.04, 'wrist', 0, 0.06, 0, false);
        box(gGel, 0.74, 0.12, 0.78, 0.04, 'hpAccent', 0, -0.08, 0, false);
        wristVisuals.gelang.push(gGel);

        const gGlove = grp(handFit, 0, -0.94, 0);
        box(gGlove, 0.76, 0.50, 0.80, 0.19, 'wrist', 0, 0, 0, false);
        box(gGlove, 0.25, 0.36, 0.32, 0.10, 'wrist', -side * 0.38, 0.06, 0.14, false);
        wristVisuals.sarung_tangan.push(gGlove);

        const gFingerless = grp(handFit, 0, -0.88, 0);
        box(gFingerless, 0.76, 0.32, 0.80, 0.12, 'wrist', 0, 0, 0, false);
        wristVisuals.fingerless.push(gFingerless);

        const gBandage = grp(handFit, 0, -0.54, 0);
        box(gBandage, 0.72, 0.46, 0.76, 0.09, 'white', 0, 0, 0, false);
        box(gBandage, 0.74, 0.10, 0.78, 0.03, 'wrist', 0, -0.14, 0, false);
        wristVisuals.perban.push(gBandage);

        // 3 Hand Shapes
        const hBlocky = grp(handFit, 0, -0.94, 0);
        box(hBlocky, 0.72, 0.46, 0.76, 0.19, 'skin', 0, 0, 0, true, true);
        box(hBlocky, 0.22, 0.34, 0.30, 0.10, 'skin', -side * 0.38, 0.06, 0.14, true);
        handVisuals.blocky.push(hBlocky);

        const hCgrip = grp(handFit, 0, -0.92, 0);
        const cg = add(hCgrip, new T.TorusGeometry(0.28, 0.12, 8, 18, Math.PI * 1.45), 'skin', 0, -0.06, 0.04, true, true);
        cg.rotation.y = Math.PI / 2;
        cg.rotation.z = -0.35;
        handVisuals.cgrip.push(hCgrip);

        const hJari = grp(handFit, 0, -0.92, 0);
        box(hJari, 0.68, 0.36, 0.56, 0.14, 'skin', 0, 0.06, -0.04, true, true);
        [-0.20, 0, 0.20].forEach((fx) => {
          box(hJari, 0.16, 0.30, 0.18, 0.06, 'skin', fx, -0.22, 0.10, false);
        });
        box(hJari, 0.18, 0.30, 0.22, 0.07, 'skin', -side * 0.38, 0.0, 0.14, false);
        handVisuals.jari.push(hJari);

        // Hand Prop Mount
        const hMount = grp(handFit, 0, -1.00, 0.28);
        propMaps[idx] = buildPropSet(hMount, idx === 0);
      });

      // ====================================================================
      // BACK ACCESSORIES & TAILS (uniform 0.91× mount flush on new back!)
      // ====================================================================
      const backFit = grp(torso, 0, 0, 0.055);
      backFit.scale.setScalar(0.91);
      const backGroups = {};
      let capeSpringPivot = null;
      let tailSpringPivot = null;

      // 1. Ransel
      const gBag = grp(backFit, 0, 0.08, -0.78);
      box(gBag, 1.50, 1.62, 0.62, 0.20, 'backMain', 0, 0, -0.16, true, true);
      box(gBag, 1.24, 0.62, 0.28, 0.12, 'backMain', 0, -0.34, -0.48, false);
      box(gBag, 1.32, 0.12, 0.30, 0.04, 'backAccent', 0, 0.05, -0.48, false);
      add(gBag, new T.TorusGeometry(0.18, 0.045, 8, 16, Math.PI), 'backAccent', 0, 0.82, -0.12, false);
      [-0.64, 0.64].forEach((sx) => {
        box(gBag, 0.22, 1.55, 0.12, 0.04, 'backAccent', sx, 0.12, 1.41, false);
        box(gBag, 0.22, 0.14, 1.35, 0.05, 'backAccent', sx, 0.94, 0.72, false);
      });
      backGroups.ransel = gBag;

      // 2. Jubah (with spring pivot!)
      const gCape = grp(backFit, 0, 0.96, -0.62);
      capeSpringPivot = grp(gCape, 0, 0, 0);
      capeSpringPivot.name = 'Spring_Cape';
      capeSpringPivot.rotation.x = 0.18;
      box(capeSpringPivot, 1.92, 2.38, 0.14, 0.06, 'backMain', 0, -1.16, -0.06, false, true);
      box(capeSpringPivot, 1.98, 0.16, 0.16, 0.05, 'backAccent', 0, -2.30, -0.06, false);
      [-0.56, 0.56].forEach((cx) => add(gCape, new T.SphereGeometry(0.13, 10, 8), 'gold', cx, 0.04, 0.66, false));
      backGroups.jubah = gCape;

      // 3. Sayap Mini
      const gWings = grp(backFit, 0, 0.36, -0.68);
      [-1, 1].forEach((s) => {
        const wg = grp(gWings, s * 0.26, 0, 0);
        wg.rotation.y = -s * 0.42;
        wg.rotation.z = s * 0.16;
        box(wg, 1.48, 0.38, 0.14, 0.06, 'backMain', s * 0.76, 0.32, 0, false);
        box(wg, 1.24, 0.32, 0.13, 0.05, 'backAccent', s * 0.64, 0.02, -0.02, false);
        box(wg, 0.92, 0.28, 0.12, 0.05, 'backMain', s * 0.48, -0.26, -0.04, false);
        box(wg, 0.58, 0.24, 0.11, 0.04, 'backAccent', s * 0.32, -0.50, -0.05, false);
      });
      backGroups.sayap = gWings;

      // 4. Skateboard
      const gSkate = grp(backFit, 0, 0.05, -0.78);
      gSkate.rotation.z = 0.58;
      box(gSkate, 0.88, 2.75, 0.12, 0.05, 'backMain', 0, 0, 0, false);
      box(gSkate, 0.64, 1.85, 0.135, 0.04, 'backAccent', 0, 0, -0.01, false);
      box(gSkate, 0.96, 0.22, 0.22, 0.04, 'dark', 0, 0, 0.08, false);
      [-0.82, 0.82].forEach((ty) => {
        box(gSkate, 0.74, 0.12, 0.14, 0.03, 'metal', 0, ty, -0.14, false);
        [-0.38, 0.38].forEach((wx) => add(gSkate, new T.CylinderGeometry(0.16, 0.16, 0.14, 12), 'white', wx, ty, -0.18, false).rotation.z = Math.PI / 2);
      });
      backGroups.skateboard = gSkate;

      // 5. Gitar
      const gGuitar = grp(backFit, 0.05, 0.18, -0.78);
      gGuitar.rotation.z = -0.52;
      box(gGuitar, 1.12, 1.24, 0.30, 0.24, 'backMain', 0, -0.58, 0, false, true);
      add(gGuitar, new T.CylinderGeometry(0.24, 0.24, 0.32, 14), 'dark', 0, -0.50, 0, false).rotation.x = Math.PI / 2;
      box(gGuitar, 0.24, 1.56, 0.12, 0.04, 'wood', 0, 0.76, -0.02, false);
      box(gGuitar, 0.36, 0.42, 0.14, 0.04, 'backAccent', 0, 1.66, -0.02, false);
      backGroups.gitar = gGuitar;

      // 6. Jetpack (twin thrusters + flame cones!)
      const gJet = grp(backFit, 0, 0.12, -0.82);
      box(gJet, 1.38, 1.18, 0.44, 0.14, 'backMain', 0, 0.08, 0, true, true);
      [-0.48, 0.48].forEach((jx) => {
        add(gJet, new T.CylinderGeometry(0.26, 0.28, 1.36, 14), 'metal', jx, 0.02, -0.18, true);
        add(gJet, new T.CylinderGeometry(0.22, 0.30, 0.24, 14), 'backAccent', jx, -0.72, -0.18, false);
        add(gJet, new T.ConeGeometry(0.20, 0.72, 10), specMats.flameGlow, jx, -1.16, -0.18, false).rotation.x = Math.PI;
      });
      backGroups.jetpack = gJet;

      // 7. Quiver Panah
      const gQuiv = grp(backFit, 0.15, 0.18, -0.80);
      gQuiv.rotation.z = -0.35;
      add(gQuiv, new T.CylinderGeometry(0.28, 0.22, 1.48, 12), 'backMain', 0, -0.08, 0, false);
      [-0.08, 0.06, 0.12].forEach((ax, i) => {
        add(gQuiv, new T.CylinderGeometry(0.03, 0.03, 0.62, 6), 'wood', ax, 0.86, (i - 1) * 0.07, false);
        box(gQuiv, 0.16, 0.20, 0.04, 0.01, 'backAccent', ax, 1.14, (i - 1) * 0.07, false);
      });
      backGroups.quiver = gQuiv;

      // 8 & 9. Tails (Cat tail & Dragon tail on spring pivot!)
      tailSpringPivot = grp(backFit, 0, -0.76, -0.62);
      tailSpringPivot.name = 'Spring_Tail';
      const gCatTail = grp(tailSpringPivot, 0, 0, 0);
      lock(gCatTail, [0, 0, 0], [0, -0.18, -0.95], [0, 0.72, -1.25], 0.15, 'backMain');
      lock(gCatTail, [0, 0.42, -1.18], [0, 0.88, -1.26], [0, 1.05, -1.02], 0.13, 'backAccent');
      backGroups.ekor_kucing = gCatTail;

      const gDragTail = grp(tailSpringPivot, 0, 0, 0);
      box(gDragTail, 0.56, 0.48, 0.62, 0.12, 'backMain', 0, -0.04, -0.28, false);
      box(gDragTail, 0.42, 0.36, 0.60, 0.10, 'backMain', 0, -0.12, -0.80, false);
      box(gDragTail, 0.26, 0.24, 0.56, 0.08, 'backMain', 0, -0.04, -1.28, false);
      [-0.32, -0.78, -1.22].forEach((tz) => add(gDragTail, new T.ConeGeometry(0.11, 0.26, 4), 'backAccent', 0, 0.24, tz, false));
      backGroups.ekor_naga = gDragTail;

      // 10. Perisai Punggung (Heroic Shield!)
      const gShield = grp(backFit, 0, 0.06, -0.74);
      gShield.rotation.z = -0.14;
      box(gShield, 1.54, 1.78, 0.14, 0.12, 'backAccent', 0, 0, -0.04, false, true);
      box(gShield, 1.32, 1.54, 0.16, 0.10, 'backMain', 0, 0, -0.06, false);
      add(gShield, new T.OctahedronGeometry(0.28, 0), 'gold', 0, 0.08, -0.18, false);
      backGroups.perisai = gShield;

      // 11. Ekor Rubah (Fluffy Multi-Volume Fox Tail!)
      const gFoxTail = grp(tailSpringPivot, 0, 0, 0);
      add(gFoxTail, new T.SphereGeometry(0.36, 12, 10), 'backMain', 0, -0.04, -0.34, false);
      add(gFoxTail, new T.SphereGeometry(0.46, 12, 10), 'backMain', 0, 0.16, -0.78, false);
      add(gFoxTail, new T.SphereGeometry(0.40, 12, 10), 'backAccent', 0, 0.44, -1.14, false);
      add(gFoxTail, new T.ConeGeometry(0.32, 0.52, 10), 'backAccent', 0, 0.72, -1.36, false).rotation.x = -0.6;
      backGroups.ekor_rubah = gFoxTail;

      // ====================================================================
      // HEAD PIVOT (neck y = 1.82 inside torso -> world y = 5.46, ~4.0 Kepala!)
      // ====================================================================
      const headPivot = grp(torso, 0, 1.82, 0);
      headPivot.name = 'Head_Pivot';
      const head = grp(headPivot, 0, 0, 0);
      head.name = 'Head';
      const W = 1.74, H = 1.58, D = 1.58, R = 0.36;

      // 4 Head Shapes
      const headShapes = {
        blocky: box(head, W, H, D, R, 'skin', 0, 0, 0, true, true, Math.max(bSeg, 3)),
        silinder: add(head, new T.CylinderGeometry(0.84, 0.84, 1.58, cylSeg), 'skin', 0, 0, 0, true, true),
        kotak: box(head, W, H, D, 0.08, 'skin', 0, 0, 0, true, true, 2),
        chibi: box(head, W * 1.12, H * 1.04, D * 1.04, 0.52, 'skin', 0, 0, 0, true, true, Math.max(bSeg, 3))
      };
      headShapes.blocky.name = 'Head_Blocky';
      headShapes.silinder.name = 'Head_Silinder';
      headShapes.kotak.name = 'Head_Voxel';
      headShapes.chibi.name = 'Head_Chibi';

      // Curved front face decal
      const faceDecal = makeDecal(head, faceTex, 1.56, 1.48, (x, y) => {
        const dx = Math.max(Math.abs(x) - (W / 2 - R), 0);
        const dy = Math.max(Math.abs(y) - (H / 2 - R), 0);
        return [x, y, D / 2 - R + Math.sqrt(Math.max(R * R - dx * dx - dy * dy, 0)) + 0.015];
      }, 22, 'Face_Decal', 'Mat_Face');

      // ---- 6 Ear Styles ----
      const earGroups = {};
      const earSpringPivots = [];
      // Manusia
      const eHum = grp(head, 0, -0.02, 0);
      [-1, 1].forEach((s) => box(eHum, 0.22, 0.42, 0.26, 0.09, 'skin', s * 0.92, 0, -0.02, false));
      earGroups.manusia = eHum;
      // Elf
      const eElf = grp(head, 0, 0.04, 0);
      [-1, 1].forEach((s) => {
        const c = add(eElf, new T.ConeGeometry(0.18, 0.66, 6), 'skin', s * 1.08, 0.08, -0.06, false);
        c.rotation.z = -s * 1.15;
      });
      earGroups.elf = eElf;
      // Kucing
      const eCat = grp(head, 0, 0.84, 0.05);
      [-1, 1].forEach((s) => {
        const c = add(eCat, new T.ConeGeometry(0.32, 0.58, 4), 'hair', s * 0.56, 0.22, 0, false);
        c.rotation.z = -s * 0.22;
        const inner = add(eCat, new T.ConeGeometry(0.18, 0.36, 4), 'pinkInner', s * 0.56, 0.18, 0.09, false);
        inner.rotation.z = -s * 0.22;
      });
      earGroups.kucing = eCat;
      // Kelinci (with spring bounce!)
      const eBun = grp(head, 0, 0.84, -0.04);
      [-1, 1].forEach((s) => {
        const p = grp(eBun, s * 0.42, 0, 0);
        p.rotation.z = -s * 0.16;
        box(p, 0.28, 1.18, 0.20, 0.10, 'hair', 0, 0.56, 0, false);
        box(p, 0.15, 0.88, 0.10, 0.05, 'pinkInner', 0, 0.54, 0.08, false);
        earSpringPivots.push(p);
      });
      earGroups.kelinci = eBun;
      // Antena Robot
      const eAnt = grp(head, 0, 0.84, 0);
      [-1, 1].forEach((s) => {
        const st = add(eAnt, new T.CylinderGeometry(0.04, 0.05, 0.72, 8), 'metal', s * 0.42, 0.34, 0, false);
        st.rotation.z = -s * 0.25;
        add(eAnt, new T.SphereGeometry(0.14, 10, 8), specMats.vfxCyan, s * 0.52, 0.70, 0, false);
      });
      earGroups.antena = eAnt;

      // ---- Hair Base + 15 Hairstyles ----
      const hairRoot = grp(head, 0, 0, 0);
      hairRoot.name = 'Hair_Root';
      const hairBaseCap = grp(hairRoot, 0, 0, 0);
      box(hairBaseCap, 1.86, 0.56, 1.74, 0.26, 'hair', 0, 0.63, -0.03, true, true);
      const hairBackBox = box(hairBaseCap, 1.86, 1.30, 0.76, 0.32, 'hair', 0, 0.12, -0.54, true);
      const hairSideburns = grp(hairBaseCap, 0, 0, 0);
      [-1, 1].forEach((s) => {
        box(hairSideburns, 0.22, 0.75, 1.0, 0.10, 'hair', s * 0.83, 0.37, -0.20, true);
        lock(hairSideburns, [s * 0.84, 0.60, 0.45], [s * 1.02, 0.30, 0.62], [s * 0.86, -0.08, 0.66], 0.16, 'hair');
      });

      const hairStyles = {};
      const crownTufts = [];
      const hairSpringPivots = [];
      let spikyCrown = null;

      // 1. Poni Acak (Original #12)
      const hPoni = grp(hairRoot, 0, 0, 0);
      [-0.72, -0.52, -0.30, -0.08, 0.16, 0.40, 0.62].forEach((x, i) => {
        lock(hPoni, [x - 0.12, 0.82, 0.52], [x, 0.82, 1.08], [x + 0.20, [0.34, 0.48, 0.40, 0.55, 0.38, 0.50, 0.33][i], 0.88], 0.20, i % 2 === 1 ? 'hairTip' : 'hair');
      });
      const poniCrown = grp(hPoni, 0, 0, 0);
      for (let i = 0; i < 14; i++) {
        const x = -0.68 + (i % 5) * 0.33;
        const z = 0.50 - ((i / 5) | 0) * 0.45;
        const j = Math.sin(i * 7.3);
        lock(poniCrown, [x - 0.15, 0.74, z - 0.10], [x + 0.05, 1.18 + j * 0.10, z], [x + 0.38, 0.92 + j * 0.14, z + 0.22 + j * 0.12], 0.23, i % 3 === 0 ? 'hairTip' : 'hair');
      }
      crownTufts.push(poniCrown);
      hairStyles.poni = hPoni;

      // 2. Pendek
      const hPendek = grp(hairRoot, 0, 0, 0);
      box(hPendek, 1.72, 0.24, 0.44, 0.10, 'hair', 0, 0.72, 0.68, false);
      lock(hPendek, [-0.55, 0.78, 0.64], [0.05, 0.78, 0.95], [0.68, 0.56, 0.82], 0.16, 'hairTip');
      hairStyles.pendek = hPendek;

      // 3. Spiky
      const hSpiky = grp(hairRoot, 0, 0, 0);
      [-0.56, -0.28, 0, 0.28, 0.56].forEach((x, i) => {
        lock(hSpiky, [x, 0.74, 0.52], [x * 1.1, 0.96, 0.98], [x * 1.25, 0.72 + (i === 2 ? 0.18 : 0), 1.16], 0.20, i % 2 === 0 ? 'hairTip' : 'hair');
      });
      spikyCrown = grp(hSpiky, 0, 0, 0);
      [-0.45, 0, 0.45].forEach((x) => {
        [-0.45, -0.05, 0.35].forEach((z, zi) => {
          const tall = x === 0 ? 1.54 : 1.32;
          lock(spikyCrown, [x, 0.76, z], [x * 1.15, tall, z + 0.12], [x * 1.3, tall + 0.16, z + 0.32], 0.23, x === 0 && zi > 0 ? 'hairTip' : 'hair');
        });
      });
      crownTufts.push(spikyCrown);
      hairStyles.spiky = hSpiky;

      // 4. Belah Tengah
      const hCurtain = grp(hairRoot, 0, 0, 0);
      [-1, 1].forEach((s) => {
        lock(hCurtain, [s * 0.06, 0.86, 0.56], [s * 0.44, 0.82, 1.06], [s * 0.82, 0.24, 0.94], 0.23, 'hair');
        lock(hCurtain, [s * 0.10, 0.82, 0.62], [s * 0.58, 0.66, 1.08], [s * 0.90, 0.05, 0.86], 0.20, 'hairTip');
        lock(hCurtain, [s * 0.28, 0.88, 0.40], [s * 0.86, 0.68, 0.78], [s * 0.98, 0.14, 0.60], 0.20, 'hair');
      });
      hairStyles.belah_tengah = hCurtain;

      // 5. Bob
      const hBob = grp(hairRoot, 0, 0, 0);
      box(hBob, 1.92, 1.48, 0.90, 0.34, 'hair', 0, -0.04, -0.46, true);
      [-1, 1].forEach((s) => {
        box(hBob, 0.28, 1.34, 1.12, 0.14, 'hair', s * 0.84, 0.02, -0.06, true);
        lock(hBob, [s * 0.84, 0.24, 0.42], [s * 0.94, -0.30, 0.54], [s * 0.74, -0.66, 0.46], 0.20, 'hairTip');
      });
      [-0.64, -0.36, -0.08, 0.20, 0.48, 0.66].forEach((x, i) => {
        lock(hBob, [x, 0.82, 0.54], [x, 0.74, 0.98], [x * 0.98, 0.36, 0.90], 0.20, i === 2 || i === 3 ? 'hairTip' : 'hair');
      });
      hairStyles.bob = hBob;

      // 6. Ponytail (with spring sway!)
      const hPony = grp(hairRoot, 0, 0, 0);
      [-0.56, -0.22, 0.16, 0.52].forEach((x) => lock(hPony, [x - 0.06, 0.82, 0.54], [x + 0.04, 0.76, 1.00], [x + 0.16, 0.42, 0.88], 0.19, 'hair'));
      add(hPony, new T.TorusGeometry(0.24, 0.075, 8, 18), 'hatAccent', 0, 0.52, -0.96, false).rotation.x = 0.25;
      const ponyTailSpring = grp(hPony, 0, 0.52, -0.98);
      [[-0.14, 0], [0, 0.08], [0.14, 0], [0, -0.12]].forEach(([ox, oy], i) => {
        lock(ponyTailSpring, [ox, oy, 0], [ox * 1.6, -0.16 + oy, -0.58], [ox * 2.1, -1.34 + oy, -0.38], 0.26, i % 2 === 1 ? 'hairTip' : 'hair');
      });
      hairSpringPivots.push(ponyTailSpring);
      hairStyles.ponytail = hPony;

      // 7. Twin-tails (with spring sway!)
      const hTwin = grp(hairRoot, 0, 0, 0);
      [-0.60, -0.30, 0, 0.30, 0.60].forEach((x) => lock(hTwin, [x, 0.82, 0.54], [x, 0.76, 1.00], [x, 0.40, 0.88], 0.19, 'hair'));
      [-1, 1].forEach((s) => {
        add(hTwin, new T.TorusGeometry(0.20, 0.068, 8, 16), 'hatAccent', s * 0.96, 0.52, -0.36, false).rotation.y = Math.PI / 2 - s * 0.28;
        const tp = grp(hTwin, s * 0.98, 0.52, -0.36);
        lock(tp, [0, 0, 0], [s * 0.58, -0.26, -0.08], [s * 0.40, -1.44, 0.14], 0.26, 'hair');
        lock(tp, [0, -0.06, -0.06], [s * 0.68, -0.38, -0.26], [s * 0.50, -1.50, -0.16], 0.22, 'hairTip');
        hairSpringPivots.push(tp);
      });
      hairStyles.twintails = hTwin;

      // 8. Afro / Keriting
      const hAfro = grp(hairRoot, 0, 0.38, -0.08);
      const afroPuffs = grp(hAfro, 0, 0, 0);
      add(afroPuffs, new T.SphereGeometry(1.26, 18, 14), 'hair', 0, 0.22, 0, true, true);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        add(afroPuffs, new T.SphereGeometry(0.46, 10, 8), i % 3 === 0 ? 'hairTip' : 'hair', Math.cos(a) * 0.95, 0.22 + Math.sin(i * 2.1) * 0.32, Math.sin(a) * 0.85, false);
      }
      crownTufts.push(afroPuffs);
      hairStyles.afro = hAfro;

      // 9. Cepol (Top Bun)
      const hBun = grp(hairRoot, 0, 0, 0);
      [-0.45, 0, 0.45].forEach((x) => lock(hBun, [x, 0.82, 0.54], [x, 0.76, 0.96], [x * 0.9, 0.44, 0.88], 0.18, 'hair'));
      const bunTop = grp(hBun, 0, 1.06, -0.16);
      add(bunTop, new T.SphereGeometry(0.48, 14, 12), 'hair', 0, 0.16, 0, false);
      add(bunTop, new T.TorusGeometry(0.42, 0.07, 8, 18), 'hatAccent', 0, -0.06, 0, false).rotation.x = Math.PI / 2;
      crownTufts.push(bunTop);
      hairStyles.cepol = hBun;

      // 10. Double Space Buns
      const hDBun = grp(hairRoot, 0, 0, 0);
      [-0.50, -0.16, 0.16, 0.50].forEach((x) => lock(hDBun, [x, 0.82, 0.54], [x, 0.76, 0.96], [x, 0.44, 0.88], 0.18, 'hair'));
      const dBuns = grp(hDBun, 0, 0.96, -0.08);
      [-0.68, 0.68].forEach((bx) => {
        add(dBuns, new T.SphereGeometry(0.40, 12, 10), 'hair', bx, 0.14, 0, false);
        add(dBuns, new T.TorusGeometry(0.36, 0.06, 8, 16), 'hatAccent', bx, -0.02, 0, false).rotation.x = Math.PI / 2;
      });
      crownTufts.push(dBuns);
      hairStyles.double_buns = hDBun;

      // 11. Kepang (Braids)
      const hBraid = grp(hairRoot, 0, 0, 0);
      [-1, 1].forEach((s) => {
        lock(hBraid, [s * 0.10, 0.82, 0.56], [s * 0.52, 0.78, 1.00], [s * 0.86, 0.28, 0.88], 0.20, 'hair');
        const bp = grp(hBraid, s * 0.88, 0.04, 0.28);
        for (let k = 0; k < 5; k++) {
          add(bp, new T.SphereGeometry(0.20 - k * 0.015, 10, 8), k === 4 ? 'hairTip' : 'hair', 0, -k * 0.26, 0, false);
        }
        add(bp, new T.TorusGeometry(0.14, 0.04, 6, 14), 'hatAccent', 0, -1.16, 0, false).rotation.x = Math.PI / 2;
        hairSpringPivots.push(bp);
      });
      hairStyles.kepang = hBraid;

      // 12. Undercut Fade
      const hUnder = grp(hairRoot, 0, 0, 0);
      const underTop = grp(hUnder, 0, 0.86, 0.08);
      box(underTop, 1.24, 0.42, 1.48, 0.18, 'hair', 0, 0.06, 0.06, false);
      lock(underTop, [-0.35, 0.14, 0.52], [0.10, 0.28, 0.96], [0.58, 0.02, 0.88], 0.24, 'hairTip');
      crownTufts.push(underTop);
      hairStyles.undercut = hUnder;

      // 13. Gondrong Sebahu
      const hLong = grp(hairRoot, 0, 0, 0);
      box(hLong, 1.98, 2.02, 0.88, 0.34, 'hair', 0, -0.34, -0.52, true);
      [-1, 1].forEach((s) => {
        box(hLong, 0.32, 1.76, 1.02, 0.15, 'hair', s * 0.88, -0.18, -0.18, true);
        lock(hLong, [s * 0.12, 0.84, 0.56], [s * 0.62, 0.68, 1.02], [s * 0.92, -0.38, 0.68], 0.22, 'hairTip');
      });
      hairStyles.gondrong = hLong;

      // 14. Belah Samping Formal
      const hSide = grp(hairRoot, 0, 0, 0);
      box(hSide, 1.78, 0.30, 0.56, 0.12, 'hair', 0.08, 0.76, 0.62, false);
      lock(hSide, [-0.66, 0.82, 0.64], [0.05, 0.88, 1.02], [0.84, 0.42, 0.82], 0.22, 'hairTip');
      hairStyles.belah_samping = hSide;

      // 15. Botak (empty, hides hairBaseCap!)
      hairStyles.botak = grp(hairRoot, 0, 0, 0);

      // ---- 3 Hijab Styles (bergo, pashmina, syari) ----
      // Split into Head Hood (on `head`, turns/nods naturally) + Sleek Thin Chest/Shoulder Drape (on `torsoFit`)
      // Bergo & Pashmina auto-tuck neatly inside open outer jackets (Flanel/Blazer/Kardigan/etc.) for a natural, slim silhouette!
      const hijabGroups = {};
      const hijabDrapeRoot = grp(torsoFit, 0, 1.04, 0);
      hijabDrapeRoot.name = 'Hijab_Drape';
      const hijabDrapeNormal = {};
      const hijabDrapeTucked = {};

      function buildHijab(key, frontH, backH, drapeWidth, hasWrap, allowTuck) {
        // 1) Head Hood (open-front frame so face, mouth & chin stay 100% clear)
        const g = grp(head, 0, 0, 0);
        // Back & rear-head shell (strictly behind face z <= +0.34)
        box(g, 1.98, 1.80, 1.30, 0.38, 'hijab', 0, 0.08, -0.31, true, true);
        // Top forehead crown arch (strictly above brows y >= +0.54)
        box(g, 1.96, 0.46, 1.74, 0.20, 'hijab', 0, 0.77, -0.01, true, true);
        // Subtle inner ciput rim along hairline
        box(g, 1.60, 0.12, 0.24, 0.05, 'white', 0, 0.54, 0.67, false);
        // Left & right cheek-framing side panels (|x| >= 0.76 — clears eyes, lashes & blush!)
        [-1, 1].forEach((s) => {
          box(g, 0.28, 1.72, 1.54, 0.13, 'hijab', s * 0.90, 0.04, 0.05, true, true);
        });
        // Slim under-chin wrap (snug under jawline, never bulges over mouth!)
        box(g, 1.76, 0.22, 1.24, 0.10, 'hijab', 0, -0.82, 0.04, true);
        hijabGroups[key] = g;

        // 2A) Normal Sleek Thin-Shell Drape (over plain shirt / uniform / apron)
        const dn = grp(hijabDrapeRoot, 0, 0, 0);
        // Slim neck sleeve matching real neck width (strictly behind chin!)
        add(dn, new T.CylinderGeometry(0.46, 0.52, 0.34, cylSeg), 'hijab', 0, 0.02, 0.0, false);
        // Smooth shoulder cap hugging top of torso
        box(dn, drapeWidth, 0.22, 1.32, 0.09, 'hijab', 0, -0.07, 0.01, true, true);
        // Thin front fabric drape (just proud of shirt front, zero bulky brick!)
        box(dn, drapeWidth - 0.10, frontH, 0.13, 0.06, 'hijab', 0, -frontH * 0.5 - 0.02, 0.625, true, true);
        // Thin back fabric drape
        box(dn, drapeWidth - 0.10, backH, 0.12, 0.055, 'hijab', 0, -backH * 0.5 - 0.02, -0.615, true, true);
        // Slim side-shoulder skirts connecting front & back seamlessly
        const sideH = Math.min(frontH, backH) * 0.72;
        [-1, 1].forEach((s) => {
          box(dn, 0.14, sideH, 1.26, 0.06, 'hijab', s * (drapeWidth * 0.5 - 0.09), -sideH * 0.5 - 0.05, 0.01, false);
        });
        if (hasWrap) {
          // Flat folded pashmina sash draping neatly down front-right
          box(dn, 0.34, 1.04, 0.09, 0.04, 'hijab', 0.50, -0.52, 0.70, false).rotation.z = -0.09;
        }
        hijabDrapeNormal[key] = dn;

        // 2B) Tucked-In Drape (for Bergo & Pashmina when wearing open outer jackets like Flanel/Blazer/Kardigan!)
        if (allowTuck) {
          const dt = grp(hijabDrapeRoot, 0, 0, 0);
          // Slim neck wrap matching neck collar (zero chin bulge)
          add(dt, new T.CylinderGeometry(0.46, 0.52, 0.34, cylSeg), 'hijab', 0, 0.02, 0.0, false);
          box(dt, 1.12, 0.18, 1.20, 0.07, 'hijab', 0, -0.04, 0.0, false);
          // Neat tucked chest bib sitting cleanly inside the jacket's center opening (x in [-0.46, +0.46], z behind jacket front!)
          const tuckH = frontH * 0.84;
          box(dt, 0.94, tuckH, 0.08, 0.035, 'hijab', 0, -tuckH * 0.5 - 0.02, 0.642, false);
          if (hasWrap) {
            box(dt, 0.24, tuckH * 1.08, 0.06, 0.025, 'hijab', 0.22, -tuckH * 0.54 - 0.02, 0.662, false).rotation.z = -0.08;
          }
          hijabDrapeTucked[key] = dt;
        }
      }
      buildHijab('bergo', 0.72, 0.64, 2.18, false, true);
      buildHijab('pashmina', 0.84, 0.74, 2.22, true, true);
      buildHijab('syari', 1.54, 1.46, 2.30, false, false);

      // ---- 13 Headwear Options ----
      const hats = {};

      // Cap Depan & Balik
      function buildCap(flip) {
        const g = grp(head, 0, 0.76, -0.02);
        if (flip) g.rotation.y = Math.PI;
        add(g, new T.SphereGeometry(1.10, cylSeg, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), 'hat', 0, -0.10, 0, true, true);
        add(g, new T.SphereGeometry(0.11, 10, 8), 'hatAccent', 0, 0.99, 0, false);
        box(g, 1.54, 0.10, 1.08, 0.045, 'hat', 0, 0.02, 0.88, false).rotation.x = 0.09;
        box(g, 0.44, 0.28, 0.12, 0.04, 'hatAccent', 0, 0.36, 1.01, false);
        return g;
      }
      hats.cap_depan = buildCap(false);
      hats.cap_balik = buildCap(true);

      // Beanie
      const gBeanie = grp(head, 0, 0.74, -0.03);
      add(gBeanie, new T.SphereGeometry(1.08, cylSeg, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), 'hat', 0, -0.04, 0, true, true);
      add(gBeanie, new T.TorusGeometry(1.02, 0.18, 10, cylSeg), 'hatAccent', 0, 0.05, 0, false).rotation.x = Math.PI / 2;
      add(gBeanie, new T.SphereGeometry(0.24, 12, 10), 'hatAccent', 0, 1.09, -0.04, false);
      hats.beanie = gBeanie;

      // Mahkota
      const gCrown = grp(head, 0, 1.12, 0.02);
      gCrown.rotation.z = -0.12;
      add(gCrown, new T.CylinderGeometry(0.54, 0.48, 0.24, 16), 'hat', 0, 0, 0, false);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        add(gCrown, new T.ConeGeometry(0.16, 0.34, 4), 'hat', Math.sin(ang) * 0.46, 0.24, Math.cos(ang) * 0.46, false).rotation.y = ang;
        if (i % 2 === 0) add(gCrown, new T.SphereGeometry(0.085, 8, 8), 'hatAccent', Math.sin(ang) * 0.52, 0.02, Math.cos(ang) * 0.52, false);
      }
      hats.mahkota = gCrown;

      // Hood Up (Tudung Hoodie Terpasang — open-front frame so face stays 100% clear!)
      const gHoodUp = grp(head, 0, 0, 0);
      box(gHoodUp, 2.06, 1.88, 1.34, 0.38, 'shirt', 0, 0.08, -0.34, true, true);
      box(gHoodUp, 2.04, 0.48, 1.82, 0.20, 'shirt', 0, 0.80, 0.02, true, true);
      [-1, 1].forEach((s) => {
        box(gHoodUp, 0.30, 1.80, 1.66, 0.14, 'shirt', s * 0.94, 0.04, 0.04, true, true);
      });
      box(gHoodUp, 1.96, 0.28, 1.40, 0.12, 'trim', 0, -0.86, 0.02, false);
      hats.hood_up = gHoodUp;

      // Helm Proyek (Hard Hat)
      const gHard = grp(head, 0, 0.72, 0);
      add(gHard, new T.SphereGeometry(1.12, cylSeg, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), 'hat', 0, -0.08, 0, true, true);
      box(gHard, 0.36, 0.22, 1.86, 0.08, 'hat', 0, 0.96, 0, false);
      add(gHard, new T.CylinderGeometry(1.24, 1.28, 0.09, cylSeg), 'hat', 0, 0.0, 0.14, false);
      box(gHard, 1.54, 0.09, 0.86, 0.04, 'hatAccent', 0, 0.02, 0.88, false);
      hats.helm_proyek = gHard;

      // Helm Motor / Balap
      const gMoto = grp(head, 0, 0.06, -0.02);
      add(gMoto, new T.SphereGeometry(1.24, cylSeg, 16), 'hat', 0, 0.04, 0, true, true);
      box(gMoto, 1.68, 0.62, 0.64, 0.22, specMats.darkLens, 0, 0.08, 0.88, false);
      box(gMoto, 0.28, 0.18, 1.98, 0.06, 'hatAccent', 0, 1.22, -0.06, false);
      hats.helm_motor = gMoto;

      // Peci / Songkok Indonesia
      const gPeci = grp(head, 0, 0.94, -0.02);
      box(gPeci, 1.66, 0.64, 1.64, 0.14, 'hat', 0, 0.04, 0, true, true);
      box(gPeci, 1.69, 0.09, 1.67, 0.04, 'hatAccent', 0, -0.22, 0, false);
      hats.peci = gPeci;

      // Topi Wisuda (Graduation Cap)
      const gGrad = grp(head, 0, 0.88, -0.02);
      add(gGrad, new T.CylinderGeometry(0.92, 0.98, 0.36, 16), 'hat', 0, -0.04, 0, true);
      const board = box(gGrad, 2.10, 0.09, 2.10, 0.03, 'hat', 0, 0.22, 0, false, true);
      board.rotation.y = Math.PI / 4;
      add(gGrad, new T.CylinderGeometry(0.04, 0.04, 0.96, 8), 'hatAccent', 0.98, -0.22, 0.42, false);
      add(gGrad, new T.ConeGeometry(0.12, 0.26, 8), 'hatAccent', 0.98, -0.74, 0.42, false);
      hats.wisuda = gGrad;

      // Topi Koki (Chef Toque + Accent Band)
      const gChef = grp(head, 0, 0.82, -0.02);
      add(gChef, new T.CylinderGeometry(0.92, 0.96, 0.56, 16), 'white', 0, 0.16, 0, true);
      add(gChef, new T.CylinderGeometry(0.95, 0.97, 0.12, 16), 'hatAccent', 0, -0.05, 0, false);
      add(gChef, new T.SphereGeometry(0.76, 14, 10), 'white', 0, 0.72, 0, false, true);
      [-0.52, 0.52].forEach((cx) => add(gChef, new T.SphereGeometry(0.56, 12, 10), 'white', cx, 0.64, 0, false));
      hats.koki = gChef;

      // Topi Polisi / Pilot
      const gPol = grp(head, 0, 0.80, 0);
      add(gPol, new T.CylinderGeometry(1.12, 0.96, 0.48, 18), 'hat', 0, 0.22, -0.04, true, true);
      box(gPol, 1.46, 0.10, 0.86, 0.04, 'dark', 0, -0.04, 0.84, false).rotation.x = 0.16;
      add(gPol, new T.OctahedronGeometry(0.18, 0), 'gold', 0, 0.24, 1.04, false);
      hats.polisi = gPol;

      // Topi Jerami (Straw Hat)
      const gStraw = grp(head, 0, 0.78, 0);
      add(gStraw, new T.CylinderGeometry(1.88, 1.94, 0.10, cylSeg), 'hat', 0, 0.02, 0, true, true);
      add(gStraw, new T.SphereGeometry(0.98, cylSeg, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), 'hat', 0, 0.02, 0, true);
      add(gStraw, new T.CylinderGeometry(1.00, 1.01, 0.18, cylSeg), 'hatAccent', 0, 0.14, 0, false);
      hats.jerami = gStraw;

      // Helm Astronot (Glass Dome + Collar Ring)
      const gAstro = grp(head, 0, 0.02, 0);
      add(gAstro, new T.SphereGeometry(1.36, cylSeg, 16), specMats.astroGlass, 0, 0.08, 0, false);
      add(gAstro, new T.TorusGeometry(0.96, 0.14, 10, cylSeg), 'hat', 0, -0.84, 0, false).rotation.x = Math.PI / 2;
      add(gAstro, new T.TorusGeometry(0.98, 0.05, 8, cylSeg), 'hatAccent', 0, -0.78, 0, false).rotation.x = Math.PI / 2;
      hats.astronot = gAstro;

      // Baret (Stylish Tilted Artist Beret!)
      const gBaret = grp(head, 0.08, 0.88, -0.02);
      gBaret.rotation.z = -0.18;
      const bDisc = add(gBaret, new T.SphereGeometry(1.18, cylSeg, 14), 'hat', 0, 0.10, 0, true, true);
      bDisc.scale.set(1.06, 0.36, 1.06);
      add(gBaret, new T.TorusGeometry(0.94, 0.10, 8, cylSeg), 'hatAccent', 0, -0.04, 0, false).rotation.x = Math.PI / 2;
      add(gBaret, new T.CylinderGeometry(0.05, 0.04, 0.24, 8), 'hat', 0, 0.50, 0, false).rotation.z = 0.25;
      hats.baret = gBaret;

      // ---- Headphone (Klasik + Cat-Ear Gaming!) ----
      const hpGroup = grp(head, 0, 0, 0);
      const hpArc = (k) =>
        new T.CatmullRomCurve3(
          [[-1.04, 0], [-1.09, 0.68], [-0.66, 1.11], [0, 1.22], [0.66, 1.11], [1.09, 0.68], [1.04, 0]].map(([x, y]) => V(x * k, y * k, 0))
        );
      add(hpGroup, new T.TubeGeometry(hpArc(1), 40, 0.10, 10), 'hpBody', 0, 0, 0, false);
      add(hpGroup, new T.TubeGeometry(hpArc(1.075), 40, 0.04, 8), 'hpAccent', 0, 0, 0, false);
      [-1, 1].forEach((s) => {
        box(hpGroup, 0.20, 0.80, 0.70, 0.095, 'hpBody', s * 0.95, -0.08, 0, false);
        box(hpGroup, 0.26, 0.68, 0.58, 0.12, 'hpBody', s * 1.07, -0.08, 0, false);
        box(hpGroup, 0.10, 0.52, 0.44, 0.048, 'hpAccent', s * 1.20, -0.08, 0, false);
        box(hpGroup, 0.06, 0.26, 0.20, 0.028, 'hpBody', s * 1.255, -0.08, 0, false);
      });
      const hpCatEars = grp(hpGroup, 0, 1.14, 0);
      [-1, 1].forEach((s) => {
        const ce = add(hpCatEars, new T.ConeGeometry(0.28, 0.52, 4), 'hpBody', s * 0.62, 0.22, 0, false);
        ce.rotation.z = -s * 0.34;
        const ci = add(hpCatEars, new T.ConeGeometry(0.15, 0.30, 4), 'hpAccent', s * 0.62, 0.20, 0.08, false);
        ci.rotation.z = -s * 0.34;
      });

      // ---- Glasses (5 models incl. Monocle!) ----
      const glassesGroups = {};
      // Bulat
      const gRound = grp(head, 0, 0.01, 0.84);
      [-0.36, 0.36].forEach((gx) => {
        add(gRound, new T.TorusGeometry(0.28, 0.04, 8, 22), 'glassesFrame', gx, 0, 0, false);
        add(gRound, new T.CylinderGeometry(0.26, 0.26, 0.02, 18), specMats.glassesLens, gx, 0, -0.01, false).rotation.x = Math.PI / 2;
      });
      box(gRound, 0.18, 0.05, 0.05, 0.015, 'glassesFrame', 0, 0.03, 0, false);
      [-0.86, 0.86].forEach((tx) => box(gRound, 0.05, 0.05, 0.96, 0.015, 'glassesFrame', tx, 0.04, -0.46, false));
      glassesGroups.bulat = gRound;

      // Kotak
      const gSquare = grp(head, 0, 0.01, 0.84);
      [-0.38, 0.38].forEach((gx) => {
        box(gSquare, 0.58, 0.07, 0.07, 0.02, 'glassesFrame', gx, 0.24, 0, false);
        box(gSquare, 0.58, 0.07, 0.07, 0.02, 'glassesFrame', gx, -0.24, 0, false);
        box(gSquare, 0.07, 0.52, 0.07, 0.02, 'glassesFrame', gx - 0.26, 0, 0, false);
        box(gSquare, 0.07, 0.52, 0.07, 0.02, 'glassesFrame', gx + 0.26, 0, 0, false);
        box(gSquare, 0.48, 0.44, 0.02, 0.005, specMats.glassesLens, gx, 0, -0.01, false);
      });
      box(gSquare, 0.24, 0.07, 0.07, 0.02, 'glassesFrame', 0, 0.08, 0, false);
      [-0.86, 0.86].forEach((tx) => box(gSquare, 0.06, 0.07, 0.98, 0.02, 'glassesFrame', tx, 0.08, -0.47, false));
      glassesGroups.kotak = gSquare;

      // Hitam
      const gShades = grp(head, 0, 0.02, 0.85);
      [-0.38, 0.38].forEach((gx) => {
        box(gShades, 0.62, 0.46, 0.09, 0.04, 'glassesFrame', gx, 0, 0, false);
        box(gShades, 0.52, 0.36, 0.10, 0.03, specMats.darkLens, gx, -0.01, 0.01, false);
      });
      box(gShades, 0.32, 0.10, 0.09, 0.03, 'glassesFrame', 0, 0.11, 0, false);
      [-0.86, 0.86].forEach((tx) => box(gShades, 0.07, 0.09, 1.0, 0.02, 'glassesFrame', tx, 0.08, -0.47, false));
      glassesGroups.hitam = gShades;

      // Cyber Visor
      const gVisor = grp(head, 0, 0.02, 0.86);
      box(gVisor, 1.64, 0.46, 0.18, 0.08, specMats.visor, 0, 0, 0.02, false);
      box(gVisor, 1.78, 0.10, 0.24, 0.04, 'glassesFrame', 0, 0.23, -0.02, false);
      [-0.88, 0.88].forEach((tx) => box(gVisor, 0.10, 0.24, 0.96, 0.04, 'glassesFrame', tx, 0.02, -0.42, false));
      glassesGroups.visor = gVisor;

      // Monocle
      const gMono = grp(head, 0.36, 0.01, 0.85);
      add(gMono, new T.TorusGeometry(0.28, 0.042, 8, 22), 'glassesFrame', 0, 0, 0, false);
      add(gMono, new T.CylinderGeometry(0.26, 0.26, 0.02, 18), specMats.glassesLens, 0, 0, -0.01, false).rotation.x = Math.PI / 2;
      add(gMono, new T.CylinderGeometry(0.015, 0.015, 0.72, 6), 'glassesFrame', 0.24, -0.42, -0.04, false).rotation.z = 0.2;
      glassesGroups.monocle = gMono;

      // Street Mask
      const maskGroup = grp(head, 0, -0.34, 0.74);
      box(maskGroup, 1.24, 0.56, 0.30, 0.12, 'mask', 0, 0, 0, false);
      box(maskGroup, 0.14, 0.50, 0.32, 0.05, 'trim', 0, 0, 0.02, false);
      [-0.82, 0.82].forEach((mx) => {
        box(maskGroup, 0.05, 0.05, 0.72, 0.015, 'white', mx, 0.08, -0.36, false);
        box(maskGroup, 0.05, 0.05, 0.72, 0.015, 'white', mx, -0.08, -0.36, false);
      });

      // ====================================================================
      // OVERHEAD STORYTELLING VFX (7 animated effects above head!)
      // ====================================================================
      const vfxRoot = grp(head, 0, 1.85, 0);
      vfxRoot.name = 'VFX_Root';
      const vfxGroups = {};

      // 1. Idea Lightbulb 💡
      const vIdea = grp(vfxRoot, 0, 0.15, 0);
      add(vIdea, new T.SphereGeometry(0.32, 14, 12), specMats.vfxYellow, 0, 0.26, 0, false);
      add(vIdea, new T.CylinderGeometry(0.16, 0.14, 0.22, 10), 'metal', 0, -0.06, 0, false);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const ray = box(vIdea, 0.07, 0.22, 0.07, 0.02, specMats.vfxYellow, Math.cos(a) * 0.56, 0.26 + Math.sin(a) * 0.56, 0, false);
        ray.rotation.z = a - Math.PI / 2;
      }
      const ideaLight = new T.PointLight(0xfde047, 1.4, 5);
      ideaLight.position.set(0, 0.3, 0.2);
      vIdea.add(ideaLight);
      vfxGroups.idea = vIdea;

      // 2. Question Mark ?
      const vQ = grp(vfxRoot, 0, 0.18, 0);
      add(vQ, new T.TorusGeometry(0.24, 0.085, 8, 18, Math.PI * 1.4), specMats.vfxCyan, 0, 0.44, 0, false).rotation.z = -0.35;
      box(vQ, 0.16, 0.28, 0.16, 0.05, specMats.vfxCyan, 0, 0.16, 0, false);
      add(vQ, new T.SphereGeometry(0.11, 10, 8), specMats.vfxCyan, 0, -0.10, 0, false);
      vfxGroups.question = vQ;

      // 3. Exclamation !
      const vEx = grp(vfxRoot, 0, 0.18, 0);
      box(vEx, 0.20, 0.68, 0.20, 0.07, specMats.vfxRed, 0, 0.34, 0, false);
      add(vEx, new T.SphereGeometry(0.12, 10, 8), specMats.vfxRed, 0, -0.14, 0, false);
      vfxGroups.exclaim = vEx;

      // 4. Loading Ring
      const vLoad = grp(vfxRoot, 0, 0.25, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(vLoad, new T.SphereGeometry(0.06 + (i / 8) * 0.055, 8, 6), specMats.vfxCyan, Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0, false);
      }
      vfxGroups.loading = vLoad;

      // 5. Orbiting Stars
      const vStars = grp(vfxRoot, 0, 0.12, 0);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        add(vStars, new T.OctahedronGeometry(0.16, 0), specMats.vfxYellow, Math.cos(a) * 0.96, Math.sin(i * 1.4) * 0.14, Math.sin(a) * 0.96, false);
      }
      vfxGroups.stars = vStars;

      // 6. Rising Fire Cubes
      const vFire = grp(vfxRoot, 0, 0.02, 0);
      const fireCubes = [];
      for (let i = 0; i < 7; i++) {
        const fc = add(vFire, new T.BoxGeometry(0.22, 0.22, 0.22), i % 2 === 0 ? specMats.flameGlow : specMats.vfxRed, 0, 0, 0, false);
        fireCubes.push(fc);
      }
      vfxGroups.fire = vFire;

      // 7. Floating Hearts VFX ❤
      const vHati = grp(vfxRoot, 0, 0.12, 0);
      const hearts = [];
      [[-0.36, 0.12, 0.08, 0.92], [0.34, 0.36, -0.06, 0.78], [0.02, 0.58, 0.12, 0.65]].forEach(([hx, hy, hz, sc]) => {
        const hg = grp(vHati, hx, hy, hz);
        hg.scale.setScalar(sc);
        add(hg, new T.SphereGeometry(0.16, 10, 8), specMats.vfxRed, -0.11, 0.10, 0, false);
        add(hg, new T.SphereGeometry(0.16, 10, 8), specMats.vfxRed, 0.11, 0.10, 0, false);
        add(hg, new T.ConeGeometry(0.25, 0.34, 4), specMats.vfxRed, 0, -0.10, 0, false).rotation.x = Math.PI;
        hearts.push(hg);
      });
      vfxGroups.hati = vHati;

      // ---- Mount Persistent 9 Attachment Sockets onto Joint Hierarchy ----
      function mountSocket(key, parent, x, y, z) {
        const sg = sockets[key];
        if (!sg) return;
        sg.position.set(x, y, z);
        sg.rotation.set(0, 0, 0);
        sg.scale.set(1, 1, 1);
        parent.add(sg);
      }
      mountSocket('rightHand', handFits[1], 0, -1.00, 0.28);
      mountSocket('leftHand', handFits[0], 0, -1.00, 0.28);
      mountSocket('headTop', head, 0, 0.88, 0);
      mountSocket('face', head, 0, 0.02, 0.86);
      mountSocket('neck', torsoFit, 0, 0.96, 0.65);
      mountSocket('chest', torso, 0, 0.08, 0.58);
      mountSocket('back', backFit, 0, 0.10, -0.78);
      mountSocket('waist', torsoFit, 0, -0.94, 0);
      mountSocket('overhead', vfxRoot, 0, 0.22, 0);
      refreshSocketGizmos();

      // Update live joint handles exposed on actor.joints
      Object.assign(joints, {
        rig,
        bounce: bodyBounce,
        pelvis: pelvisBlock,
        torso: torsoPivot,
        torsoGroup: torso,
        torsoMesh,
        headPivot,
        head,
        leftArm: arms[0],
        rightArm: arms[1],
        leftElbow: elbows[0],
        rightElbow: elbows[1],
        leftHand: handFits[0],
        rightHand: handFits[1],
        leftLeg: legs[0],
        rightLeg: legs[1],
        leftKnee: knees[0],
        rightKnee: knees[1],
        leftFoot: footAnchors[0],
        rightFoot: footAnchors[1]
      });

      buildState = {
        rig, bodyBounce, pelvisBlock, legs, knees, footAnchors, legVisuals, skirtGroup, sarungGroup,
        torsoPivot, torso, torsoMesh, overallBib, beltGroup, hoodieGroup, varsityGroup, outerGroups,
        frontDecal, backDecal, neckGroups,
        arms, elbows, handFits, longSleeveGroups, shortSleeveCuffs, handVisuals, wristVisuals, propMaps, flashlightSpot,
        backGroups, capeSpringPivot, tailSpringPivot,
        headPivot, head, headShapes, faceDecal, earGroups, earSpringPivots,
        hairRoot, hairBaseCap, hairBackBox, hairSideburns, hairStyles, crownTufts, hairSpringPivots, spikyCrown,
        hijabGroups, hijabDrapeRoot, hijabDrapeNormal, hijabDrapeTucked, hats, hpGroup, hpCatEars, glassesGroups, maskGroup,
        vfxRoot, vfxGroups, fireCubes, hearts,
        parts, matBindings, outlineEntries, disposables
      };
    }

    function disposeBuild(st) {
      st.outlineEntries.forEach((e) => {
        if (e.outlineMesh) {
          e.outlineMesh.geometry.dispose();
          e.mesh.remove(e.outlineMesh);
        }
      });
      st.disposables.forEach((d) => {
        if (d && typeof d.dispose === 'function') d.dispose();
      });
    }

    // ---- Inverted-Hull Normal-Inflated Toon Outline Manager ----
    let lastOutlineWidth = -1;
    function syncToonOutlines(enabled, width) {
      const st = buildState;
      if (!enabled) {
        st.outlineEntries.forEach((e) => {
          if (e.outlineMesh) e.outlineMesh.visible = false;
        });
        return;
      }
      const needRebuild = Math.abs(width - lastOutlineWidth) > 0.0005;
      lastOutlineWidth = width;
      st.outlineEntries.forEach((e) => {
        if (!e.outlineMesh) {
          const g = e.mesh.geometry.clone();
          const m = new T.Mesh(g, specMats.outline);
          m.userData.isOutline = true;
          e.mesh.add(m);
          e.outlineMesh = m;
          inflateGeometry(g, e.mesh.geometry, width);
        } else if (needRebuild) {
          inflateGeometry(e.outlineMesh.geometry, e.mesh.geometry, width);
        }
        e.outlineMesh.visible = true;
      });
    }

    function inflateGeometry(dst, src, amount) {
      const sp = src.attributes.position;
      const sn = src.attributes.normal;
      const dp = dst.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        dp.setXYZ(
          i,
          sp.getX(i) + sn.getX(i) * amount,
          sp.getY(i) + sn.getY(i) * amount,
          sp.getZ(i) + sn.getZ(i) * amount
        );
      }
      dp.needsUpdate = true;
    }

    // ---- Neutral T-Pose Ambient Occlusion Baker (Zero Ghost Armpit Shadows!) ----
    function isEffectivelyVisible(obj) {
      let cur = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    }

    function bakeNeutralAO() {
      const st = buildState;
      // Save current transforms, snap cleanly to neutral A-pose
      const saved = {
        by: st.bodyBounce.position.y,
        tr: st.torsoPivot.rotation.clone(),
        hr: st.head.rotation.clone(),
        a0: st.arms[0].rotation.clone(),
        a1: st.arms[1].rotation.clone(),
        e0: st.elbows[0].rotation.x,
        e1: st.elbows[1].rotation.x,
        l0: st.legs[0].rotation.clone(),
        l1: st.legs[1].rotation.clone(),
        k0: st.knees[0].rotation.x,
        k1: st.knees[1].rotation.x
      };

      st.bodyBounce.position.y = 0;
      st.torsoPivot.rotation.set(0, 0, 0);
      st.head.rotation.set(0, 0, 0);
      st.arms[0].rotation.set(0, 0, -0.32);
      st.arms[1].rotation.set(0, 0, 0.32);
      st.elbows[0].rotation.x = 0;
      st.elbows[1].rotation.x = 0;
      st.legs[0].rotation.set(0, 0, -0.05);
      st.legs[1].rotation.set(0, 0, 0.05);
      st.knees[0].rotation.x = 0;
      st.knees[1].rotation.x = 0;
      root.updateMatrixWorld(true);

      const visParts = st.parts.filter(isEffectivelyVisible);
      const occ = visParts
        .filter((o) => o.userData.occ)
        .map((o) => {
          o.geometry.computeBoundingBox();
          return { o, b: o.geometry.boundingBox, inv: o.matrixWorld.clone().invert() };
        });

      const p = V(), n = V(), q = V(), nm = new T.Matrix3();
      for (let oi = 0; oi < visParts.length; oi++) {
        const o = visParts[oi];
        const g = o.geometry;
        const P = g.attributes.position;
        const N = g.attributes.normal;
        const col = g.attributes.color;
        if (!P || !N || !col) continue;
        nm.getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < P.count; i++) {
          p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
          n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
          let s = 0;
          for (let ki = 0; ki < occ.length; ki++) {
            const k = occ[ki];
            if (k.o === o) continue;
            q.copy(p).applyMatrix4(k.inv).clamp(k.b.min, k.b.max).applyMatrix4(k.o.matrixWorld).sub(p);
            const d = q.length();
            if (d < 0.32) {
              s += (1 - d / 0.32) * (d < 0.001 ? 0.25 : Math.max(0, n.dot(q.divideScalar(d)))) * 0.38;
            }
          }
          const v = 1 - Math.min(s, 0.40);
          col.setXYZ(i, v, v, v);
        }
        col.needsUpdate = true;
      }

      // Restore transforms
      st.bodyBounce.position.y = saved.by;
      st.torsoPivot.rotation.copy(saved.tr);
      st.head.rotation.copy(saved.hr);
      st.arms[0].rotation.copy(saved.a0);
      st.arms[1].rotation.copy(saved.a1);
      st.elbows[0].rotation.x = saved.e0;
      st.elbows[1].rotation.x = saved.e1;
      st.legs[0].rotation.copy(saved.l0);
      st.legs[1].rotation.copy(saved.l1);
      st.knees[0].rotation.x = saved.k0;
      st.knees[1].rotation.x = saved.k1;
    }

    // ---- Material Shader & Finish Controller (6 Shaders!) ----
    function applyShaderFinish() {
      const finish = cfg.finish || 'matte';
      const isToon = finish === 'toon';
      const isClay = finish === 'clay';
      const isVoxel = finish === 'voxel';
      const glowKeys = new Set(['hpAccent', 'shoeStripe', 'propMain', 'backAccent', 'hatAccent']);

      // Sync toon material colors & filter mode
      const filterMode = isVoxel ? T.NearestFilter : T.LinearFilter;
      [torsoTex, frontTex, backTex, faceTex].forEach((tx) => {
        tx.magFilter = filterMode;
        tx.minFilter = isVoxel ? T.NearestFilter : T.LinearMipmapLinearFilter;
        tx.needsUpdate = true;
      });

      Object.keys(mats).forEach((key) => {
        const m = mats[key];
        const tm = toonMats[key];
        const meta = baseMeta.get(key);
        tm.color.copy(m.color);

        if (m.emissive) {
          m.emissive.setHex(0x000000);
          m.emissiveIntensity = 0;
        }
        if (finish === 'vinyl') {
          m.roughness = Math.max(0.16, meta.rough * 0.34);
          m.roughnessMap = meta.bumpTex;
          m.bumpMap = meta.bumpTex;
          m.bumpScale = meta.bump * 0.15;
          m.envMapIntensity = 1.25;
        } else if (finish === 'neon') {
          m.roughness = Math.max(0.24, meta.rough * 0.65);
          m.roughnessMap = meta.bumpTex;
          m.bumpMap = meta.bumpTex;
          m.bumpScale = meta.bump * 0.6;
          m.envMapIntensity = 1.05;
          if (glowKeys.has(key) && m.emissive) {
            m.emissive.copy(m.color);
            m.emissiveIntensity = 0.62;
          }
        } else if (isClay) {
          m.roughness = 0.88;
          m.roughnessMap = tex.clay;
          m.bumpMap = tex.clay;
          m.bumpScale = 0.018;
          m.envMapIntensity = 0.45;
        } else if (isVoxel) {
          m.roughness = 0.78;
          m.roughnessMap = tex.voxel;
          m.bumpMap = tex.voxel;
          m.bumpScale = 0.012;
          m.envMapIntensity = 0.55;
        } else {
          m.roughness = meta.rough;
          m.roughnessMap = meta.bumpTex;
          m.bumpMap = meta.bumpTex;
          m.bumpScale = meta.bump;
          m.envMapIntensity = 0.72;
        }
        m.needsUpdate = true;
      });

      buildState.matBindings.forEach(({ mesh, matKey }) => {
        mesh.material = isToon ? toonMats[matKey] : mats[matKey];
      });

      syncToonOutlines(isToon, cfg.outlineWidth || 0.035);
    }

    // ---- Facial Live State (Blink, Viseme, Look-At Pupils) ----
    const faceState = { blink: false, viseme: 'auto', lookX: 0, lookY: 0 };
    let faceDirty = true;
    let lookTargetWorld = null;
    let liveTime = 0;

    function refreshFace() {
      BS.paintFaceCanvas(T, faceTex.image, cfg, faceState);
      faceTex.needsUpdate = true;
      faceDirty = false;
    }

    // ---- Full Config Applier ----
    function applyConfig(nextCfg, opts = {}) {
      cfg = BS.sanitizeConfig(nextCfg);
      root.name = cfg.name || 'BlockyActor';

      if (!buildState || cfg.lod !== currentLod) {
        currentLod = cfg.lod;
        buildGeometryRig(currentLod);
        opts.rebake = true;
      }

      const st = buildState;

      // 1. Body Morphs (Chibi Tinggi ~4.0 Kepala — Feet stay strictly grounded at y = 0!)
      const hS = cfg.heightScale || 1;
      const wS = cfg.widthScale || 1;
      const hdS = cfg.headScale || 1;
      const lL = cfg.limbLength || 1;
      const hipY = 2.56 * lL;
      const baseHeadScale = 0.955;

      st.rig.scale.set(wS, hS, wS);
      st.pelvisBlock.position.y = hipY + 0.04;
      st.pelvisBlock.visible = cfg.bottomStyle !== 'rok' && cfg.bottomStyle !== 'sarung';
      st.legs.forEach((leg) => {
        leg.position.y = hipY;
        leg.scale.set(1, lL, 1);
      });
      st.skirtGroup.position.y = hipY - 0.08;
      st.sarungGroup.position.y = hipY - 0.04;
      st.torsoPivot.position.y = hipY + 0.08;
      st.arms.forEach((arm) => arm.scale.set(1, lL, 1));
      st.headPivot.scale.set((hdS * baseHeadScale) / wS, (hdS * baseHeadScale) / hS, (hdS * baseHeadScale) / wS);

      // 2. Colors
      mats.skin.color.set(cfg.skin);
      mats.hair.color.set(cfg.hair);
      mats.hairTip.color.set(cfg.hairTwoTone ? cfg.hairHighlight : cfg.hair);
      mats.hijab.color.set(cfg.hijabColor);
      mats.shirt.color.set(cfg.shirt);
      mats.trim.color.set(cfg.shirt).multiplyScalar(0.72);
      const sleeveCol = cfg.outerLayer !== 'none' && cfg.outerLayer !== 'rompi' && cfg.outerLayer !== 'apron'
        ? cfg.outerColor
        : cfg.topStyle === 'varsity' ? (cfg.patternColor || '#f2f0ea')
        : cfg.shirt;
      mats.sleeve.color.set(sleeveCol);
      mats.outer.color.set(cfg.outerColor);
      mats.pants.color.set(cfg.pants);
      mats.socks.color.set(cfg.socksColor);
      mats.shoe.color.set(cfg.shoe);
      mats.sole.color.set(cfg.sole);
      mats.laces.color.set(cfg.laces);
      mats.shoeStripe.color.set(cfg.shoeStripe);
      mats.hpBody.color.set(cfg.hpBody);
      mats.hpAccent.color.set(cfg.hpAccent);
      mats.hat.color.set(cfg.hatColor);
      mats.hatAccent.color.set(cfg.hatAccent);
      mats.glassesFrame.color.set(cfg.glassesColor);
      specMats.visor.color.set(cfg.glassesColor);
      specMats.visor.emissive.set(cfg.glassesColor);
      mats.mask.color.set(cfg.maskColor);
      mats.neck.color.set(cfg.neckColor);
      mats.wrist.color.set(cfg.wristColor);
      mats.backMain.color.set(cfg.backColor);
      mats.backAccent.color.set(cfg.backAccent);
      mats.propMain.color.set(cfg.propColor);

      // 3. Head shape & Ears & Hands
      Object.entries(st.headShapes).forEach(([k, m]) => { m.visible = k === cfg.headShape; });
      const faceZShift = cfg.headShape === 'chibi' ? 0.04 : cfg.headShape === 'silinder' ? 0.05 : 0;
      st.faceDecal.position.z = faceZShift;

      const wearingHijab = cfg.hijab && cfg.hijab !== 'none';
      const coversHeadAll = wearingHijab || cfg.hat === 'helm_motor' || cfg.hat === 'hood_up';
      Object.entries(st.earGroups).forEach(([k, g]) => { g.visible = !coversHeadAll && k === cfg.earStyle; });

      Object.entries(st.handVisuals).forEach(([k, arr]) => {
        arr.forEach((g) => { g.visible = k === cfg.handShape; });
      });

      // 4. Hair, Hijab, Hats, Headphones (with smart anti-clipping clearance!)
      st.hairRoot.visible = !coversHeadAll;
      st.hairBaseCap.visible = cfg.hairStyle !== 'botak' && cfg.hairStyle !== 'afro';
      st.hairBackBox.visible = cfg.hairStyle !== 'bob' && cfg.hairStyle !== 'gondrong' && cfg.hairStyle !== 'undercut';
      st.hairSideburns.visible = cfg.hairStyle !== 'undercut' && cfg.hairStyle !== 'botak';

      Object.entries(st.hairStyles).forEach(([k, g]) => { g.visible = k === cfg.hairStyle; });
      const coversCrown = ['cap_depan', 'cap_balik', 'beanie', 'helm_proyek', 'peci', 'wisuda', 'koki', 'polisi', 'jerami', 'baret'].includes(cfg.hat);
      st.crownTufts.forEach((g) => { g.visible = !coversCrown; });
      const hasHp = cfg.hpStyle && cfg.hpStyle !== 'none' && cfg.hat !== 'helm_motor' && cfg.hat !== 'astronot';
      if (st.spikyCrown) {
        st.spikyCrown.scale.set(1, hasHp ? 0.64 : 1, 1);
        st.spikyCrown.position.y = hasHp ? 0.24 : 0;
      }

      Object.entries(st.hijabGroups).forEach(([k, g]) => { g.visible = k === cfg.hijab; });
      const hasOpenJacket = cfg.outerLayer && cfg.outerLayer !== 'none' && cfg.outerLayer !== 'apron';
      const useTuckedHijab = hasOpenJacket && (cfg.hijab === 'bergo' || cfg.hijab === 'pashmina');
      Object.entries(st.hijabDrapeNormal).forEach(([k, g]) => {
        g.visible = k === cfg.hijab && !useTuckedHijab;
      });
      Object.entries(st.hijabDrapeTucked).forEach(([k, g]) => {
        g.visible = k === cfg.hijab && useTuckedHijab;
      });
      // Syar'i over an outer jacket expands subtly so thin drape wraps over jacket cleanly; tucked & normal stay 1:1 sleek!
      const expandSyari = hasOpenJacket && cfg.hijab === 'syari';
      st.hijabDrapeRoot.scale.set(expandSyari ? 1.07 : 1, 1, expandSyari ? 1.14 : 1);
      Object.entries(st.hats).forEach(([k, g]) => { g.visible = k === cfg.hat; });

      st.hpGroup.visible = hasHp;
      st.hpCatEars.visible = cfg.hpStyle === 'cat_ear';
      // Anti-clipping: widen headphone slightly over hats or bob hair!
      const widenHp = coversCrown || wearingHijab || cfg.hairStyle === 'bob';
      st.hpGroup.scale.set(widenHp ? 1.07 : 1, coversCrown ? 1.09 : 1, 1);

      // 5. Glasses & Mask
      Object.entries(st.glassesGroups).forEach(([k, g]) => { g.visible = k === cfg.glasses && cfg.hat !== 'helm_motor'; });
      st.maskGroup.visible = Boolean(cfg.mask) && cfg.hat !== 'helm_motor';

      // 6. Tops, Outer Layers, Neck, Wrists, Belt
      const longSleeve = ['hoodie', 'varsity', 'lengan_panjang'].includes(cfg.topStyle)
        || ['blazer', 'jas_lab', 'flanel', 'jaket_kulit', 'kardigan'].includes(cfg.outerLayer)
        || ['astronot', 'armor', 'koko'].includes(cfg.costume);
      st.hoodieGroup.visible = cfg.topStyle === 'hoodie' && cfg.outerLayer === 'none';
      st.varsityGroup.visible = cfg.topStyle === 'varsity' && cfg.outerLayer === 'none';
      st.longSleeveGroups.forEach((g) => { g.visible = longSleeve; });
      st.shortSleeveCuffs.forEach((c) => { c.visible = !longSleeve; });

      Object.entries(st.outerGroups).forEach(([k, g]) => { g.visible = k === cfg.outerLayer; });
      Object.entries(st.neckGroups).forEach(([k, g]) => { g.visible = !wearingHijab && k === cfg.neckAcc; });
      Object.entries(st.wristVisuals).forEach(([k, arr]) => {
        arr.forEach((g) => { g.visible = k === cfg.wristAcc; });
      });
      st.beltGroup.visible = Boolean(cfg.belt);

      // 7. Bottoms & Footwear
      const bs = cfg.bottomStyle;
      const isShort = bs === 'pendek';
      const isRok = bs === 'rok';
      const isSarung = bs === 'sarung';
      const isKulot = bs === 'celana_kulot';
      const isLongPants = !isShort && !isRok && !isSarung && !isKulot;
      st.legVisuals.upperLong.forEach((g) => { g.visible = isLongPants; });
      st.legVisuals.lowerLong.forEach((g) => { g.visible = isLongPants; });
      st.legVisuals.cargoPockets.forEach((g) => { g.visible = bs === 'cargo'; });
      st.legVisuals.rippedPatches.forEach((g) => { g.visible = bs === 'jeans_sobek'; });
      st.legVisuals.upperKulot.forEach((g) => { g.visible = isKulot; });
      st.legVisuals.lowerKulot.forEach((g) => { g.visible = isKulot; });
      st.legVisuals.upperTrack.forEach((g) => { g.visible = bs === 'training'; });
      st.legVisuals.lowerTrack.forEach((g) => { g.visible = bs === 'training'; });
      st.legVisuals.upperShort.forEach((g) => { g.visible = isShort; });
      st.legVisuals.lowerShort.forEach((g) => { g.visible = isShort || isRok; });
      st.legVisuals.lowerSarung.forEach((g) => { g.visible = isSarung; });
      st.skirtGroup.visible = isRok;
      st.sarungGroup.visible = isSarung;
      st.overallBib.visible = bs === 'overall';

      Object.entries(st.legVisuals.shoes).forEach(([k, arr]) => {
        arr.forEach((g) => { g.visible = k === cfg.shoeStyle; });
      });

      // 8. Back Accessories, Dual-Hand Props & VFX
      Object.entries(st.backGroups).forEach(([k, g]) => { g.visible = k === cfg.backAcc; });
      // Auto-hide back print when blocked by backpack/cape/jetpack/shield
      const backBlocked = ['ransel', 'jubah', 'jetpack', 'perisai'].includes(cfg.backAcc);
      st.backDecal.visible = Boolean(cfg.showBackPrint) && !backBlocked;
      st.frontDecal.visible = cfg.outerLayer !== 'apron' && !['astronot', 'armor'].includes(cfg.costume) && cfg.hijab !== 'syari';

      Object.entries(st.propMaps[0]).forEach(([k, g]) => { g.visible = k === cfg.leftProp; });
      Object.entries(st.propMaps[1]).forEach(([k, g]) => { g.visible = k === cfg.rightProp; });
      if (st.flashlightSpot) st.flashlightSpot.visible = cfg.rightProp === 'senter';

      Object.entries(st.vfxGroups).forEach(([k, g]) => { g.visible = k === cfg.vfx; });
      st.vfxRoot.position.y = coversCrown || cfg.hat === 'mahkota' || cfg.hat === 'koki' ? 2.22 : 1.78;

      // 9. Paint Canvas Textures
      BS.paintTorsoCanvas(T, torsoTex.image, cfg);
      torsoTex.needsUpdate = true;

      BS.paintSignboard(signTex.image, cfg.signText, cfg.propColor);
      signTex.needsUpdate = true;

      if (cfg.customLogo && cfg.customLogo !== cachedLogoSrc) {
        cachedLogoSrc = cfg.customLogo;
        const img = new Image();
        img.onload = () => {
          cachedLogoImg = img;
          BS.paintDecals(frontTex.image, backTex.image, cfg, cachedLogoImg);
          frontTex.needsUpdate = backTex.needsUpdate = true;
        };
        img.src = cfg.customLogo;
      } else if (!cfg.customLogo) {
        cachedLogoSrc = '';
        cachedLogoImg = null;
      }
      BS.paintDecals(frontTex.image, backTex.image, cfg, cachedLogoImg);
      frontTex.needsUpdate = backTex.needsUpdate = true;

      faceDirty = true;
      refreshFace();

      // 10. Shader Finish & Pose/Time & Neutral AO
      applyShaderFinish();
      setTime(liveTime);
      if (opts.rebake) bakeNeutralAO();
    }

    // ---- Deterministic Frame Evaluator (Video Engine API!) ----
    let poseOverrideMode = 'none'; // 'none' | 'a_pose' | 't_pose'

    function applyNeutralPose(mode) {
      const st = buildState;
      if (!st) return;
      const armZ = mode === 't_pose' ? Math.PI / 2 : 0.35;
      st.bodyBounce.position.y = 0;
      st.torsoPivot.rotation.set(0, 0, 0);
      st.head.rotation.set(0, 0, 0);
      st.arms[0].rotation.set(0, 0, -armZ);
      st.arms[1].rotation.set(0, 0, armZ);
      st.elbows[0].rotation.set(0, 0, 0);
      st.elbows[1].rotation.set(0, 0, 0);
      st.legs[0].rotation.set(0, 0, 0);
      st.legs[1].rotation.set(0, 0, 0);
      st.knees[0].rotation.set(0, 0, 0);
      st.knees[1].rotation.set(0, 0, 0);
      st.hairSpringPivots.forEach((p) => { p.rotation.set(0, 0, 0); });
      st.earSpringPivots.forEach((p, idx) => { p.rotation.set(0, 0, idx === 0 ? 0.16 : -0.16); });
      if (st.capeSpringPivot) st.capeSpringPivot.rotation.set(0.18, 0, 0);
      if (st.tailSpringPivot) st.tailSpringPivot.rotation.set(0, 0, 0);
    }

    function setPoseOverride(mode) {
      poseOverrideMode = (mode === 'a_pose' || mode === 't_pose') ? mode : 'none';
      setTime(liveTime);
    }

    function setTime(t) {
      liveTime = t;
      const st = buildState;
      if (!st) return;

      if (poseOverrideMode !== 'none') {
        applyNeutralPose(poseOverrideMode);
        if (faceState.blink || faceState.lookX !== 0 || faceState.lookY !== 0 || faceDirty) {
          faceState.blink = false;
          faceState.lookX = 0;
          faceState.lookY = 0;
          refreshFace();
        }
        return;
      }

      const base = BS.POSES[cfg.pose] || BS.POSES.dinamis;
      const a = BS.evaluateAnimation(cfg.anim, t, cfg.rigMode);
      const isR15 = cfg.rigMode !== 'r6';
      const deg = Math.PI / 180;

      // Blend base pose or full-body clip override
      const useBase = !a.override;
      const rootY = (useBase ? base.rootY : 0) + a.rootY;
      st.bodyBounce.position.y = rootY;

      st.torsoPivot.rotation.set(
        (useBase ? base.torsoRot[0] : 0) + a.torsoX,
        (useBase ? base.torsoRot[1] : 0) + a.torsoY,
        (useBase ? base.torsoRot[2] : 0) + a.torsoZ
      );

      // Compute Look-At head & pupil steering
      let extraHeadYaw = 0, extraHeadPitch = 0, newLookX = 0, newLookY = 0;
      if (lookTargetWorld) {
        const localTarget = st.headPivot.worldToLocal(lookTargetWorld.clone());
        const yaw = Math.atan2(localTarget.x, Math.max(0.5, localTarget.z));
        const pitch = -Math.atan2(localTarget.y, Math.hypot(localTarget.x, Math.max(0.5, localTarget.z)));
        extraHeadYaw = T.MathUtils.clamp(yaw * 0.55, -0.52, 0.52);
        extraHeadPitch = T.MathUtils.clamp(pitch * 0.45, -0.35, 0.35);
        newLookX = T.MathUtils.clamp(yaw * 1.15, -1, 1);
        newLookY = T.MathUtils.clamp(pitch * 1.25, -1, 1);
      }

      st.head.rotation.set(
        (useBase ? base.headRot[0] : 0) + cfg.headPitch * deg + a.headX + extraHeadPitch,
        (useBase ? base.headRot[1] : 0) + cfg.headYaw * deg + a.headY + extraHeadYaw,
        (useBase ? base.headRot[2] : 0) + cfg.headTilt * deg + a.headZ
      );

      st.arms[0].rotation.set(
        (useBase ? base.leftArm[0] : 0) + a.lArmX,
        (useBase ? base.leftArm[1] : 0) + a.lArmY,
        (useBase ? base.leftArm[2] : 0) - cfg.leftArmOffset * deg + a.lArmZ
      );
      st.arms[1].rotation.set(
        (useBase ? base.rightArm[0] : 0) + a.rArmX,
        (useBase ? base.rightArm[1] : 0) + a.rArmY,
        (useBase ? base.rightArm[2] : 0) + cfg.rightArmOffset * deg + a.rArmZ
      );

      st.elbows[0].rotation.x = isR15 ? ((useBase ? base.leftElbow : 0) + a.lElbow) : 0;
      st.elbows[1].rotation.x = isR15 ? ((useBase ? base.rightElbow : 0) + a.rElbow) : 0;

      st.legs[0].rotation.set((useBase ? base.leftLeg[0] : 0) + a.lLegX, 0, (useBase ? base.leftLeg[2] : 0) + a.lLegZ);
      st.legs[1].rotation.set((useBase ? base.rightLeg[0] : 0) + a.rLegX, 0, (useBase ? base.rightLeg[2] : 0) + a.rLegZ);
      st.knees[0].rotation.x = isR15 ? ((useBase ? base.leftKnee : 0) + a.lKnee) : 0;
      st.knees[1].rotation.x = isR15 ? ((useBase ? base.rightKnee : 0) + a.rKnee) : 0;

      // Secondary Spring Motion (Hair, Bunny Ears, Cape, Tail)
      st.hairSpringPivots.forEach((p) => {
        p.rotation.x = a.springHairX;
        p.rotation.z = a.springHairZ;
      });
      st.earSpringPivots.forEach((p, idx) => {
        p.rotation.x = a.springHairX * 1.4;
        p.rotation.z = (idx === 0 ? 0.16 : -0.16) + a.springHairZ * 0.8;
      });
      if (st.capeSpringPivot) st.capeSpringPivot.rotation.x = 0.18 + a.springCapeX;
      if (st.tailSpringPivot) st.tailSpringPivot.rotation.y = a.springTailY;

      // Overhead VFX Animation
      if (cfg.vfx !== 'none') {
        const bob = Math.sin(t * 4.2) * 0.10;
        st.vfxGroups.idea.position.y = 0.15 + bob;
        st.vfxGroups.idea.rotation.y = Math.sin(t * 1.6) * 0.25;
        st.vfxGroups.question.position.y = 0.18 + bob;
        st.vfxGroups.question.rotation.y = Math.sin(t * 2.2) * 0.35;
        st.vfxGroups.exclaim.scale.setScalar(1 + Math.abs(Math.sin(t * 6.5)) * 0.16);
        st.vfxGroups.loading.rotation.z = -t * 4.2;
        st.vfxGroups.stars.rotation.y = t * 2.4;
        st.fireCubes.forEach((fc, i) => {
          const ph = ((t * 2.4 + i * 0.29) % 1);
          fc.position.set(Math.sin(i * 2.3 + t * 3) * 0.32, ph * 0.95, Math.cos(i * 1.7) * 0.28);
          const sc = Math.max(0.05, 1 - ph);
          fc.scale.setScalar(sc);
          fc.rotation.set(t * 2 + i, t * 1.5, 0);
        });
        st.hearts.forEach((hg, i) => {
          hg.position.y = 0.14 + i * 0.22 + Math.sin(t * 4.2 + i * 1.7) * 0.10;
          hg.rotation.y = Math.sin(t * 2.4 + i) * 0.45;
        });
      }

      // Deterministic Blink + Closed eyes during 'tidur' + Eye Look-At Face Refresh
      const blinkNow = cfg.anim === 'tidur' || (Boolean(cfg.autoBlink) && cfg.eyeShape !== 'ketawa' && BS.isDeterministicBlink(t, cfg.seed || 11));
      if (
        blinkNow !== faceState.blink ||
        Math.abs(newLookX - faceState.lookX) > 0.04 ||
        Math.abs(newLookY - faceState.lookY) > 0.04 ||
        faceDirty
      ) {
        faceState.blink = blinkNow;
        faceState.lookX = newLookX;
        faceState.lookY = newLookY;
        refreshFace();
      }
    }

    function setViseme(viseme) {
      const next = viseme || 'auto';
      if (faceState.viseme === next) return;
      faceState.viseme = next;
      refreshFace();
    }

    function setAudioLevel(level, t = liveTime) {
      setViseme(BS.visemeFromAudio(level, t));
    }

    function setAnimation(animName) {
      cfg.anim = animName;
      setTime(liveTime);
    }

    function setVFX(vfxName) {
      cfg.vfx = vfxName;
      if (buildState) {
        Object.entries(buildState.vfxGroups).forEach(([k, g]) => { g.visible = k === vfxName; });
      }
    }

    function lookAt(worldVec3OrNull) {
      lookTargetWorld = worldVec3OrNull ? worldVec3OrNull.clone() : null;
    }

    // ---- Attachment Socket Helpers (Three.js Runtime + Studio Custom Prop) ----
    function attach(socketName, object3D, opts = {}) {
      const target = sockets[socketName];
      if (!target || !object3D) return null;
      if (opts.replace) detach(socketName, opts.tag || undefined);
      if (Array.isArray(opts.pos)) object3D.position.set(opts.pos[0] || 0, opts.pos[1] || 0, opts.pos[2] || 0);
      if (Array.isArray(opts.rot)) object3D.rotation.set(opts.rot[0] || 0, opts.rot[1] || 0, opts.rot[2] || 0);
      else if (Array.isArray(opts.rotDeg)) {
        const d = Math.PI / 180;
        object3D.rotation.set((opts.rotDeg[0] || 0) * d, (opts.rotDeg[1] || 0) * d, (opts.rotDeg[2] || 0) * d);
      }
      if (typeof opts.scale === 'number') object3D.scale.setScalar(opts.scale);
      else if (Array.isArray(opts.scale)) object3D.scale.set(opts.scale[0] || 1, opts.scale[1] || 1, opts.scale[2] || 1);
      object3D.userData.blockyAttached = opts.tag || 'custom';
      target.add(object3D);
      return object3D;
    }

    function detach(socketName, targetOrTag) {
      const target = sockets[socketName];
      if (!target) return 0;
      let removed = 0;
      const toRemove = [];
      target.children.forEach((child) => {
        if (child.userData && child.userData.isSocketGizmo) return;
        if (!targetOrTag) toRemove.push(child);
        else if (typeof targetOrTag === 'string' && child.userData && child.userData.blockyAttached === targetOrTag) toRemove.push(child);
        else if (child === targetOrTag) toRemove.push(child);
      });
      toRemove.forEach((child) => {
        target.remove(child);
        removed++;
      });
      return removed;
    }

    function listAttachments() {
      const map = {};
      Object.entries(sockets).forEach(([k, sg]) => {
        map[k] = sg.children.filter((c) => !(c.userData && c.userData.isSocketGizmo));
      });
      return map;
    }

    function setShowSockets(visible) {
      showSocketsFlag = Boolean(visible);
      refreshSocketGizmos();
    }

    function setHighlightSocket(socketName) {
      if (sockets[socketName]) {
        highlightedSocketKey = socketName;
        refreshSocketGizmos();
      }
    }

    // ---- Load External .GLB Socket Attachments Declared in Character JSON (`cfg.attachments`) ----
    async function loadAttachments(list, opts = {}) {
      const items = Array.isArray(list) ? list : (cfg.attachments || []);
      const baseUrl = opts.baseUrl || '';
      const loader = opts.gltfLoader || (T.GLTFLoader ? new T.GLTFLoader() : null);
      if (!items.length || !loader) return [];

      const loaded = [];
      for (let i = 0; i < items.length; i++) {
        const spec = items[i];
        if (!spec || !spec.socket || !spec.glb || !sockets[spec.socket]) continue;
        const url = /^(https?:|data:|blob:|\/)/i.test(spec.glb) ? spec.glb : (baseUrl + spec.glb);
        try {
          const gltf = await new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject));
          const model = gltf.scene || (gltf.scenes && gltf.scenes[0]);
          if (!model) continue;
          const wrap = new T.Group();
          wrap.name = `Attachment_${spec.name || spec.socket}`;
          if (spec.normalize !== false) {
            const box3 = new T.Box3().setFromObject(model);
            const size = new T.Vector3();
            const center = new T.Vector3();
            box3.getSize(size);
            box3.getCenter(center);
            const maxDim = Math.max(size.x, size.y, size.z, 0.001);
            model.position.sub(center);
            model.scale.multiplyScalar(1.05 / maxDim);
          }
          model.traverse((o) => {
            if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
          });
          wrap.add(model);
          attach(spec.socket, wrap, {
            pos: spec.pos,
            rotDeg: spec.rotDeg,
            scale: spec.scale,
            tag: opts.tag || 'json-attachment'
          });
          loaded.push({ socket: spec.socket, object: wrap, glb: spec.glb });
        } catch (err) {
          if (opts.onError) opts.onError(err, spec);
        }
      }
      return loaded;
    }

    // ---- Procedural Animation Clip Baker (for Blender / Three.js GLTFExporter!) ----
    function bakeAnimationClip(animName, opts = {}) {
      const name = animName || cfg.anim || 'idle';
      const fps = Math.max(12, Math.min(60, opts.fps || 30));
      const duration = opts.duration || (BS.getAnimationDuration ? BS.getAnimationDuration(name) : 2.0);
      const steps = Math.max(2, Math.round(duration * fps));
      const base = BS.POSES[cfg.pose] || BS.POSES.dinamis;
      const isR15 = cfg.rigMode !== 'r6';
      const deg = Math.PI / 180;

      const times = [];
      const posBounce = [];
      const qTorso = [];
      const qHead = [];
      const qArmL = [];
      const qArmR = [];
      const qElbowL = [];
      const qElbowR = [];
      const qLegL = [];
      const qLegR = [];
      const qKneeL = [];
      const qKneeR = [];
      const qCape = [];
      const qTail = [];

      const euler = new T.Euler(0, 0, 0, 'XYZ');
      const quat = new T.Quaternion();
      const pushQ = (arr, x, y, z) => {
        euler.set(x, y, z, 'XYZ');
        quat.setFromEuler(euler);
        arr.push(quat.x, quat.y, quat.z, quat.w);
      };

      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * duration;
        times.push(t);
        const a = BS.evaluateAnimation(name, t, cfg.rigMode);
        const useBase = !a.override;

        posBounce.push(0, (useBase ? base.rootY : 0) + a.rootY, 0);
        pushQ(qTorso, (useBase ? base.torsoRot[0] : 0) + a.torsoX, (useBase ? base.torsoRot[1] : 0) + a.torsoY, (useBase ? base.torsoRot[2] : 0) + a.torsoZ);
        pushQ(qHead, (useBase ? base.headRot[0] : 0) + cfg.headPitch * deg + a.headX, (useBase ? base.headRot[1] : 0) + cfg.headYaw * deg + a.headY, (useBase ? base.headRot[2] : 0) + cfg.headTilt * deg + a.headZ);
        pushQ(qArmL, (useBase ? base.leftArm[0] : 0) + a.lArmX, (useBase ? base.leftArm[1] : 0) + a.lArmY, (useBase ? base.leftArm[2] : 0) - cfg.leftArmOffset * deg + a.lArmZ);
        pushQ(qArmR, (useBase ? base.rightArm[0] : 0) + a.rArmX, (useBase ? base.rightArm[1] : 0) + a.rArmY, (useBase ? base.rightArm[2] : 0) + cfg.rightArmOffset * deg + a.rArmZ);
        pushQ(qLegL, (useBase ? base.leftLeg[0] : 0) + a.lLegX, 0, (useBase ? base.leftLeg[2] : 0) + a.lLegZ);
        pushQ(qLegR, (useBase ? base.rightLeg[0] : 0) + a.rLegX, 0, (useBase ? base.rightLeg[2] : 0) + a.rLegZ);
        if (isR15) {
          pushQ(qElbowL, (useBase ? base.leftElbow : 0) + a.lElbow, 0, 0);
          pushQ(qElbowR, (useBase ? base.rightElbow : 0) + a.rElbow, 0, 0);
          pushQ(qKneeL, (useBase ? base.leftKnee : 0) + a.lKnee, 0, 0);
          pushQ(qKneeR, (useBase ? base.rightKnee : 0) + a.rKnee, 0, 0);
        }
        pushQ(qCape, 0.18 + a.springCapeX, 0, 0);
        pushQ(qTail, 0, a.springTailY, 0);
      }

      const tracks = [
        new T.VectorKeyframeTrack('Body_Bounce.position', times, posBounce),
        new T.QuaternionKeyframeTrack('Torso_Pivot.quaternion', times, qTorso),
        new T.QuaternionKeyframeTrack('Head.quaternion', times, qHead),
        new T.QuaternionKeyframeTrack('Arm_L.quaternion', times, qArmL),
        new T.QuaternionKeyframeTrack('Arm_R.quaternion', times, qArmR),
        new T.QuaternionKeyframeTrack('Leg_L.quaternion', times, qLegL),
        new T.QuaternionKeyframeTrack('Leg_R.quaternion', times, qLegR)
      ];
      if (isR15) {
        tracks.push(
          new T.QuaternionKeyframeTrack('Elbow_L.quaternion', times, qElbowL),
          new T.QuaternionKeyframeTrack('Elbow_R.quaternion', times, qElbowR),
          new T.QuaternionKeyframeTrack('Knee_L.quaternion', times, qKneeL),
          new T.QuaternionKeyframeTrack('Knee_R.quaternion', times, qKneeR)
        );
      }
      if (buildState && buildState.capeSpringPivot && isEffectivelyVisible(buildState.capeSpringPivot)) {
        tracks.push(new T.QuaternionKeyframeTrack('Spring_Cape.quaternion', times, qCape));
      }
      if (buildState && buildState.tailSpringPivot && isEffectivelyVisible(buildState.tailSpringPivot)) {
        tracks.push(new T.QuaternionKeyframeTrack('Spring_Tail.quaternion', times, qTail));
      }
      return new T.AnimationClip(name, duration, tracks);
    }

    function getVerticalOffset() {
      return buildState ? buildState.bodyBounce.position.y * (cfg.heightScale || 1) : 0;
    }

    function getStats() {
      let tris = 0, meshes = 0;
      root.traverse((obj) => {
        if (obj.isMesh && !(obj.userData && obj.userData.isSocketGizmo) && isEffectivelyVisible(obj)) {
          meshes++;
          const g = obj.geometry;
          tris += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
        }
      });
      return { meshes, tris: Math.round(tris) };
    }

    function dispose() {
      if (buildState) disposeBuild(buildState);
      gizmoAssets.geoms.forEach((g) => g.dispose());
      Object.values(gizmoAssets.mats).forEach((m) => m.dispose());
      [torsoTex, frontTex, backTex, faceTex, signTex].forEach((tx) => tx.dispose());
      Object.values(mats).forEach((m) => m.dispose());
      Object.values(toonMats).forEach((m) => m.dispose());
      Object.values(specMats).forEach((m) => m.dispose());
    }

    // Build initial character
    applyConfig(cfg, { rebake: true });

    return {
      root,
      sockets,
      joints,
      attach,
      detach,
      listAttachments,
      loadAttachments,
      setShowSockets,
      setHighlightSocket,
      setPoseOverride,
      bakeAnimationClip,
      applyConfig,
      setTime,
      setAnimation,
      setViseme,
      setAudioLevel,
      setVFX,
      lookAt,
      bakeNeutralAO,
      getVerticalOffset,
      getStats,
      getConfig: () => ({ ...cfg }),
      dispose
    };
  }

  BS.createBlockyActor = createBlockyActor;
})(window);
