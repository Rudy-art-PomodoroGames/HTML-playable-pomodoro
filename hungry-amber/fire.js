// Hungry Ember: a procedural pixel-art fire character, built to be cheap on phones.
//
// How it stays cheap:
// - The fire is a tiny pixel grid (e.g. 36×48), drawn scaled up with sharp pixels.
// - The flame's body shape is computed once. Each tick only shifts rows sideways (sway)
//   and adds two noise tables scrolling upward, so the inner loop is a few array reads,
//   one add and one palette lookup per pixel. No sqrt, no Math.random, no allocations.
// - Pixels are written straight into ImageData through a Uint32Array.
// - The grid is recomputed at its own rate (e.g. 20 per second), not every screen frame.
//
// Eyes and mouth are holes: those pixels are left transparent, so the fire isn't drawn there.
//
// Usage:
//   const fire = EmberFire.create(cfg);   // cfg: see DEFAULTS
//   fire.update(dt);                      // dt in seconds
//   fire.draw(ctx, x, y);                 // x, y = bottom center of the fire, in canvas units
//   fire.chew();                          // play the mouth open/close a few times

(function () {
  const DEFAULTS = {
    width: 36, height: 48,                 // fire grid, in fire pixels
    pixelScale: 6,                         // canvas units per fire pixel
    fps: 20,                               // fire updates per second
    bodyRadius: 0.34,                      // round body radius, as a share of the grid width
    tipStretch: 2.4,                       // how tall the flame above the body is
    coreLow: 1.0,                          // pushes the white-hot core down toward the base (0 = centred)
    flicker: 0.55,                         // how much the noise eats into the flame
    riseSpeed: 16,                         // how fast the noise climbs, in fire pixels per second
    sway: 1.6,                             // sideways wobble of the upper flame, in fire pixels
    swaySpeed: 2.6,
    eyeSpacing: 0.4, eyeY: -0.12, eyeW: 0.15, eyeH: 0.26,
    blinkEvery: 3.5,                       // seconds between blinks (0 = never)
    mouthY: 0.36, mouthW: 0.3, mouthH: 0.12,
    mouthOpen: 0,                          // 0 = smile, 1 = wide open
    sparks: 6,
    glow: 0.35,
    palette: ['#1f0b10', '#4a1118', '#8c1d1c', '#cc3a1a', '#f2701f', '#ffae35', '#ffe27a', '#fff8d6'],
    seed: 7,
  };

  // Deterministic hash -> [0, 1).
  function hash(i) {
    i = (i ^ 61) ^ (i >>> 16);
    i = (i + (i << 3)) | 0;
    i ^= i >>> 4;
    i = Math.imul(i, 0x27d4eb2d);
    i ^= i >>> 15;
    return (i >>> 0) / 4294967296;
  }

  // Tileable smooth value noise, size×size, values 0..255.
  function makeNoise(size, cells, seed) {
    const out = new Uint8Array(size * size);
    const step = size / cells;
    const g = (cx, cy) => hash(((cx % cells) + cells) % cells * 7919 + (((cy % cells) + cells) % cells) * 104729 + seed * 1299709);
    for (let y = 0; y < size; y++) {
      const fy = y / step, cy = Math.floor(fy), ty = fy - cy, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = x / step, cx = Math.floor(fx), tx = fx - cx, sx = tx * tx * (3 - 2 * tx);
        const a = g(cx, cy), b = g(cx + 1, cy), c = g(cx, cy + 1), d = g(cx + 1, cy + 1);
        const v = (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
        out[y * size + x] = Math.round(v * 255);
      }
    }
    return out;
  }

  function hexToABGR(hex) {
    const h = hex.replace('#', '');
    const f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const r = parseInt(f.slice(0, 2), 16), g = parseInt(f.slice(2, 4), 16), b = parseInt(f.slice(4, 6), 16);
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; // ImageData is little-endian RGBA
  }

  const NOISE = 64; // noise table size (power of two, so wrapping is a bit mask)

  function create(userCfg) {
    // Use the caller's object itself (filled with defaults) so live edits apply.
    const cfg = userCfg || {};
    for (const k of Object.keys(DEFAULTS)) if (!(k in cfg)) cfg[k] = Array.isArray(DEFAULTS[k]) ? DEFAULTS[k].slice() : DEFAULTS[k];
    let W, H, off, octx, img, px, body, tone, rowSway, rowK, lut, glowCanvas;
    let n1, n2, t = 0, acc = 0, blinkT = 0, chewT = 0, sig = '';

    // Rebuild everything that depends on size, shape or palette. Only runs when those change.
    function build() {
      W = cfg.width | 0; H = cfg.height | 0;
      off = document.createElement('canvas');
      off.width = W; off.height = H;
      octx = off.getContext('2d');
      img = octx.createImageData(W, H);
      px = new Uint32Array(img.data.buffer);
      n1 = makeNoise(NOISE, 8, cfg.seed);
      n2 = makeNoise(NOISE, 16, cfg.seed + 1);

      // Two fields: `body` decides where the flame is (its silhouette), `tone` decides how hot
      // each pixel looks (hotter toward the base, so the white core sits low, away from the face).
      body = new Int16Array(W * H);
      tone = new Int16Array(W * H);
      const R = cfg.bodyRadius * W, cx = W / 2 - 0.5, cy = H - 1 - R;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const dx = (x - cx) / R;
          const dy = (y - cy) / (y < cy ? R * cfg.tipStretch : R);
          const d = Math.sqrt(dx * dx + dy * dy);
          body[y * W + x] = Math.round((1 - d) * 290);
          // Same flame shape for the colour, centred lower: the white core sits on the belly.
          const ty = cy + cfg.coreLow * R * 0.45;
          const dy2 = (y - ty) / (y < ty ? R * cfg.tipStretch : R);
          tone[y * W + x] = Math.round((1 - Math.sqrt(dx * dx + dy2 * dy2)) * 320);
        }
      }
      // Per row: how strong the flicker is (more at the top, calmer at the base).
      rowK = new Float32Array(H);
      rowSway = new Int8Array(H);
      for (let y = 0; y < H; y++) {
        const up = Math.max(0, Math.min(1, (cy - y) / (R * cfg.tipStretch)));
        rowK[y] = cfg.flicker * (0.35 + 0.7 * up);
      }

      // Palette lookup: heat (0..255) -> packed color, with hard pixel-art steps.
      lut = new Uint32Array(256);
      const cols = cfg.palette.map(hexToABGR);
      const steps = cols.length;
      for (let v = 0; v < 256; v++) {
        if (v < 18) { lut[v] = 0; continue; } // transparent outside the flame
        lut[v] = cols[Math.min(steps - 1, 1 + Math.floor((v - 18) / (238 / (steps - 1))))];
      }

      // Soft glow behind the fire, drawn once.
      const gs = 64;
      glowCanvas = document.createElement('canvas');
      glowCanvas.width = glowCanvas.height = gs;
      const g = glowCanvas.getContext('2d');
      const grad = g.createRadialGradient(gs / 2, gs / 2, 0, gs / 2, gs / 2, gs / 2);
      grad.addColorStop(0, cfg.palette[Math.min(5, cfg.palette.length - 1)]);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, gs, gs);

      sig = signature();
    }

    function signature() {
      return [cfg.width, cfg.height, cfg.bodyRadius, cfg.tipStretch, cfg.coreLow, cfg.flicker, cfg.seed, cfg.palette.join()].join('|');
    }

    // Clear an ellipse of pixels (a hole in the fire), centred on fire pixel (ex, ey).
    function hole(ex, ey, rx, ry, lowerHalfOnly) {
      if (rx <= 0 || ry <= 0) return;
      const x0 = Math.max(0, Math.floor(ex - rx)), x1 = Math.min(W - 1, Math.ceil(ex + rx));
      const y0 = Math.max(0, Math.floor(ey - ry)), y1 = Math.min(H - 1, Math.ceil(ey + ry));
      for (let y = y0; y <= y1; y++) {
        if (lowerHalfOnly && y + 0.5 < ey) continue;
        const dy = (y + 0.5 - ey) / ry;
        for (let x = x0; x <= x1; x++) {
          const dx = (x + 0.5 - ex) / rx;
          if (dx * dx + dy * dy <= 1) px[y * W + x] = 0;
        }
      }
    }

    let renderMs = 0;
    function render() {
      const t0 = performance.now();
      const R = cfg.bodyRadius * W, cy = H - 1 - R;
      const rise = Math.floor(t * cfg.riseSpeed), rise2 = Math.floor(t * cfg.riseSpeed * 1.7);
      const mask = NOISE - 1;

      // Sideways sway per row, stronger toward the tip.
      for (let y = 0; y < H; y++) {
        const up = Math.max(0, (cy - y) / (R * cfg.tipStretch));
        rowSway[y] = Math.round(Math.sin(t * cfg.swaySpeed + y * 0.22) * cfg.sway * up * up);
      }

      for (let y = 0; y < H; y++) {
        const k = rowK[y], s = rowSway[y], row = y * W;
        const ny1 = ((y + rise) & mask) * NOISE, ny2 = ((y + rise2) & mask) * NOISE;
        for (let x = 0; x < W; x++) {
          const bx = x - s;
          if (bx < 0 || bx >= W) { px[row + x] = 0; continue; }
          const b = body[row + bx];
          if (b < -25) { px[row + x] = 0; continue; } // outside: no detached bits, and skip the noise reads
          const n = n1[ny1 + (x & mask)] * 0.62 + n2[ny2 + ((x + 21) & mask)] * 0.38; // 0..255
          const flick = (n - 150) * k * 2.2;
          if (b + flick < 18) { px[row + x] = 0; continue; } // outside the flame this tick
          let v;
          if (b + flick < 46) v = 34;                        // thin dark outline at the flame's edge
          else {
            v = tone[row + bx] + flick;
            v = v < 56 ? 56 : v > 255 ? 255 : v | 0;         // inside: red at the darkest, never the outline colour
          }
          px[row + x] = lut[v];
        }
      }

      // Sparks: a few hot pixels rising off the tip, looping, deterministic.
      for (let i = 0; i < cfg.sparks; i++) {
        const life = 1.1 + hash(i * 31 + 5) * 0.9;
        const ph = ((t + hash(i * 17 + 3) * life) % life) / life;
        const sx = Math.round(W / 2 + (hash(i * 13 + 1) - 0.5) * R * 1.2 + Math.sin(t * 3 + i) * 1.5);
        const sy = Math.round(cy - R * cfg.tipStretch * 0.4 - ph * (cy - 1));
        if (sx >= 0 && sx < W && sy >= 0 && sy < H && px[sy * W + sx] === 0) {
          px[sy * W + sx] = lut[ph < 0.5 ? 240 : 150];
        }
      }

      // Face: holes that follow the sway at face height.
      const faceY = cy, fs = rowSway[Math.max(0, Math.min(H - 1, Math.round(faceY)))];
      const fx = W / 2 + fs;
      let blink = 1;
      if (cfg.blinkEvery > 0) {
        const p = blinkT % cfg.blinkEvery;
        if (p < 0.14) blink = 0.15; // eyes almost shut for a moment
      }
      const eyeRx = cfg.eyeW * R, eyeRy = cfg.eyeH * R * blink;
      const ey = faceY + cfg.eyeY * R;
      hole(fx - cfg.eyeSpacing * R, ey, eyeRx, Math.max(0.6, eyeRy), false);
      hole(fx + cfg.eyeSpacing * R, ey, eyeRx, Math.max(0.6, eyeRy), false);

      let open = cfg.mouthOpen;
      if (chewT > 0) open = Math.max(open, Math.abs(Math.sin(chewT * 9)));
      const my = faceY + cfg.mouthY * R;
      const mRx = cfg.mouthW * R, mRy = cfg.mouthH * R * (1 + open * 2.2);
      hole(fx, my, mRx, Math.max(0.6, mRy), open < 0.25); // closed = smile (lower half only)

      octx.putImageData(img, 0, 0);
      renderMs = renderMs * 0.9 + (performance.now() - t0) * 0.1; // smoothed cost of one fire update
    }

    function update(dt) {
      if (signature() !== sig) build();
      t += dt; blinkT += dt;
      if (chewT > 0) chewT = Math.max(0, chewT - dt);
      acc += dt;
      const step = 1 / Math.max(1, cfg.fps);
      if (acc >= step) {
        acc %= step;
        render();
      }
    }

    function draw(ctx, x, y) {
      const s = cfg.pixelScale, w = W * s, h = H * s;
      if (cfg.glow > 0) {
        ctx.save();
        ctx.globalAlpha = cfg.glow;
        ctx.globalCompositeOperation = 'lighter';
        const gr = w * 1.3;
        ctx.drawImage(glowCanvas, x - gr, y - h * 0.45 - gr, gr * 2, gr * 2);
        ctx.restore();
      }
      const smooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, Math.round(x - w / 2), Math.round(y - h), w, h);
      ctx.imageSmoothingEnabled = smooth;
    }

    build();
    render();
    return {
      cfg, update, draw,
      chew(seconds = 1.2) { chewT = seconds; },
      get pixels() { return W * H; },
      get renderMs() { return renderMs; },
    };
  }

  window.EmberFire = { create, DEFAULTS };
})();
