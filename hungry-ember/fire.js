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
    pixelScale: 6,                         // canvas units per fire pixel (at resolution 1)
    resolution: 1,                         // pixel density: 2 = twice as many (smaller) pixels, same size on screen
    faceStyle: 'smooth',                   // 'smooth' = curves at full screen resolution, 'pixel' = pixel face (faceRes)
    facePixel: 2,                          // smooth face: size of one of its pixels in game units (0 = no pixels, pure curves)
    smoothLine: 0.07, smoothSmileW: 0.95, smoothSmileH: 1.7, smoothFangW: 0.2, smoothFangH: 0.2, smoothGrinTeeth: '#ffd9b0',
    faceRes: 3,                            // the face (eyes, mouth, teeth, tongue) is drawn this many times finer than the fire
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
    happyEyes: true,                       // while eating, the eyes become happy ^^ carets
    hue: 0,                                // rotates the hue of the whole fire (palette, rim, glow, bite particles), in degrees
    colorSteps: 7,                         // how many colour bands the flame uses (the palette is resampled)
    rimColor: '#45dcff',                   // rim light just inside the outline, on one side
    holeColor: '#1a0b3d',                  // colour of the eye and mouth holes ('' = see-through)
    eyeShine: '#ffffff', shineSize: 0.35,  // white shine dot in each round eye ('' = none); size × eye width
    teethColor: '#fff4dc', teethSize: 1,   // two fangs (light colour; size multiplier) at the top of the open mouth ('' = none)
    teethShade: '#d9bf91', teethMid: '#ecd9b8', // fang shading: outer side, then a mid tone
    teethW: 12, teethH: 11,                 // fang size in game units (the same in every mouth)
    tongueShade: '#b8304a', tongueLight: '#ff8a96', // tongue shadow (bottom and middle groove) and its highlight
    mouthStroke: 2,                        // dark inner border of the mouth, in face pixels (see faceRes): hides the teeth, tongue and food edges
    tongueColor: '#e8455a', tongueSize: 1, // tongue at the bottom of the mouth ('' = none)
    rimWidth: 22,                          // how thick the rim light is (0 = off)
    rimSide: 1,                            // 1 = rim light on the right, -1 = on the left
    happyWidth: 1.6,                       // caret width, compared to the normal eye width
    happyY: 0.12,                          // moves the carets down (share of body radius), into the brighter flame
    happyThickness: 2,                     // caret line thickness, in fire pixels (1 or 2)
    mouthY: 0.36, mouthW: 0.3, mouthH: 0.12,
    mouthOpen: 0,                          // 0 = smile, 1 = wide open
    faceMargin: 3,                         // how far around the eyes and mouth the flame reacts, in fire pixels
    faceWake: 3.5,                         // how far that reaction trails upward above them (fire rises)
    faceCalm: 0.2,                         // 0..1: how much calmer the flicker is around the face
    facePart: 3,                           // how far the flame pattern is pushed aside around the face, in fire pixels
    faceHeat: -100,                        // heat of the flame flowing around the face (negative = cooler streaks, which show)
    objDent: 150,                          // how strongly a thrown object pushes the flame away (dents and parts it)
    objMargin: 3,                          // how far around the object the flame reacts, in fire pixels
    objWake: 2.5,                          // how far that reaction trails upward above the object
    objPart: 3,                            // how far the flame pattern is pushed aside around the object
    objCool: -70,                          // heat of the flame flowing around the object (negative = cooler edge)
    biteFlare: 40,                         // how much the flame flares up on each bite
    biteSquash: 0.25,                      // how much the fire squashes on each bite (0.25 = 25% shorter, a bit wider)
    biteBounce: 0.8,                       // 0..1: how much it overshoots (stretches taller) when springing back
    biteWhoosh: 40,                        // how much faster the flame pattern rises right after a bite
    swallowHold: 0.32,                     // swallow: seconds the squash is held (face -_-)
    swallowSquash: 0.32,                   // swallow: how much it squashes while holding
    swallowStretch: 0.3,                   // swallow: how much taller it shoots up when released
    smileTime: 0.7,                        // after a swallow: seconds of big :) smile
    smileSize: 1.5,                        // size of that smile compared to the normal mouth
    arriveOpen: 1.5,                       // food arriving: how wide the mouth opens (1 = as wide as a chomp)
    arriveScale: 0.08,                     // food arriving: how much bigger the flame gets for a moment (0.08 = 8%)
    arriveDrop: 7,                         // food arriving: how far the flame dips down, in game units
    arriveBounce: 0.7,
    furyMouth: 0.9,                        // Fury face >o<: size of the round o mouth (× the mouth width)
    furyEyes: 1.1,                         // Fury face >o<: size of the > < eyes (× the eye width)                     // 0..1: how much the scale and the dip overshoot when bouncing back
    chewsMin: 2, chewsMax: 3,             // after the bite(s): this many chews, mouth only
    chewTime: 0.24,                        // seconds per chew
    chewOpen: 0.45,                        // how wide the mouth opens when chewing (0..1)
    biteSparks: 14,                        // particles popping out of the mouth on each bite
    biteSpeed: 230,                        // their starting speed, in fire pixels per second
    biteDrag: 6,                           // how fast they slow down (higher = stop sooner)
    biteLife: 0.7,                         // how long they live, in seconds
    biteSpread: 140,                       // width of the fan they pop in, in degrees (centred straight up)
    popNoise: 260,                         // turbulence pushing the particles around (0 = straight paths)
    popNoiseSize: 1,                       // size of the turbulence swirls (higher = smaller, twitchier swirls)
    popColor: '#7ff6ff',                   // particle colour: saturated yellow, readable over the white core
    popEdge: '#2b1470',                    // dark orange edge trailing behind each particle
    sparks: 6,
    glow: 0.35,
    eatBrightness: 0.2,                    // how much brighter the colours get at full heat (0.2 = +20%)
    eatGlow: 0.6,                          // extra glow at full heat, added to `glow`
    heatPerFeed: 0.4,                      // heat added by each feed (heat goes 0..1)
    heatDecay: 0.35,                       // heat lost per second, so it cools back down
    palette: ['#0d0620', '#1c0b40', '#7a2bd0', '#c03ee0', '#f05ad8', '#ff8fe6', '#ffc8f4', '#fff2ff'],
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

  // Colour helpers for the hue slider and the colour steps.
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h / 6, s, l];
  }
  function hslToRgb(h, s, l) {
    if (!s) return [l * 255, l * 255, l * 255];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }
  function hexToRgb(hex) { const n = hexToABGR(hex); return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255]; }
  function hueRotate(rgb, deg) {
    if (!deg) return rgb;
    const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    return hslToRgb((h + deg / 360 + 1) % 1, s, l);
  }
  const rgbHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

  const NOISE = 64; // noise table size (power of two, so wrapping is a bit mask)

  function create(userCfg) {
    // Use the caller's object itself (filled with defaults) so live edits apply.
    const cfg = userCfg || {};
    for (const k of Object.keys(DEFAULTS)) if (!(k in cfg)) cfg[k] = Array.isArray(DEFAULTS[k]) ? DEFAULTS[k].slice() : DEFAULTS[k];
    let W, H, res = 1, off, octx, img, px, faceK = 3, FW, FH, foff, fctx, fimg, fpx, body, tone, rowSway, rowK, lut, glowCanvas;
    let n1, n2, t = 0, acc = 0, blinkT = 0, sig = '';
    let face, faceBox = null;                       // per-pixel 0..1 "near the face" field, and where it was last written
    let obst, obstBoxes = [], obstacles = [];       // thrown objects: signed push field (-1..1, sign = which side), its boxes, the objects
    let heat = 0, lutBright = -1, palRGB = [], rimPacked = 0, holeFill = 0;
    let rimRGB = [0, 0, 0], popNow = '#ffffff', popEdgeNow = '#000000', colorSig = '';  // colours after hue / steps   // holeFill: packed hole colour (0 = see-through)   // eating heat (0..1) and the brightness the palette was last built at
    let openNow = 0, bitesLeft = 0, cycleT = 0, bites = 0, flare = 0, squash = 0, squashVel = 0, scroll = 0;
    let swallowT = 0, smileT = 0, puff = 0;          // swallow hold, smile time left, fullness (0 = normal)
    let faceState = null, lastDraw = null;
    let arriveOpenAmt = 0, popS = 0, popV = 0, dropY = 0, dropV = 0;   // food-arrival reaction (springs)
    let boost = 1, shakeX = 0, shakeY = 0, minHeat = 0, furyFace = false;                   // Fury: drawn bigger, shaking, kept hot
    let mouthRuns = [], mouthBox = [0, 0, 0, 0];     // mouth hole pixels as [y, x0, x1] runs, and its centre/radii
    const OPEN_T = 0.06, CLOSE_T = 0.25, CYCLE_T = 0.33;  // one bite: mouth snaps open, then closes
    let chewsLeft = 0, chewPhase = 0;                    // chewing after the bites (mouth only)
    let rowSrc, colSrc, colMid;                     // squash: which source row/column each output pixel reads; colMid: 1 in the middle, 0 at the sides
    const burst = [];                               // particles popped out of the mouth: {x, y, vx, vy, age, life}
    let lastMouth = [0, 0];

    // Rebuild everything that depends on size, shape or palette. Only runs when those change.
    function build() {
      // Resolution: more (smaller) pixels for the same flame. Everything sized in fire pixels is
      // scaled by `res`, and the noise is read in resolution-1 units, so the flame keeps its look.
      res = Math.max(0.25, Math.min(4, cfg.resolution || 1));
      W = Math.max(4, Math.round(cfg.width * res)); H = Math.max(4, Math.round(cfg.height * res));
      off = document.createElement('canvas');
      off.width = W; off.height = H;
      octx = off.getContext('2d');
      img = octx.createImageData(W, H);
      px = new Uint32Array(img.data.buffer);
      face = new Float32Array(W * H);
      faceK = Math.max(1, Math.min(6, Math.round(cfg.faceRes || 1)));   // face layer: faceK x finer pixels
      FW = W * faceK; FH = H * faceK;
      foff = document.createElement('canvas'); foff.width = FW; foff.height = FH;
      fctx = foff.getContext('2d'); fimg = fctx.createImageData(FW, FH); fpx = new Uint32Array(fimg.data.buffer);
      faceBox = null;
      obst = new Float32Array(W * H);
      obstBoxes = [];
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
      rowSrc = new Int16Array(H);
      colSrc = new Int16Array(W);
      colMid = new Float32Array(W);
      for (let x = 0; x < W; x++) colMid[x] = Math.max(0, 1 - Math.abs(x - (W / 2 - 0.5)) / (W * 0.32));
      for (let y = 0; y < H; y++) {
        const up = Math.max(0, Math.min(1, (cy - y) / (R * cfg.tipStretch)));
        rowK[y] = cfg.flicker * (0.35 + 0.7 * up);
      }

      // Palette lookup: heat (0..255) -> packed color, with hard pixel-art steps.
      lut = new Uint32Array(256);
      holeFill = cfg.holeColor ? hexToABGR(cfg.holeColor) : 0;
      glowCanvas = document.createElement('canvas');
      glowCanvas.width = glowCanvas.height = 64;
      colorSig = '';
      recolor();

      sig = signature();
    }

    function signature() {
      return [cfg.width, cfg.height, cfg.resolution, cfg.faceRes, cfg.bodyRadius, cfg.tipStretch, cfg.coreLow, cfg.flicker, cfg.seed, cfg.holeColor].join('|');
    }

    // Clear a happy-eye caret "^" (a hole in the fire), centred on fire pixel (ex, ey):
    // a crisp pixel line going up to a point and back down, `thick` pixels thick.
    function caret(ex, ey, rx) {
      const hw = Math.max(2, Math.round(rx * cfg.happyWidth));
      const cx = Math.round(ex - 0.5), base = Math.round(ey + hw * 0.5 - 0.5);
      const thick = Math.max(1, Math.round(cfg.happyThickness * res));
      for (let i = 0; i <= hw; i++) {
        const y = base - i;
        for (let k = 0; k < thick; k++) {
          const yy = y + k;
          if (yy < 0 || yy >= H) continue;
          const xl = cx - hw + i, xr = cx + hw - i;
          if (xl >= 0 && xl < W) px[yy * W + xl] = holeFill;
          if (xr >= 0 && xr < W) px[yy * W + xr] = holeFill;
        }
      }
    }

    // Clear an ellipse of pixels (a hole in the fire), centred on fire pixel (ex, ey).
    function hole(ex, ey, rx, ry, lowerHalfOnly, runs) {
      if (rx <= 0 || ry <= 0) return;
      const x0 = Math.max(0, Math.floor(ex - rx)), x1 = Math.min(W - 1, Math.ceil(ex + rx));
      const y0 = Math.max(0, Math.floor(ey - ry)), y1 = Math.min(H - 1, Math.ceil(ey + ry));
      for (let y = y0; y <= y1; y++) {
        if (lowerHalfOnly && y + 0.5 < ey) continue;
        const dy = (y + 0.5 - ey) / ry;
        let a = -1, b = -1;
        for (let x = x0; x <= x1; x++) {
          const dx = (x + 0.5 - ex) / rx;
          if (dx * dx + dy * dy <= 1) { px[y * W + x] = holeFill; if (a < 0) a = x; b = x; }
        }
        if (runs && a >= 0) runs.push([y, a, b]);
      }
    }

    // Squeezed eye "> " or " <" (a hole in the fire): a pixel chevron pointing toward the nose. dir 1 = ">", -1 = "<".
    function chevron(ex, ey, rx, dir) {
      const hw = Math.max(2, Math.round(rx));
      const thick = Math.max(1, Math.round(cfg.happyThickness * res));
      const cx = Math.round(ex - 0.5), cy = Math.round(ey - 0.5);
      for (let i = 0; i <= hw; i++) {
        const x0 = cx + dir * (i - Math.round(hw / 2));
        for (const y of [cy - hw + i, cy + hw - i]) {
          for (let k = 0; k < thick; k++) {
            const x = x0 - dir * k;
            if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = holeFill;
          }
        }
      }
    }

    // A straight hole: a bar `thick` pixels tall (for the -_- face).
    function bar(ex, ey, halfW, thick, runs) {
      const x0 = Math.max(0, Math.round(ex - halfW)), x1 = Math.min(W - 1, Math.round(ex + halfW));
      const y0 = Math.round(ey - thick / 2);
      for (let y = y0; y < y0 + thick; y++) {
        if (y < 0 || y >= H) continue;
        for (let x = x0; x <= x1; x++) px[y * W + x] = holeFill;
        if (runs) runs.push([y, x0, x1]);
      }
    }

    // Face details, painted only over hole pixels (so they stay inside the eyes and mouth).
    function paint(x, y, col) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const i = y * W + x;
      if (px[i] === holeFill) px[i] = col;
    }
    function eyeShine(ex, ey, rx, ry) {               // a small square of white, top left of the eye
      if (!cfg.eyeShine || ry < 2 * faceK) return;
      const col = hexToABGR(cfg.eyeShine), r = Math.max(0.5, rx * cfg.shineSize / 2);
      const cx = ex - rx * 0.38, cy = ey - ry * 0.4;                  // a round dot, top left of the eye
      for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
        for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
          if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) paint(x, y, col);
    }
    function mouthDetails(mx, my, rx, ry, opened) {
      if (cfg.tongueColor && ry >= 2 * faceK) {               // tongue: a rounded blob at the bottom of the mouth
        const col = hexToABGR(cfg.tongueColor), k = cfg.tongueSize;
        const shadeT = cfg.tongueShade ? hexToABGR(cfg.tongueShade) : col, lightT = cfg.tongueLight ? hexToABGR(cfg.tongueLight) : col;
        const tx = mx, ty = my + ry * (opened ? 0.62 : 0.55), trx = rx * 0.55 * k, tr = ry * (opened ? 0.42 : 0.5) * k;
        for (let y = Math.floor(ty - tr); y <= Math.ceil(ty + tr); y++)
          for (let x = Math.floor(tx - trx); x <= Math.ceil(tx + trx); x++) {
            const dx = (x + 0.5 - tx) / trx, dy = (y + 0.5 - ty) / tr, d = dx * dx + dy * dy;
            if (d > 1) continue;
            let c = col;                                // shaded bottom, a groove down the middle, a highlight top left
            if (dy > 0.45 || d > 0.72 && dy > 0 || (Math.abs(x + 0.5 - tx) < Math.max(0.6, trx * 0.07) && dy < 0.3)) c = shadeT;
            else if ((dx + 0.42) ** 2 + (dy + 0.3) ** 2 < 0.05) c = lightT;
            paint(x, y, c);
          }
      }
      if (cfg.teethColor && opened && ry >= 2 * faceK) {      // two fangs: a wide V with a round tip, same size whatever the mouth
        const light = hexToABGR(cfg.teethColor);
        const mid = cfg.teethMid ? hexToABGR(cfg.teethMid) : light, dark = cfg.teethShade ? hexToABGR(cfg.teethShade) : mid;
        const u = res / cfg.pixelScale * cfg.teethSize;           // face pixels per game unit
        const sp = strokePx(), tw = Math.max(3, Math.round(cfg.teethW * u)), vis = Math.max(2, Math.round(cfg.teethH * u));
        const th = vis + sp, r = tw / 2, rt = Math.max(1, r * 0.3);   // the top `sp` rows hide under the mouth's border
        for (const sd of [-1, 1]) {
          const cx = Math.round(mx + sd * Math.max(rx * 0.3, tw * 0.58)) + (tw % 2 ? 0.5 : 0);   // centre on the pixel grid
          // The fang keeps its shape and hangs from the mouth's top at its centre; near the sides the
          // curved top edge can hide a corner, like a lip.
          const colour = (x, hw) => { const t = (hw - (x + 0.5 - cx) * sd) / (2 * hw); return t < 0.28 ? dark : t < 0.44 ? mid : light; };
          const c0 = Math.max(0, Math.min(W - 1, Math.floor(cx)));
          let base = Math.max(0, Math.floor(my - ry) - 1);
          while (base < my && px[base * W + c0] !== holeFill) base++;
          for (let y = 0; y < th; y++) {
            const yc = y + 0.5, tipY = th - rt;
            const hw = yc <= tipY ? rt + (r - rt) * Math.pow(Math.min(1, (tipY - yc) / Math.max(1, tipY - sp)), 0.85)   // slightly bulging sides
                                  : Math.sqrt(Math.max(0, rt * rt - (yc - tipY) ** 2));                               // round tip
            if (hw <= 0.3) continue;
            for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++)
              if (Math.abs(x + 0.5 - cx) <= hw) paint(x, base + y, colour(x, hw));   // three steps: shade, mid tone, light
          }
        }
      }
    }
    // Inner stroke: mouth pixels within `mouthStroke` of the edge go back to the hole colour, and the
    // food window (mouthRuns) shrinks to the inside, so nothing touches the mouth's outline.
    function strokePx() { return Math.max(0, Math.round(cfg.mouthStroke * res / faceK)); }   // in face-layer pixels
    let mouthMask = null;
    function mouthStroke(runs) {
      const n = strokePx();
      if (n <= 0 || !runs.length) return runs;
      if (!mouthMask || mouthMask.length !== W * H) mouthMask = new Uint8Array(W * H);
      const m = mouthMask; m.fill(0);
      let ya = H, yb = 0, xa = W, xb = 0;
      for (const [y, a, b] of runs) { for (let x = a; x <= b; x++) m[y * W + x] = 1; ya = Math.min(ya, y); yb = Math.max(yb, y); xa = Math.min(xa, a); xb = Math.max(xb, b); }
      const ring = [];
      for (let step = 1; step <= n; step++) {            // erode one ring per step (8 neighbours)
        ring.length = 0;
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
          const i = y * W + x;
          if (m[i] !== 1) continue;
          let edge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
          for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) {
            const v = m[i + dy * W + dx];
            if (v === 0 || v === 255) { edge = true; break; }
          }
          if (edge) ring.push(i);
        }
        for (const i of ring) m[i] = 255;                // set after the scan, so the ring is one pixel thick
      }
      const inner = [];
      for (let y = ya; y <= yb; y++) {
        let a = -1;
        for (let x = xa; x <= xb + 1; x++) {
          const v = x <= xb ? m[y * W + x] : 0;
          if (v === 255) px[y * W + x] = holeFill;
          if (v > 0 && v !== 255) { if (a < 0) a = x; }
          else if (a >= 0) { inner.push([y, a, x - 1]); a = -1; }
        }
      }
      return inner;
    }

    // Working colours from the base palette: resampled to `colorSteps` bands and hue-rotated.
    // Only redone when the hue, the steps or a colour changes (cheap: a few dozen colours).
    function recolor() {
      const sigNow = [cfg.hue, cfg.colorSteps, cfg.palette.join(), cfg.rimColor, cfg.popColor, cfg.popEdge].join('|');
      if (sigNow === colorSig) return;
      colorSig = sigNow;
      const ramp = cfg.palette.slice(1).map(hexToRgb);           // the first palette entry is never drawn
      const n = Math.max(2, Math.round(cfg.colorSteps));
      const out = [[0, 0, 0]];                                     // keeps the "index 0 = unused" layout
      for (let i = 0; i < n; i++) {
        const tt = (i / (n - 1)) * (ramp.length - 1), a = Math.floor(tt), b = Math.min(ramp.length - 1, a + 1), f = tt - a;
        const c = [0, 1, 2].map((k) => ramp[a][k] + (ramp[b][k] - ramp[a][k]) * f);
        out.push(hueRotate(c, cfg.hue));
      }
      palRGB = out;
      rimRGB = hueRotate(hexToRgb(cfg.rimColor || '#000000'), cfg.hue);
      popNow = rgbHex(hueRotate(hexToRgb(cfg.popColor), cfg.hue));
      popEdgeNow = rgbHex(hueRotate(hexToRgb(cfg.popEdge), cfg.hue));
      // Soft glow behind the fire, in the fire's bright colour.
      const gs = 64, g = glowCanvas.getContext('2d');
      g.clearRect(0, 0, gs, gs);
      const grad = g.createRadialGradient(gs / 2, gs / 2, 0, gs / 2, gs / 2, gs / 2);
      grad.addColorStop(0, colorAt(0.7));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, gs, gs);
      buildLut(Math.max(0, lutBright));
    }

    // A fire colour by share of the ramp (0 = darkest band, 1 = white-hot), as a hex string.
    function colorAt(share) {
      const i = 1 + Math.round(Math.max(0, Math.min(1, share)) * (palRGB.length - 2));
      return rgbHex(palRGB[i] || [255, 255, 255]);
    }

    // Palette lookup: heat (0..255) -> packed color, with hard pixel-art steps.
    // `bright` (0..1+) brightens every colour by that share: used while the fire is eating.
    function buildLut(bright) {
      const steps = palRGB.length;
      const cols = palRGB.map(([r, g, b]) => {
        const k = 1 + bright, add = bright * 40;
        const R = Math.min(255, r * k + add), G = Math.min(255, g * k + add), B = Math.min(255, b * k + add * 0.5);
        return ((255 << 24) | (Math.round(B) << 16) | (Math.round(G) << 8) | Math.round(R)) >>> 0;
      });
      const [rr, rg, rb] = rimRGB, k2 = 1 + bright * 0.5;
      rimPacked = ((255 << 24) | (Math.round(Math.min(255, rb * k2)) << 16) | (Math.round(Math.min(255, rg * k2)) << 8) | Math.round(Math.min(255, rr * k2))) >>> 0;
      for (let v = 0; v < 256; v++) {
        if (v < 18) { lut[v] = 0; continue; } // transparent outside the flame
        lut[v] = cols[Math.min(steps - 1, 1 + Math.floor((v - 18) / (238 / (steps - 1))))];
      }
      lutBright = bright;
    }

    let renderMs = 0;
    function render() {
      const t0 = performance.now();
      // Eating heat brightens the colours. Only rebuilt when the brightness actually changes.
      const bright = heat * cfg.eatBrightness;
      recolor();                                         // hue / steps sliders (no-op unless changed)
      if (Math.abs(bright - lutBright) > 0.004) buildLut(bright);
      const R = cfg.bodyRadius * W, cy = H - 1 - R;
      const rise = Math.floor(scroll), rise2 = Math.floor(scroll * 1.7);

      // Squash is computed, not a stretched image: each output pixel reads the fire from a
      // squashed position (shorter and wider, feet on the ground), so the pixel grid stays crisp.
      // Negative squash (the bounce back) makes it taller and narrower.
      const sq = Math.max(-0.45, Math.min(0.85, squash));
      // Puff (food held in the mouth): wider and a bit taller, the same way, without stretching pixels.
      const pop = 1 + popS;                            // food arriving: a quick scale-up that bounces back
      const base = H - 1, mid = W / 2 - 0.5, wide = (1 + sq * 0.7 + puff) * pop, vf = (1 - sq) * (1 + puff * 0.35) * pop;
      for (let y = 0; y < H; y++) {
        const src = Math.round(base - (base - y) / vf);
        rowSrc[y] = src < 0 ? -1 : src;
      }
      for (let x = 0; x < W; x++) {
        const src = Math.round(mid + (x - mid) / wide);
        colSrc[x] = src < 0 || src >= W ? -1 : src;
      }
      const mapY = (v) => base - (base - v) * vf;        // source -> on screen, for the face
      const mapX = (v) => mid + (v - mid) * wide;
      const mask = NOISE - 1;

      // Sideways sway per row, stronger toward the tip.
      for (let y = 0; y < H; y++) {
        const up = Math.max(0, (cy - y) / (R * cfg.tipStretch));
        rowSway[y] = Math.round(Math.sin(t * cfg.swaySpeed + (y / res) * 0.22) * cfg.sway * res * up * up);
      }

      // Face geometry (follows the sway at face height).
      const faceY = cy, fs = rowSway[Math.max(0, Math.min(H - 1, Math.round(mapY(faceY))))];
      const fx = mapX(W / 2) + fs;
      let blink = 1;
      if (cfg.blinkEvery > 0 && blinkT % cfg.blinkEvery < 0.14) blink = 0.15; // eyes almost shut for a moment
      const eyeRx = cfg.eyeW * R, eyeRy = Math.max(0.6, cfg.eyeH * R * blink);
      const ey = mapY(faceY + cfg.eyeY * R), eyeL = fx - cfg.eyeSpacing * R * wide, eyeR = fx + cfg.eyeSpacing * R * wide;
      const open = Math.max(cfg.mouthOpen, openNow);
      const my = mapY(faceY + cfg.mouthY * R);
      const mRx = cfg.mouthW * R * wide * (1 + Math.max(0, open - 1) * 0.35), mRy = Math.max(0.6, cfg.mouthH * R * (1 + open * 2.2));
      const holes = [[eyeL, ey, eyeRx, eyeRy], [eyeR, ey, eyeRx, eyeRy], [fx, my, mRx, mRy]];

      // Face field: 1 right at the eyes and mouth, fading to 0 within faceMargin pixels,
      // stretched upward by faceWake so the flame keeps flowing around them as it rises.
      if (faceBox) for (let y = faceBox[1]; y <= faceBox[3]; y++) face.fill(0, y * W + faceBox[0], y * W + faceBox[2] + 1);
      const m = Math.max(0.5, cfg.faceMargin * res), wake = Math.max(1, cfg.faceWake);
      let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
      for (const [hx, hy, rx, ry] of holes) {
        bx0 = Math.min(bx0, Math.floor(hx - rx - m)); bx1 = Math.max(bx1, Math.ceil(hx + rx + m));
        by0 = Math.min(by0, Math.floor(hy - ry - m * wake)); by1 = Math.max(by1, Math.ceil(hy + ry + m));
      }
      bx0 = Math.max(0, bx0); by0 = Math.max(0, by0); bx1 = Math.min(W - 1, bx1); by1 = Math.min(H - 1, by1);
      faceBox = [bx0, by0, bx1, by1];
      for (let y = by0; y <= by1; y++) {
        for (let x = bx0; x <= bx1; x++) {
          let best = 0;
          for (const [hx, hy, rx, ry] of holes) {
            const ddx = (x + 0.5 - hx) / (rx + m);
            const up = y + 0.5 < hy;
            const ddy = (y + 0.5 - hy) / (ry + (up ? m * wake : m));
            const e = 1 - Math.sqrt(ddx * ddx + ddy * ddy);
            if (e > best) best = e;
          }
          face[y * W + x] = best > 1 ? 1 : best;
        }
      }

      // Thrown objects (setObstacles): the flame dents away from them, parts around them and
      // trails above them. Stored signed: the sign says which side to push the pattern.
      for (const [x0, y0, x1, y1] of obstBoxes) for (let y = y0; y <= y1; y++) obst.fill(0, y * W + x0, y * W + x1 + 1);
      obstBoxes = [];
      for (const ob of obstacles) {
        const om = Math.max(0.5, cfg.objMargin * res), ow = Math.max(1, cfg.objWake), orr = ob.r * res;
        const x0 = Math.max(0, Math.floor(ob.x - orr - om)), x1 = Math.min(W - 1, Math.ceil(ob.x + orr + om));
        const y0 = Math.max(0, Math.floor(ob.y - orr - om * ow)), y1 = Math.min(H - 1, Math.ceil(ob.y + orr + om));
        if (x0 > x1 || y0 > y1) continue;   // not over the fire yet
        obstBoxes.push([x0, y0, x1, y1]);
        for (let y = y0; y <= y1; y++) {
          const up = y + 0.5 < ob.y;
          const ddy = (y + 0.5 - ob.y) / (orr + (up ? om * ow : om));
          for (let x = x0; x <= x1; x++) {
            const ddx = (x + 0.5 - ob.x) / (orr + om);
            let e = 1 - Math.sqrt(ddx * ddx + ddy * ddy);
            if (e <= 0) continue;
            e = e * 1.6 > 1 ? 1 : e * 1.6;
            const i = y * W + x, cur = obst[i] < 0 ? -obst[i] : obst[i];
            if (e > cur) obst[i] = x + 0.5 < ob.x ? -e : e;
          }
        }
      }
      const dent = cfg.objDent, opart = cfg.objPart * res, ocool = cfg.objCool;
      const rimW = cfg.rimColor ? cfg.rimWidth : 0, rimSide = cfg.rimSide < 0 ? -1 : 1;

      const calm = cfg.faceCalm, part = cfg.facePart * res, fheat = cfg.faceHeat;
      const inv = 1 / res;
      const myRow = Math.round(my);
      for (let y = 0; y < H; y++) {
        const sy = rowSrc[y], s = rowSway[y], row = y * W;
        if (sy < 0) { px.fill(0, row, row + W); continue; }    // above the squashed flame
        const k = rowK[sy], srow = sy * W;
        const fl = flare * (y <= myRow ? 1 : 0.35);          // a bite flares the flame, mostly above the mouth
        const yb = Math.floor(y * inv);                       // noise read in resolution-1 units
        const ny1 = ((yb + rise) & mask) * NOISE, ny2 = ((yb + rise2) & mask) * NOISE;
        for (let x = 0; x < W; x++) {
          const bx = x - s;
          const cx2 = bx < 0 || bx >= W ? -1 : colSrc[bx];
          if (cx2 < 0) { px[row + x] = 0; continue; }
          const ov = obst[row + x], oa = ov < 0 ? -ov : ov;   // a thrown object here?
          const b = body[srow + cx2] + fl * colMid[x] - oa * dent;  // flare grows it up the middle; objects dent it
          if (b < -25) { px[row + x] = 0; continue; } // outside: no detached bits, and skip the noise reads
          const f = face[row + x];
          // Near the face (and thrown objects), the flame pattern is pushed aside so it parts around them.
          let nx = f > 0 ? x + (x < fx ? -1 : 1) * Math.round(f * part) : x;
          if (oa > 0) nx += Math.round(ov * opart);
          const nb = Math.floor(nx * inv);
          const n = n1[ny1 + (nb & mask)] * 0.62 + n2[ny2 + ((nb + 21) & mask)] * 0.38; // 0..255
          let flick = (n - 150) * k * 2.2;
          if (f > 0) flick *= 1 - f * calm;                  // calmer, smoother flow around the face
          if (b + flick < 18) { px[row + x] = 0; continue; } // outside the flame this tick
          let v;
          if (b + flick < 46) v = 34;                        // thin dark outline at the flame's edge
          else if (rimW > 0 && b + flick < 46 + rimW && (x - mid) * rimSide > 0) { px[row + x] = rimPacked; continue; } // rim light
          else {
            v = tone[srow + cx2] + flick + fl + f * fheat + oa * ocool;
            v = v < 56 ? 56 : v > 255 ? 255 : v | 0;         // inside: red at the darkest, never the outline colour
          }
          px[row + x] = lut[v];
        }
      }

      // Sparks: a few hot pixels rising off the tip, looping, deterministic.
      for (let i = 0; i < cfg.sparks; i++) {
        const life = 1.1 + hash(i * 31 + 5) * 0.9;
        const ph = ((t + hash(i * 17 + 3) * life) % life) / life;
        const sx = Math.round(W / 2 + (hash(i * 13 + 1) - 0.5) * R * 1.2 + Math.sin(t * 3 + i) * 1.5 * res);
        const sy = Math.round(cy - R * cfg.tipStretch * 0.4 - ph * (cy - 1));
        if (sx >= 0 && sx < W && sy >= 0 && sy < H && px[sy * W + sx] === 0) {
          px[sy * W + sx] = lut[ph < 0.5 ? 240 : 150];
        }
      }

      // Face: drawn on its own layer at `faceRes` times the fire's resolution (rounder eyes and
      // mouth, room for shading), on top of the fire. The face helpers draw into whatever px/W/H/res
      // are, so they are pointed at the face layer for this block. The mouth's pixels are recorded
      // (mouthRuns, in face-layer pixels) so the game can show the food inside it.
      const FK = faceK;
      const keep = [px, W, H, res];
      px = fpx; W = FW; H = FH; res *= FK;
      fpx.fill(0);
      const F_eyeL = eyeL * FK, F_eyeR = eyeR * FK, F_ey = ey * FK, F_eyeRx = eyeRx * FK, F_eyeRy = eyeRy * FK;
      const F_fx = fx * FK, F_my = my * FK, F_mRx = mRx * FK, F_mRy = mRy * FK, F_R = R * FK;
      mouthRuns = [];
      const thick = Math.max(1, Math.round(cfg.happyThickness * res));
      if (furyFace) {                                           // Fury: >o<
        chevron(F_eyeL, F_ey, F_eyeRx * cfg.furyEyes, 1);
        chevron(F_eyeR, F_ey, F_eyeRx * cfg.furyEyes, -1);
        const r = F_mRx * cfg.furyMouth * (1 + open * 0.3);
        hole(F_fx, F_my, r, Math.max(F_mRy, r), false, mouthRuns);
        mouthDetails(F_fx, F_my, r, Math.max(F_mRy, r), true);
      } else if (swallowT > 0) {                                // swallowing: -_-
        bar(F_eyeL, F_ey, F_eyeRx * 1.15, thick);
        bar(F_eyeR, F_ey, F_eyeRx * 1.15, thick);
        bar(F_fx, F_my, F_mRx * 0.7, thick, mouthRuns);
      } else {
        if (cfg.happyEyes && smileT <= 0 && (bitesLeft > 0 || chewsLeft > 0)) { // chomping: happy ^^ eyes (round eyes while smiling :) )
          const hy = F_ey + cfg.happyY * F_R;
          caret(F_eyeL, hy, F_eyeRx);
          caret(F_eyeR, hy, F_eyeRx);
        } else {
          hole(F_eyeL, F_ey, F_eyeRx, F_eyeRy, false);
          hole(F_eyeR, F_ey, F_eyeRx, F_eyeRy, false);
          eyeShine(F_eyeL, F_ey, F_eyeRx, F_eyeRy);
          eyeShine(F_eyeR, F_ey, F_eyeRx, F_eyeRy);
        }
        if (smileT > 0 && open < 0.25) {                        // just swallowed: big :) smile
          const sry = Math.max(F_mRy, cfg.mouthH * F_R) * cfg.smileSize * 1.6;
          hole(F_fx, F_my, F_mRx * cfg.smileSize, sry, true, mouthRuns);
          mouthDetails(F_fx, F_my, F_mRx * cfg.smileSize, sry, false);
        } else {
          hole(F_fx, F_my, F_mRx, F_mRy, open < 0.25, mouthRuns);       // closed = smile (lower half only)
          mouthDetails(F_fx, F_my, F_mRx, F_mRy, open >= 0.25);
        }
      }

      if (swallowT <= 0 || furyFace) mouthRuns = mouthStroke(mouthRuns);

      [px, W, H, res] = keep;
      fctx.putImageData(fimg, 0, 0);

      // Smooth face (faceStyle 'smooth'): what to draw, in fire pixels; drawn with curves in draw().
      {
        const chomping = cfg.happyEyes && smileT <= 0 && (bitesLeft > 0 || chewsLeft > 0);
        let eyes, mouth, mrx = mRx, mry = mRy;
        if (furyFace) { eyes = 'fury'; mouth = 'oval'; mrx = mRx * cfg.furyMouth * (1 + open * 0.3); mry = Math.max(mRy, mrx); }
        else if (swallowT > 0) { eyes = 'closed'; mouth = 'bean'; }
        else {
          eyes = chomping ? 'happy' : blink < 1 ? 'closed' : open >= 0.25 ? 'raised' : 'round';
          if (open >= 0.25) mouth = 'oval';
          else if (smileT > 0) mouth = 'bigsmile';
          else mouth = chomping ? 'grin' : 'smile';
        }
        faceState = { eyes, mouth, eyeL, eyeR, ey, hy: ey + cfg.happyY * R, erx: eyeRx, ery: cfg.eyeH * R, fx, my, mrx, mry, R, open };
      }

      lastMouth = [fx, my];  // where bite particles pop from (fire pixels)
      mouthBox = [fx, my, mRx, mRy];

      octx.putImageData(img, 0, 0);
      renderMs = renderMs * 0.9 + (performance.now() - t0) * 0.1; // smoothed cost of one fire update
    }

    function update(dt) {
      if (signature() !== sig) build();
      heat = Math.max(minHeat, heat - cfg.heatDecay * dt);   // cools back down (not below minHeat during Fury)
      t += dt; blinkT += dt;
      // Swallow: hold the squash (face -_-), then shoot up into a stretch and smile :)
      if (swallowT > 0) {
        swallowT -= dt;
        if (swallowT <= 0) {
          swallowT = 0;
          squash = -cfg.swallowStretch;
          squashVel = 0;
          smileT = cfg.smileTime;
          flare = Math.max(flare, cfg.biteFlare);
          acc = 1 / Math.max(1, cfg.fps);
        }
      } else if (smileT > 0) smileT = Math.max(0, smileT - dt);
      // Chewing: each bite snaps the mouth wide open (and fires the bite right then: squash,
      // flare, particles), then the mouth closes. The next bite, if any, starts when it's shut.
      if (bitesLeft > 0) {
        cycleT += dt;
        if (cycleT >= CYCLE_T) {
          bitesLeft--;
          cycleT = 0;
          if (bitesLeft > 0) bite();
          else {
            // Done biting: chew a few times, mouth only. 2 or 3 (chewsMin..chewsMax), varies per feed.
            const lo = Math.max(0, Math.round(cfg.chewsMin)), hi = Math.max(lo, Math.round(cfg.chewsMax));
            chewsLeft = lo + Math.floor(hash(bites * 7919 + 13) * (hi - lo + 1));
            chewPhase = 0;
          }
        }
      } else if (chewsLeft > 0) {
        chewPhase += dt;
        if (chewPhase >= cfg.chewTime) { chewsLeft--; chewPhase = 0; }
      }
      if (bitesLeft > 0) openNow = cycleT < OPEN_T ? cycleT / OPEN_T : Math.max(0, 1 - (cycleT - OPEN_T) / CLOSE_T);
      else if (chewsLeft > 0) openNow = Math.sin(Math.PI * chewPhase / Math.max(0.05, cfg.chewTime)) * cfg.chewOpen;
      else openNow = 0;
      // Food arriving: the mouth opens extra wide and closes, the flame scales up and dips down,
      // both bouncing back (springs, sub-stepped so they're stable at any frame rate).
      openNow = Math.max(openNow, arriveOpenAmt);
      arriveOpenAmt *= Math.exp(-dt * 7);
      const ab = 3 + (1 - Math.max(0, Math.min(1, cfg.arriveBounce))) * 24;
      for (let i = 0, n = Math.ceil(dt / 0.008); i < n; i++) {
        const h = dt / n;
        popV += (-220 * popS - ab * popV) * h; popS += popV * h;
        dropV += (-220 * dropY - ab * dropV) * h; dropY += dropV * h;
      }
      // Bite particles move every screen frame (smooth), with drag: fast at first, then slowing down.
      updateParticles(dt);
      flare *= Math.exp(-dt * 6);
      springSquash(dt);
      // The flame pattern rises at its normal speed, faster for a moment after a bite.
      scroll += dt * (cfg.riseSpeed + cfg.biteWhoosh * (flare / Math.max(1, cfg.biteFlare)));
      acc += dt;
      const step = 1 / Math.max(1, cfg.fps);
      if (acc >= step) {
        acc %= step;
        render();
      }
    }

    // One bite: squash, flare, and a pop of particles out of the mouth.
    function bite() {
      acc = 1 / Math.max(1, cfg.fps);   // redraw the fire on the very next frame, so the tap feels instant
      {
        bites++;
        flare = cfg.biteFlare;
        squash = cfg.biteSquash;
        squashVel = 0;
        // Pop: particles fired out of the mouth in a fan, fast, each a bit different.
        const seed = bites * 977;
        const spread = cfg.biteSpread * Math.PI / 180;
        for (let i = 0; i < cfg.biteSparks; i++) {
          const ang = -Math.PI / 2 + (hash(seed + i * 7) - 0.5) * spread;
          const sp = cfg.biteSpeed * res * (0.55 + hash(seed + i * 13 + 1) * 0.65);
          burst.push({
            x: lastMouth[0] + (hash(seed + i * 5 + 2) - 0.5) * 2 * res, y: lastMouth[1],
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
            age: 0, life: cfg.biteLife * (0.7 + hash(seed + i * 3 + 3) * 0.6),
            nseed: Math.floor(hash(seed + i * 17 + 4) * NOISE),  // where this particle reads the noise
          });
        }
      }
    }

    function updateParticles(dt) {
      const drag = Math.exp(-cfg.biteDrag * dt);
      for (let i = burst.length - 1; i >= 0; i--) {
        const p = burst[i];
        p.age += dt;
        if (p.age >= p.life) { burst.splice(i, 1); continue; }
        p.vx *= drag; p.vy *= drag;
        p.vy += 12 * res * dt;          // a light pull down once they've slowed
        // Turbulence: a smooth noise field (the fire's own tables) that drifts over time,
        // so each particle curls and wobbles instead of flying straight.
        if (cfg.popNoise) {
          const nsz = cfg.popNoiseSize * 2, m = NOISE - 1;
          const qx = (Math.floor((p.x / res) * nsz + p.nseed) & m), qy = (Math.floor((p.y / res) * nsz + t * 24) & m);
          p.vx += ((n1[qy * NOISE + qx] - 128) / 128) * cfg.popNoise * res * dt;
          p.vy += ((n2[((qy + 32) & m) * NOISE + qx] - 128) / 128) * cfg.popNoise * res * dt;
        }
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }

    // Spring back with an overshoot: squash, stretch taller, settle. Sub-stepped so it's
    // stable at any frame rate.
    function springSquash(dt) {
      if (swallowT > 0) {                               // swallowing: hold the squash
        squash += (cfg.swallowSquash - squash) * Math.min(1, dt * 25);
        squashVel = 0;
        return;
      }
      const damp = 4 + (1 - Math.max(0, Math.min(1, cfg.biteBounce))) * 26;
      for (let i = 0, n = Math.ceil(dt / 0.008); i < n; i++) {
        const h = dt / n;
        squashVel += (-260 * squash - damp * squashVel) * h;
        squash += squashVel * h;
      }
    }

    // ---- Smooth face: curves at full screen resolution, rounded everywhere ----
    // Shapes in fire pixels (X, Y), placed on screen with the draw() origin and scale.
    function mouthShape(c, f, k, inset) {        // adds the mouth outline to the path; inset shrinks it (food window)
      const P = (x, y) => [f.ox + x * f.s, f.oy + y * f.s];
      const cx = f.fx, cy = f.my, rx = Math.max(0.5, f.rx - inset), ry = Math.max(0.5, f.ry - inset);
      if (k === 'oval') { const [x, y] = P(cx, cy); c.ellipse(x, y, rx * f.s, ry * f.s, 0, 0, Math.PI * 2); return; }
      if (k === 'bean') {                           // closed mouth full of food: a bean with a dip on top
        const [a, b] = P(cx - rx, cy), [d1, d2] = P(cx, cy - ry * 0.15), [e, g] = P(cx + rx, cy);
        c.moveTo(a, b);
        c.bezierCurveTo(...P(cx - rx, cy - ry * 1.1), ...P(cx - rx * 0.15, cy - ry * 1.0), d1, d2);
        c.bezierCurveTo(...P(cx + rx * 0.15, cy - ry * 1.0), ...P(cx + rx, cy - ry * 1.1), e, g);
        c.bezierCurveTo(...P(cx + rx, cy + ry * 1.5), ...P(cx - rx, cy + ry * 1.5), a, b);
        return;
      }
      // smile / bigsmile / grin: a D shape, top edge slightly curved, round bottom
      const dip = k === 'grin' ? 0.25 : 0.12, bot = k === 'grin' ? 1.25 : 1.35;
      c.moveTo(...P(cx - rx, cy - ry * 0.1));
      c.quadraticCurveTo(...P(cx, cy + ry * dip), ...P(cx + rx, cy - ry * 0.1));
      c.bezierCurveTo(...P(cx + rx, cy + ry * bot), ...P(cx - rx, cy + ry * bot), ...P(cx - rx, cy - ry * 0.1));
    }
    function mouthGeom(st, ox, oy, s) {
      const R = st.R, k = st.mouth;
      let rx = st.mrx, ry = st.mry, my = st.my;
      if (k === 'smile') { rx = st.mrx * cfg.smoothSmileW; ry = cfg.mouthH * R * cfg.smoothSmileH; }
      else if (k === 'bigsmile') { rx = st.mrx * cfg.smileSize * 1.05; ry = cfg.mouthH * R * cfg.smoothSmileH * 1.35; }
      else if (k === 'grin') { rx = st.mrx * cfg.smileSize * 1.05; ry = cfg.mouthH * R * cfg.smoothSmileH * 1.3; }
      else if (k === 'bean') { rx = st.mrx * 0.85; ry = cfg.mouthH * R * 1.3; my += ry * 0.2; }
      else if (k === 'oval' && !furyFace) { rx = st.mrx * 0.82; }
      return { ox, oy, s, fx: st.fx, my, rx, ry, k, lw: cfg.smoothLine * R };   // lw: outline width, fire px
    }
    function drawSmoothFace(c, ox, oy, s) {
      const st = faceState; if (!st) return;
      const R = st.R, ink = cfg.holeColor || '#2a0c04', lwE = cfg.smoothLine * R * 1.25 * s;
      const P = (x, y) => [ox + x * s, oy + y * s];
      c.save();
      c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = ink; c.fillStyle = ink;
      // Eyes
      for (const [ex, dir] of [[st.eyeL, 1], [st.eyeR, -1]]) {
        const rx = st.erx, ry = st.ery;
        c.lineWidth = lwE;
        c.beginPath();
        if (st.eyes === 'round') {
          c.ellipse(...P(ex, st.ey), rx * s, ry * s, 0, 0, Math.PI * 2); c.fill();
          if (cfg.eyeShine) {
            c.fillStyle = cfg.eyeShine; c.beginPath();
            c.arc(...P(ex - rx * 0.32, st.ey - ry * 0.38), rx * cfg.shineSize * 0.75 * s, 0, Math.PI * 2); c.fill(); c.fillStyle = ink;
          }
          continue;
        }
        if (st.eyes === 'happy') {                   // ^ : a thick rounded caret
          const w = rx * 1.05, h = rx * 0.75, y = st.hy;
          c.moveTo(...P(ex - w, y + h * 0.5)); c.lineTo(...P(ex, y - h * 0.5)); c.lineTo(...P(ex + w, y + h * 0.5));
        } else if (st.eyes === 'fury') {             // > <
          const w = rx * 0.95 * cfg.furyEyes, h = rx * 0.85 * cfg.furyEyes, x0 = ex - dir * w * 0.5;
          c.moveTo(...P(x0, st.ey - h)); c.lineTo(...P(x0 + dir * w, st.ey)); c.lineTo(...P(x0, st.ey + h));
        } else if (st.eyes === 'closed') {           // a soft closed lid: a curve bowing down
          const w = rx * 1.1;
          c.moveTo(...P(ex - w, st.ey)); c.quadraticCurveTo(...P(ex, st.ey + ry * 0.75), ...P(ex + w, st.ey));
        } else {                                     // raised: a curve bowing up (surprised, waiting for food)
          const w = rx * 1.05;
          c.moveTo(...P(ex - w, st.ey + ry * 0.25)); c.quadraticCurveTo(...P(ex, st.ey - ry * 0.85), ...P(ex + w, st.ey + ry * 0.25));
        }
        c.stroke();
      }
      // Mouth: dark fill, then teeth and tongue inside it, then the outline on top
      const g = mouthGeom(st, ox, oy, s), lw = g.lw * s;
      c.beginPath(); mouthShape(c, g, g.k, 0);
      if (g.k === 'grin') {                          // closed grin: a row of teeth
        c.fillStyle = cfg.smoothGrinTeeth; c.fill();
        c.save(); c.clip();
        c.strokeStyle = ink; c.lineWidth = lw * 0.6;
        for (const t of [-0.33, 0.33]) { c.beginPath(); c.moveTo(...P(g.fx + g.rx * t, g.my - g.ry)); c.lineTo(...P(g.fx + g.rx * t * 0.85, g.my + g.ry * 1.2)); c.stroke(); }
        c.restore();
      } else {
        c.fillStyle = ink; c.fill();
        if (g.k !== 'bean') {
          c.save(); c.beginPath(); mouthShape(c, g, g.k, 0); c.clip();
          // tongue: a soft blob at the bottom with a highlight
          if (cfg.tongueColor) {
            const tw = g.rx * 0.62 * cfg.tongueSize, th = g.ry * (g.k === 'oval' ? 0.42 : 0.55) * cfg.tongueSize;
            const ty = g.k === 'oval' ? g.my + g.ry * 0.62 : g.my + g.ry * 0.78;
            c.fillStyle = cfg.tongueColor; c.beginPath(); c.ellipse(...P(g.fx, ty), tw * s, th * s, 0, 0, Math.PI * 2); c.fill();
            if (cfg.tongueLight) { c.fillStyle = cfg.tongueLight; c.beginPath(); c.ellipse(...P(g.fx - tw * 0.45, ty - th * 0.3), tw * 0.2 * s, th * 0.25 * s, 0, 0, Math.PI * 2); c.fill(); }
          }
          // fangs: two soft drops hanging from the top edge
          if (cfg.teethColor) {
            const fw = cfg.smoothFangW * R * cfg.teethSize, fh = cfg.smoothFangH * R * cfg.teethSize;
            const dip = g.k === 'grin' ? 0.25 : 0.12;
            for (const sd of [-1, 1]) {
              const u = g.k === 'oval' ? 0.42 : 0.5, cx = g.fx + sd * g.rx * u;
              const edge = g.k === 'oval' ? g.my - g.ry * Math.sqrt(1 - u * u)          // the mouth's top edge above the fang
                                          : g.my - g.ry * 0.1 + dip * g.ry * (1 - u * u);
              const yTop = edge - g.lw;                                              // its root hides under the outline
              c.beginPath();
              c.moveTo(...P(cx - fw / 2, yTop));
              c.bezierCurveTo(...P(cx - fw / 2, yTop + fh * 0.75), ...P(cx - fw * 0.18, yTop + fh), ...P(cx, yTop + fh));
              c.bezierCurveTo(...P(cx + fw * 0.18, yTop + fh), ...P(cx + fw / 2, yTop + fh * 0.75), ...P(cx + fw / 2, yTop));
              c.closePath();
              c.fillStyle = cfg.teethColor; c.fill();
              if (cfg.teethShade) {                  // shade on the outer side
                c.save(); c.clip();
                c.fillStyle = cfg.teethShade; c.beginPath();
                c.ellipse(...P(cx + sd * fw * 0.62, yTop + fh * 0.35), fw * 0.42 * s, fh * 0.9 * s, 0, 0, Math.PI * 2); c.fill();
                c.restore();
              }
            }
          }
          c.restore();
        }
      }
      c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); mouthShape(c, g, g.k, 0); c.stroke();
      c.restore();
    }

    // The smooth face drawn small (one pixel = facePixel game units), hard-edged, then scaled up with
    // no smoothing: the same round shapes, with a pixel look. Redrawn only when the face changes.
    let pixCanvas = null, pixCtx = null, pixKey = '';
    function drawPixelatedFace(c, ox, oy, s, w, h) {
      const k = cfg.facePixel, pw = Math.max(1, Math.round(w / k)), ph = Math.max(1, Math.round(h / k));
      if (!pixCanvas) { pixCanvas = document.createElement('canvas'); pixCtx = pixCanvas.getContext('2d', { willReadFrequently: true }); }
      const key = [pw, ph, s].join('|');
      if (pixCanvas.width !== pw || pixCanvas.height !== ph) { pixCanvas.width = pw; pixCanvas.height = ph; }
      if (key !== pixKey || pixCanvas._state !== faceState) {
        pixKey = key; pixCanvas._state = faceState;
        pixCtx.clearRect(0, 0, pw, ph);
        drawSmoothFace(pixCtx, 0, 0, s * pw / w);
        const im = pixCtx.getImageData(0, 0, pw, ph), d = im.data;   // hard edges: no half-transparent pixels
        for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 110 ? 255 : 0;
        pixCtx.putImageData(im, 0, 0);
      }
      const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
      c.drawImage(pixCanvas, ox, oy, w, h);
      c.imageSmoothingEnabled = sm;
    }

    function draw(ctx, x, y) {
      const s = (cfg.pixelScale * boost) / res, w = W * s, h = H * s;   // smaller pixels at higher resolution, same size overall
      if (cfg.glow + heat * cfg.eatGlow > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, cfg.glow + heat * cfg.eatGlow);   // glows more while eating
        ctx.globalCompositeOperation = 'lighter';
        const gr = w * (1.3 + heat * cfg.eatGlow * 0.3);
        ctx.drawImage(glowCanvas, x - gr, y - h * 0.45 - gr, gr * 2, gr * 2);
        ctx.restore();
      }
      const smooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      const ox = Math.round(x + shakeX - w / 2), oy = Math.round(y + shakeY + dropY - h);   // dropY: the arrival dip
      ctx.drawImage(off, ox, oy, w, h);
      if (cfg.faceStyle === 'smooth') {
        if (cfg.facePixel > 0) drawPixelatedFace(ctx, ox, oy, s, w, h);
        else drawSmoothFace(ctx, ox, oy, s);
      }
      else ctx.drawImage(foff, ox, oy, w, h);       // the pixel face, at its finer resolution
      lastDraw = { ox, oy, s };
      ctx.imageSmoothingEnabled = smooth;

      // Bite particles, snapped to the fire's pixel grid so they match its pixels.
      // A dark edge pixel trails behind each one so the yellow reads even over the white core.
      for (const p of burst) {
        const k = p.age / p.life;
        const size = Math.max(1, Math.round((k < 0.35 ? 2 : 1) * res));   // big at the pop, then small
        const gx = Math.round(p.x), gy = Math.round(p.y);
        const sp = Math.hypot(p.vx, p.vy) || 1;
        const tx = Math.round(gx - (p.vx / sp) * size), ty = Math.round(gy - (p.vy / sp) * size);
        ctx.fillStyle = popEdgeNow;
        ctx.fillRect(ox + tx * s, oy + ty * s, size * s, size * s);
        if (size > 1) ctx.fillRect(ox + (gx - 1) * s, oy + (gy - 1) * s, (size + 2) * s, (size + 2) * s); // dark border while big
        ctx.fillStyle = k < 0.75 ? popNow : popEdgeNow;  // turns dark just before vanishing
        ctx.fillRect(ox + gx * s, oy + gy * s, size * s, size * s);
      }
    }

    build();
    render();
    return {
      cfg, update, draw,
      // Feed: bites right away on the tap, then keeps biting for the given time (one bite per 0.33 s).
      chew(seconds = 1.2) {
        heat = Math.min(1, heat + cfg.heatPerFeed);   // eating heats the fire up
        bitesLeft = Math.max(1, Math.round(seconds / CYCLE_T));
        cycleT = 0;
        chewsLeft = 0;  // a new tap interrupts the chewing
        bite();
      },
      // One chew (a tap): squash and stretch, flare, pop, heat, happy eyes, one mouth snap.
      chomp() {
        heat = Math.min(1, heat + cfg.heatPerFeed);
        bitesLeft = 1;
        cycleT = 0;
        chewsLeft = 0;
        bite();
      },
      // Swallow a piece: squash held with a -_- face, then a stretch and a big smile.
      swallow() {
        swallowT = cfg.swallowHold;
        smileT = 0;
        acc = 1 / Math.max(1, cfg.fps);
      },
      // Fullness from the food held: 0 = normal, 0.2 = 20% wider (and a bit taller).
      setPuff(v) { puff = Math.max(0, v || 0); },
      // Food just reached the mouth: mouth opens wide, flame scales up and dips, bouncing back.
      arrive() {
        arriveOpenAmt = Math.max(arriveOpenAmt, cfg.arriveOpen);
        popS = cfg.arriveScale; popV = 0;
        dropY = cfg.arriveDrop; dropV = 0;
        acc = 1 / Math.max(1, cfg.fps);
      },
      get swallowing() { return swallowT > 0; },
      get smiling() { return smileT > 0; },
      // The mouth hole, in fire pixels: rows [y, x0, x1], and [centreX, centreY, radiusX, radiusY].
      get mouthRuns() { return mouthRuns; },
      get faceRes() { return faceK; },
      // Smooth face: adds the inside of the mouth (food window) to ctx's path; false if there is none.
      mouthClip(c) {
        if (cfg.faceStyle !== 'smooth' || !faceState || !lastDraw) return false;
        const k = faceState.mouth; if (k === 'grin') return false;
        const g = mouthGeom(faceState, lastDraw.ox, lastDraw.oy, lastDraw.s);
        mouthShape(c, g, k, g.lw * 0.5); return true;
      },          // mouthRuns are in fire pixels / faceRes
      get mouthBox() { return mouthBox; },
      get pixels() { return W * H; },
      get renderMs() { return renderMs; },
      get bites() { return bites; },
      get squash() { return squash; },
      get particles() { return burst.length; },
      get chewing() { return chewsLeft; },
      get mouth() { return openNow; },
      get heat() { return heat; },
      color: (share) => colorAt(share),   // current fire colour (after hue / steps), e.g. for a halo
      // Thrown objects, in fire pixels: [{ x, y, r }]. Set every frame; the flame reacts at its next update.
      setObstacles(list) { obstacles = list || []; },
      // Where the fire grid sits on screen when drawn at (x, y): top-left corner and pixel size.
      origin(x, y) { const sc = (cfg.pixelScale * boost) / res; return { ox: Math.round(x + shakeX - (W * sc) / 2), oy: Math.round(y + shakeY + dropY - H * sc), s: sc }; },
      // Fury look: draw scale (1 = normal), shake offset in game units, and the lowest heat (brightness) it can cool to.
      // Fury face >o< on or off.
      setFuryFace(on) { if (furyFace !== !!on) { furyFace = !!on; acc = 1 / Math.max(1, cfg.fps); } },
      setBoost(scale = 1, sx = 0, sy = 0, hot = 0) { boost = scale; shakeX = sx; shakeY = sy; minHeat = Math.min(1, Math.max(0, hot)); if (heat < minHeat) heat = minHeat; },
      // Big burp / flare: mouth wide open, a strong pop, full heat and a burst of particles.
      burp(open = 3, scale = 0.25) {
        heat = 1; arriveOpenAmt = Math.max(arriveOpenAmt, open);
        popS = scale; popV = 0; dropY = -cfg.arriveDrop; dropV = 0;
        bitesLeft = 1; cycleT = 0; chewsLeft = 0; bite();
        flare = cfg.biteFlare * 2;
        acc = 1 / Math.max(1, cfg.fps);
      },
      // The mouth's position in fire pixels (follows sway and squash).
      get mouthPos() { return lastMouth; },
      get particleList() { return burst; },   // read-only use (debug, tests)
    };
  }

  window.EmberFire = { create, DEFAULTS };
})();
