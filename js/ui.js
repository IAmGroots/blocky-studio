/* ==========================================================================
   Blocky Character Studio 3D v1.0 — Interactive UI, Cast Lineup & Video Export
   ========================================================================== */
(function (global) {
  'use strict';

  const BS = (global.BlockyStudio = global.BlockyStudio || {});

  const STORAGE_DRAFT = 'blocky-studio-draft-v1';
  const STORAGE_SLOTS = 'blocky-studio-slots-v1';
  const LEGACY_STORAGE_DRAFT = 'blocky-studio-draft-v3';
  const LEGACY_STORAGE_SLOTS = 'blocky-studio-slots-v2';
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
    BS._activeStudio = studio;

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

    function parseHashConfig() {
      try {
        const hash = global.location.hash || '';
        const match = hash.match(/cfg=([^&]+)/);
        if (match && match[1]) {
          const jsonStr = decodeURIComponent(escape(atob(decodeURIComponent(match[1]))));
          return BS.sanitizeConfig(JSON.parse(jsonStr));
        }
      } catch (e) {}
      return null;
    }

    function loadInitialConfig() {
      const fromHash = parseHashConfig();
      if (fromHash) return fromHash;
      try {
        const saved = localStorage.getItem(STORAGE_DRAFT) || localStorage.getItem(LEGACY_STORAGE_DRAFT);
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

    function normalizeHex(raw) {
      if (typeof raw !== 'string') return null;
      const clean = raw.trim().replace(/^#/, '');
      if (/^[0-9a-fA-F]{3}$/.test(clean)) {
        return '#' + clean.split('').map((c) => c + c).join('').toLowerCase();
      }
      if (/^[0-9a-fA-F]{6}$/.test(clean)) {
        return '#' + clean.toLowerCase();
      }
      return null;
    }

    function applyColorValue(key, rawHex, immediateHistory = false) {
      const hex = normalizeHex(rawHex);
      if (!hex || !(key in cfg)) return false;
      cfg[key] = hex;
      // Auto-enable paired visual options so picking a color always gives immediate feedback!
      if (key === 'eyeColorR' && !cfg.heterochromia) cfg.heterochromia = true;
      if (key === 'hairHighlight' && !cfg.hairTwoTone) cfg.hairTwoTone = true;
      if (key === 'blushColor' && (!cfg.blushIntensity || cfg.blushIntensity <= 0)) cfg.blushIntensity = 45;
      applyAll(false, true, immediateHistory);
      return true;
    }

    function syncUI() {
      const nameInput = document.getElementById('char-name');
      if (nameInput.value !== cfg.name) nameInput.value = cfg.name;

      document.querySelectorAll('[data-bind]').forEach((el) => {
        const key = el.dataset.bind;
        if (!(key in cfg)) return;
        if (el.type === 'checkbox') el.checked = Boolean(cfg[key]);
        else if (el.type === 'color') {
          const hex = normalizeHex(String(cfg[key])) || '#000000';
          if (el.value.toLowerCase() !== hex) el.value = hex;
        } else if (el.value !== String(cfg[key])) el.value = String(cfg[key]);
      });

      document.querySelectorAll('.color-trigger[data-color-trigger]').forEach((btn) => {
        const key = btn.dataset.colorTrigger;
        if (!(key in cfg)) return;
        const hex = normalizeHex(String(cfg[key])) || '#000000';
        btn.style.setProperty('--sw-fill', hex);
        btn.dataset.val = hex;
        btn.title = `${btn.dataset.label || key}: ${hex.toUpperCase()}`;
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
          applyColorValue(key, hex, true);
        });
        row.appendChild(btn);
      });
    });

    // ---- Inspector & Built-In Studio HSV / HEX / Swatch Color Picker Popover ----
    // Works 100% reliably across all browsers AND embedded webviews (never blocked by OS dialogs!)
    const inspector = document.getElementById('inspector');
    const cpPopover = document.getElementById('studio-color-popover');
    const cpDot = document.getElementById('cp-dot');
    const cpTitle = document.getElementById('cp-title');
    const cpClose = document.getElementById('cp-close');
    const cpSvWrap = document.getElementById('cp-sv-wrap');
    const cpSvCanvas = document.getElementById('cp-sv-canvas');
    const cpSvCtx = cpSvCanvas.getContext('2d');
    const cpSvThumb = document.getElementById('cp-sv-thumb');
    const cpHue = document.getElementById('cp-hue');
    const cpHexInput = document.getElementById('cp-hex-input');
    const cpEyeDropper = document.getElementById('cp-eyedropper');
    const cpSwatches = document.getElementById('cp-swatches');
    const hasNativePopover = typeof cpPopover?.showPopover === 'function';

    let activeColorInput = null;
    let activeColorKey = null;
    let pickerWasOpenFor = null;
    let cpH = 180, cpS = 0.85, cpV = 0.72;

    if ('EyeDropper' in global) cpEyeDropper.hidden = false;

    function hexToHsv(hex) {
      const n = normalizeHex(hex) || '#14b8b2';
      const r = parseInt(n.slice(1, 3), 16) / 255;
      const g = parseInt(n.slice(3, 5), 16) / 255;
      const b = parseInt(n.slice(5, 7), 16) / 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const d = max - min;
      let h = cpH;
      if (d > 1e-5) {
        if (max === r) h = 60 * (((g - b) / d) % 6);
        else if (max === g) h = 60 * ((b - r) / d + 2);
        else h = 60 * ((r - g) / d + 4);
        if (h < 0) h += 360;
      }
      const s = max === 0 ? 0 : d / max;
      return { h: Math.round(h) % 360, s, v: max };
    }

    function hsvToHex(h, s, v) {
      const hh = ((h % 360) + 360) % 360;
      const c = v * s;
      const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
      const m = v - c;
      let r = 0, g = 0, b = 0;
      if (hh < 60) { r = c; g = x; }
      else if (hh < 120) { r = x; g = c; }
      else if (hh < 180) { g = c; b = x; }
      else if (hh < 240) { g = x; b = c; }
      else if (hh < 300) { r = x; b = c; }
      else { r = c; b = x; }
      const toHex = (u) => Math.round((u + m) * 255).toString(16).padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    function isColorPickerOpen() {
      if (!cpPopover) return false;
      return hasNativePopover ? cpPopover.matches(':popover-open') : cpPopover.classList.contains('cp-open-fallback');
    }

    function closeColorPicker() {
      if (!cpPopover) return;
      if (activeColorInput) activeColorInput.classList.remove('cp-active');
      activeColorInput = null;
      activeColorKey = null;
      if (hasNativePopover) {
        if (cpPopover.matches(':popover-open')) cpPopover.hidePopover();
      } else {
        cpPopover.classList.remove('cp-open-fallback');
      }
    }

    function drawSvCanvas() {
      const W = cpSvCanvas.width, H = cpSvCanvas.height;
      cpSvCtx.fillStyle = `hsl(${cpH}, 100%, 50%)`;
      cpSvCtx.fillRect(0, 0, W, H);
      const wg = cpSvCtx.createLinearGradient(0, 0, W, 0);
      wg.addColorStop(0, '#ffffff');
      wg.addColorStop(1, 'rgba(255,255,255,0)');
      cpSvCtx.fillStyle = wg;
      cpSvCtx.fillRect(0, 0, W, H);
      const bg = cpSvCtx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, 'rgba(0,0,0,0)');
      bg.addColorStop(1, '#000000');
      cpSvCtx.fillStyle = bg;
      cpSvCtx.fillRect(0, 0, W, H);
    }

    function renderPickerControls(hex) {
      const n = normalizeHex(hex) || '#14b8b2';
      drawSvCanvas();
      cpSvThumb.style.left = `${(cpS * 100).toFixed(2)}%`;
      cpSvThumb.style.top = `${((1 - cpV) * 100).toFixed(2)}%`;
      cpHue.value = String(Math.round(cpH));
      cpDot.style.background = n;
      if (document.activeElement !== cpHexInput) cpHexInput.value = n.toUpperCase();
      cpSwatches.querySelectorAll('.swatch-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.val.toLowerCase() === n);
      });
    }

    function resolveColorLabel(inputEl, key) {
      const parentLabel = inputEl.closest('label');
      if (parentLabel) {
        const span = parentLabel.querySelector('span');
        if (span && span.textContent.trim()) return span.textContent.trim();
      }
      if (inputEl.id) {
        const linked = document.querySelector(`label[for="${inputEl.id}"]`);
        if (linked && linked.textContent.trim()) return linked.textContent.trim();
      }
      return inputEl.getAttribute('aria-label') || key;
    }

    function resolvePaletteForInput(inputEl, key) {
      const ctrl = inputEl.closest('.color-control[data-swatches]');
      if (ctrl && BS.SWATCHES[ctrl.dataset.swatches]) return BS.SWATCHES[ctrl.dataset.swatches];
      if (key === 'skin') return BS.SWATCHES.skin;
      if (key === 'hair' || key === 'hairHighlight') return BS.SWATCHES.hair;
      if (key === 'eyeColor' || key === 'eyeColorR') return BS.SWATCHES.eye;
      return BS.SWATCHES.vibrant;
    }

    function positionColorPicker(anchorEl) {
      const rect = anchorEl.getBoundingClientRect();
      const popW = 268;
      const popH = 304;
      const pad = 10;
      const vw = global.innerWidth;
      const vh = global.innerHeight;
      const inspRect = inspector.getBoundingClientRect();

      // Prefer docking just left of the inspector sidebar so the 3D character & controls stay clearly visible
      let left = inspRect.left - popW - 12;
      if (left < pad) left = Math.max(pad, Math.min(vw - popW - pad, rect.right - popW));
      let top = rect.top - 24;
      if (top + popH > vh - pad) top = vh - popH - pad;
      if (top < pad) top = pad;
      // On stacked mobile layout (inspector at bottom), position right above the clicked swatch
      if (vw <= 860) {
        left = Math.max(pad, Math.min(vw - popW - pad, rect.left + rect.width / 2 - popW / 2));
        top = rect.top - popH - 10;
        if (top < pad) top = Math.min(vh - popH - pad, rect.bottom + 8);
      }
      cpPopover.style.left = `${Math.round(left)}px`;
      cpPopover.style.top = `${Math.round(top)}px`;
    }

    // ---- Upgrade ALL 29 <input type="color"> into crisp native <button class="color-trigger"> controls ----
    // Prevents Chromium / embedded webview OS color-dialog blocking so 29/29 pickers open cleanly!
    const colorTriggerByKey = new Map();
    inspector.querySelectorAll('input[type="color"][data-bind]').forEach((inp) => {
      const key = inp.dataset.bind;
      if (!key || !(key in cfg)) return;
      const origId = inp.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-trigger';
      btn.dataset.colorTrigger = key;
      const lbl = resolveColorLabel(inp, key);
      btn.dataset.label = lbl;
      btn.setAttribute('aria-label', `Pilih ${lbl}`);
      const fill = document.createElement('span');
      fill.className = 'color-trigger-fill';
      btn.appendChild(fill);
      if (origId) {
        inp.id = `${origId}-native`;
        btn.id = origId;
      }
      inp.classList.add('sr-only');
      inp.tabIndex = -1;
      inp.setAttribute('aria-hidden', 'true');
      inp.parentNode.insertBefore(btn, inp);
      colorTriggerByKey.set(key, btn);
    });

    function openColorPicker(triggerEl) {
      const key = triggerEl.dataset.colorTrigger || triggerEl.dataset.bind;
      if (!key || !(key in cfg)) return;
      const anchor = triggerEl.classList.contains('color-trigger') ? triggerEl : (colorTriggerByKey.get(key) || triggerEl);
      if (activeColorInput && activeColorInput !== anchor) activeColorInput.classList.remove('cp-active');
      activeColorInput = anchor;
      activeColorKey = key;
      activeColorInput.classList.add('cp-active');

      const curHex = normalizeHex(String(cfg[key] || anchor.dataset.val)) || '#14b8b2';
      const hsv = hexToHsv(curHex);
      cpH = hsv.h;
      cpS = hsv.s;
      cpV = hsv.v;

      cpTitle.textContent = anchor.dataset.label || resolveColorLabel(anchor, key);
      const pal = resolvePaletteForInput(anchor, key);
      cpSwatches.replaceChildren();
      pal.forEach((hex) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'swatch-btn';
        b.dataset.val = hex;
        b.style.setProperty('--sw', hex);
        b.title = hex;
        b.setAttribute('aria-label', `Pilih ${hex}`);
        b.addEventListener('click', () => {
          const next = hexToHsv(hex);
          cpH = next.h; cpS = next.s; cpV = next.v;
          applyColorValue(activeColorKey, hex, true);
          renderPickerControls(hex);
        });
        cpSwatches.appendChild(b);
      });

      renderPickerControls(curHex);
      positionColorPicker(anchor);

      if (hasNativePopover) {
        if (!cpPopover.matches(':popover-open')) cpPopover.showPopover();
      } else {
        cpPopover.classList.add('cp-open-fallback');
      }
    }

    function updateSvFromPointer(e, immediateHistory) {
      if (!activeColorKey) return;
      const r = cpSvWrap.getBoundingClientRect();
      cpS = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      cpV = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / Math.max(1, r.height)));
      const hex = hsvToHex(cpH, cpS, cpV);
      applyColorValue(activeColorKey, hex, immediateHistory);
      renderPickerControls(hex);
    }

    let svDragging = false;
    cpSvWrap.addEventListener('pointerdown', (e) => {
      svDragging = true;
      cpSvWrap.setPointerCapture(e.pointerId);
      updateSvFromPointer(e, false);
    });
    cpSvWrap.addEventListener('pointermove', (e) => {
      if (svDragging) updateSvFromPointer(e, false);
    });
    cpSvWrap.addEventListener('pointerup', (e) => {
      if (!svDragging) return;
      svDragging = false;
      updateSvFromPointer(e, true);
    });
    cpSvWrap.addEventListener('pointercancel', () => { svDragging = false; });
    cpSvWrap.addEventListener('keydown', (e) => {

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (!activeColorKey) return;
        e.preventDefault();
        const step = e.shiftKey ? 0.1 : 0.03;
        if (e.key === 'ArrowLeft') cpS = Math.max(0, cpS - step);
        if (e.key === 'ArrowRight') cpS = Math.min(1, cpS + step);
        if (e.key === 'ArrowUp') cpV = Math.min(1, cpV + step);
        if (e.key === 'ArrowDown') cpV = Math.max(0, cpV - step);
        const hex = hsvToHex(cpH, cpS, cpV);
        applyColorValue(activeColorKey, hex, true);
        renderPickerControls(hex);
      }
    });

    const onHueChange = (commit) => {
      if (!activeColorKey) return;
      cpH = Number(cpHue.value) || 0;
      const hex = hsvToHex(cpH, cpS, cpV);
      applyColorValue(activeColorKey, hex, commit);
      renderPickerControls(hex);
    };
    cpHue.addEventListener('input', () => onHueChange(false));
    cpHue.addEventListener('change', () => onHueChange(true));

    cpHexInput.addEventListener('input', () => {
      if (!activeColorKey) return;
      const clean = cpHexInput.value.trim().replace(/^#/, '');
      if (/^[0-9a-fA-F]{6}$/.test(clean)) {
        const hex = '#' + clean.toLowerCase();
        const next = hexToHsv(hex);
        cpH = next.h; cpS = next.s; cpV = next.v;
        applyColorValue(activeColorKey, hex, false);
        renderPickerControls(hex);
      }
    });
    cpHexInput.addEventListener('change', () => {
      if (!activeColorKey) return;
      const hex = normalizeHex(cpHexInput.value);
      if (hex) {
        const next = hexToHsv(hex);
        cpH = next.h; cpS = next.s; cpV = next.v;
        applyColorValue(activeColorKey, hex, true);
        renderPickerControls(hex);
      } else {
        cpHexInput.value = String(cfg[activeColorKey] || '#14B8B2').toUpperCase();
      }
    });

    cpEyeDropper.addEventListener('click', async () => {
      if (!activeColorKey || !('EyeDropper' in global)) return;
      try {
        const result = await new global.EyeDropper().open();
        const hex = normalizeHex(result.sRGBHex);
        if (hex) {
          const next = hexToHsv(hex);
          cpH = next.h; cpS = next.s; cpV = next.v;
          applyColorValue(activeColorKey, hex, true);
          renderPickerControls(hex);
        }
      } catch (err) {}
    });

    cpClose.addEventListener('click', closeColorPicker);

    if (hasNativePopover) {
      cpPopover.addEventListener('toggle', (e) => {
        if (e.newState === 'closed') {
          if (activeColorInput) activeColorInput.classList.remove('cp-active');
          activeColorInput = null;
          activeColorKey = null;
        }
      });
    } else {
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isColorPickerOpen()) closeColorPicker();
      });
    }

    // Keep outside-click fallback aware of .color-trigger buttons
    document.addEventListener('pointerdown', (e) => {
      pickerWasOpenFor = isColorPickerOpen() ? activeColorInput : null;
      if (!hasNativePopover && isColorPickerOpen() && !cpPopover.contains(e.target) && !e.target.closest('.color-trigger, .hex-readout, label')) {
        closeColorPicker();
      }
    }, true);

    global.addEventListener('resize', () => {
      if (isColorPickerOpen() && activeColorInput) positionColorPicker(activeColorInput);
    });
    inspector.addEventListener('scroll', () => {
      if (isColorPickerOpen() && activeColorInput) positionColorPicker(activeColorInput);
    }, true);

    // ---- Inspector Bindings ----

    function handleBoundField(el, isCommit) {
      const key = el.dataset.bind;
      if (!key || !(key in cfg)) return;
      if (el.type === 'checkbox') {
        cfg[key] = el.checked;
        applyAll(el.dataset.rebake === 'true', true, true);
      } else if (el.type === 'range') {
        cfg[key] = Number(el.value);
        applyAll(false, true, isCommit);
      } else if (el.type === 'color') {
        applyColorValue(key, el.value, isCommit);
        if (activeColorInput === el && isColorPickerOpen()) {
          const next = hexToHsv(el.value);
          cpH = next.h; cpS = next.s; cpV = next.v;
          renderPickerControls(el.value);
        }
      } else {
        cfg[key] = el.value;
        applyAll(false, true, isCommit);
      }
    }

    inspector.addEventListener('input', (e) => handleBoundField(e.target, false));
    inspector.addEventListener('change', (e) => handleBoundField(e.target, true));

    // Open Studio Color Picker Popover for ANY of the 29 <input type="color"> elements (or hex badge)!
    inspector.addEventListener('click', (e) => {
      // Open Studio Color Picker Popover for ANY of the 29 color triggers (or hex badge)!
      const hexBadge = e.target.closest('.hex-readout[data-hex-for]');
      if (hexBadge) {
        const linked = colorTriggerByKey.get(hexBadge.dataset.hexFor);
        if (linked) {
          e.preventDefault();
          if (pickerWasOpenFor === linked) {
            pickerWasOpenFor = null;
            closeColorPicker();
          } else {
            pickerWasOpenFor = null;
            openColorPicker(linked);
          }
          return;
        }
      }

      const colorBtn = e.target.closest('.color-trigger[data-color-trigger]');
      if (colorBtn) {
        e.preventDefault();
        if (pickerWasOpenFor === colorBtn) {
          pickerWasOpenFor = null;
          closeColorPicker();
        } else {
          pickerWasOpenFor = null;
          openColorPicker(colorBtn);
        }
        return;
      }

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
      // Set authentic base shirt color when selecting themed costumes (while keeping Warna Baju Utama 100% editable!)
      if (key === 'costume') {
        if (val === 'seragam_sd' || val === 'seragam_smp' || val === 'seragam_sma' || val === 'koki') cfg.shirt = '#f8fafc';
        else if (val === 'astronot') cfg.shirt = '#f1f5f9';
        else if (val === 'armor') cfg.shirt = '#334155';
        else if (val === 'polisi') cfg.shirt = '#a18868';
        else if (val === 'ojol') cfg.shirt = '#10b981';
      }
      applyAll(grid.dataset.rebake === 'true', true, true);
    });

    inspector.addEventListener('keydown', (e) => {
      const colorEl = e.target.closest('input[type="color"][data-bind]');
      if (colorEl && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        openColorPicker(colorEl);
      }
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

    // ---- Socket Gizmo & Custom .GLB Prop Studio Manager ----
    let selectedSocket = 'rightHand';
    const socketTargetGrid = document.getElementById('socket-target-grid');
    const socketStatusEl = document.getElementById('socket-prop-status');
    const socketTransformWrap = document.getElementById('socket-transform-wrap');
    const showSocketsToggle = document.getElementById('t-showSockets');
    const spInputs = {
      scale: document.getElementById('r-sp-scale'),
      x: document.getElementById('r-sp-x'),
      y: document.getElementById('r-sp-y'),
      z: document.getElementById('r-sp-z'),
      rx: document.getElementById('r-sp-rx'),
      ry: document.getElementById('r-sp-ry'),
      rz: document.getElementById('r-sp-rz')
    };
    const spVals = {
      scale: document.getElementById('v-sp-scale'),
      x: document.getElementById('v-sp-x'),
      y: document.getElementById('v-sp-y'),
      z: document.getElementById('v-sp-z'),
      rx: document.getElementById('v-sp-rx'),
      ry: document.getElementById('v-sp-ry'),
      rz: document.getElementById('v-sp-rz')
    };

    function syncSocketUI() {
      const state = studio.getSocketPropState(selectedSocket);
      const all = studio.getAllSocketPropSummary();
      const nodeDef = (BS.SOCKET_DEFS || []).find((d) => d.key === selectedSocket);
      const nodeName = nodeDef ? nodeDef.nodeName : selectedSocket;

      if (state) {
        socketStatusEl.innerHTML = `Aktif di <code>${nodeName}</code>: <strong>${state.name}</strong>` + (all.length > 1 ? ` (+${all.length - 1} socket lain)` : '');
        socketTransformWrap.classList.remove('is-empty');
        const tr = state.transform;
        spInputs.scale.value = tr.scale.toFixed(2);
        spInputs.x.value = tr.x.toFixed(2);
        spInputs.y.value = tr.y.toFixed(2);
        spInputs.z.value = tr.z.toFixed(2);
        spInputs.rx.value = String(tr.rx);
        spInputs.ry.value = String(tr.ry);
        spInputs.rz.value = String(tr.rz);
        spVals.scale.textContent = `${tr.scale.toFixed(2)}×`;
        spVals.x.textContent = tr.x.toFixed(2);
        spVals.y.textContent = tr.y.toFixed(2);
        spVals.z.textContent = tr.z.toFixed(2);
        spVals.rx.textContent = `${tr.rx}°`;
        spVals.ry.textContent = `${tr.ry}°`;
        spVals.rz.textContent = `${tr.rz}°`;
      } else {
        const extraNote = all.length ? ` • Terisi: ${all.map((s) => s.socketName).join(', ')}` : '';
        socketStatusEl.innerHTML = `Socket <code>${nodeName}</code> — belum ada prop custom${extraNote}`;
        socketTransformWrap.classList.add('is-empty');
        spInputs.scale.value = '1.00'; spVals.scale.textContent = '1.00×';
        ['x', 'y', 'z'].forEach((k) => { spInputs[k].value = '0'; spVals[k].textContent = '0.00'; });
        ['rx', 'ry', 'rz'].forEach((k) => { spInputs[k].value = '0'; spVals[k].textContent = '0°'; });
      }
    }

    showSocketsToggle.addEventListener('change', () => {
      studio.setShowSockets(showSocketsToggle.checked);
      studio.setHighlightSocket(selectedSocket);
      notify(showSocketsToggle.checked ? 'Gizmo 9 Socket (X/Y/Z) ditampilkan' : 'Gizmo Socket disembunyikan');
    });

    socketTargetGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.chip[data-socket]');
      if (!btn) return;
      selectedSocket = btn.dataset.socket;
      socketTargetGrid.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      studio.setHighlightSocket(selectedSocket);
      syncSocketUI();
    });

    document.getElementById('input-socket-glb').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const info = await studio.loadCustomPropGLB(selectedSocket, file);
        syncSocketUI();
        updatePolyHUD();
        notify(`Prop "${info.name}" dipasang di ${selectedSocket}`);
      } catch (err) {
        notify(err.message || 'Gagal memuat prop .GLB');
      }
      e.target.value = '';
    });

    document.getElementById('btn-socket-demo').addEventListener('click', () => {
      studio.attachDemoProp(selectedSocket);
      if (!showSocketsToggle.checked) {
        showSocketsToggle.checked = true;
        studio.setShowSockets(true);
      }
      studio.setHighlightSocket(selectedSocket);
      syncSocketUI();
      updatePolyHUD();
      notify(`Tes Kubus Prop dipasang di socket ${selectedSocket}`);
    });

    document.getElementById('btn-socket-clear').addEventListener('click', () => {
      const cleared = studio.clearSocketProp(selectedSocket);
      syncSocketUI();
      updatePolyHUD();
      notify(cleared ? `Prop di socket ${selectedSocket} dihapus` : `Socket ${selectedSocket} sudah kosong`);
    });

    document.getElementById('btn-socket-reset').addEventListener('click', () => {
      studio.updateSocketPropTransform(selectedSocket, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1 });
      syncSocketUI();
      notify('Transform prop socket direset');
    });

    Object.entries(spInputs).forEach(([field, inp]) => {
      inp.addEventListener('input', () => {
        studio.updateSocketPropTransform(selectedSocket, { [field]: Number(inp.value) });
        syncSocketUI();
      });
    });

    document.getElementById('btn-socket-copy').addEventListener('click', async () => {
      const st = studio.getSocketPropState(selectedSocket);
      const tr = st ? st.transform : { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1 };
      const code = `// Pasang objek 3D custom (mesh / gltf.scene) ke socket "${selectedSocket}"\n`
        + `actor.attach('${selectedSocket}', customMesh, {\n`
        + `  pos: [${tr.x.toFixed(2)}, ${tr.y.toFixed(2)}, ${tr.z.toFixed(2)}],\n`
        + `  rotDeg: [${tr.rx}, ${tr.ry}, ${tr.rz}],\n`
        + `  scale: ${tr.scale.toFixed(2)}\n`
        + `});`;
      try {
        await navigator.clipboard.writeText(code);
        notify(`Kode actor.attach('${selectedSocket}') disalin`);
      } catch (err) {
        notify('Gagal menyalin kode attach');
      }
    });
    syncSocketUI();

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
      notify('Dikembalikan ke Original (#11)');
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
        const stored = localStorage.getItem(STORAGE_SLOTS) || localStorage.getItem(LEGACY_STORAGE_SLOTS);
        const raw = JSON.parse(stored || '[]');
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
    let glbPose = 'a_pose';
    let glbScale = 'blender';
    let glbAnim = 'active';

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
    wireGroup('glb-pose-group', 'data-glb-pose', (v) => { glbPose = v; });
    wireGroup('glb-scale-group', 'data-glb-scale', (v) => { glbScale = v; });
    wireGroup('glb-anim-group', 'data-glb-anim', (v) => { glbAnim = v; });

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
      const payload = { version: BS.VERSION || '1.0', exportedAt: new Date().toISOString(), cast: castMap };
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
        + `// Opsional: tempel objek 3D custom ke salah satu dari 9 socket:\n`
        + `// actor.attach('rightHand', customPropMesh, { pos: [0, 0, 0], rotDeg: [0, 0, 0], scale: 1 });\n`
        + `// actor.sockets.headTop.add(customHatMesh);\n`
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

    // 4. GLB (Blender-Ready), Face Atlas, Blender Script & JSON
    const btnGlb = document.getElementById('btn-do-glb');
    btnGlb.addEventListener('click', async () => {
      const orig = btnGlb.textContent;
      btnGlb.textContent = 'Mengekspor 3D .GLB...';
      btnGlb.setAttribute('aria-disabled', 'true');
      try {
        const res = await studio.exportGLB({
          filename: `${safeSlug(cfg.name)}-${glbPose}.glb`,
          poseMode: glbPose,
          scaleMode: glbScale,
          animMode: glbAnim
        });
        const kb = Math.round(res.bytes / 1024);
        const sizeStr = kb > 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb} KB`;
        const clipNote = res.clipCount ? ` • ${res.clipCount} animasi` : '';
        notify(`.GLB diekspor (${sizeStr}${clipNote} • ${res.socketCount} socket)`);
      } catch (err) {
        notify(err.message || 'Gagal mengekspor .GLB');
      } finally {
        btnGlb.textContent = orig;
        btnGlb.removeAttribute('aria-disabled');
      }
    });

    document.getElementById('btn-export-atlas').addEventListener('click', () => {
      const info = studio.exportFaceAtlas(`${safeSlug(cfg.name)}-face-atlas-4x4.png`);
      notify(`Face Atlas ${info.width}×${info.height} (${info.cells} ekspresi/viseme) diunduh`);
    });

    document.getElementById('btn-export-blender-py').addEventListener('click', () => {
      studio.exportBlenderScript(`setup_${safeSlug(cfg.name)}_blender.py`);
      notify('Skrip Rig & Face Atlas Blender (.py) diunduh');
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

    // ---- Live #cfg= Hash Reload (supports pasting AI CLI preview links into an open tab!) ----
    global.addEventListener('hashchange', () => {
      const next = parseHashConfig();
      if (next) {
        cfg = next;
        applyAll(true, true, true);
        notify(`Karakter "${cfg.name}" dimuat dari link`);
      }
    });

    // ---- Initial Render ----
    applyAll(true, false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
  else initApp();
})(window);
