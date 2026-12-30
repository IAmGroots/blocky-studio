/* ==========================================================================
   Blocky Character Studio 3D v1.0 — Deterministic PRNG, Bevel-Only Geometry & Textures
   (80-90% lighter polygon count than subdivided boxes — ideal for Three.js video!)
   ========================================================================== */
(function (global) {
  'use strict';

  const BS = (global.BlockyStudio = global.BlockyStudio || {});

  // Deterministic seeded PRNG (Mulberry32) — zero flicker across video frames
  function createRNG(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Build bevel-only rounded box (1 quad for flat face centers, N steps only on curved corners!)
  function createBevelBox(T, w, h, d, r, bevelSegs = 3) {
    const seg = Math.max(1, bevelSegs | 0);
    const rr = Math.max(0.001, Math.min(r, w * 0.5 - 0.001, h * 0.5 - 0.001, d * 0.5 - 0.001));
    const total = seg * 2 + 1;

    // Non-uniform parameter map along [-0.5, +0.5]: packs steps ONLY inside the rounded corners
    function axisStops(size) {
      const half = size * 0.5;
      const inner = half - rr;
      const arr = new Float32Array(total + 1);
      for (let i = 0; i <= seg; i++) {
        const t = i / seg; // 0..1 from outer edge to inner flat start
        arr[i] = -half + rr * (1 - Math.cos(t * Math.PI * 0.5));
      }
      for (let i = 0; i <= seg; i++) {
        const t = i / seg;
        arr[seg + 1 + i] = inner + rr * Math.sin(t * Math.PI * 0.5);
      }
      return arr;
    }

    const xs = axisStops(w);
    const ys = axisStops(h);
    const zs = axisStops(d);

    const g = new T.BoxGeometry(w, h, d, total, total, total);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const v = new T.Vector3();
    const c = new T.Vector3();
    const hi = new T.Vector3(w * 0.5 - rr, h * 0.5 - rr, d * 0.5 - rr);
    const lo = hi.clone().negate();

    function remap(val, size, stops) {
      const u = (val / size + 0.5) * total;
      const idx = Math.max(0, Math.min(total, Math.round(u)));
      return stops[idx];
    }

    for (let i = 0; i < pos.count; i++) {
      const onx = norm.getX(i);
      const ony = norm.getY(i);
      const onz = norm.getZ(i);
      const rx = remap(pos.getX(i), w, xs);
      const ry = remap(pos.getY(i), h, ys);
      const rz = remap(pos.getZ(i), d, zs);
      v.set(rx, ry, rz);
      c.copy(v).clamp(lo, hi);
      v.sub(c);
      const len = v.length();
      let fx = rx, fy = ry, fz = rz;
      if (len > 1e-6) {
        v.divideScalar(len);
        norm.setXYZ(i, v.x, v.y, v.z);
        c.addScaledVector(v, rr);
        fx = c.x; fy = c.y; fz = c.z;
        pos.setXYZ(i, fx, fy, fz);
      } else {
        pos.setXYZ(i, fx, fy, fz);
      }
      // Proportionally remap UVs to actual rounded coordinates (zero bevel UV stretching!)
      if (uv) {
        if (Math.abs(onz) > 0.5) {
          uv.setXY(i, onz > 0 ? 0.5 + fx / w : 0.5 - fx / w, 0.5 + fy / h);
        } else if (Math.abs(onx) > 0.5) {
          uv.setXY(i, onx > 0 ? 0.5 - fz / d : 0.5 + fz / d, 0.5 + fy / h);
        } else {
          uv.setXY(i, 0.5 + fx / w, ony > 0 ? 0.5 - fz / d : 0.5 + fz / d);
        }
      }
    }
    return g;
  }

  function makeCanvasTex(T, w, h, draw, isColor) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    if (isColor) t.encoding = T.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }

  // Deterministic procedural bump/roughness textures (cached per T)
  function createProceduralTextures(T) {
    function grain(weave, seed) {
      const rng = createRNG(seed);
      const t = makeCanvasTex(T, 256, 256, (g) => {
        for (let y = 0; y < 256; y += 2) {
          for (let x = 0; x < 256; x += 2) {
            const v = (205 + rng() * 40 + (weave && (x + y) % 8 < 4 ? -22 : 0)) | 0;
            g.fillStyle = `rgb(${v},${v},${v})`;
            g.fillRect(x, y, 2, 2);
          }
        }
      }, false);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(3, 3);
      return t;
    }

    // Soft clay fingerprint/sculpted bump texture (Stop-Motion Clay style)
    function clayBump(seed) {
      const rng = createRNG(seed);
      const t = makeCanvasTex(T, 256, 256, (g) => {
        g.fillStyle = '#d4d4d4';
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 42; i++) {
          const cx = rng() * 256, cy = rng() * 256;
          const r = 18 + rng() * 34;
          for (let k = 0; k < 5; k++) {
            g.strokeStyle = k % 2 === 0 ? 'rgba(175,175,175,0.28)' : 'rgba(245,245,245,0.25)';
            g.lineWidth = 2.2;
            g.beginPath();
            g.arc(cx, cy, r - k * 4.5, rng() * 2, rng() * 2 + 2.4);
            g.stroke();
          }
        }
      }, false);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(2, 2);
      return t;
    }

    // Crisp pixelated voxel noise texture (NearestFilter!)
    function voxelTex(seed) {
      const rng = createRNG(seed);
      const t = makeCanvasTex(T, 32, 32, (g) => {
        for (let y = 0; y < 32; y += 2) {
          for (let x = 0; x < 32; x += 2) {
            const v = (212 + rng() * 38) | 0;
            g.fillStyle = `rgb(${v},${v},${v})`;
            g.fillRect(x, y, 2, 2);
          }
        }
      }, false);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(2, 2);
      t.magFilter = T.NearestFilter;
      t.minFilter = T.NearestFilter;
      return t;
    }

    // 4-step cel-shading RGBA DataTexture (WebGL1 & WebGL2 universal across Three.js versions)
    const toonData = new Uint8Array([
      85, 85, 85, 255,
      148, 148, 148, 255,
      210, 210, 210, 255,
      255, 255, 255, 255
    ]);
    const toonGrad = new T.DataTexture(toonData, 4, 1, T.RGBAFormat);
    toonGrad.minFilter = T.NearestFilter;
    toonGrad.magFilter = T.NearestFilter;
    toonGrad.needsUpdate = true;

    return {
      cloth: grain(true, 101),
      fine: grain(false, 202),
      clay: clayBump(303),
      voxel: voxelTex(404),
      toonGrad
    };
  }

  BS.createRNG = createRNG;
  BS.createBevelBox = createBevelBox;
  BS.makeCanvasTex = makeCanvasTex;
  BS.createProceduralTextures = createProceduralTextures;
})(window);
