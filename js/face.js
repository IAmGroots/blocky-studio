/* ==========================================================================
   Blocky Character Studio 3D v1.0 — Mix & Match Face, Lip-Sync Visemes & Decals
   ========================================================================== */
(function (global) {
  'use strict';

  const BS = (global.BlockyStudio = global.BlockyStudio || {});

  function adjustHex(T, hex, factor) {
    const c = new T.Color(hex || '#ffffff');
    c.multiplyScalar(factor);
    return '#' + c.getHexString();
  }

  function drawStarPath(g, cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    g.beginPath();
    g.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      g.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      g.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    g.closePath();
  }

  function drawChestIcon(g, icon, cx, cy, size, fill, stroke) {
    if (!icon || icon === 'none') return;
    g.save();
    g.fillStyle = fill;
    g.strokeStyle = stroke;
    g.lineWidth = size * 0.14;
    g.lineJoin = 'round';
    if (icon === 'bintang') {
      drawStarPath(g, cx, cy, 5, size, size * 0.46);
      g.stroke();
      g.fill();
    } else if (icon === 'petir') {
      const s = size;
      g.beginPath();
      g.moveTo(cx + s * 0.18, cy - s);
      g.lineTo(cx - s * 0.65, cy + s * 0.10);
      g.lineTo(cx - s * 0.04, cy + s * 0.10);
      g.lineTo(cx - s * 0.24, cy + s);
      g.lineTo(cx + s * 0.65, cy - s * 0.12);
      g.lineTo(cx + s * 0.04, cy - s * 0.12);
      g.closePath();
      g.stroke();
      g.fill();
    } else if (icon === 'hati') {
      const s = size * 0.92;
      g.beginPath();
      g.moveTo(cx, cy + s * 0.85);
      g.bezierCurveTo(cx - s * 1.25, cy + s * 0.1, cx - s * 1.05, cy - s * 0.95, cx, cy - s * 0.28);
      g.bezierCurveTo(cx + s * 1.05, cy - s * 0.95, cx + s * 1.25, cy + s * 0.1, cx, cy + s * 0.85);
      g.closePath();
      g.stroke();
      g.fill();
    } else if (icon === 'mahkota') {
      const s = size * 0.9;
      g.beginPath();
      g.moveTo(cx - s * 0.95, cy + s * 0.65);
      g.lineTo(cx - s * 1.05, cy - s * 0.45);
      g.lineTo(cx - s * 0.42, cy + s * 0.05);
      g.lineTo(cx, cy - s * 0.72);
      g.lineTo(cx + s * 0.42, cy + s * 0.05);
      g.lineTo(cx + s * 1.05, cy - s * 0.45);
      g.lineTo(cx + s * 0.95, cy + s * 0.65);
      g.closePath();
      g.stroke();
      g.fill();
    } else if (icon === 'api') {
      const s = size * 0.95;
      g.beginPath();
      g.moveTo(cx, cy - s);
      g.bezierCurveTo(cx + s * 0.65, cy - s * 0.35, cx + s * 0.85, cy + s * 0.25, cx + s * 0.42, cy + s * 0.82);
      g.quadraticCurveTo(cx, cy + s * 1.02, cx - s * 0.42, cy + s * 0.82);
      g.bezierCurveTo(cx - s * 0.88, cy + s * 0.22, cx - s * 0.55, cy - s * 0.35, cx - s * 0.22, cy - s * 0.52);
      g.quadraticCurveTo(cx - s * 0.16, cy - s * 0.15, cx, cy - s);
      g.closePath();
      g.stroke();
      g.fill();
    } else if (icon === 'roket') {
      const s = size * 0.95;
      g.beginPath();
      g.moveTo(cx, cy - s);
      g.quadraticCurveTo(cx + s * 0.58, cy - s * 0.35, cx + s * 0.46, cy + s * 0.52);
      g.lineTo(cx + s * 0.82, cy + s * 0.84);
      g.lineTo(cx + s * 0.34, cy + s * 0.72);
      g.lineTo(cx - s * 0.34, cy + s * 0.72);
      g.lineTo(cx - s * 0.82, cy + s * 0.84);
      g.lineTo(cx - s * 0.46, cy + s * 0.52);
      g.quadraticCurveTo(cx - s * 0.58, cy - s * 0.35, cx, cy - s);
      g.closePath();
      g.stroke();
      g.fill();
      g.fillStyle = stroke;
      g.beginPath();
      g.arc(cx, cy - s * 0.14, s * 0.20, 0, Math.PI * 2);
      g.fill();
    } else if (icon === 'musik') {
      const s = size * 0.88;
      g.lineCap = 'round';
      g.beginPath();
      g.roundRect(cx - s * 0.46, cy - s * 0.84, s * 1.12, s * 0.26, s * 0.08);
      g.roundRect(cx - s * 0.46, cy - s * 0.84, s * 0.22, s * 1.32, s * 0.08);
      g.roundRect(cx + s * 0.44, cy - s * 0.84, s * 0.22, s * 1.18, s * 0.08);
      g.stroke();
      g.fill();
      [-0.54, 0.36].forEach((ox, idx) => {
        g.beginPath();
        g.ellipse(cx + s * ox, cy + s * (idx === 0 ? 0.52 : 0.38), s * 0.34, s * 0.25, -0.3, 0, Math.PI * 2);
        g.stroke();
        g.fill();
      });
    } else if (icon === 'tengkorak') {
      const s = size * 0.90;
      g.beginPath();
      g.arc(cx, cy - s * 0.14, s * 0.76, Math.PI * 0.88, Math.PI * 0.12, false);
      g.lineTo(cx + s * 0.46, cy + s * 0.78);
      g.lineTo(cx - s * 0.46, cy + s * 0.78);
      g.closePath();
      g.stroke();
      g.fill();
      g.fillStyle = stroke;
      g.beginPath();
      g.arc(cx - s * 0.28, cy - s * 0.12, s * 0.19, 0, Math.PI * 2);
      g.arc(cx + s * 0.28, cy - s * 0.12, s * 0.19, 0, Math.PI * 2);
      g.fill();
      g.fillRect(cx - s * 0.22, cy + s * 0.44, s * 0.10, s * 0.26);
      g.fillRect(cx - s * 0.05, cy + s * 0.44, s * 0.10, s * 0.26);
      g.fillRect(cx + s * 0.12, cy + s * 0.44, s * 0.10, s * 0.26);
    }
    g.restore();
  }

  // ---- Mix & Match Face + Lip-Sync Viseme + Eye Look-At Painter ----
  function paintFaceCanvas(T, canvas, cfg, state) {
    const g = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    g.clearRect(0, 0, W, H);
    g.save();
    g.scale(W / 1024, H / 1024);

    const el = (x, y, a, b, f) => {
      g.fillStyle = f;
      g.beginPath();
      g.ellipse(x, y, Math.max(1, a), Math.max(1, b), 0, 0, Math.PI * 2);
      g.fill();
    };
    const path = (d, f) => {
      g.fillStyle = f;
      g.fill(new Path2D(d));
    };

    const forceBlink = Boolean(state && state.blink);
    const lookX = Math.max(-1, Math.min(1, (state && state.lookX) || 0)) * 34;
    const lookY = Math.max(-1, Math.min(1, (state && state.lookY) || 0)) * 26;
    const activeViseme = (state && state.viseme && state.viseme !== 'auto')
      ? state.viseme
      : (cfg.viseme && cfg.viseme !== 'auto' ? cfg.viseme : null);

    const eyeShape = cfg.eyeShape || 'bulat';
    const browStyle = cfg.browStyle || 'normal';
    const mouthShape = cfg.mouthShape || 'antusias';
    const emote = cfg.faceEmote || 'none';

    const blushAlpha = Math.max(0, Math.min(1, (cfg.blushIntensity || 0) / 100)) * 0.65;
    const blushC = new T.Color(cfg.blushColor || '#eb5a5a');
    const blushRgba = `rgba(${Math.round(blushC.r * 255)},${Math.round(blushC.g * 255)},${Math.round(blushC.b * 255)},${blushAlpha.toFixed(3)})`;
    const hairCol = adjustHex(T, cfg.hair || '#1b1418', 0.92);

    // ---- Eyes, Cheeks, Eyebrows, Face Details ----
    [-1, 1].forEach((s) => {
      const x = 512 + s * 232;
      const irisDark = (s === 1 && cfg.heterochromia) ? (cfg.eyeColorR || '#2563eb') : (cfg.eyeColor || '#5a2f1d');
      const irisLight = adjustHex(T, irisDark, 1.55);

      // Blush (stronger when pouting)
      if (blushAlpha > 0.01 || emote === 'pout') {
        const bA = emote === 'pout' ? Math.max(blushAlpha, 0.45) : blushAlpha;
        el(x + s * 68, 725, 88, 46, `rgba(${Math.round(blushC.r * 255)},${Math.round(blushC.g * 255)},${Math.round(blushC.b * 255)},${bA.toFixed(3)})`);
      }

      // Eye bags (tired / begadang)
      if (cfg.eyeBags) {
        g.strokeStyle = 'rgba(72, 48, 86, 0.42)';
        g.lineWidth = 14;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(x, 636, 92, 0.24 * Math.PI, 0.76 * Math.PI);
        g.stroke();
      }

      // Freckles
      if (cfg.freckles) {
        g.fillStyle = 'rgba(130,68,42,0.48)';
        [[-32, -8], [0, 8], [32, -6], [-16, 18], [18, 16]].forEach(([fx, fy]) => {
          g.beginPath();
          g.arc(x + s * 66 + fx, 718 + fy, 6.5, 0, Math.PI * 2);
          g.fill();
        });
      }

      // Face Paint
      if (cfg.facePaint === 'sport') {
        g.fillStyle = '#1b1d24';
        g.fillRect(x - 62, 696, 124, 34);
      } else if (cfg.facePaint === 'tribal') {
        g.strokeStyle = cfg.hpAccent || '#14b8b2';
        g.lineWidth = 18;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x + s * 16, 706);
        g.lineTo(x + s * 116, 682);
        g.moveTo(x + s * 28, 744);
        g.lineTo(x + s * 112, 728);
        g.stroke();
      }

      // Tears comic emote
      if (emote === 'tears') {
        g.fillStyle = 'rgba(96, 200, 255, 0.85)';
        g.beginPath();
        g.roundRect(x - 36, 668, 72, 235, 30);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.65)';
        g.fillRect(x - 16, 688, 14, 175);
      }

      // Eyes rendering
      const closedRight = eyeShape === 'kedip' && s === 1;
      const closedBoth = forceBlink || eyeShape === 'ketawa';

      if (closedBoth || closedRight) {
        g.strokeStyle = '#2a1a1c';
        g.lineWidth = 34;
        g.lineCap = 'round';
        if (forceBlink && eyeShape !== 'ketawa' && !closedRight) {
          g.stroke(new Path2D(`M${x - 108} 552Q${x} 588 ${x + 108} 552`));
        } else {
          g.stroke(new Path2D(`M${x - 110} 562Q${x} 448 ${x + 110} 562`));
        }
      } else if (eyeShape === 'silang') {
        g.strokeStyle = '#2a1a1c';
        g.lineWidth = 34;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x - 86, 466); g.lineTo(x + 86, 626);
        g.moveTo(x + 86, 466); g.lineTo(x - 86, 626);
        g.stroke();
      } else if (eyeShape === 'spiral') {
        el(x, 542, 126, 146, '#ffffff');
        g.save();
        g.strokeStyle = '#2a1a1c';
        g.lineWidth = 18;
        g.lineCap = 'round';
        g.beginPath();
        for (let a = 0; a <= Math.PI * 5.4; a += 0.18) {
          const r = 8 + a * 6.4;
          const sx = x + Math.cos(a * s) * r;
          const sy = 544 + Math.sin(a * s) * r;
          if (a === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
        }
        g.stroke();
        g.restore();
      } else if (eyeShape === 'hati') {
        g.save();
        const hx = x + lookX * 0.45;
        const hy = 546 + lookY * 0.45;
        const hs = 118;
        g.beginPath();
        g.moveTo(hx, hy + hs * 0.92);
        g.bezierCurveTo(hx - hs * 1.38, hy + hs * 0.14, hx - hs * 1.15, hy - hs * 1.05, hx, hy - hs * 0.30);
        g.bezierCurveTo(hx + hs * 1.15, hy - hs * 1.05, hx + hs * 1.38, hy + hs * 0.14, hx, hy + hs * 0.92);
        g.closePath();
        g.fillStyle = '#e11d48';
        g.fill();
        g.lineWidth = 16;
        g.strokeStyle = '#4c0519';
        g.stroke();
        el(hx - 42, hy - 34, 20, 26, 'rgba(255,255,255,0.88)');
        g.restore();
      } else if (eyeShape === 'titik') {
        el(x + lookX * 0.7, 554 + lookY * 0.7, 36, 42, '#1c1518');
        el(x + lookX * 0.7 - 12, 536 + lookY * 0.7, 11, 13, '#ffffff');
      } else if (eyeShape === 'led') {
        g.fillStyle = '#0e1422';
        g.beginPath();
        g.roundRect(x - 120, 442, 240, 186, 46);
        g.fill();
        g.fillStyle = irisDark;
        g.beginPath();
        g.roundRect(x - 84 + lookX * 0.6, 480 + lookY * 0.5, 168, 108, 28);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.75)';
        g.fillRect(x - 58 + lookX * 0.6, 496 + lookY * 0.5, 44, 24);
      } else {
        const isAnime = eyeShape === 'anime';
        const eyeW = isAnime ? 132 : 126;
        const eyeH = isAnime ? 164 : 152;
        el(x, 535, eyeW, eyeH, '#2a1a1c');
        el(x, 543, eyeW - 13, eyeH - 13, '#ffffff');

        const px = x - s * 10 + lookX;
        const py = 556 + lookY;

        if (eyeShape === 'bintang') {
          el(px, py, 84, 102, irisDark);
          g.save();
          g.fillStyle = '#fde047';
          drawStarPath(g, px, py, 4, 62, 22);
          g.fill();
          g.restore();
          el(px - 28, py - 44, 22, 26, '#ffffff');
        } else if (eyeShape === 'kucing') {
          el(px, py, 86, 104, irisDark);
          el(px, py + 18, 68, 72, irisLight);
          // Sharp vertical feline slit pupil
          el(px, py, 19, 76, '#12090d');
          el(px - 28, py - 44, 24, 30, '#ffffff');
          el(px + 24, py + 40, 12, 14, '#ffffff');
        } else {
          el(px, py, 84, 104, irisDark);
          el(px, py + 20, 66, 74, irisLight);
          el(px, py - 2, 46, 60, '#140b0e');
          el(px - 30, py - 44, 30, 36, '#ffffff');
          el(px + 28, py + 42, 13, 15, '#ffffff');
        }

        // Half-lidded cool / sipit
        if (eyeShape === 'sipit') {
          g.save();
          g.fillStyle = cfg.skin || '#f4b78f';
          g.fillRect(x - 140, 368, 280, 148);
          g.strokeStyle = '#2a1a1c';
          g.lineWidth = 26;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x - 122, 516);
          g.lineTo(x + 122, 516);
          g.stroke();
          g.restore();
        }

        // Anime glossy eye shine emote
        if (emote === 'shine') {
          g.save();
          g.fillStyle = 'rgba(255,255,255,0.88)';
          g.beginPath();
          g.ellipse(x, 535, eyeW - 16, eyeH - 16, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(200,235,255,0.7)';
          g.beginPath();
          g.moveTo(x - 80, 440);
          g.lineTo(x + 40, 440);
          g.lineTo(x - 20, 630);
          g.lineTo(x - 110, 630);
          g.closePath();
          g.fill();
          g.restore();
        }

        // Eyelashes
        if (cfg.eyelashes && cfg.eyelashes !== 'none') {
          g.strokeStyle = '#1b1418';
          g.lineWidth = cfg.eyelashes === 'tebal' ? 22 : 14;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x + s * 98, 466);
          g.lineTo(x + s * 142, 434);
          g.moveTo(x + s * 112, 502);
          g.lineTo(x + s * 150, 484);
          g.stroke();
        }
      }

      // Eyebrows
      g.save();
      g.translate(x, 330);
      g.scale(s, 1);
      if (browStyle === 'galak') {
        g.rotate(-0.24);
        path('M-132 55 Q-10 -25 130 -18 Q145 14 118 32 Q-5 20 -112 96 Q-145 92 -132 55Z', hairCol);
      } else if (browStyle === 'sedih') {
        g.rotate(0.24);
        path('M-125 35 Q-15 -35 125 -15 Q138 14 115 26 Q-5 15 -105 68 Q-135 66 -125 35Z', hairCol);
      } else if (browStyle === 'terkejut') {
        g.translate(0, -48);
        path('M-120 50 Q0 -55 120 12 Q132 36 108 46 Q0 -12 -102 74 Q-130 74 -120 50Z', hairCol);
      } else if (browStyle === 'tebal') {
        path('M-135 55 Q-15 -68 136 -30 Q154 12 122 36 Q-5 18 -106 96 Q-148 96 -135 55Z', hairCol);
      } else if (browStyle === 'tipis') {
        g.strokeStyle = hairCol;
        g.lineWidth = 24;
        g.lineCap = 'round';
        g.stroke(new Path2D('M-118 52 Q-10 -32 118 -8'));
      } else {
        path('M-125 45 Q-20 -55 130 -25 Q145 5 120 20 Q-5 5 -105 80 Q-140 80 -125 45Z', hairCol);
      }
      g.restore();
    });

    // Mole & Scar
    if (cfg.mole) {
      el(670, 742, 13, 13, '#3b241c');
    }
    if (cfg.scar) {
      g.save();
      g.strokeStyle = '#b45353';
      g.lineWidth = 14;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(238, 412);
      g.lineTo(298, 692);
      g.stroke();
      g.lineWidth = 8;
      [480, 540, 600].forEach((sy, idx) => {
        const sx = 252 + idx * 14;
        g.beginPath();
        g.moveTo(sx - 24, sy + 6);
        g.lineTo(sx + 24, sy - 6);
        g.stroke();
      });
      g.restore();
    }

    // Bandaid
    if (cfg.bandaid === 'pipi' || cfg.bandaid === 'hidung') {
      g.save();
      if (cfg.bandaid === 'pipi') {
        g.translate(230, 725);
        g.rotate(-0.26);
      } else {
        g.translate(512, 622);
        g.rotate(-0.04);
      }
      const bw = cfg.bandaid === 'hidung' ? 175 : 148;
      const bh = 62;
      g.fillStyle = '#f6d5b0';
      g.strokeStyle = '#c99766';
      g.lineWidth = 8;
      g.beginPath();
      g.roundRect(-bw / 2, -bh / 2, bw, bh, 24);
      g.fill();
      g.stroke();
      g.fillStyle = '#fae6cf';
      g.fillRect(-32, -22, 64, 44);
      g.restore();
    }

    // Sweat drop / Angry Vein emotes
    if (emote === 'sweat') {
      g.save();
      g.translate(822, 345);
      path('M0 -72 C36 -10 54 32 54 64 C54 100 30 124 0 124 C-30 124 -54 100 -54 64 C-54 32 -36 -10 0 -72Z', '#60c8ff');
      g.strokeStyle = '#1e5f99';
      g.lineWidth = 12;
      g.stroke(new Path2D('M0 -72 C36 -10 54 32 54 64 C54 100 30 124 0 124 C-30 124 -54 100 -54 64 C-54 32 -36 -10 0 -72Z'));
      el(-18, 48, 12, 26, 'rgba(255,255,255,0.85)');
      g.restore();
    } else if (emote === 'vein') {
      g.save();
      g.translate(804, 248);
      g.strokeStyle = '#ef4444';
      g.lineWidth = 22;
      g.lineCap = 'round';
      g.stroke(new Path2D('M-56 -22 Q-18 -18 -22 -56 M56 -22 Q18 -18 22 -56 M-56 22 Q-18 18 -22 56 M56 22 Q18 18 22 56'));
      g.restore();
    } else if (emote === 'blush_lines') {
      g.save();
      g.strokeStyle = 'rgba(239, 68, 68, 0.78)';
      g.lineWidth = 11;
      g.lineCap = 'round';
      [195, 228, 261, 478, 512, 546, 762, 795, 828].forEach((bx, idx) => {
        const by = idx >= 3 && idx <= 5 ? 656 : 700;
        g.beginPath();
        g.moveTo(bx + 12, by - 26);
        g.lineTo(bx - 12, by + 26);
        g.stroke();
      });
      g.restore();
    } else if (emote === 'gloom') {
      g.save();
      const gr = g.createLinearGradient(0, 70, 0, 390);
      gr.addColorStop(0, 'rgba(30, 41, 82, 0.75)');
      gr.addColorStop(1, 'rgba(30, 41, 82, 0)');
      g.fillStyle = gr;
      g.fillRect(100, 70, 824, 310);
      g.strokeStyle = 'rgba(30, 58, 138, 0.78)';
      g.lineWidth = 12;
      g.lineCap = 'round';
      for (let gx = 164; gx <= 860; gx += 46) {
        const len = 175 + ((gx * 17) % 95);
        g.beginPath();
        g.moveTo(gx, 88);
        g.lineTo(gx, 88 + len);
        g.stroke();
      }
      g.restore();
    } else if (emote === 'sparkle') {
      g.save();
      [[168, 430, 42, '#fde047'], [858, 420, 46, '#fde047'], [208, 725, 28, '#ffffff'], [822, 718, 30, '#ffffff']].forEach(([sx, sy, sr, sc]) => {
        g.fillStyle = sc;
        drawStarPath(g, sx, sy, 4, sr, sr * 0.28);
        g.fill();
      });
      g.restore();
    }

    // Facial Hair (under/around mouth)
    if (cfg.facialHair === 'brewok' || cfg.facialHair === 'janggut') {
      g.fillStyle = hairCol;
      if (cfg.facialHair === 'brewok') {
        path('M280 770 Q512 815 744 770 Q724 985 512 1005 Q300 985 280 770Z', hairCol);
      } else {
        path('M426 882 Q512 910 598 882 Q582 996 512 1008 Q442 996 426 882Z', hairCol);
      }
    }

    // ---- Mouth OR Lip-Sync Viseme ----
    if (activeViseme) {
      drawVisemeMouth(g, el, path, activeViseme);
    } else {
      drawExpressionMouth(g, el, path, mouthShape, emote === 'pout');
    }

    // Mustache (drawn cleanly above mouth)
    if (cfg.facialHair === 'kumis' || cfg.facialHair === 'brewok') {
      path('M512 732 Q445 688 355 758 Q438 784 512 756 Q586 784 669 758 Q579 688 512 732Z', hairCol);
    }

    g.restore();
  }

  function drawVisemeMouth(g, el, path, viseme) {
    if (viseme === 'rest' || viseme === 'MBP') {
      g.strokeStyle = '#4a1220';
      g.lineWidth = viseme === 'MBP' ? 32 : 26;
      g.lineCap = 'round';
      g.stroke(new Path2D(viseme === 'MBP' ? 'M412 816 L612 816' : 'M418 806 Q512 848 606 806'));
      return;
    }
    if (viseme === 'FV') {
      const m = 'M410 784 L614 784 Q608 848 512 850 Q416 848 410 784Z';
      path(m, '#4a1220');
      g.fillStyle = '#ffffff';
      g.fillRect(422, 784, 180, 34);
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 14;
      g.stroke(new Path2D(m));
      return;
    }
    if (viseme === 'SZ') {
      const m = 'M394 788 Q512 778 630 788 Q626 846 512 848 Q398 846 394 788Z';
      path(m, '#ffffff');
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 16;
      g.stroke(new Path2D(m));
      g.lineWidth = 9;
      g.stroke(new Path2D('M412 818 L612 818'));
      return;
    }
    if (viseme === 'L') {
      const m = 'M402 770 Q512 752 622 770 Q616 882 512 888 Q408 882 402 770Z';
      path(m, '#4a1220');
      g.save();
      g.clip(new Path2D(m));
      g.fillStyle = '#ffffff';
      g.fillRect(400, 750, 224, 34);
      el(512, 818, 68, 42, '#ef6a78');
      g.restore();
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 14;
      g.stroke(new Path2D(m));
      return;
    }
    if (viseme === 'WQ') {
      el(512, 828, 36, 42, '#4a1220');
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 16;
      g.beginPath();
      g.ellipse(512, 828, 36, 42, 0, 0, Math.PI * 2);
      g.stroke();
      return;
    }
    if (viseme === 'O' || viseme === 'U') {
      const rx = viseme === 'U' ? 54 : 84;
      const ry = viseme === 'U' ? 66 : 98;
      el(512, 826, rx, ry, '#4a1220');
      el(512, 868, rx * 0.62, ry * 0.4, '#e8626c');
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 15;
      g.beginPath();
      g.ellipse(512, 826, rx, ry, 0, 0, Math.PI * 2);
      g.stroke();
      return;
    }
    if (viseme === 'I' || viseme === 'E') {
      const h = viseme === 'E' ? 96 : 64;
      const m = `M384 772 Q512 756 640 772 Q634 ${772 + h} 512 ${778 + h} Q390 ${772 + h} 384 772Z`;
      path(m, '#4a1220');
      g.save();
      g.clip(new Path2D(m));
      g.fillStyle = '#ffffff';
      g.fillRect(380, 756, 264, 42);
      el(512, 784 + h, 96, 46, '#e8626c');
      g.restore();
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 14;
      g.stroke(new Path2D(m));
      return;
    }
    // Default open 'A'
    const m = 'M378 748 Q512 724 646 748 Q640 936 512 942 Q384 936 378 748Z';
    path(m, '#4a1220');
    g.save();
    g.clip(new Path2D(m));
    g.fillStyle = '#ffffff';
    g.fillRect(376, 722, 272, 62);
    el(512, 932, 108, 68, '#e8626c');
    g.restore();
    g.strokeStyle = '#2a0d14';
    g.lineWidth = 14;
    g.stroke(new Path2D(m));
  }

  function drawExpressionMouth(g, el, path, mode, isPout) {
    if (isPout) {
      g.strokeStyle = '#4a1220';
      g.lineWidth = 26;
      g.lineCap = 'round';
      g.stroke(new Path2D('M446 822 Q512 786 578 822'));
      return;
    }
    if (mode === 'antusias' || mode === 'ketawa') {
      const mouth = mode === 'ketawa'
        ? 'M355 738 Q512 708 669 738 Q664 950 512 956 Q360 950 355 738Z'
        : 'M380 750 Q512 725 644 750 Q640 925 512 930 Q384 925 380 750Z';
      path(mouth, '#4a1220');
      g.save();
      g.clip(new Path2D(mouth));
      g.fillStyle = '#ffffff';
      g.fillRect(350, 710, 324, 68);
      el(512, 932, 112, 72, '#e8626c');
      g.restore();
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 14;
      g.stroke(new Path2D(mouth));
    } else if (mode === 'senyum') {
      g.strokeStyle = '#4a1220';
      g.lineWidth = 30;
      g.lineCap = 'round';
      g.stroke(new Path2D('M390 785Q512 895 634 785'));
    } else if (mode === 'smirk') {
      g.strokeStyle = '#4a1220';
      g.lineWidth = 28;
      g.lineCap = 'round';
      g.stroke(new Path2D('M425 816 Q535 832 626 766'));
    } else if (mode === 'marah') {
      const m = 'M395 842 Q512 762 629 842 Q618 898 512 894 Q406 898 395 842Z';
      path(m, '#ffffff');
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 22;
      g.stroke(new Path2D(m));
      g.lineWidth = 12;
      g.stroke(new Path2D('M430 842 L594 842'));
    } else if (mode === 'melet') {
      g.strokeStyle = '#4a1220';
      g.lineWidth = 28;
      g.lineCap = 'round';
      g.stroke(new Path2D('M388 784 Q512 864 636 784'));
      const tgPath = 'M468 815 Q512 828 556 815 Q568 925 512 932 Q456 925 468 815Z';
      path(tgPath, '#ef6a78');
      g.strokeStyle = '#4a1220';
      g.lineWidth = 14;
      g.stroke(new Path2D(tgPath));
      g.stroke(new Path2D('M512 826 L512 894'));
    } else if (mode === 'kaget_o') {
      el(512, 830, 74, 92, '#4a1220');
      el(512, 874, 46, 36, '#e8626c');
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 16;
      g.beginPath();
      g.ellipse(512, 830, 74, 92, 0, 0, Math.PI * 2);
      g.stroke();
    } else if (mode === 'sedih') {
      g.strokeStyle = '#4a1220';
      g.lineWidth = 28;
      g.lineCap = 'round';
      g.stroke(new Path2D('M404 868 Q512 778 620 868'));
    } else if (mode === 'kucing_w') {
      g.strokeStyle = '#4a1220';
      g.lineWidth = 26;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.stroke(new Path2D('M386 798 Q450 874 512 804 Q574 874 638 798'));
    } else if (mode === 'datar') {
      g.strokeStyle = '#4a1220';
      g.lineWidth = 28;
      g.lineCap = 'round';
      g.stroke(new Path2D('M408 818 L616 818'));
    } else if (mode === 'geram') {
      g.save();
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 20;
      g.beginPath();
      g.roundRect(386, 782, 252, 86, 36);
      g.fill();
      g.stroke();
      g.beginPath();
      g.roundRect(386, 782, 252, 86, 36);
      g.clip();
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(386, 825); g.lineTo(638, 825);
      [448, 512, 576].forEach((tx) => { g.moveTo(tx, 782); g.lineTo(tx, 868); });
      g.stroke();
      g.restore();
    } else if (mode === 'siul') {
      el(538, 822, 34, 40, '#4a1220');
      el(538, 832, 16, 14, '#e8626c');
      g.strokeStyle = '#2a0d14';
      g.lineWidth = 14;
      g.beginPath();
      g.ellipse(538, 822, 34, 40, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // ---- Torso Fabric Pattern & Thematic Costumes ----
  function paintTorsoCanvas(T, canvas, cfg) {
    const g = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const costume = cfg.costume || 'none';
    const pCol = cfg.patternColor || adjustHex(T, cfg.shirt, 0.72);

    g.fillStyle = cfg.shirt;
    g.fillRect(0, 0, W, H);

    if (costume === 'seragam_sd' || costume === 'seragam_smp' || costume === 'seragam_sma') {
      const baseCol = cfg.shirt || '#f8fafc';
      g.fillStyle = baseCol;
      g.fillRect(0, 0, W, H);
      // Button placket + chest pocket with Indonesian school badge
      g.fillStyle = adjustHex(T, baseCol, 0.88);
      g.fillRect(W * 0.47, 0, W * 0.06, H);
      g.fillStyle = adjustHex(T, baseCol, 0.62);
      for (let y = 70; y < H - 40; y += 84) {
        g.beginPath();
        g.arc(W * 0.5, y, 8, 0, Math.PI * 2);
        g.fill();
      }
      // Left chest pocket
      g.strokeStyle = adjustHex(T, baseCol, 0.78);
      g.lineWidth = 6;
      g.strokeRect(W * 0.62, H * 0.24, 108, 114);
      const badgeCol = costume === 'seragam_sd' ? '#dc2626' : costume === 'seragam_smp' ? '#1d4ed8' : '#64748b';
      g.fillStyle = badgeCol;
      g.fillRect(W * 0.66, H * 0.28, 62, 68);
      g.fillStyle = '#fde047';
      g.fillRect(W * 0.675, H * 0.30, 34, 14);
      return;
    }

    if (costume === 'batik') {
      g.fillStyle = cfg.shirt;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = pCol;
      g.fillStyle = pCol;
      // Traditional Parang/Kawung geometric batik motif
      for (let y = 0; y < H; y += 64) {
        for (let x = 0; x < W; x += 64) {
          g.lineWidth = 5;
          g.beginPath();
          g.arc(x + 32, y + 32, 22, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.moveTo(x + 32, y + 12);
          g.lineTo(x + 52, y + 32);
          g.lineTo(x + 32, y + 52);
          g.lineTo(x + 12, y + 32);
          g.closePath();
          g.fill();
        }
      }
      return;
    }

    if (costume === 'koko') {
      g.fillStyle = cfg.shirt;
      g.fillRect(0, 0, W, H);
      // Embroidered center chest vertical band
      g.fillStyle = pCol;
      g.fillRect(W * 0.42, 0, W * 0.16, H * 0.64);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 4;
      for (let y = 32; y < H * 0.62; y += 36) {
        g.strokeRect(W * 0.44, y, W * 0.12, 22);
      }
      return;
    }

    if (costume === 'astronot') {
      g.fillStyle = cfg.shirt || '#f1f5f9';
      g.fillRect(0, 0, W, H);
      // Chest life-support panel + mission stripes
      g.fillStyle = '#334155';
      g.fillRect(W * 0.28, H * 0.22, W * 0.44, H * 0.34);
      g.fillStyle = pCol;
      g.fillRect(0, H * 0.72, W, 38);
      g.fillStyle = '#ef4444';
      g.fillRect(W * 0.34, H * 0.30, 44, 44);
      g.fillStyle = '#38bdf8';
      g.fillRect(W * 0.48, H * 0.30, 44, 44);
      g.fillStyle = '#22c55e';
      g.fillRect(W * 0.60, H * 0.30, 32, 44);
      return;
    }

    if (costume === 'armor') {
      const armorBase = cfg.shirt || '#334155';
      g.fillStyle = armorBase;
      g.fillRect(0, 0, W, H);
      g.fillStyle = adjustHex(T, armorBase, 1.32);
      g.fillRect(36, 36, W - 72, H * 0.46);
      g.strokeStyle = pCol;
      g.lineWidth = 14;
      g.strokeRect(36, 36, W - 72, H * 0.46);
      g.fillStyle = pCol;
      g.beginPath();
      g.arc(W / 2, H * 0.27, 46, 0, Math.PI * 2);
      g.fill();
      return;
    }

    if (costume === 'polisi') {
      const base = cfg.shirt || '#a18868';
      g.fillStyle = base;
      g.fillRect(0, 0, W, H);
      // Dark placket, tactical flap pockets & gold police shield badge
      g.fillStyle = adjustHex(T, base, 0.76);
      g.fillRect(W * 0.465, 0, W * 0.07, H);
      g.fillRect(W * 0.14, H * 0.24, 118, 122);
      g.fillRect(W * 0.63, H * 0.24, 118, 122);
      g.fillStyle = '#1e293b';
      g.fillRect(W * 0.12, 16, 110, 26);
      g.fillRect(W * 0.66, 16, 110, 26);
      g.fillStyle = '#facc15';
      drawStarPath(g, W * 0.74, H * 0.17, 6, 30, 16);
      g.fill();
      g.fillRect(W * 0.16, H * 0.19, 86, 18);
      return;
    }

    if (costume === 'koki') {
      const base = cfg.shirt || '#f8fafc';
      g.fillStyle = base;
      g.fillRect(0, 0, W, H);
      // Double-breasted chef jacket trim + twin vertical rows of buttons
      g.strokeStyle = pCol || '#1e293b';
      g.lineWidth = 10;
      g.strokeRect(W * 0.30, 24, W * 0.40, H - 48);
      g.fillStyle = '#1e293b';
      for (let y = 78; y < H - 60; y += 84) {
        g.beginPath();
        g.arc(W * 0.36, y, 11, 0, Math.PI * 2);
        g.arc(W * 0.64, y, 11, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }

    if (costume === 'olahraga') {
      g.fillStyle = cfg.shirt;
      g.fillRect(0, 0, W, H);
      // Dynamic athletic V-chevron & side racing panels
      g.fillStyle = pCol;
      g.fillRect(0, 0, 52, H);
      g.fillRect(W - 52, 0, 52, H);
      g.beginPath();
      g.moveTo(0, 50);
      g.lineTo(W * 0.5, 195);
      g.lineTo(W, 50);
      g.lineTo(W, 112);
      g.lineTo(W * 0.5, 256);
      g.lineTo(0, 112);
      g.closePath();
      g.fill();
      return;
    }

    if (costume === 'ojol') {
      const base = cfg.shirt || '#10b981';
      g.fillStyle = base;
      g.fillRect(0, 0, W, H);
      // Iconic Indonesian ride-hail / courier jacket: dark upper shoulder yoke, silver reflective chest band & center zipper!
      g.fillStyle = '#111827';
      g.fillRect(0, 0, W, H * 0.25);
      g.fillRect(0, H * 0.88, W, H * 0.12);
      g.fillStyle = '#e2e8f0';
      g.fillRect(0, H * 0.25, W, 24);
      g.fillStyle = pCol || '#047857';
      g.fillRect(0, H * 0.25 + 24, W, 14);
      g.fillStyle = '#1f2937';
      g.fillRect(W * 0.485, 0, W * 0.03, H);
      return;
    }

    // Standard fabric patterns
    g.fillStyle = pCol;
    if (cfg.pattern === 'garis_h') {
      for (let y = 0; y < H; y += 64) g.fillRect(0, y, W, 28);
    } else if (cfg.pattern === 'garis_v') {
      for (let x = 0; x < W; x += 64) g.fillRect(x, 0, 28, H);
    } else if (cfg.pattern === 'colorblock') {
      g.beginPath();
      g.moveTo(0, H * 0.42);
      g.lineTo(W, H * 0.24);
      g.lineTo(W, H);
      g.lineTo(0, H);
      g.closePath();
      g.fill();
    } else if (cfg.pattern === 'checker') {
      const sz = 64;
      for (let y = 0; y < H; y += sz) {
        for (let x = 0; x < W; x += sz) {
          if (((x / sz) + (y / sz)) % 2 === 0) g.fillRect(x, y, sz, sz);
        }
      }
    } else if (cfg.pattern === 'polkadot') {
      const step = 64;
      for (let row = 0; row < H / step + 1; row++) {
        const xOff = (row % 2) * (step * 0.5);
        for (let col = -1; col < W / step + 1; col++) {
          g.beginPath();
          g.arc(col * step + xOff, row * step, 17, 0, Math.PI * 2);
          g.fill();
        }
      }
    } else if (cfg.pattern === 'flanel_kotak') {
      g.save();
      g.globalAlpha = 0.48;
      for (let y = 0; y < H; y += 80) g.fillRect(0, y, W, 36);
      for (let x = 0; x < W; x += 80) g.fillRect(x, 0, 36, H);
      g.globalAlpha = 0.85;
      g.fillStyle = adjustHex(T, pCol, 0.55);
      for (let y = 14; y < H; y += 80) g.fillRect(0, y, W, 8);
      for (let x = 14; x < W; x += 80) g.fillRect(x, 0, 8, H);
      g.restore();
    } else if (cfg.pattern === 'camo') {
      const cDark = adjustHex(T, pCol, 0.58);
      const cMid = pCol;
      const blobs = [
        [40, 45, 130, 62, cMid], [230, 20, 150, 74, cDark], [390, 95, 120, 68, cMid],
        [90, 165, 160, 76, cDark], [300, 195, 145, 68, cMid], [15, 285, 135, 72, cMid],
        [205, 305, 165, 78, cDark], [380, 325, 130, 64, cMid], [65, 415, 155, 72, cDark],
        [285, 430, 165, 68, cMid]
      ];
      blobs.forEach(([bx, by, bw, bh, bc]) => {
        g.fillStyle = bc;
        g.beginPath();
        g.roundRect(bx, by, bw, bh, 28);
        g.fill();
      });
    } else if (cfg.pattern === 'gradasi') {
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, cfg.shirt);
      grd.addColorStop(1, pCol);
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
    }
  }

  // ---- Front & Back Jersey Decals (+ Custom Uploaded Logo Support!) ----
  function paintDecals(frontCanvas, backCanvas, cfg, logoImage) {
    const gf = frontCanvas.getContext('2d');
    gf.clearRect(0, 0, 512, 512);

    const numStr = (cfg.num || '').trim();
    const hasIcon = cfg.chestIcon && cfg.chestIcon !== 'none';
    const isHoodie = cfg.topStyle === 'hoodie';
    const yShift = isHoodie ? -56 : 0;
    const drawLogoFront = Boolean(logoImage && (cfg.logoTarget === 'dada' || cfg.logoTarget === 'keduanya'));
    const drawLogoBack = Boolean(logoImage && (cfg.logoTarget === 'punggung' || cfg.logoTarget === 'keduanya'));

    if (drawLogoFront) {
      const maxS = 290;
      const ratio = Math.min(maxS / logoImage.width, maxS / logoImage.height);
      const lw = logoImage.width * ratio;
      const lh = logoImage.height * ratio;
      gf.drawImage(logoImage, 256 - lw / 2, 245 + yShift * 0.7 - lh / 2, lw, lh);
    } else if (hasIcon && numStr) {
      drawChestIcon(gf, cfg.chestIcon, 256, 152 + yShift * 0.5, 68, cfg.numColor, cfg.numOutline);
      gf.font = `900 ${numStr.length > 2 ? 150 : 210}px "Arial Black",Arial,sans-serif`;
      gf.textAlign = 'center';
      gf.textBaseline = 'middle';
      gf.lineJoin = 'round';
      gf.strokeStyle = cfg.numOutline;
      gf.lineWidth = 28;
      gf.strokeText(numStr, 256, 336 + yShift * 0.6);
      gf.fillStyle = cfg.numColor;
      gf.fillText(numStr, 256, 336 + yShift * 0.6);
    } else if (hasIcon) {
      drawChestIcon(gf, cfg.chestIcon, 256, 250 + yShift * 0.7, 138, cfg.numColor, cfg.numOutline);
    } else if (numStr) {
      const fontSize = numStr.length <= 2 ? 320 : numStr.length === 3 ? 220 : 165;
      gf.font = `900 ${fontSize}px "Arial Black",Arial,sans-serif`;
      gf.textAlign = 'center';
      gf.textBaseline = 'middle';
      gf.lineJoin = 'round';
      gf.strokeStyle = cfg.numOutline;
      gf.lineWidth = 36;
      gf.strokeText(numStr, 256, 268 + yShift);
      gf.fillStyle = cfg.numColor;
      gf.fillText(numStr, 256, 268 + yShift);
    }

    const gb = backCanvas.getContext('2d');
    gb.clearRect(0, 0, 512, 512);
    if (cfg.showBackPrint) {
      const byShift = isHoodie ? 86 : 0;
      if (drawLogoBack) {
        const maxS = 260;
        const ratio = Math.min(maxS / logoImage.width, maxS / logoImage.height);
        const lw = logoImage.width * ratio;
        const lh = logoImage.height * ratio;
        gb.drawImage(logoImage, 256 - lw / 2, 245 + byShift * 0.5 - lh / 2, lw, lh);
      } else {
        const bText = (cfg.backText || '').trim().toUpperCase();
        gb.textAlign = 'center';
        gb.textBaseline = 'middle';
        gb.lineJoin = 'round';
        if (bText) {
          const tSize = isHoodie ? (bText.length > 6 ? 56 : 66) : (bText.length > 6 ? 68 : 82);
          gb.font = `900 ${tSize}px "Arial Black",Arial,sans-serif`;
          gb.strokeStyle = cfg.numOutline;
          gb.lineWidth = 16;
          gb.strokeText(bText, 256, 128 + byShift);
          gb.fillStyle = cfg.numColor;
          gb.fillText(bText, 256, 128 + byShift);
        }
        if (numStr) {
          const fs = isHoodie ? (numStr.length <= 2 ? 195 : 145) : (numStr.length <= 2 ? 245 : 170);
          gb.font = `900 ${fs}px "Arial Black",Arial,sans-serif`;
          gb.strokeStyle = cfg.numOutline;
          gb.lineWidth = 28;
          gb.strokeText(numStr, 256, (bText ? 316 : 260) + byShift * 0.72);
          gb.fillStyle = cfg.numColor;
          gb.fillText(numStr, 256, (bText ? 316 : 260) + byShift * 0.72);
        }
      }
    }
  }

  // ---- Editable Signboard Prop Painter (Supports Multi-Line via Enter / \n!) ----
  function paintSignboard(canvas, text, accentColor) {
    const g = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    g.fillStyle = '#fffef9';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = accentColor || '#14b8b2';
    g.lineWidth = 22;
    g.strokeRect(14, 14, W - 28, H - 28);

    const raw = String(text || '').replace(/\r\n/g, '\n');
    let lines = raw.split('\n').map((l) => l.trim());
    while (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
    while (lines.length > 1 && lines[0] === '') lines.shift();
    lines = lines.slice(0, 4);
    if (!lines.length || lines.every((l) => !l)) lines = ['HALO'];

    const maxW = W - 76;
    const maxH = H - 64;
    const baseSizes = [84, 66, 50, 38];
    let fs = baseSizes[Math.min(lines.length, 4) - 1];

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#111827';
    g.font = `900 ${fs}px "Arial Black",Arial,sans-serif`;

    let widest = 0;
    lines.forEach((l) => { widest = Math.max(widest, g.measureText(l).width); });
    if (widest > maxW && widest > 0) {
      fs = Math.max(20, Math.floor(fs * (maxW / widest)));
    }
    const lh = fs * 1.16;
    if (lines.length * lh > maxH) {
      fs = Math.max(20, Math.floor(fs * (maxH / (lines.length * lh))));
    }
    g.font = `900 ${fs}px "Arial Black",Arial,sans-serif`;
    const finalLH = fs * 1.16;
    const startY = H / 2 - ((lines.length - 1) * finalLH) / 2 + 2;
    lines.forEach((line, idx) => {
      g.fillText(line, W / 2, startY + idx * finalLH);
    });
  }

  // ---- 4×4 Face Expression & Lip-Sync Atlas Generator (2048×2048 PNG for Blender!) ----
  function paintFaceAtlasCanvas(T, canvas, cfg) {
    const cols = 4;
    const rows = 4;
    const cellSize = Math.floor(canvas.width / cols);
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, canvas.width, canvas.height);

    const tile = document.createElement('canvas');
    tile.width = cellSize;
    tile.height = cellSize;

    const cells = BS.FACE_ATLAS_CELLS || [];
    const presets = BS.FACE_PRESETS || {};

    cells.forEach((cell, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      if (row >= rows) return;

      const cellCfg = { ...cfg, viseme: 'auto' };
      const cellState = { blink: false, viseme: 'auto', lookX: 0, lookY: 0 };

      if (cell.preset && presets[cell.preset]) {
        Object.assign(cellCfg, presets[cell.preset]);
      }
      if (cell.blink) {
        cellState.blink = true;
      }
      if (cell.viseme) {
        cellState.viseme = cell.viseme;
      }

      paintFaceCanvas(T, tile, cellCfg, cellState);
      g.drawImage(tile, col * cellSize, row * cellSize, cellSize, cellSize);
    });
  }

  BS._adjustHex = adjustHex;
  BS._drawStarPath = drawStarPath;
  BS._drawChestIcon = drawChestIcon;
  BS._drawVisemeMouth = drawVisemeMouth;
  BS._drawExpressionMouth = drawExpressionMouth;
  BS.paintFaceCanvas = paintFaceCanvas;
  BS.paintFaceAtlasCanvas = paintFaceAtlasCanvas;
  BS.paintTorsoCanvas = paintTorsoCanvas;
  BS.paintDecals = paintDecals;
  BS.paintSignboard = paintSignboard;
})(window);
