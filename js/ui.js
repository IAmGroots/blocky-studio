/* ==========================================================================
   Blocky Character Studio v2 — Interactive UI, Cast Lineup & Video Export
   ========================================================================== */
(function (global) {
  'use strict';

  const BS = (global.BlockyStudio = global.BlockyStudio || {});

  const STORAGE_DRAFT = 'blocky-studio-draft-v2';
  const STORAGE_SLOTS = 'blocky-studio-slots-v2';
  const STORAGE_SCHEME = 'blocky-color-scheme';

  function initApp() {
    if (!global.THREE) {
      alert('Gagal memuat Three.js dari CDN. Pastikan koneksi internet aktif lalu muat ulang.');
      return;
    }

    const viewport = document.getElementById('viewport');
    const timelineInput = document.getElementById('r-timeline');
    const timelineReadout = document.getElementById('timeline-readout');
    let scrubbing = false;

    const studio = BS.createStudio(viewport, (t) => {
      if (!scrubbing) {
        const mod = t % 6;
        timelineInput.value = mod.toFixed(2);
        timelineReadout.textContent = `${mod.toFixed(2)} s`;
      }
    });

    // ---- State & Undo/Redo History ----
    let cfg = loadInitialConfig();
    const history = [JSON.stringify(cfg)];
    let historyIdx = 0;
    let historyTimer = null;
    let lineupEnabled = false;
    let isPlaying = true;
    let synthTalkActive = false;

    function pushHistory(immediate = false) {
      const commit = () => {
        const snap = JSON.stringify(cfg);
        if (history[historyIdx] === snap) return;
        history.splice(historyIdx + 1);
        history.push(snap);
        if (history.length > 35) history.shift();
        historyIdx = history.length - 1;
        updateHistoryButtons();
      };
      clearTimeout(historyTimer);
      if (immediate) commit();
      else historyTimer = setTimeout(commit, 260);
    }

    function updateHistoryButtons() {
      document.getElementById('btn-undo').setAttribute('aria-disabled', String(historyIdx <= 0));
      document.getElementById('btn-redo').setAttribute('aria-disabled', String(historyIdx >= history.length - 1));
    }

    function persistDraft() {
      try {
        localStorage.setItem(STORAGE_DRAFT, JSON.stringify(cfg));
      } catch (e) {}
    }

    function loadInitialConfig() {
      try {
        const hash = global.location.hash || '';
        const match = hash.match(/cfg=([^&]+)/);
        if (match && match[1]) {
          const jsonStr = decodeURIComponent(escape(atob(decodeURIComponent(match[1]))));
          return BS.sanitizeConfig(JSON.parse(jsonStr));
        }
      } catch (e) {}
      try {
        const saved = localStorage.getItem(STORAGE_DRAFT);
        if (saved) return BS.sanitizeConfig(JSON.parse(saved));
      } catch (e) {}
      return { ...BS.DEFAULT_CONFIG };
    }

    // ---- Toast & Accessible Live Region ----
    const toastEl = document.getElementById('toast');
    const liveStatus = document.getElementById('live-status');
    let toastTimer = null;
    function notify(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      liveStatus.textContent = msg;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500);
    }

    // ---- Apply & Sync UI ----
    function updatePolyHUD() {
      const stats = studio.getStats();
      const lodName = cfg.lod === 'video' ? 'Video LOD' : cfg.lod === 'high' ? 'High LOD' : 'Medium';
      const rigName = cfg.rigMode.toUpperCase();
      document.getElementById('poly-stats').textContent = `${rigName} • ${lodName} • ${stats.tris.toLocaleString('id-ID')} tris`;
    }

    function applyAll(rebake = false, recordHistory = true, immediateHistory = true) {
      studio.applyConfig(cfg, rebake);
      syncUI();
      updatePolyHUD();
      persistDraft();
      if (recordHistory) pushHistory(immediateHistory);
    }

    function syncUI() {
      const nameInput = document.getElementById('char-name');
      if (nameInput.value !== cfg.name) nameInput.value = cfg.name;

      document.querySelectorAll('[data-bind]').forEach((el) => {
        const key = el.dataset.bind;
        if (!(key in cfg)) return;
        if (el.type === 'checkbox') el.checked = Boolean(cfg[key]);
        else if (el.value !== String(cfg[key])) el.value = String(cfg[key]);
      });

      document.querySelectorAll('[data-hex-for]').forEach((span) => {
        const key = span.dataset.hexFor;
        if (key in cfg) span.textContent = String(cfg[key]).toUpperCase();
      });

      document.querySelectorAll('.color-control').forEach((ctrl) => {
        const key = ctrl.dataset.color;
        const cur = String(cfg[key] || '').toLowerCase();
        ctrl.querySelectorAll('.swatch-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.val.toLowerCase() === cur);
        });
      });

      document.querySelectorAll('[data-val-for]').forEach((span) => {
        const key = span.dataset.valFor;
        const input = document.querySelector(`input[data-bind="${key}"]`);
        const unit = input?.dataset.unit || '';
        const val = typeof cfg[key] === 'number' && !Number.isInteger(cfg[key]) ? cfg[key].toFixed(2) : cfg[key];
        span.textContent = `${val}${unit}`;
      });

      document.querySelectorAll('[data-choice]').forEach((grid) => {
        const key = grid.dataset.choice;
        const cur = String(cfg[key]);
        grid.querySelectorAll('.chip').forEach((chip) => {
          chip.setAttribute('aria-pressed', String(chip.dataset.value === cur));
        });
      });

      // Outline width slider only emphasized when finish === 'toon'
      const outlineWrap = document.getElementById('outline-slider-wrap');
      outlineWrap.style.opacity = cfg.finish === 'toon' ? '1' : '0.45';

      document.getElementById('tb-autorotate').setAttribute('aria-pressed', String(Boolean(cfg.autoRotate)));
      updateHistoryButtons();
    }

    // ---- Build Swatch Buttons ----
    document.querySelectorAll('.color-control[data-swatches]').forEach((ctrl) => {
      const key = ctrl.dataset.color;
      const list = BS.SWATCHES[ctrl.dataset.swatches] || BS.SWATCHES.vibrant;
      const row = ctrl.querySelector('.swatch-row');
      list.forEach((hex) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch-btn';
        btn.dataset.val = hex;
        btn.style.setProperty('--sw', hex);
        btn.setAttribute('aria-label', `Pilih warna ${hex}`);
        btn.title = hex;
        btn.addEventListener('click', () => {
          cfg[key] = hex;
          applyAll(false, true, true);
        });
        row.appendChild(btn);
      });
    });

    // ---- Inspector Bindings ----
    const inspector = document.getElementById('inspector');

    inspector.addEventListener('input', (e) => {
      const el = e.target;
      const key = el.dataset.bind;
      if (!key || !(key in cfg)) return;
      if (el.type === 'checkbox') {
        cfg[key] = el.checked;
        applyAll(el.dataset.rebake === 'true', true, true);
      } else if (el.type === 'range') {
        cfg[key] = Number(el.value);
        applyAll(false, true, false);
      } else {
        cfg[key] = el.value;
        applyAll(false, true, false);
      }
    });

    inspector.addEventListener('click', (e) => {
      const fp = e.target.closest('[data-face-preset]');
      if (fp) {
        const preset = BS.FACE_PRESETS[fp.dataset.facePreset];
        if (preset) {
          Object.assign(cfg, preset, { viseme: 'auto' });
          applyAll(false, true, true);
          notify(`Ekspresi "${fp.textContent}" diterapkan`);
        }
        return;
      }

      const chip = e.target.closest('.chip[data-value]');
      if (!chip) return;
      const grid = chip.closest('[data-choice]');
      if (!grid) return;
      const key = grid.dataset.choice;
      const val = chip.dataset.value;
      if (cfg[key] === val) return;
      cfg[key] = val;
      applyAll(grid.dataset.rebake === 'true', true, true);
    });

    document.getElementById('char-name').addEventListener('input', (e) => {
      cfg.name = e.target.value;
      persistDraft();
      pushHistory(false);
    });

    // Reset Morphs & Sliders
    document.getElementById('btn-reset-morph').addEventListener('click', () => {
      cfg.heightScale = 1.0;
      cfg.widthScale = 1.0;
      cfg.headScale = 1.0;
      cfg.limbLength = 1.0;
      applyAll(false, true, true);
      notify('Proporsi tubuh direset');
    });

    document.getElementById('btn-reset-sliders').addEventListener('click', () => {
      cfg.headYaw = 0;
      cfg.headPitch = 0;
      cfg.headTilt = 0;
      cfg.leftArmOffset = 0;
      cfg.rightArmOffset = 0;
      applyAll(false, true, true);
      notify('Sudut manual direset');
    });

    // Custom Logo Upload (.PNG / .SVG)
    document.getElementById('input-custom-logo').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        cfg.customLogo = String(reader.result || '');
        applyAll(false, true, true);
        notify(`Logo "${file.name}" dipasang`);
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    document.getElementById('btn-clear-logo').addEventListener('click', () => {
      cfg.customLogo = '';
      applyAll(false, true, true);
      notify('Logo custom dihapus');
    });

    // ---- Lip-Sync Simulator & Audio VO Tester ----
    const btnTestSpeech = document.getElementById('btn-test-speech');
    const tbTalk = document.getElementById('tb-talk');

    function toggleSynthSpeech() {
      synthTalkActive = !synthTalkActive;
      studio.setSynthSpeech(synthTalkActive);
      btnTestSpeech.setAttribute('aria-pressed', String(synthTalkActive));
      tbTalk.setAttribute('aria-pressed', String(synthTalkActive));
      btnTestSpeech.textContent = synthTalkActive ? 'Stop Bicara' : 'Simulasi Bicara';
      notify(synthTalkActive ? 'Simulasi lip-sync aktif' : 'Simulasi lip-sync berhenti');
    }

    btnTestSpeech.addEventListener('click', toggleSynthSpeech);
    tbTalk.addEventListener('click', toggleSynthSpeech);

    document.getElementById('input-audio-vo').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const lbl = document.getElementById('label-audio-vo');
      lbl.textContent = 'Memutar VO...';
      notify(`Memutar lip-sync audio: ${file.name}`);
      try {
        await studio.playAudioLipSync(file, () => {
          lbl.textContent = 'Tes Audio VO';
          notify('Audio VO selesai');
        });
      } catch (err) {
        lbl.textContent = 'Tes Audio VO';
        notify('Gagal memutar audio');
      }
      e.target.value = '';
    });

    // ---- Deterministic Timeline Play/Pause & Scrubber ----
    const btnTimelinePlay = document.getElementById('btn-timeline-play');
    const tbPlay = document.getElementById('tb-play');

    function setPlayState(next) {
      isPlaying = Boolean(next);
      studio.setPlaying(isPlaying);
      btnTimelinePlay.textContent = isPlaying ? 'Jeda' : 'Putar';
      tbPlay.setAttribute('aria-pressed', String(isPlaying));
      tbPlay.innerHTML = isPlaying
        ? '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
        : '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
    }

    btnTimelinePlay.addEventListener('click', () => setPlayState(!isPlaying));
    tbPlay.addEventListener('click', () => setPlayState(!isPlaying));

    timelineInput.addEventListener('pointerdown', () => { scrubbing = true; setPlayState(false); });
    timelineInput.addEventListener('pointerup', () => { scrubbing = false; });
    timelineInput.addEventListener('input', (e) => {
      const t = Number(e.target.value);
      timelineReadout.textContent = `${t.toFixed(2)} s`;
      studio.seekTime(t);
    });

    // ---- Header Actions: Undo/Redo, Lineup Cast, Random, Reset, Panel ----
    function undo() {
      if (historyIdx <= 0) return;
      historyIdx--;
      cfg = BS.sanitizeConfig(JSON.parse(history[historyIdx]));
      applyAll(true, false);
      notify('Diurungkan');
    }

    function redo() {
      if (historyIdx >= history.length - 1) return;
      historyIdx++;
      cfg = BS.sanitizeConfig(JSON.parse(history[historyIdx]));
      applyAll(true, false);
      notify('Diulangi');
    }

    document.getElementById('btn-undo').addEventListener('click', undo);
    document.getElementById('btn-redo').addEventListener('click', redo);

    global.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    });

    const btnLineup = document.getElementById('btn-lineup');
    function refreshLineup() {
      if (!lineupEnabled) {
        studio.setLineup(false, []);
        return;
      }
      const savedSlots = loadSlots().map((s) => s.data);
      const extras = savedSlots.length >= 2
        ? savedSlots.slice(0, 4)
        : BS.PRESETS.slice(1, 5).map((p) => p.data);
      studio.setLineup(true, extras);
    }

    btnLineup.addEventListener('click', () => {
      lineupEnabled = !lineupEnabled;
      btnLineup.setAttribute('aria-pressed', String(lineupEnabled));
      refreshLineup();
      notify(lineupEnabled ? 'Mode Lineup Cast aktif (multi-karakter)' : 'Kembali ke mode Solo');
    });

    document.getElementById('btn-random').addEventListener('click', () => {
      cfg = BS.generateRandomConfig();
      applyAll(true, true, true);
      notify(`Gaya acak: ${cfg.name}`);
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      cfg = { ...BS.DEFAULT_CONFIG };
      applyAll(true, true, true);
      studio.setCameraView('hero');
      setActiveCamBtn('hero');
      notify('Dikembalikan ke Karakter #12 awal');
    });

    const btnTogglePanel = document.getElementById('btn-toggle-panel');
    btnTogglePanel.addEventListener('click', () => {
      const collapsed = document.body.classList.toggle('panel-collapsed');
      btnTogglePanel.setAttribute('aria-pressed', String(collapsed));
    });

    // ---- Color Scheme Management ----
    const schemeMeta = document.querySelector('meta[name="color-scheme"]');
    const schemeChoice = document.getElementById('scheme-choice');

    function getStoredScheme() {
      try { return localStorage.getItem(STORAGE_SCHEME); } catch (e) { return null; }
    }
    function getEffectiveDark() {
      if (schemeMeta.content === 'dark') return true;
      if (schemeMeta.content === 'light') return false;
      return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    function setScheme(mode) {
      schemeMeta.content = mode === 'system' ? 'light dark' : mode;
      try {
        if (mode === 'system') localStorage.removeItem(STORAGE_SCHEME);
        else localStorage.setItem(STORAGE_SCHEME, mode);
      } catch (e) {}
      syncSchemeButtons();
    }
    function syncSchemeButtons() {
      const activeMode = getStoredScheme() || (schemeMeta.content === 'light dark' ? 'system' : schemeMeta.content);
      schemeChoice.querySelectorAll('.chip').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.scheme === activeMode));
      });
    }

    document.getElementById('btn-theme').addEventListener('click', () => {
      const target = getEffectiveDark() ? 'light' : 'dark';
      const sysPref = (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
      if (target === sysPref && getStoredScheme() !== null) setScheme('system');
      else setScheme(target);
    });
    schemeChoice.addEventListener('click', (e) => {
      const btn = e.target.closest('.chip[data-scheme]');
      if (btn) setScheme(btn.dataset.scheme);
    });
    global.addEventListener('storage', (e) => {
      if (e.key === STORAGE_SCHEME) {
        schemeMeta.content = e.newValue || 'light dark';
        syncSchemeButtons();
      }
    });
    syncSchemeButtons();

    // ---- Floating Camera & Toolbar ----
    const camButtons = Array.from(document.querySelectorAll('[data-cam]'));
    function setActiveCamBtn(view) {
      camButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cam === view)));
    }
    camButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        studio.setCameraView(btn.dataset.cam);
        setActiveCamBtn(btn.dataset.cam);
      });
    });

    document.getElementById('tb-autorotate').addEventListener('click', () => {
      cfg.autoRotate = !cfg.autoRotate;
      applyAll(false, false);
      notify(cfg.autoRotate ? 'Putar 360° aktif' : 'Putar 360° mati');
    });

    document.getElementById('tb-quick-png').addEventListener('click', () => {
      const slug = safeSlug(cfg.name);
      const bgMode = cfg.stage === 'transparan' ? 'transparent' : cfg.stage === 'greenscreen' ? 'greenscreen' : 'stage';
      studio.exportPNG({ bgMode, scale: 2, filename: `${slug}.png` });
      notify(`PNG (${bgMode}) diunduh`);
    });

    // Roving-tabindex fallback for toolbar when native focusgroup is unsupported
    if (!('focusGroup' in HTMLElement.prototype)) {
      const bar = document.querySelector('[role="toolbar"]');
      const items = Array.from(bar.querySelectorAll('button'));
      items.forEach((b, i) => { b.tabIndex = i === 0 ? 0 : -1; });
      bar.addEventListener('focusin', ({ target }) => {
        if (items.includes(target)) items.forEach((b) => { b.tabIndex = b === target ? 0 : -1; });
      });
      bar.addEventListener('keydown', (e) => {
        const idx = items.indexOf(document.activeElement);
        if (idx === -1) return;
        let next = null;
        if (e.key === 'ArrowRight') next = (idx + 1) % items.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + items.length) % items.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = items.length - 1;
        if (next !== null) { e.preventDefault(); items[next].focus(); }
      });
    }

    // ---- Accessible Tabs (7 tabs) ----
    const tablist = document.querySelector('[role="tablist"]');
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((t) => document.getElementById(t.dataset.panel));

    function selectTab(targetTab, focusIt = false) {
      tabs.forEach((t, i) => {
        const active = t === targetTab;
        t.setAttribute('aria-selected', String(active));
        t.toggleAttribute('focusgroupstart', active);
        if (!('focusGroup' in HTMLElement.prototype)) t.tabIndex = active ? 0 : -1;
        const panel = panels[i];
        if (active) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', 'until-found');
      });
      targetTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focusIt) targetTab.focus();
    }

    tabs.forEach((tab, i) => {
      if (!('focusGroup' in HTMLElement.prototype)) tab.tabIndex = i === 0 ? 0 : -1;
      tab.addEventListener('click', () => selectTab(tab));
    });

    if (!('focusGroup' in HTMLElement.prototype)) {
      tablist.addEventListener('keydown', (e) => {
        const idx = tabs.indexOf(document.activeElement);
        if (idx === -1) return;
        let next = null;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) { e.preventDefault(); selectTab(tabs[next], true); }
      });
    } else {
      tablist.addEventListener('focusin', ({ target }) => {
        if (tabs.includes(target)) selectTab(target);
      });
    }
    panels.forEach((panel, i) => panel.addEventListener('beforematch', () => selectTab(tabs[i])));

    // ---- Presets Gallery (8 rich presets!) ----
    const presetGrid = document.getElementById('preset-grid');
    BS.PRESETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-card';
      btn.style.setProperty('--preset-accent', p.accent);
      const strong = document.createElement('strong');
      strong.textContent = p.title;
      const span = document.createElement('span');
      span.textContent = p.tag;
      btn.append(strong, span);
      btn.addEventListener('click', () => {
        cfg = BS.sanitizeConfig(p.data);
        applyAll(true, true, true);
        notify(`Preset "${p.title}" diterapkan`);
      });
      presetGrid.appendChild(btn);
    });

    // ---- Multi-Slot Cast Manager ----
    const slotGrid = document.getElementById('slot-grid');
    function loadSlots() {
      try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_SLOTS) || '[]');
        return Array.isArray(raw) ? raw : [];
      } catch (e) { return []; }
    }
    function saveSlots(slots) {
      try { localStorage.setItem(STORAGE_SLOTS, JSON.stringify(slots)); }
      catch (e) { notify('Penyimpanan penuh, hapus slot lama dulu'); }
    }

    function renderSlots() {
      const slots = loadSlots();
      slotGrid.replaceChildren();
      if (!slots.length) {
        const empty = document.createElement('div');
        empty.className = 'slot-empty';
        empty.textContent = 'Belum ada cast tersimpan. Simpan beberapa karakter untuk mode Lineup & ekspor episode-cast.json!';
        slotGrid.appendChild(empty);
        return;
      }
      slots.forEach((slot) => {
        const card = document.createElement('div');
        card.className = 'slot-card';
        const img = document.createElement('img');
        img.className = 'slot-thumb';
        img.src = slot.thumb;
        img.alt = `Pratinjau ${slot.name}`;
        const foot = document.createElement('div');
        foot.className = 'slot-foot';
        const title = document.createElement('div');
        title.className = 'slot-name';
        title.textContent = slot.name;
        const actions = document.createElement('div');
        actions.className = 'slot-actions';

        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.textContent = 'Muat';
        loadBtn.addEventListener('click', () => {
          cfg = BS.sanitizeConfig(slot.data);
          applyAll(true, true, true);
          notify(`Cast "${slot.name}" dimuat`);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'slot-del';
        delBtn.textContent = 'Hapus';
        delBtn.setAttribute('aria-label', `Hapus cast ${slot.name}`);
        delBtn.addEventListener('click', () => {
          saveSlots(loadSlots().filter((s) => s.id !== slot.id));
          renderSlots();
          if (lineupEnabled) refreshLineup();
          notify(`Cast "${slot.name}" dihapus`);
        });

        actions.append(loadBtn, delBtn);
        foot.append(title, actions);
        card.append(img, foot);
        slotGrid.appendChild(card);
      });
    }

    document.getElementById('btn-save-slot').addEventListener('click', () => {
      const slots = loadSlots();
      const entry = {
        id: String(Date.now()),
        name: (cfg.name || 'Karakter Blocky').trim(),
        thumb: studio.captureThumbnail(),
        data: { ...cfg }
      };
      slots.unshift(entry);
      if (slots.length > 16) slots.pop();
      saveSlots(slots);
      renderSlots();
      if (lineupEnabled) refreshLineup();
      notify(`Disimpan ke Cast: ${entry.name}`);
    });
    renderSlots();

    // ---- Native Export & Three.js Video Pipeline Dialog ----
    const exportDialog = document.getElementById('export-dialog');
    let pngBg = 'transparent';
    let pngScale = 2;
    let recBg = 'greenscreen';
    let recDur = 5;

    document.getElementById('btn-open-export').addEventListener('click', () => exportDialog.showModal());
    exportDialog.addEventListener('close', () => { exportDialog.returnValue = ''; });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e) => {
        const r = exportDialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOut = false;
      exportDialog.addEventListener('pointerdown', (e) => { pressedOut = isOutside(e); });
      exportDialog.addEventListener('pointerup', (e) => { if (pressedOut && isOutside(e)) exportDialog.close(); });
    }

    function wireGroup(groupId, attr, onSelect) {
      const g = document.getElementById(groupId);
      g.addEventListener('click', (e) => {
        const btn = e.target.closest(`.chip[${attr}]`);
        if (!btn) return;
        g.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        onSelect(btn.getAttribute(attr));
      });
    }
    wireGroup('png-bg-group', 'data-png-bg', (v) => { pngBg = v; });
    wireGroup('exp-scale-group', 'data-scale', (v) => { pngScale = Number(v); });
    wireGroup('rec-bg-group', 'data-rec-bg', (v) => { recBg = v; });
    wireGroup('rec-dur-group', 'data-rec-dur', (v) => { recDur = Number(v); });

    function safeSlug(name) {
      return (name || 'karakter-blocky').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'karakter-blocky';
    }

    // 1. Video Pipeline Exports
    document.getElementById('btn-export-bundle').addEventListener('click', async () => {
      await studio.exportVideoRuntimeBundle();
      notify('BlockyActor.bundle.js siap dipakai di video Three.js!');
    });

    document.getElementById('btn-export-cast').addEventListener('click', () => {
      const slots = loadSlots();
      const castMap = {};
      castMap[safeSlug(cfg.name)] = { ...cfg };
      slots.forEach((s) => {
        const key = safeSlug(s.name);
        if (!castMap[key]) castMap[key] = s.data;
      });
      const payload = { version: 2, exportedAt: new Date().toISOString(), cast: castMap };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = 'episode-cast.json';
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify(`episode-cast.json (${Object.keys(castMap).length} karakter) diunduh`);
    });

    document.getElementById('btn-copy-snippet').addEventListener('click', async () => {
      const slug = safeSlug(cfg.name);
      const snippet = `// 1. Muat Three.js + BlockyActor.bundle.js di proyek video kamu\n`
        + `const castData = await fetch('./episode-cast.json').then(r => r.json());\n`
        + `const actor = BlockyStudio.createBlockyActor(THREE, castData.cast['${slug}']);\n`
        + `scene.add(actor.root);\n`
        + `actor.setAnimation('${cfg.anim}');\n`
        + `// 2. Di loop render frame video (misal 30 fps deterministik):\n`
        + `function renderFrame(frame) {\n`
        + `  const t = frame / 30;\n`
        + `  actor.lookAt(camera.position);\n`
        + `  actor.setViseme(BlockyStudio.syntheticSpeechViseme(t));\n`
        + `  actor.setTime(t);\n`
        + `  renderer.render(scene, camera);\n`
        + `}`;
      try {
        await navigator.clipboard.writeText(snippet);
        notify('Cuplikan kode Three.js disalin ke clipboard');
      } catch (e) {
        notify('Gagal menyalin ke clipboard');
      }
    });

    // 2. Record WebM
    const btnRec = document.getElementById('btn-record-webm');
    btnRec.addEventListener('click', async () => {
      const orig = btnRec.textContent;
      btnRec.setAttribute('aria-disabled', 'true');
      exportDialog.close();
      notify(`Merekam video WebM ${recDur} detik...`);
      try {
        await studio.recordWebM({
          durationSec: recDur,
          bgMode: recBg,
          filename: `${safeSlug(cfg.name)}-${recBg}-${recDur}s.webm`,
          onProgress: (p) => {
            btnRec.textContent = `Merekam... ${Math.round(p * 100)}%`;
          }
        });
        notify('Video .WebM berhasil diunduh!');
      } catch (err) {
        notify(err.message || 'Gagal merekam WebM');
      } finally {
        btnRec.textContent = orig;
        btnRec.removeAttribute('aria-disabled');
      }
    });

    // 3. PNG Export
    document.getElementById('btn-do-png').addEventListener('click', () => {
      studio.exportPNG({
        bgMode: pngBg,
        scale: pngScale,
        filename: `${safeSlug(cfg.name)}-${pngBg}-${pngScale}x.png`
      });
      notify(`PNG ${pngScale}× (${pngBg}) berhasil diunduh`);
    });

    // 4. GLB & JSON
    const btnGlb = document.getElementById('btn-do-glb');
    btnGlb.addEventListener('click', async () => {
      const orig = btnGlb.textContent;
      btnGlb.textContent = 'Mengekspor 3D .GLB...';
      btnGlb.setAttribute('aria-disabled', 'true');
      try {
        const bytes = await studio.exportGLB(`${safeSlug(cfg.name)}.glb`);
        const kb = Math.round(bytes / 1024);
        notify(`Model 3D .GLB diekspor (${kb > 1024 ? (kb / 1024).toFixed(2) + ' MB' : kb + ' KB'})`);
      } catch (err) {
        notify(err.message || 'Gagal mengekspor .GLB');
      } finally {
        btnGlb.textContent = orig;
        btnGlb.removeAttribute('aria-disabled');
      }
    });

    document.getElementById('btn-copy-link').addEventListener('click', async () => {
      try {
        const slim = { ...cfg, customLogo: '' };
        const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(slim)))));
        const base = global.location.origin === 'null' ? global.location.href.split('#')[0] : global.location.origin + global.location.pathname;
        if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(`${base}#cfg=${encoded}`);
        else global.location.hash = `cfg=${encoded}`;
        notify('Link konfigurasi disalin');
      } catch (e) { notify('Gagal menyalin link'); }
    });

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = `${safeSlug(cfg.name)}.json`;
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify('File JSON diunduh');
    });

    document.getElementById('input-import-json').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          // Support both single character JSON and episode-cast.json!
          if (parsed.cast && typeof parsed.cast === 'object') {
            const entries = Object.values(parsed.cast);
            if (entries.length) {
              cfg = BS.sanitizeConfig(entries[0]);
              applyAll(true, true, true);
              notify(`Memuat karakter pertama dari episode-cast.json (${entries.length} tokoh)`);
            }
          } else {
            cfg = BS.sanitizeConfig(parsed);
            applyAll(true, true, true);
            notify(`Konfigurasi "${cfg.name}" dimuat`);
          }
          exportDialog.close();
        } catch (err) {
          notify('File JSON tidak valid');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // ---- Initial Render ----
    applyAll(true, false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
  else initApp();
})(window);
