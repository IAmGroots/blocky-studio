/* ==========================================================================
   Blocky Character Studio 3D v1.0 — Deterministic Video Actor Animations & Lip-Sync
   100% time-based setTime(t) for glitch-free frame-by-frame Three.js video!
   ========================================================================== */
(function (global) {
  'use strict';

  const BS = (global.BlockyStudio = global.BlockyStudio || {});

  const ZERO_POSE = {
    override: false,
    rootY: 0, rootZ: 0,
    torsoX: 0, torsoY: 0, torsoZ: 0,
    headX: 0, headY: 0, headZ: 0,
    lArmX: 0, lArmY: 0, lArmZ: 0,
    rArmX: 0, rArmY: 0, rArmZ: 0,
    lElbow: 0, rElbow: 0,
    lLegX: 0, lLegZ: 0, rLegX: 0, rLegZ: 0,
    lKnee: 0, rKnee: 0,
    springHairX: 0, springHairZ: 0, springCapeX: 0, springTailY: 0
  };

  function evaluateAnimation(anim, t, rigMode) {
    const isR15 = rigMode !== 'r6';
    const o = {
      override: false,
      rootY: 0, rootZ: 0,
      torsoX: 0, torsoY: 0, torsoZ: 0,
      headX: 0, headY: 0, headZ: 0,
      lArmX: 0, lArmY: 0, lArmZ: 0,
      rArmX: 0, rArmY: 0, rArmZ: 0,
      lElbow: 0, rElbow: 0,
      lLegX: 0, lLegZ: 0, rLegX: 0, rLegZ: 0,
      lKnee: 0, rKnee: 0,
      springHairX: 0, springHairZ: 0, springCapeX: 0, springTailY: 0
    };
    const sin = Math.sin;
    const cos = Math.cos;

    if (anim === 'diam') {
      return o;
    }

    if (anim === 'idle') {
      o.rootY = sin(t * 2.1) * 0.04;
      o.torsoX = sin(t * 2.1) * 0.025;
      o.torsoY = sin(t * 1.05) * 0.03;
      o.torsoZ = cos(t * 1.05) * 0.018;
      o.headX = sin(t * 2.1 - 0.5) * 0.025;
      o.headY = sin(t * 0.85) * 0.06;
      o.headZ = sin(t * 1.15) * 0.025;
      o.lArmX = sin(t * 2.1) * 0.04;
      o.lArmZ = sin(t * 2.1) * 0.025;
      o.rArmX = sin(t * 2.1 + 0.4) * 0.04;
      o.rArmZ = -sin(t * 2.1) * 0.025;
      o.springHairX = sin(t * 2.1 - 0.9) * 0.06;
      o.springCapeX = sin(t * 1.8 - 0.6) * 0.05;
      o.springTailY = sin(t * 2.4) * 0.28;
      return o;
    }

    if (anim === 'walk' || anim === 'walk_fast') {
      const fast = anim === 'walk_fast';
      const w = fast ? 6.4 : 4.2;
      const stride = fast ? 0.68 : 0.48;
      const s = sin(t * w);
      const c = cos(t * w);
      o.override = true;
      o.rootY = Math.abs(s) * (fast ? 0.14 : 0.08);
      o.torsoX = fast ? 0.12 : 0.05;
      o.torsoY = s * (fast ? 0.14 : 0.08);
      o.torsoZ = c * 0.04;
      o.headX = -o.torsoX * 0.6;
      o.headY = -o.torsoY * 0.5;
      o.lLegX = s * stride;
      o.rLegX = -s * stride;
      o.lLegZ = -0.04;
      o.rLegZ = 0.04;
      if (isR15) {
        o.lKnee = Math.max(0, -c) * (fast ? 0.85 : 0.55) + 0.08;
        o.rKnee = Math.max(0, c) * (fast ? 0.85 : 0.55) + 0.08;
        o.lElbow = -0.28 - Math.max(0, -s) * (fast ? 0.45 : 0.25);
        o.rElbow = -0.28 - Math.max(0, s) * (fast ? 0.45 : 0.25);
      }
      o.lArmX = -s * (stride * 0.9);
      o.rArmX = s * (stride * 0.9);
      o.lArmZ = -0.14;
      o.rArmZ = 0.14;
      o.springHairX = 0.10 + Math.abs(cos(t * w - 0.5)) * 0.14;
      o.springHairZ = -s * 0.12;
      o.springCapeX = 0.18 + Math.abs(s) * 0.16;
      o.springTailY = -s * 0.45;
      return o;
    }

    if (anim === 'run') {
      const w = 9.4;
      const s = sin(t * w);
      const c = cos(t * w);
      o.override = true;
      o.rootY = Math.abs(s) * 0.26 + 0.04;
      o.torsoX = 0.26;
      o.torsoY = s * 0.20;
      o.torsoZ = c * 0.06;
      o.headX = -0.18;
      o.headY = -s * 0.10;
      o.lLegX = s * 0.96;
      o.rLegX = -s * 0.96;
      o.lLegZ = -0.05;
      o.rLegZ = 0.05;
      if (isR15) {
        o.lKnee = Math.max(0, -c) * 1.15 + 0.22;
        o.rKnee = Math.max(0, c) * 1.15 + 0.22;
        o.lElbow = -1.15;
        o.rElbow = -1.15;
      }
      o.lArmX = -s * 0.98;
      o.rArmX = s * 0.98;
      o.lArmZ = -0.22;
      o.rArmZ = 0.22;
      o.springHairX = 0.34 + Math.abs(c) * 0.18;
      o.springCapeX = 0.52 + sin(t * w * 2) * 0.12;
      o.springTailY = -s * 0.55;
      return o;
    }

    if (anim === 'sit_chair' || anim === 'sit_type') {
      const typing = anim === 'sit_type';
      o.override = true;
      o.rootY = isR15 ? -1.12 : -1.32;
      o.torsoX = typing ? 0.14 + sin(t * 2.4) * 0.02 : -0.04 + sin(t * 1.8) * 0.02;
      o.headX = typing ? 0.16 + sin(t * 1.6) * 0.03 : 0.04;
      o.headY = typing ? sin(t * 1.1) * 0.10 : sin(t * 0.7) * 0.07;
      o.lLegX = -1.46;
      o.rLegX = -1.46;
      o.lLegZ = -0.10;
      o.rLegZ = 0.10;
      if (isR15) {
        o.lKnee = 1.42;
        o.rKnee = 1.42;
      }
      if (typing) {
        o.lArmX = -0.58 + sin(t * 14) * 0.06;
        o.rArmX = -0.58 + cos(t * 15.5) * 0.06;
        o.lArmZ = -0.10;
        o.rArmZ = 0.10;
        if (isR15) {
          o.lElbow = -0.92 + sin(t * 16) * 0.09;
          o.rElbow = -0.92 + cos(t * 17.5) * 0.09;
        }
      } else {
        o.lArmX = -0.42;
        o.rArmX = -0.42;
        o.lArmZ = -0.16;
        o.rArmZ = 0.16;
        if (isR15) {
          o.lElbow = -0.58;
          o.rElbow = -0.58;
        }
      }
      o.springTailY = sin(t * 2.2) * 0.25;
      return o;
    }

    if (anim === 'talk_1' || anim === 'talk_2' || anim === 'talk_3') {
      o.override = true;
      o.lLegZ = -0.05;
      o.rLegZ = 0.05;
      o.rootY = sin(t * 3.0) * 0.035;
      if (anim === 'talk_1') {
        // Warm conversational gestures
        o.torsoY = sin(t * 1.4) * 0.09;
        o.torsoZ = cos(t * 1.4) * 0.03;
        o.headX = sin(t * 3.4) * 0.07;
        o.headY = sin(t * 1.2) * 0.11;
        o.headZ = cos(t * 1.8) * 0.06;
        o.lArmX = -0.35 + sin(t * 3.2) * 0.22;
        o.lArmZ = -0.26 - Math.abs(sin(t * 1.6)) * 0.18;
        o.rArmX = -0.48 + cos(t * 2.8) * 0.26;
        o.rArmZ = 0.28 + Math.abs(cos(t * 1.4)) * 0.22;
        if (isR15) {
          o.lElbow = -0.82 + sin(t * 3.2) * 0.25;
          o.rElbow = -0.95 + cos(t * 2.8) * 0.28;
        }
      } else if (anim === 'talk_2') {
        // Enthusiastic explainer/host
        o.rootY = Math.abs(sin(t * 3.8)) * 0.07;
        o.torsoX = -0.04 + sin(t * 3.8) * 0.05;
        o.torsoY = sin(t * 1.9) * 0.12;
        o.headX = sin(t * 3.8) * 0.09;
        o.headZ = sin(t * 1.9) * 0.08;
        o.lArmX = -0.68 + sin(t * 3.8) * 0.34;
        o.lArmZ = -0.45 - sin(t * 1.9) * 0.22;
        o.rArmX = -0.68 + sin(t * 3.8 + 0.5) * 0.34;
        o.rArmZ = 0.45 + sin(t * 1.9) * 0.22;
        if (isR15) {
          o.lElbow = -0.95 + cos(t * 3.8) * 0.32;
          o.rElbow = -0.95 + cos(t * 3.8 + 0.4) * 0.32;
        }
      } else {
        // Thoughtful / analytical (left hand near chin, right explaining)
        o.torsoY = -0.08 + sin(t * 1.1) * 0.06;
        o.headX = 0.05 + sin(t * 2.2) * 0.05;
        o.headZ = 0.08 + sin(t * 1.3) * 0.05;
        o.lArmX = -1.05 + sin(t * 1.5) * 0.06;
        o.lArmZ = 0.18;
        o.rArmX = -0.52 + sin(t * 2.9) * 0.24;
        o.rArmZ = 0.34 + cos(t * 2.1) * 0.16;
        if (isR15) {
          o.lElbow = -1.35;
          o.rElbow = -0.78 + sin(t * 2.9) * 0.24;
        }
      }
      o.springHairX = sin(t * 3.2 - 0.6) * 0.07;
      o.springTailY = sin(t * 2.6) * 0.32;
      return o;
    }

    if (anim === 'point') {
      // Pointing right arm toward side diagram/board while presenting
      o.override = true;
      o.torsoY = -0.22 + sin(t * 1.4) * 0.06;
      o.headY = 0.18 + sin(t * 1.2) * 0.26;
      o.headX = -0.04 + sin(t * 2.4) * 0.04;
      o.lArmX = -0.24;
      o.lArmZ = -0.20;
      o.rArmX = -0.35 + sin(t * 3.2) * 0.08;
      o.rArmZ = 1.48 + sin(t * 3.2) * 0.08;
      if (isR15) {
        o.lElbow = -0.65;
        o.rElbow = -0.18;
      }
      o.lLegZ = -0.06;
      o.rLegZ = 0.08;
      return o;
    }

    if (anim === 'nod') {
      o.torsoX = sin(t * 5.2) * 0.03;
      o.headX = 0.12 + sin(t * 5.2) * 0.22;
      o.springHairX = sin(t * 5.2 - 0.8) * 0.14;
      return o;
    }

    if (anim === 'shake_head') {
      o.headY = sin(t * 7.2) * 0.34;
      o.torsoY = sin(t * 7.2 - 0.5) * 0.06;
      o.springHairZ = sin(t * 7.2 - 0.7) * 0.22;
      return o;
    }

    if (anim === 'shock') {
      o.override = true;
      const shiver = sin(t * 28) * 0.025;
      o.rootY = 0.22 + Math.abs(sin(t * 4.5)) * 0.12;
      o.torsoX = -0.16 + shiver;
      o.headX = -0.12;
      o.headZ = shiver * 1.5;
      o.lArmX = -0.65;
      o.lArmZ = -1.75 + sin(t * 14) * 0.08;
      o.rArmX = -0.65;
      o.rArmZ = 1.75 - sin(t * 14) * 0.08;
      if (isR15) {
        o.lElbow = -0.45;
        o.rElbow = -0.45;
        o.lKnee = 0.28;
        o.rKnee = 0.28;
      }
      o.lLegX = -0.14;
      o.rLegX = -0.14;
      o.lLegZ = -0.16;
      o.rLegZ = 0.16;
      o.springHairX = 0.28;
      return o;
    }

    if (anim === 'sad') {
      o.override = true;
      const sigh = sin(t * 1.5);
      o.rootY = -0.05 + sigh * 0.03;
      o.torsoX = 0.24 + sigh * 0.04;
      o.headX = 0.34 + sigh * 0.05;
      o.headZ = sin(t * 0.8) * 0.06;
      o.lArmX = 0.10;
      o.rArmX = 0.10;
      o.lArmZ = -0.08;
      o.rArmZ = 0.08;
      if (isR15) {
        o.lElbow = -0.18;
        o.rElbow = -0.18;
      }
      o.lLegZ = -0.04;
      o.rLegZ = 0.04;
      return o;
    }

    if (anim === 'laugh') {
      o.override = true;
      const ha = Math.abs(sin(t * 10.5));
      o.rootY = ha * 0.10;
      o.torsoX = -0.14 + ha * 0.16;
      o.headX = -0.24 + ha * 0.18;
      o.headZ = sin(t * 5.25) * 0.10;
      o.lArmX = -0.62 + ha * 0.14;
      o.lArmZ = 0.24;
      o.rArmX = -0.62 + ha * 0.14;
      o.rArmZ = -0.24;
      if (isR15) {
        o.lElbow = -1.05;
        o.rElbow = -1.05;
      }
      o.lLegZ = -0.10;
      o.rLegZ = 0.10;
      o.springHairX = ha * 0.22;
      return o;
    }

    if (anim === 'scroll_phone') {
      o.override = true;
      o.torsoX = 0.08 + sin(t * 1.8) * 0.02;
      o.headX = 0.34 + sin(t * 2.2) * 0.04;
      o.headY = 0.08;
      o.lArmX = -0.52;
      o.lArmZ = -0.06;
      o.rArmX = -0.68 + sin(t * 4.2) * 0.05;
      o.rArmZ = -0.18;
      if (isR15) {
        o.lElbow = -0.96;
        o.rElbow = -1.06 + sin(t * 4.2) * 0.08;
      }
      o.lLegZ = -0.05;
      o.rLegZ = 0.05;
      return o;
    }

    if (anim === 'melambai') {
      const wave = sin(t * 7.2);
      o.rootY = sin(t * 3.6) * 0.05;
      o.torsoY = sin(t * 1.8) * 0.05;
      o.torsoZ = -0.05 + sin(t * 3.6) * 0.03;
      o.headX = -0.04;
      o.headY = sin(t * 2.2) * 0.08;
      o.headZ = 0.09 + sin(t * 3.6) * 0.04;
      o.lArmX = sin(t * 3.6) * 0.06;
      o.lArmZ = -0.05;
      o.rArmX = -0.22 + cos(t * 7.2) * 0.12;
      o.rArmZ = 0.35 + wave * 0.38;
      if (isR15) o.rElbow = -0.45 + wave * 0.25;
      o.springHairZ = wave * 0.10;
      return o;
    }

    if (anim === 'tepuk_tangan') {
      const clap = Math.abs(sin(t * 7.8));
      o.override = true;
      o.rootY = clap * 0.06;
      o.torsoX = -0.03 + clap * 0.04;
      o.headX = sin(t * 3.9) * 0.09;
      o.headZ = cos(t * 3.9) * 0.05;
      o.lArmX = -0.78;
      o.rArmX = -0.78;
      o.lArmY = 0.28 + clap * 0.22;
      o.rArmY = -0.28 - clap * 0.22;
      o.lArmZ = 0.16 + clap * 0.14;
      o.rArmZ = -0.16 - clap * 0.14;
      if (isR15) {
        o.lElbow = -0.92;
        o.rElbow = -0.92;
      }
      o.lLegZ = -0.05;
      o.rLegZ = 0.05;
      return o;
    }

    if (anim === 'tidur') {
      const breath = sin(t * 1.4);
      const nod = Math.pow(Math.max(0, sin(t * 1.1)), 2);
      o.override = true;
      o.rootY = -0.04 + breath * 0.035;
      o.torsoX = 0.18 + breath * 0.03;
      o.headX = 0.24 + nod * 0.26;
      o.headZ = 0.12 + sin(t * 0.7) * 0.06;
      o.lArmX = 0.06;
      o.rArmX = 0.06;
      o.lArmZ = -0.07;
      o.rArmZ = 0.07;
      if (isR15) {
        o.lElbow = -0.16;
        o.rElbow = -0.16;
      }
      o.lLegZ = -0.04;
      o.rLegZ = 0.04;
      return o;
    }

    if (anim === 'joget') {
      const beat = t * 5.6;
      const bounce = Math.abs(sin(beat));
      o.rootY = bounce * 0.26;
      o.torsoX = sin(beat * 2) * 0.05;
      o.torsoY = sin(beat) * 0.18;
      o.torsoZ = cos(beat) * 0.11;
      o.headX = sin(beat * 2) * 0.08;
      o.headY = -sin(beat) * 0.10;
      o.headZ = -cos(beat) * 0.12;
      o.lArmX = sin(beat) * 0.55;
      o.lArmZ = -0.22 + cos(beat) * 0.26;
      o.rArmX = -sin(beat) * 0.55;
      o.rArmZ = 0.22 + cos(beat) * 0.26;
      o.lLegX = sin(beat) * 0.30;
      o.rLegX = -sin(beat) * 0.30;
      if (isR15) {
        o.lElbow = -0.65 + cos(beat) * 0.3;
        o.rElbow = -0.65 - cos(beat) * 0.3;
        o.lKnee = bounce * 0.32;
        o.rKnee = bounce * 0.32;
      }
      o.springHairX = bounce * 0.24;
      o.springHairZ = -cos(beat) * 0.24;
      o.springCapeX = 0.18 + bounce * 0.26;
      o.springTailY = sin(beat) * 0.65;
      return o;
    }

    return o;
  }

  // Deterministic blink at time t (safe for video timeline seeking!)
  function isDeterministicBlink(t, seed = 12) {
    const period = 3.4 + ((seed * 37) % 13) * 0.11;
    const phase = ((t + (seed % 7) * 0.43) % period + period) % period;
    return phase > period - 0.13;
  }

  // Map audio RMS level (0..1) + time to natural cycling speech visemes
  function visemeFromAudio(level, t) {
    if (level < 0.055) return 'rest';
    const seq = ['A', 'E', 'O', 'I', 'U', 'A', 'FV', 'MBP'];
    const idx = Math.floor(t * 11.5) % seq.length;
    if (level < 0.14) return idx % 2 === 0 ? 'I' : 'FV';
    if (level > 0.42) return idx % 3 === 0 ? 'O' : 'A';
    return seq[idx];
  }

  // Synthetic speech viseme sequence for instant studio preview
  function syntheticSpeechViseme(t) {
    const phrase = t % 2.4;
    if (phrase > 2.05) return 'rest';
    const pattern = ['MBP', 'A', 'E', 'I', 'O', 'A', 'FV', 'U', 'E', 'A', 'MBP', 'O', 'I', 'A', 'E', 'rest'];
    return pattern[Math.floor((phrase / 2.05) * pattern.length) % pattern.length];
  }

  // Seamless loop durations (seconds) aligned to each clip's primary angular frequency
  const ANIM_LOOP_DURATIONS = {
    diam: 1.0,
    idle: 2.992,
    walk: 1.496,
    walk_fast: 0.982,
    run: 0.668,
    sit_chair: 3.491,
    sit_type: 2.618,
    talk_1: 4.488,
    talk_2: 3.307,
    talk_3: 2.856,
    point: 2.618,
    nod: 1.208,
    shake_head: 0.873,
    shock: 1.396,
    sad: 4.189,
    laugh: 1.197,
    scroll_phone: 2.992,
    melambai: 1.745,
    tepuk_tangan: 1.611,
    tidur: 4.488,
    joget: 2.244
  };

  function getAnimationDuration(animName) {
    return ANIM_LOOP_DURATIONS[animName] || 2.0;
  }

  BS.ANIM_LOOP_DURATIONS = ANIM_LOOP_DURATIONS;
  BS.getAnimationDuration = getAnimationDuration;
  BS.evaluateAnimation = evaluateAnimation;
  BS.isDeterministicBlink = isDeterministicBlink;
  BS.visemeFromAudio = visemeFromAudio;
  BS.syntheticSpeechViseme = syntheticSpeechViseme;
})(window);
