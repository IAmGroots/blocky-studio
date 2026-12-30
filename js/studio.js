/* ==========================================================================
   Blocky Character Studio 3D v1.0 — Studio Scene, Lineup, Lip-Sync & Video Recorder
   ========================================================================== */
(function (global) {
  'use strict';

  const BS = (global.BlockyStudio = global.BlockyStudio || {});

  function createStudio(viewportEl, onTimeTick) {
    const T = global.THREE;
    if (T.ColorManagement) T.ColorManagement.legacyMode = false;

    const renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true
    });
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-label', 'Kanvas 3D Blocky Studio');
    viewportEl.prepend(renderer.domElement);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(30, 1, 0.1, 140);
    const clamp = T.MathUtils.clamp;

    // ---- PMREM Environment Cache ----
    const pmrem = new T.PMREMGenerator(renderer);
    const envCache = {};
    function getEnvTexture(key) {
      if (envCache[key]) return envCache[key];
      const spec = BS.LIGHTING_PRESETS[key] || BS.LIGHTING_PRESETS.studio;
      const es = new T.Scene();
      es.background = new T.Color(spec.envBg);
      spec.envBoxes.forEach(([col, intensity, x, y, z]) => {
        const m = new T.Mesh(
          new T.BoxGeometry(4, 4, 4),
          new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(intensity) })
        );
        m.position.set(x, y, z);
        es.add(m);
      });
      envCache[key] = pmrem.fromScene(es, 0.04).texture;
      return envCache[key];
    }

    // ---- Lights ----
    const hemi = new T.HemisphereLight(0xdceeff, 0x4a3a35, 0.5);
    scene.add(hemi);

    function makeDir(c, i, x, y, z) {
      const l = new T.DirectionalLight(c, i);
      l.position.set(x, y, z);
      l.target.position.set(0, 3, 0);
      scene.add(l, l.target);
      return l;
    }

    const keyLight = makeDir(0xffe8d2, 1.75, -5, 10, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.radius = 5;
    keyLight.shadow.normalBias = 0.03;
    Object.assign(keyLight.shadow.camera, { left: -9, right: 9, top: 8, bottom: -5, far: 36 });

    const rim1 = makeDir(0x74d8ff, 1.45, 6, 6, -6);
    const rim2 = makeDir(0xffb26b, 0.80, -7, 4, -5);

    // ---- Floor, Contact Shadow & Podium/Grid ----
    const shadowFloor = new T.Mesh(
      new T.PlaneGeometry(44, 44),
      new T.ShadowMaterial({ opacity: 0.22 })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    const blobCanvas = document.createElement('canvas');
    blobCanvas.width = blobCanvas.height = 256;
    const bg = blobCanvas.getContext('2d');
    const grad = bg.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, 'rgba(0,10,25,0.48)');
    grad.addColorStop(1, 'rgba(0,10,25,0)');
    bg.fillStyle = grad;
    bg.fillRect(0, 0, 256, 256);
    const blobTex = new T.CanvasTexture(blobCanvas);

    const contactBlob = new T.Mesh(
      new T.PlaneGeometry(4.6, 2.9),
      new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })
    );
    contactBlob.rotation.x = -Math.PI / 2;
    contactBlob.position.y = 0.006;
    scene.add(contactBlob);

    const podiumGroup = new T.Group();
    const podiumTop = new T.Mesh(
      new T.CylinderGeometry(2.7, 2.9, 0.26, 48),
      new T.MeshStandardMaterial({ color: 0x1a2234, roughness: 0.45, metalness: 0.35 })
    );
    podiumTop.position.y = -0.135;
    podiumTop.receiveShadow = true;
    podiumGroup.add(podiumTop);

    const podiumRingMat = new T.MeshStandardMaterial({
      color: 0x14b8b2,
      emissive: 0x14b8b2,
      emissiveIntensity: 0.75,
      roughness: 0.2
    });
    const podiumRing = new T.Mesh(new T.TorusGeometry(2.72, 0.036, 10, 64), podiumRingMat);
    podiumRing.rotation.x = Math.PI / 2;
    podiumRing.position.y = -0.015;
    podiumGroup.add(podiumRing);

    const grid = new T.GridHelper(32, 32, 0x3b82f6, 0x1e293b);
    grid.position.y = -0.26;
    grid.material.opacity = 0.35;
    grid.material.transparent = true;
    podiumGroup.add(grid);
    podiumGroup.visible = false;
    scene.add(podiumGroup);

    // ---- Main Hero Actor + Cast Lineup Group ----
    const actor = BS.createBlockyActor(T, BS.DEFAULT_CONFIG);
    scene.add(actor.root);

    const lineupGroup = new T.Group();
    scene.add(lineupGroup);
    let lineupActors = [];
    let lineupActive = false;

    function setLineup(enabled, extraConfigs = []) {
      // Dispose previous extra lineup actors
      lineupActors.forEach((a) => {
        lineupGroup.remove(a.root);
        a.dispose();
      });
      lineupActors = [];
      lineupActive = Boolean(enabled);

      if (!lineupActive) {
        actor.root.position.set(0, 0, 0);
        podiumTop.scale.set(1, 1, 1);
        podiumRing.scale.set(1, 1, 1);
        setCameraView('hero');
        return;
      }

      // Show up to 4 extra characters alongside the main actor (max 5 total!)
      const extras = extraConfigs.slice(0, 4);
      const total = 1 + extras.length;
      const spacing = 3.55;
      const startX = -((total - 1) * spacing) / 2;

      actor.root.position.set(startX, 0, 0);
      extras.forEach((c, idx) => {
        const cloneCfg = BS.sanitizeConfig({ ...c, lod: 'video' });
        const a = BS.createBlockyActor(T, cloneCfg);
        a.root.position.set(startX + (idx + 1) * spacing, 0, 0);
        lineupGroup.add(a.root);
        lineupActors.push(a);
      });

      const scaleX = Math.max(1, total * 0.84);
      podiumTop.scale.set(scaleX, 1, 1.15);
      podiumRing.scale.set(scaleX, 1, 1.15);

      const spanW = total * spacing + 2.4;
      const halfFovRad = (camera.fov * 0.5 * Math.PI) / 180;
      const needDist = (spanW * 0.5) / (Math.tan(halfFovRad) * Math.max(0.55, camera.aspect));
      camState.targetYaw = 0;
      camState.targetPitch = 0.09;
      camState.targetZoom = clamp(needDist / camState.baseDist, 1.25, 2.95);
      camState.targetLookY = 3.15;
    }

    // ---- Camera State & Views (Calibrated for ~4.0-head Chibi Tinggi height 6.22!) ----
    let currentCfg = { ...BS.DEFAULT_CONFIG };
    const CAM_VIEWS = {
      hero: { yaw: 0.30, pitch: 0.11, zoom: 1.05, lookY: 3.55 },
      depan: { yaw: 0.0, pitch: 0.06, zoom: 1.03, lookY: 3.52 },
      samping: { yaw: -1.38, pitch: 0.08, zoom: 1.05, lookY: 3.52 },
      belakang: { yaw: Math.PI, pitch: 0.10, zoom: 1.05, lookY: 3.52 },
      wajah: { yaw: 0.14, pitch: 0.04, zoom: 0.46, lookY: 5.42 }
    };

    const camState = {
      yaw: CAM_VIEWS.hero.yaw,
      pitch: CAM_VIEWS.hero.pitch,
      zoom: CAM_VIEWS.hero.zoom,
      lookY: CAM_VIEWS.hero.lookY,
      targetYaw: CAM_VIEWS.hero.yaw,
      targetPitch: CAM_VIEWS.hero.pitch,
      targetZoom: CAM_VIEWS.hero.zoom,
      targetLookY: CAM_VIEWS.hero.lookY,
      baseDist: 15.2
    };

    function setCameraView(viewKey) {
      const v = CAM_VIEWS[viewKey] || CAM_VIEWS.hero;
      const twoPi = Math.PI * 2;
      let diff = ((v.yaw - camState.targetYaw + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
      camState.targetYaw += diff;
      camState.targetPitch = v.pitch;
      camState.targetZoom = v.zoom;
      const hFactor = (currentCfg.heightScale || 1) * (0.5 + 0.5 * (currentCfg.limbLength || 1));
      camState.targetLookY = viewKey === 'wajah' ? 5.42 * hFactor : 3.55 * hFactor;
      if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        camState.yaw = camState.targetYaw;
        camState.pitch = camState.targetPitch;
        camState.zoom = camState.targetZoom;
        camState.lookY = camState.targetLookY;
      }
    }

    // ---- Pointer Orbit + Pinch Zoom + Cursor Look-At Tracker ----
    const dom = renderer.domElement;
    const pointers = new Map();
    let prevPinchDist = 0;
    let isDragging = false;
    const cursorNDC = new T.Vector2(0, 0);
    const cursorWorld = new T.Vector3(0, 4.9, 6);

    dom.addEventListener('pointerdown', (e) => {
      dom.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      isDragging = true;
      dom.style.cursor = 'grabbing';
      if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        prevPinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });

    dom.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      cursorNDC.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      cursorNDC.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        const dir = currentCfg.orbitMode === 'turntable' ? 1 : -1;
        camState.targetYaw += dx * 0.0095 * dir;
        camState.targetPitch = clamp(camState.targetPitch + dy * 0.007, -0.45, 0.85);
      } else if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (prevPinchDist > 0) {
          camState.targetZoom = clamp(camState.targetZoom * (prevPinchDist / Math.max(dist, 1)), 0.4, 2.0);
        }
        prevPinchDist = dist;
      }
    });

    function endPointer(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) prevPinchDist = 0;
      if (pointers.size === 0) {
        isDragging = false;
        dom.style.cursor = 'grab';
      }
    }
    dom.addEventListener('pointerup', endPointer);
    dom.addEventListener('pointercancel', endPointer);

    dom.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        camState.targetZoom = clamp(camState.targetZoom * (1 + e.deltaY * 0.001), 0.38, 3.2);
      },
      { passive: false }
    );
    dom.addEventListener('dblclick', () => setCameraView('hero'));

    // ---- Lighting & Stage Controls ----
    function applyLighting(key) {
      const spec = BS.LIGHTING_PRESETS[key] || BS.LIGHTING_PRESETS.studio;
      scene.environment = getEnvTexture(key);
      hemi.color.setHex(spec.hemi[0]);
      hemi.groundColor.setHex(spec.hemi[1]);
      hemi.intensity = spec.hemi[2];
      keyLight.color.setHex(spec.key[0]);
      keyLight.intensity = spec.key[1];
      keyLight.position.set(spec.key[2], spec.key[3], spec.key[4]);
      rim1.color.setHex(spec.rim1[0]);
      rim1.intensity = spec.rim1[1];
      rim1.position.set(spec.rim1[2], spec.rim1[3], spec.rim1[4]);
      rim2.color.setHex(spec.rim2[0]);
      rim2.intensity = spec.rim2[1];
      rim2.position.set(spec.rim2[2], spec.rim2[3], spec.rim2[4]);
      renderer.toneMappingExposure = spec.exposure;
    }

    function applyStage(key, accentHex) {
      const spec = BS.STAGE_PRESETS[key] || BS.STAGE_PRESETS.studio;
      viewportEl.style.background = spec.cssBg;
      podiumGroup.visible = spec.showPodium;
      if (accentHex) {
        podiumRingMat.color.set(accentHex);
        podiumRingMat.emissive.set(accentHex);
      }
      const hideFloor = key === 'transparan' || key === 'greenscreen';
      shadowFloor.visible = !hideFloor;
      contactBlob.visible = !hideFloor && !lineupActive;
    }

    function applyConfig(cfg, rebake = false) {
      currentCfg = { ...cfg };
      actor.applyConfig(currentCfg, { rebake });
      applyLighting(currentCfg.lighting);
      applyStage(currentCfg.stage, currentCfg.hpAccent || currentCfg.shirt);
    }

    // ---- Resize Observer ----
    function resize() {
      const w = Math.max(1, viewportEl.clientWidth);
      const h = Math.max(1, viewportEl.clientHeight);
      renderer.setSize(w, h, false);
      dom.style.width = '100%';
      dom.style.height = '100%';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camState.baseDist = Math.max(17.6, 8.6 / (0.536 * camera.aspect));
    }
    const ro = new ResizeObserver(resize);
    ro.observe(viewportEl);
    resize();

    // ---- Lip-Sync Audio Analyzer + Synthetic Speech Tester ----
    let synthSpeaking = false;
    let audioCtx = null;
    let audioSource = null;
    let analyser = null;
    let audioBufData = null;
    let audioPlaying = false;

    function setSynthSpeech(active) {
      synthSpeaking = Boolean(active);
      if (!synthSpeaking && !audioPlaying) {
        actor.setViseme('auto');
      }
    }

    async function playAudioLipSync(file, onEnded) {
      stopAudioLipSync();
      try {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === 'suspended') await audioCtx.resume();
        const arr = await file.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(arr);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        audioBufData = new Uint8Array(analyser.frequencyBinCount);
        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = decoded;
        audioSource.connect(analyser);
        analyser.connect(audioCtx.destination);
        audioPlaying = true;
        audioSource.onended = () => {
          audioPlaying = false;
          if (!synthSpeaking) actor.setViseme('auto');
          if (onEnded) onEnded();
        };
        audioSource.start(0);
      } catch (err) {
        audioPlaying = false;
        throw err;
      }
    }

    function stopAudioLipSync() {
      if (audioSource) {
        try { audioSource.stop(); } catch (e) {}
        audioSource.disconnect();
        audioSource = null;
      }
      audioPlaying = false;
      if (!synthSpeaking) actor.setViseme('auto');
    }

    // ---- Deterministic Timeline Playback State ----
    let isPlaying = true;
    let timelineT = 0;
    let lastNow = performance.now();

    function setPlaying(flag) {
      isPlaying = Boolean(flag);
      lastNow = performance.now();
    }

    function seekTime(t) {
      timelineT = Math.max(0, Number(t) || 0);
      actor.setTime(timelineT);
      lineupActors.forEach((a) => a.setTime(timelineT));
      if (onTimeTick) onTimeTick(timelineT);
    }

    function updateCamera() {
      const lerp = 0.16;
      camState.yaw += (camState.targetYaw - camState.yaw) * lerp;
      camState.pitch += (camState.targetPitch - camState.pitch) * lerp;
      camState.zoom += (camState.targetZoom - camState.zoom) * lerp;
      camState.lookY += (camState.targetLookY - camState.lookY) * lerp;

      const d = camState.baseDist * camState.zoom;
      const horiz = d * Math.cos(camState.pitch);
      const vert = d * Math.sin(camState.pitch);

      if (currentCfg.orbitMode === 'turntable' && !lineupActive) {
        actor.root.rotation.y = -camState.yaw;
        camera.position.set(0, camState.lookY + vert, horiz);
      } else {
        actor.root.rotation.y = 0;
        camera.position.set(
          Math.sin(camState.yaw) * horiz,
          camState.lookY + vert,
          Math.cos(camState.yaw) * horiz
        );
      }
      camera.lookAt(0, camState.lookY, 0);
    }

    // ---- Main Render Loop ----
    function tick(now) {
      global.requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      if (isPlaying) {
        timelineT += dt;
        if (onTimeTick) onTimeTick(timelineT);
      }

      if (currentCfg.autoRotate && !isDragging) {
        camState.targetYaw += dt * 0.55;
      }

      updateCamera();

      // Eye Look-At targeting
      if (currentCfg.lookMode === 'camera') {
        actor.lookAt(camera.position);
      } else if (currentCfg.lookMode === 'cursor') {
        cursorWorld.set(cursorNDC.x * 5.2, 4.9 + cursorNDC.y * 3.4, 7.0);
        actor.lookAt(cursorWorld);
      } else {
        actor.lookAt(null);
      }

      // Live Lip-Sync Driving
      if (audioPlaying && analyser && audioBufData) {
        analyser.getByteTimeDomainData(audioBufData);
        let sum = 0;
        for (let i = 0; i < audioBufData.length; i++) {
          const v = (audioBufData[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / audioBufData.length) * 2.4;
        actor.setAudioLevel(rms, timelineT);
      } else if (synthSpeaking) {
        actor.setViseme(BS.syntheticSpeechViseme(timelineT));
      }

      actor.setTime(timelineT);
      if (lineupActive) {
        lineupActors.forEach((a) => a.setTime(timelineT));
      }

      // Contact shadow scale with jump
      const yOff = Math.max(0, actor.getVerticalOffset());
      const shScale = clamp(1 - yOff * 0.22, 0.55, 1.05);
      contactBlob.scale.set(shScale, shScale, 1);
      contactBlob.material.opacity = clamp(1 - yOff * 0.35, 0.35, 1);

      renderer.render(scene, camera);
    }
    global.requestAnimationFrame(tick);

    // ---- Custom Socket Props & Gizmo Manager (Blender -> Studio & Three.js Testing!) ----
    let socketsVisible = false;
    const customSocketProps = new Map(); // socketName -> { name, holder, transform: { x,y,z, rx,ry,rz, scale } }

    function setShowSockets(visible) {
      socketsVisible = Boolean(visible);
      actor.setShowSockets(socketsVisible);
    }

    function setHighlightSocket(socketName) {
      actor.setHighlightSocket(socketName);
    }

    function disposeObjectTree(obj) {
      if (!obj) return;
      obj.traverse((child) => {
        if (child.isMesh) {
          if (child.geometry && typeof child.geometry.dispose === 'function') child.geometry.dispose();
          const ms = Array.isArray(child.material) ? child.material : [child.material];
          ms.forEach((m) => {
            if (!m) return;
            if (m.map && typeof m.map.dispose === 'function') m.map.dispose();
            if (typeof m.dispose === 'function') m.dispose();
          });
        }
      });
    }

    function clearSocketProp(socketName) {
      const entry = customSocketProps.get(socketName);
      if (entry) {
        actor.detach(socketName, entry.holder);
        disposeObjectTree(entry.holder);
        customSocketProps.delete(socketName);
        return true;
      }
      return actor.detach(socketName, 'studio-prop') > 0;
    }

    function applySocketPropTransform(entry) {
      const tr = entry.transform;
      const d = Math.PI / 180;
      entry.holder.position.set(tr.x, tr.y, tr.z);
      entry.holder.rotation.set(tr.rx * d, tr.ry * d, tr.rz * d);
      entry.holder.scale.setScalar(tr.scale);
    }

    function registerSocketProp(socketName, label, modelRoot) {
      clearSocketProp(socketName);
      // Normalize bounding box max extent to ~1.05 studio units so Blender meters or cm assets fit right away
      const box3 = new T.Box3().setFromObject(modelRoot);
      const size = new T.Vector3();
      const center = new T.Vector3();
      box3.getSize(size);
      box3.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const normScale = 1.05 / maxDim;

      const normWrap = new T.Group();
      normWrap.name = `CustomProp_${label.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      modelRoot.position.sub(center);
      modelRoot.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      normWrap.add(modelRoot);
      normWrap.scale.setScalar(normScale);

      const holder = new T.Group();
      holder.name = `Holder_${socketName}`;
      holder.add(normWrap);

      const entry = {
        name: label,
        socketName,
        holder,
        transform: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1 }
      };
      applySocketPropTransform(entry);
      actor.attach(socketName, holder, { tag: 'studio-prop' });
      customSocketProps.set(socketName, entry);
      return { name: entry.name, socketName, transform: { ...entry.transform } };
    }

    function loadCustomPropGLB(socketName, file) {
      return new Promise((resolve, reject) => {
        if (!T.GLTFLoader) {
          reject(new Error('GLTFLoader belum termuat.'));
          return;
        }
        const url = URL.createObjectURL(file);
        const loader = new T.GLTFLoader();
        loader.load(
          url,
          (gltf) => {
            URL.revokeObjectURL(url);
            const rootModel = gltf.scene || (gltf.scenes && gltf.scenes[0]);
            if (!rootModel) {
              reject(new Error('File .GLB kosong atau tidak memiliki mesh.'));
              return;
            }
            resolve(registerSocketProp(socketName, file.name, rootModel));
          },
          undefined,
          (err) => {
            URL.revokeObjectURL(url);
            reject(err || new Error('Gagal memuat file .GLB'));
          }
        );
      });
    }

    function attachDemoProp(socketName) {
      const grp = new T.Group();
      const bodyMat = new T.MeshStandardMaterial({ color: 0x14b8b2, roughness: 0.32, metalness: 0.15 });
      const ringMat = new T.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.65 });
      const core = new T.Mesh(BS.createBevelBox(T, 0.72, 0.72, 0.72, 0.14, 2), bodyMat);
      const band = new T.Mesh(new T.TorusGeometry(0.46, 0.06, 8, 20), ringMat);
      band.rotation.x = Math.PI / 2;
      const tip = new T.Mesh(new T.ConeGeometry(0.16, 0.36, 6), ringMat);
      tip.position.set(0, 0.56, 0);
      grp.add(core, band, tip);
      return registerSocketProp(socketName, 'Tes Kubus Prop', grp);
    }

    function updateSocketPropTransform(socketName, partial) {
      const entry = customSocketProps.get(socketName);
      if (!entry) return null;
      Object.assign(entry.transform, partial);
      applySocketPropTransform(entry);
      return { name: entry.name, socketName, transform: { ...entry.transform } };
    }

    function getSocketPropState(socketName) {
      const entry = customSocketProps.get(socketName);
      if (!entry) return null;
      return { name: entry.name, socketName, transform: { ...entry.transform } };
    }

    function getAllSocketPropSummary() {
      const out = [];
      customSocketProps.forEach((v, k) => out.push({ socketName: k, name: v.name }));
      return out;
    }

    // ---- Thumbnail Capture ----
    function captureThumbnail() {
      if (socketsVisible) actor.setShowSockets(false);
      renderer.render(scene, camera);
      if (socketsVisible) actor.setShowSockets(true);
      const thumb = document.createElement('canvas');
      thumb.width = 160;
      thumb.height = 180;
      const g = thumb.getContext('2d');
      const metaScheme = document.querySelector('meta[name="color-scheme"]')?.content;
      const sysDark = global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
      const dark = metaScheme === 'dark' || (metaScheme !== 'light' && sysDark);
      const gr = g.createRadialGradient(80, 75, 10, 80, 90, 110);
      gr.addColorStop(0, dark ? '#2a374f' : '#eef3f4');
      gr.addColorStop(1, dark ? '#111827' : '#c0d1d8');
      g.fillStyle = gr;
      g.fillRect(0, 0, 160, 180);

      const src = renderer.domElement;
      const sw = src.width, sh = src.height;
      const targetAspect = 160 / 180;
      let sx = 0, sy = 0, cw = sw, ch = sh;
      if (sw / sh > targetAspect) {
        cw = sh * targetAspect;
        sx = (sw - cw) / 2;
      } else {
        ch = sw / targetAspect;
        sy = (sh - ch) / 2;
      }
      g.drawImage(src, sx, sy, cw, ch, 0, 0, 160, 180);
      return thumb.toDataURL('image/jpeg', 0.82);
    }

    // ---- Helper: Paint Stage Background on 2D Canvas ----
    function paintStageBackdrop(g, w, h, bgMode) {
      if (bgMode === 'greenscreen') {
        g.fillStyle = '#00ff00';
        g.fillRect(0, 0, w, h);
        return;
      }
      const stageSpec = BS.STAGE_PRESETS[currentCfg.stage] || BS.STAGE_PRESETS.studio;
      const metaScheme = document.querySelector('meta[name="color-scheme"]')?.content;
      const sysDark = global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = metaScheme === 'dark' || (metaScheme !== 'light' && sysDark);
      const stops = (isDark ? stageSpec.exportStops : stageSpec.lightStops) || ['#263147', '#0b101b'];
      const r = Math.hypot(w, h) * 0.65;
      const gr = g.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, r);
      gr.addColorStop(0, stops[0]);
      gr.addColorStop(1, stops[1]);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }

    // ---- Export PNG (Transparent / Stage / Green Screen, 1x or 2x) ----
    function exportPNG({ bgMode = 'transparent', scale = 2, filename = 'karakter-blocky.png' } = {}) {
      const w = Math.max(1, viewportEl.clientWidth);
      const h = Math.max(1, viewportEl.clientHeight);
      const prevPR = renderer.getPixelRatio();
      const prevFloor = shadowFloor.visible;
      const prevBlob = contactBlob.visible;
      const prevPodium = podiumGroup.visible;

      if (socketsVisible) actor.setShowSockets(false);
      renderer.setPixelRatio(Math.min(scale * 1.25, 3));
      renderer.setSize(w, h, false);

      if (bgMode === 'transparent' || bgMode === 'greenscreen') {
        shadowFloor.visible = false;
        contactBlob.visible = false;
        podiumGroup.visible = false;
      }
      renderer.render(scene, camera);

      const src = renderer.domElement;
      let dataUrl;
      if (bgMode === 'transparent') {
        dataUrl = src.toDataURL('image/png');
      } else {
        const out = document.createElement('canvas');
        out.width = src.width;
        out.height = src.height;
        const g = out.getContext('2d');
        paintStageBackdrop(g, out.width, out.height, bgMode);
        g.drawImage(src, 0, 0);
        dataUrl = out.toDataURL('image/png');
      }

      shadowFloor.visible = prevFloor;
      contactBlob.visible = prevBlob;
      podiumGroup.visible = prevPodium;
      if (socketsVisible) actor.setShowSockets(true);
      renderer.setPixelRatio(prevPR);
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);

      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      link.click();
    }

    // ---- Record Video WebM Clip (Transparent Alpha / Green Screen / Stage) ----
    function recordWebM({ durationSec = 4, bgMode = 'greenscreen', filename = 'karakter-video.webm', onProgress } = {}) {
      return new Promise((resolve, reject) => {
        if (!global.MediaRecorder || !renderer.domElement.captureStream) {
          reject(new Error('Browser ini tidak mendukung MediaRecorder WebM.'));
          return;
        }
        const prevFloor = shadowFloor.visible;
        const prevBlob = contactBlob.visible;
        const prevPodium = podiumGroup.visible;
        const prevPlaying = isPlaying;
        isPlaying = true;
        if (socketsVisible) actor.setShowSockets(false);

        if (bgMode === 'transparent' || bgMode === 'greenscreen') {
          shadowFloor.visible = false;
          contactBlob.visible = false;
          podiumGroup.visible = false;
        }

        let targetStream;
        let compCanvas = null;
        let compRaf = 0;

        if (bgMode === 'transparent') {
          targetStream = renderer.domElement.captureStream(60);
        } else {
          compCanvas = document.createElement('canvas');
          compCanvas.width = renderer.domElement.width;
          compCanvas.height = renderer.domElement.height;
          const cg = compCanvas.getContext('2d');
          const pump = () => {
            paintStageBackdrop(cg, compCanvas.width, compCanvas.height, bgMode);
            cg.drawImage(renderer.domElement, 0, 0, compCanvas.width, compCanvas.height);
            compRaf = global.requestAnimationFrame(pump);
          };
          pump();
          targetStream = compCanvas.captureStream(60);
        }

        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm';
        const rec = new MediaRecorder(targetStream, { mimeType: mime, videoBitsPerSecond: 6000000 });
        const chunks = [];
        rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = () => {
          if (compRaf) global.cancelAnimationFrame(compRaf);
          shadowFloor.visible = prevFloor;
          contactBlob.visible = prevBlob;
          podiumGroup.visible = prevPodium;
          isPlaying = prevPlaying;
          if (socketsVisible) actor.setShowSockets(true);
          const blob = new Blob(chunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.download = filename;
          a.href = url;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          resolve();
        };
        rec.onerror = (e) => {
          if (compRaf) global.cancelAnimationFrame(compRaf);
          shadowFloor.visible = prevFloor;
          contactBlob.visible = prevBlob;
          podiumGroup.visible = prevPodium;
          isPlaying = prevPlaying;
          if (socketsVisible) actor.setShowSockets(true);
          reject(e.error || new Error('Gagal merekam WebM'));
        };

        const startMs = performance.now();
        rec.start(100);
        const timer = setInterval(() => {
          const pct = Math.min(1, (performance.now() - startMs) / (durationSec * 1000));
          if (onProgress) onProgress(pct);
          if (pct >= 1) {
            clearInterval(timer);
            if (rec.state === 'recording') rec.stop();
          }
        }, 80);
      });
    }

    // ---- Export 3D .GLB (Blender-Ready: Named Rig/Materials, A/T-Pose, 1.60m Scale, Baked Clips & 9 Socket Empties!) ----
    function exportGLB(filenameOrOpts = 'karakter-blocky.glb') {
      const opts = typeof filenameOrOpts === 'string'
        ? { filename: filenameOrOpts }
        : (filenameOrOpts || {});
      const filename = opts.filename || 'karakter-blocky.glb';
      const poseMode = opts.poseMode || 'active';     // 'active' | 'a_pose' | 't_pose'
      const scaleMode = opts.scaleMode || 'blender';  // 'blender' (1.60m) | 'studio' (6.22u)
      const animMode = opts.animMode || 'active';     // 'none' | 'active' | 'pack'

      return new Promise((resolve, reject) => {
        if (!T.GLTFExporter) {
          reject(new Error('GLTFExporter belum termuat.'));
          return;
        }
        const exporter = new T.GLTFExporter();
        const prevRotY = actor.root.rotation.y;
        const prevPos = actor.root.position.clone();
        const prevScale = actor.root.scale.clone();

        const restore = () => {
          actor.setPoseOverride('none');
          actor.root.rotation.y = prevRotY;
          actor.root.position.copy(prevPos);
          actor.root.scale.copy(prevScale);
          if (socketsVisible) actor.setShowSockets(true);
          actor.setTime(timelineT);
          actor.root.updateMatrixWorld(true);
        };

        // Hide debug gizmos (Empty Socket_* parent groups remain visible & export cleanly to Blender!)
        actor.setShowSockets(false);
        actor.root.rotation.y = 0;
        actor.root.position.set(0, 0, 0);
        const unitScale = scaleMode === 'blender' ? (1.60 / 6.22) : 1.0;
        actor.root.scale.setScalar(unitScale);
        actor.root.userData.blockyStudio = {
          version: BS.VERSION || '1.0',
          rigMode: currentCfg.rigMode,
          scaleMode,
          poseMode,
          heightMeters: Number((1.60 * (currentCfg.heightScale || 1)).toFixed(2))
        };

        // Bake deterministic AnimationClips if requested
        const animations = [];
        if (animMode === 'active') {
          const activeAnim = currentCfg.anim || 'idle';
          if (activeAnim !== 'diam') animations.push(actor.bakeAnimationClip(activeAnim));
        } else if (animMode === 'pack') {
          const packList = ['idle', 'walk', 'run', 'talk_1', 'melambai', 'joget'];
          if (currentCfg.anim && currentCfg.anim !== 'diam' && !packList.includes(currentCfg.anim)) {
            packList.unshift(currentCfg.anim);
          }
          packList.forEach((animName) => animations.push(actor.bakeAnimationClip(animName)));
        }

        // Apply requested rest pose AFTER baking clips so rest pose is clean A/T-Pose!
        if (poseMode === 'a_pose' || poseMode === 't_pose') {
          actor.setPoseOverride(poseMode);
        }
        actor.root.updateMatrixWorld(true);

        exporter.parse(
          actor.root,
          (result) => {
            restore();
            const blob = new Blob([result], { type: 'model/gltf-binary' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.download = filename;
            a.href = url;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
            resolve({ bytes: blob.size, clipCount: animations.length, socketCount: Object.keys(actor.sockets).length });
          },
          (err) => {
            restore();
            reject(err);
          },
          { binary: true, onlyVisible: true, trs: true, animations }
        );
      });
    }

    // ---- Export 4×4 Face Expression & Lip-Sync Atlas PNG (2048×2048 for Blender Shader!) ----
    function exportFaceAtlas(filename = 'karakter-face-atlas-4x4.png') {
      const canvas = document.createElement('canvas');
      canvas.width = 2048;
      canvas.height = 2048;
      BS.paintFaceAtlasCanvas(T, canvas, currentCfg);
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.download = filename;
      a.href = url;
      a.click();
      return { width: 2048, height: 2048, cells: (BS.FACE_ATLAS_CELLS || []).length };
    }

    // ---- Export Blender Auto-Rig & Face Atlas Python Helper (.py) ----
    function exportBlenderScript(filename = 'setup_blocky_blender.py') {
      const py = BS.generateBlenderSetupScript ? BS.generateBlenderSetupScript(currentCfg) : '# Helper belum termuat';
      const blob = new Blob([py], { type: 'text/x-python;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = filename;
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }

    // ---- Export Standalone Three.js Video Runtime Bundle (BlockyActor.bundle.js) ----
    async function exportVideoRuntimeBundle() {
      const header = `/* ==========================================================================\n`
        + ` * BlockyActor.bundle.js — Standalone Three.js Video Character Runtime\n`
        + ` * Generated by Blocky Character Studio 3D v${BS.VERSION || '1.0'}\n`
        + ` * Usage in Three.js Video Project:\n`
        + ` *   const actor = BlockyStudio.createBlockyActor(THREE, characterJson);\n`
        + ` *   scene.add(actor.root);\n`
        + ` *   actor.attach('rightHand', customMesh, { pos: [0,0,0], scale: 1 });\n`
        + ` *   actor.sockets.headTop.add(customHatMesh);\n`
        + ` *   actor.setAnimation('walk');\n`
        + ` *   actor.setTime(frame / 30); // 100% deterministic for video rendering!\n`
        + ` *   actor.setViseme('A');      // real-time lip-sync\n`
        + ` *   actor.lookAt(camera.position);\n`
        + ` * ========================================================================== */\n\n`;

      let body = '';
      const files = ['js/config.js', 'js/geometry.js', 'js/face.js', 'js/animations.js', 'js/BlockyActor.js'];
      try {
        const parts = await Promise.all(files.map((f) => fetch(f).then((r) => {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text();
        })));
        body = parts.join('\n\n');
      } catch (e) {
        // Fallback when opened via file:// (CORS blocks fetch on local files)
        body = `(function(global){\n`
          + `  const BS = (global.BlockyStudio = global.BlockyStudio || {});\n`
          + `  BS.VERSION = ${JSON.stringify(BS.VERSION || '1.0')};\n`
          + `  BS.DEFAULT_CONFIG = ${JSON.stringify(BS.DEFAULT_CONFIG)};\n`
          + `  BS.ENUMS = ${JSON.stringify(BS.ENUMS)};\n`
          + `  BS.NUMERIC_BOUNDS = ${JSON.stringify(BS.NUMERIC_BOUNDS)};\n`
          + `  BS.COLOR_KEYS = ${JSON.stringify(BS.COLOR_KEYS)};\n`
          + `  BS.FACE_PRESETS = ${JSON.stringify(BS.FACE_PRESETS)};\n`
          + `  BS.POSES = ${JSON.stringify(BS.POSES)};\n`
          + `  BS.SOCKET_DEFS = ${JSON.stringify(BS.SOCKET_DEFS)};\n`
          + `  BS.FACE_ATLAS_CELLS = ${JSON.stringify(BS.FACE_ATLAS_CELLS)};\n`
          + `  const ENUMS = BS.ENUMS, NUMERIC_BOUNDS = BS.NUMERIC_BOUNDS, DEFAULT_CONFIG = BS.DEFAULT_CONFIG, FACE_PRESETS = BS.FACE_PRESETS;\n`
          + `  const sanitizeAttachment = ${BS._sanitizeAttachment.toString()};\n`
          + `  BS.sanitizeConfig = ${BS.sanitizeConfig.toString()};\n`
          + `  BS.createRNG = ${BS.createRNG.toString()};\n`
          + `  BS.createBevelBox = ${BS.createBevelBox.toString()};\n`
          + `  BS.makeCanvasTex = ${BS.makeCanvasTex.toString()};\n`
          + `  BS.createProceduralTextures = ${BS.createProceduralTextures.toString()};\n`
          + `  const adjustHex = ${BS._adjustHex.toString()};\n`
          + `  const drawStarPath = ${BS._drawStarPath.toString()};\n`
          + `  const drawChestIcon = ${BS._drawChestIcon.toString()};\n`
          + `  const drawVisemeMouth = ${BS._drawVisemeMouth.toString()};\n`
          + `  const drawExpressionMouth = ${BS._drawExpressionMouth.toString()};\n`
          + `  BS.paintFaceCanvas = ${BS.paintFaceCanvas.toString()};\n`
          + `  BS.paintFaceAtlasCanvas = ${BS.paintFaceAtlasCanvas.toString()};\n`
          + `  BS.paintTorsoCanvas = ${BS.paintTorsoCanvas.toString()};\n`
          + `  BS.paintDecals = ${BS.paintDecals.toString()};\n`
          + `  BS.paintSignboard = ${BS.paintSignboard.toString()};\n`
          + `  BS.ANIM_LOOP_DURATIONS = ${JSON.stringify(BS.ANIM_LOOP_DURATIONS)};\n`
          + `  BS.getAnimationDuration = ${BS.getAnimationDuration.toString()};\n`
          + `  BS.evaluateAnimation = ${BS.evaluateAnimation.toString()};\n`
          + `  BS.isDeterministicBlink = ${BS.isDeterministicBlink.toString()};\n`
          + `  BS.visemeFromAudio = ${BS.visemeFromAudio.toString()};\n`
          + `  BS.syntheticSpeechViseme = ${BS.syntheticSpeechViseme.toString()};\n`
          + `  BS.createBlockyActor = ${BS.createBlockyActor.toString()};\n`
          + `})(typeof window !== 'undefined' ? window : globalThis);\n`;
      }

      const blob = new Blob([header + body], { type: 'application/javascript;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = 'BlockyActor.bundle.js';
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }

    return {
      actor,
      applyConfig,
      setCameraView,
      setLineup,
      setPlaying,
      seekTime,
      getTime: () => timelineT,
      setSynthSpeech,
      playAudioLipSync,
      stopAudioLipSync,
      setShowSockets,
      setHighlightSocket,
      loadCustomPropGLB,
      attachDemoProp,
      updateSocketPropTransform,
      clearSocketProp,
      getSocketPropState,
      getAllSocketPropSummary,
      captureThumbnail,
      exportPNG,
      recordWebM,
      exportGLB,
      exportFaceAtlas,
      exportBlenderScript,
      exportVideoRuntimeBundle,
      getStats: () => actor.getStats(),
      resize
    };
  }

  BS.createStudio = createStudio;
})(window);
