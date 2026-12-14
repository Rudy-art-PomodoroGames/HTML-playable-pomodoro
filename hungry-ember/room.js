// Hungry Ember: the cozy living room behind the fire (level 1, the house).
// The room art is assets/room.png (90×140, 4 game units per pixel). The code below also draws a
// fallback room pixel by pixel, used only when no room image loads. Plus:
//  - a light layer: the bright pixels the fireplace throws on the room, made from the room image's
//    own pixels and drawn additively with an opacity that keeps changing, so the light vibrates
//    with the flame;
//  - the Fury look: the room turns red and manga speed lines shoot up the screen.
// No settings on purpose. The room and its light can be replaced in 🎨 (room, roomLight).
//
// Usage: const room = EmberRoom.create(W, H);  room.draw(ctx, dt, heat, furyMix, baseImg, lightImg)

(function () {
  const PW = 90, PH = 140;                     // room pixels
  const FX = 45, FY = 84;                      // light centre: the fire, in room pixels
  const LIGHT = 0.9;                           // strength of the firelight on the room (was 0.75, +20%)

  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const hsh = (x, y, s = 0) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

  // ---- The room, pixel by pixel ---------------------------------------------------
  // Frontal one-point perspective, vanishing point at the centre of the flame. Each pixel casts a
  // ray into a tiny 3D room (units: back wall at depth Z = 1, side walls at X = ±1, floor at Y = 1)
  // and takes the colour of what it hits: walls, floor, the chimney breast with its recessed firebox,
  // the mantel, the hearth. Small props (plants, armchair, basket) are drawn flat on top.
  // Colours and layout follow the reference: teal walls, cream brick hood, tan stone surround,
  // red-brick firebox, dark wood floor, mustard armchair, red basket, cream rug.
  const VX = 45, VY = 75, F = 20;                 // vanishing point (flame centre) and focal length, in room pixels
  const CEIL = -3.2, FLOOR = 1.2;
  const BREAST = { x0: -0.8, x1: 0.8, y0: CEIL, y1: FLOOR, z0: 0.6, z1: 1 };
  const OPEN = { x0: -0.62, x1: 0.62, y0: -1.05, y1: 0.95, z0: 0.6, z1: 0.95 };   // the firebox cavity
  const MANTEL = { x0: -0.98, x1: 0.98, y0: -1.42, y1: -1.3, z0: 0.54, z1: 0.6 };
  const HEARTH = { x0: -0.92, x1: 0.92, y0: 1.1, y1: FLOOR, z0: 0.45, z1: 0.6 };
  const hoodHalf = (Y) => 0.74 - (-1.42 - Y) * 0.12;   // the hood narrows toward the ceiling

  // Ray from the eye through room pixel (x, y) against an axis-aligned box: entry distance and face.
  function boxHit(d, b) {
    let tmin = -Infinity, tmax = Infinity, face = -1;
    const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (0 < lo[a] || 0 > hi[a]) return null; continue; }
      let t1 = lo[a] / d[a], t2 = hi[a] / d[a];
      if (t1 > t2) [t1, t2] = [t2, t1];
      if (t1 > tmin) { tmin = t1; face = a; }
      if (t2 < tmax) tmax = t2;
    }
    return tmax >= tmin && tmin > 0 ? { t: tmin, face } : null;
  }
  // Leaving a box seen from inside (the room, the firebox): exit distance and face.
  function exitHit(d, b) {
    let t = Infinity, face = -1;
    const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) continue;
      const tt = (d[a] > 0 ? hi[a] : lo[a]) / d[a];
      if (tt > 0 && tt < t) { t = tt; face = a * 2 + (d[a] > 0 ? 1 : 0); }
    }
    return { t, face };
  }

  // Smooth value noise, for the mottled wall paint.
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sm = (t) => t * t * (3 - 2 * t);
    const a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), e = hsh(xi + 1, yi + 1, s);
    return a + (b - a) * sm(fx) + (c - a) * sm(fy) + (a - b - c + e) * sm(fx) * sm(fy);
  }
  // Bricks on a face: (u, v) in world units, brick size bw × bh, mortar 1 pixel (pw = pixel size there).
  function brick(u, v, bw, bh, pw, pal, mortar, seed) {
    const row = Math.floor(v / bh), uu = u + (row % 2 ? bw / 2 : 0), col = Math.floor(uu / bw);
    if (v - row * bh < pw * 0.9 || uu - col * bw < pw * 0.9) return mortar;
    return pal[Math.floor(hsh(col, row, seed) * pal.length)];
  }

  const WALL = ['#1c433c', '#24524a', '#2c5f55'];
  function wallPaint(u, v, x, y, dark) {
    const n = vnoise(u * 2.2, v * 2.2, 11) * 0.7 + vnoise(u * 7, v * 7, 12) * 0.3 - dark;
    const th = BAYER[(y % 4) * 4 + (x % 4)] * 0.22 - 0.11;
    return WALL[n + th < 0.38 ? 0 : n + th < 0.66 ? 1 : 2];
  }

  function paintRoom() {
    const px = Array.from({ length: PH }, () => Array(PW).fill(null));
    const ids = Array.from({ length: PH }, () => Array(PW).fill(''));
    const set = (x, y, c, id) => { px[y][x] = c; ids[y][x] = id; };

    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const d = [(x + 0.5 - VX) / F, (y + 0.5 - VY) / F, 1];
      // Nearest object in front of the room's walls.
      let hit = null;
      const br = boxHit(d, BREAST);
      if (br) {
        const P = d.map((v) => v * br.t);
        const above = P[1] < MANTEL.y0;
        if (above && Math.abs(P[0]) > hoodHalf(P[1])) { /* beside the hood: back wall shows */ }
        else if (!above && P[0] > OPEN.x0 && P[0] < OPEN.x1 && P[1] > OPEN.y0 && P[1] < OPEN.y1) {
          const ex = exitHit(d, OPEN);
          hit = { kind: 'firebox', t: ex.t, face: ex.face, P: d.map((v) => v * ex.t) };
        } else hit = { kind: above ? 'hood' : 'surround', t: br.t, P };
      }
      for (const [kind, b] of [['mantel', MANTEL], ['hearth', HEARTH]]) {
        const h = boxHit(d, b);
        if (h && (!hit || h.t < hit.t)) hit = { kind, t: h.t, face: h.face, P: d.map((v) => v * h.t) };
      }
      if (!hit) {
        const ex = exitHit(d, { x0: -1, x1: 1, y0: CEIL, y1: FLOOR, z0: 0, z1: 1 });
        hit = { kind: ['wallL', 'wallR', 'ceil', 'floor', 'z', 'back'][ex.face], t: ex.t, P: d.map((v) => v * ex.t) };
      }
      const [X, Y, Z] = hit.P, pw = hit.t / F;
      let c, id = hit.kind;
      switch (hit.kind) {
        case 'back':
          c = wallPaint(X, Y, x, y, 0.08); break;

        case 'wallL': case 'wallR': {
          c = wallPaint(Z, Y, x, y, 0.12 - (1 - Z) * 0.3);
          if (hit.kind === 'wallL') {
            // Frames: a big landscape, two small ones under it.
            for (const [z0, z1, y0, y1, big] of [[0.5, 0.72, -1.55, -0.95, 1], [0.52, 0.6, -0.75, -0.42, 0], [0.52, 0.6, -0.27, 0.06, 0], [0.66, 0.74, -0.7, -0.3, 0]]) {
              if (Z < z0 || Z > z1 || Y < y0 || Y > y1) continue;
              const fr = big ? 0.025 : 0.018, inner = Z > z0 + fr && Z < z1 - fr && Y > y0 + fr * 2.4 && Y < y1 - fr * 2.4;
              if (!inner) { c = '#6a3a1a'; id = 'frame'; break; }
              id = 'pic';
              const v = (Y - y0) / (y1 - y0);
              c = big ? (v < 0.45 ? '#d98a3e' : v < 0.6 ? '#c8642e' : vnoise(Z * 40, Y * 8, 3) > 0.55 ? '#8a3a1e' : '#5a2e1a')
                : (v < 0.55 ? '#e0a050' : '#b8542a');
              break;
            }
          } else if (Z > 0.47 && Z < 0.95 && Y > -3.0) {
            // A long brown curtain on the right wall, with folds.
            const f = Math.sin(Z * 60) * 0.5 + 0.5 + (BAYER[(y % 4) * 4 + (x % 4)] - 0.5) * 0.3;
            c = f < 0.25 ? '#5a3418' : f < 0.55 ? '#8a5a2a' : f < 0.85 ? '#a8743a' : '#c08a48';
            id = 'curtain';
            if (Y < -2.9) { c = '#3a2418'; id = 'rod'; }
          }
          break;
        }
        case 'ceil':
          c = (Math.floor(Z * 6) % 2 ? '#14302a' : '#183630'); break;
        case 'floor': {
          // Planks running toward the fire; rug near the camera.
          if (Math.abs(X) < 0.62 && Z < 0.44) {
            id = 'rug';
            const fringe = Z > 0.425;
            const bord = Math.abs(X) > 0.56 || Z > 0.41;
            if (fringe) c = (x % 2) ? '#e8d9bd' : '#b8a888';
            else if (bord) c = '#c8583a';
            else {
              const n = vnoise(X * 9, Z * 18, 21);
              c = n > 0.68 ? '#d8704e' : n > 0.62 ? '#e09a78' : '#e8d9bd';
              
            }
            break;
          }
          const pwid = 0.16, k = Math.floor((X + 4) / pwid), fz = (X + 4) / pwid - k;
          const len = 0.25 + hsh(k, 1, 4) * 0.3, off = hsh(k, 2, 4) * len, j = Math.floor((Z + off) / len);
          if (fz * pwid < pw * 1.2 || (Z + off) - j * len < pw * 0.5) c = '#2e160e';
          else c = ['#5a2e1e', '#4a2418', '#552a1b'][Math.floor(hsh(k, j, 5) * 3)];
          break;
        }
        case 'hood': {
          c = brick(X + 3, Y + 3, 0.2, 0.09, pw, ['#e6dfc8', '#ddd5bb', '#efe9d6'], '#a89f86', 31);
          // Painting on the hood: a plant on yellow.
          if (Math.abs(X) < 0.32 && Y > -2.35 && Y < -1.62) {
            const inner = Math.abs(X) < 0.27 && Y > -2.29 && Y < -1.67;
            if (!inner) { c = '#b0622a'; id = 'frame'; }
            else {
              id = 'pic';
              const lx = X / 0.27, ly = (Y + 1.67) / 0.62;              // -1..1, 0 bottom .. -1 top
              const leaf = vnoise(lx * 4, ly * 5, 41) > 0.5 && Math.abs(lx) < 0.75 - ly * 0.1;
              c = Math.abs(lx) < 0.06 ? '#3a5a2a' : leaf ? (vnoise(lx * 9, ly * 9, 42) > 0.5 ? '#5a9a46' : '#3f7a3a') : '#d9a441';
            }
          }
          break;
        }
        case 'surround': {
          const lintel = Y < OPEN.y0 && Y > OPEN.y0 - 0.17 && Math.abs(X) < OPEN.x1 + 0.08;
          if (lintel) { id = 'lintel'; c = brick(X + 3, 0.5, 0.12, 1, pw, ['#d9c79c', '#e6d6ae', '#cdb98e'], '#6e5f45', 33); }
          else c = brick(X + 3, Y + 3, 0.24, 0.12, pw, ['#cdb98e', '#bba57a', '#d9c79c', '#b29a6c'], '#6e5f45', 32);
          break;
        }
        case 'firebox': {
          // Red-brick firebox in perspective: back, sides and top; ash on the floor.
          const f = hit.face;                              // 0/1 = sides (X), 2 = top, 3 = floor, 5 = back
          if (f === 3) { c = hsh(x, y, 9) > 0.9 ? '#8a3a1a' : hsh(x, y, 8) > 0.6 ? '#2a1b17' : '#3a2620'; id = 'ash'; }
          else if (f === 2) c = '#1a0c08';
          else {
            const u = f === 5 ? X : Z * 1.2, pal = f === 5 ? ['#6a2e1c', '#5a2818', '#7a3a22'] : ['#4e2214', '#5a2818', '#44200f'];
            c = brick(u + 3, Y + 3, 0.18, 0.09, pw, pal, '#2a120a', 34);
            const soot = Math.max(0, Math.min(1, (-Y - 0.3) / 0.75));
            if (soot > BAYER[(y % 4) * 4 + (x % 4)]) c = '#2a140c';
            id = 'firebox' + (f === 5 ? 'B' : f);
          }
          break;
        }
        case 'mantel':
          c = hit.face === 2 ? '#3a2418' : '#24160e'; break;
        case 'hearth':
          c = hit.face === 1 ? brick(X + 3, Z * 3, 0.3, 0.2, pw, ['#d8cfb8', '#cbc1a8', '#e0d8c4'], '#8a806a', 35) : '#a89e86';
          id = 'hearth' + hit.face;
          break;
      }
      // Dark wood baseboard and crown moulding on the walls (over the curtain too): they draw the room's depth lines.
      if (hit.kind === 'back' || hit.kind === 'wallL' || hit.kind === 'wallR') {
        if (Y > FLOOR - 0.14) { c = Y > FLOOR - 0.1 ? '#3a2418' : '#5a3622'; id = 'base'; }
        else if (Y < CEIL + 0.16) { c = Y < CEIL + 0.06 ? '#2a1a12' : '#4a2c1c'; id = 'crown'; }
      }
      set(x, y, c, id);
    }

    // Ink: a dark line wherever two different surfaces or objects meet (comic look of the reference).
    const INK = '#1a1410';
    const out = px.map((r) => r.slice());
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const a = ids[y][x];
      if ((x + 1 < PW && ids[y][x + 1] !== a) || (y + 1 < PH && ids[y + 1][x] !== a)) out[y][x] = INK;
    }
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) px[y][x] = out[y][x];

    // Flat props on top.
    const put = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < PW && y < PH) px[y][x] = c; };
    const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
    const shape = (rows, ox, oy, pal) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) put(ox + i, oy + j, pal[ch]); }));
    const P = { k: INK, g: '#3f7a3a', G: '#6aa84a', l: '#8acb5a', p: '#8a4a2a', P: '#b0622a', y: '#d9b35a', Y: '#efd08a', w: '#4a2418', W: '#6a3a1a',
      r: '#c8502e', R: '#e07a4a', b: '#2f5a7a', B: '#c8384a', c: '#e8d9bd', t: '#d9a362', T: '#b8783e', s: '#3a3a44' };
    // Mantel left: books and a pothos whose vines hang over the edge.
    shape([
      'kkk.kk.....',
      'kBkkbbk....',
      'kBkkbbk.k..',
      'kBkkbbkkGk.',
      'kBkkbbkGgGk',
      'kBkkbbkkpPk',
      'kBkkbbkkpPk',
      'kkkkkkkkkkk',
    ], 13, 15, P);
    for (const [vx, len] of [[20, 14], [22, 22], [23, 9]]) for (let j = 0; j < len; j++) {
      const xx = vx + Math.round(Math.sin(j * 0.5 + vx) * 1.2);
      put(xx, 27 + j, '#2e5a28');
      if (j % 3 === 1) { put(xx - 1, 27 + j, '#6aa84a'); put(xx + 1, 27 + j, '#3f7a3a'); put(xx, 27 + j, '#6aa84a'); }
    }
    // Mantel right: a snake plant and a small stack of books.
    shape([
      '..k..k..........',
      '..kGkkGk........',
      '.kGgkkgGk.......',
      '.kGgkkgGk.......',
      'kgGlkkGgGk......',
      'kgGlkGlgGk......',
      'kGgGkgGgGk......',
      '.kkkkkkkk.......',
      '.kpPPPPpk..kkkkk',
      '.kpPPPPpk.kcccck',
      '.kpPPPPpk.kbbbbk',
      '..kpPPpk..kcccck',
      '..kkkkkk.kBBBBBk',
    ], 66, 10, P);
    // Bottom left: the mustard armchair, cut by the screen edge.
    shape([
      'kkkkkk..........',
      'yYYyyk..........',
      'yYYyyyk.........',
      'yYyyyyk.........',
      'yYyyyyk.........',
      'yyyyyyykkkkkk...',
      'wwwwwwwwwwwwwk..',
      'WWWWWWWWWWWwWwk.',
      'yYYYYYYYYYYkwWk.',
      'yyyyyyyyyyyykkk.',
      'kkkkkkkkkkkkwk..',
      '.wk.......kwk...',
      '.wk.......kwk...',
      '.wk......kwk....',
      '.kk......kwk....',
      '.........kk.....',
    ], 0, 98, P);
    // Bottom right: the red basket with planks of wood and a poker.
    for (let j = 0; j < 40; j++) put(84 - j * 0.12, 74 + j, j % 6 ? '#3a3a44' : INK);
    shape([
      '...kk.kk.......',
      '..ktk.kTk.kk...',
      '..ktk.ktkktTk..',
      '..ktk.ktkktTk..',
      'kkkkkkkkkkkkkkk',
      'krRrrRrrRrrRrrk',
      '.krRrRrrRrRrrk.',
      '.krrRrrrrRrrrk.',
      '.kRrrRrrRrrRrk.',
      '.krRrRrrRrRrrk.',
      '..kkkkkkkkkkk..',
    ], 75, 102, P);
    return px;
  }

  function toCanvas(px, fn) {
    const c = document.createElement('canvas');
    c.width = PW; c.height = PH;
    const g = c.getContext('2d');
    const img = g.createImageData(PW, PH);
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const v = fn(px[y][x], x, y);
      if (!v) continue;
      const i = (y * PW + x) * 4;
      img.data[i] = v[0]; img.data[i + 1] = v[1]; img.data[i + 2] = v[2]; img.data[i + 3] = v[3] ?? 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // Light reaching a pixel: hard bands around the fire, dithered at the edges (pixel-art style).
  function band(x, y) {
    const d = Math.hypot(x + 0.5 - FX, (y + 0.5 - FY) * 1.1) + (BAYER[(y % 4) * 4 + (x % 4)] - 0.5) * 6;
    return d < 24 ? 1 : d < 35 ? 0.7 : d < 48 ? 0.45 : d < 64 ? 0.26 : 0.12;
  }
  // The light for the detailed room image, on the finest grid the game shows (1 screen pixel,
  // 4 per room pixel): a smooth falloff split into many small steps, dithered dot by dot.
  const FALL = [[0, 1], [24, 1], [33, 0.75], [40, 0.4], [46, 0]];   // fades out to nothing: no far light any more
  function falloff(d) {
    if (d >= 46) return 0;
    for (let i = 1; i < FALL.length; i++) if (d < FALL[i][0]) {
      const [d0, v0] = FALL[i - 1], [d1, v1] = FALL[i];
      return v0 + (v1 - v0) * (d - d0) / (d1 - d0);
    }
    return 0;
  }
  const STEPS = 12;                                                // brightness steps (was 5)
  function bandFine(x, y) {                                        // x, y on the 4x grid
    const d = Math.hypot((x + 0.5) / 4 - FX, ((y + 0.5) / 4 - FY) * 1.1);
    const t = BAYER[(y % 4) * 4 + (x % 4)];
    const v = falloff(d);
    const b = Math.floor(v * STEPS + t) / STEPS;
    return { b, near: b > 0 };
  }
  // What the fire's light adds to a surface of colour c, at strength k (warm, stronger on light surfaces).
  const lit = (c, k) => [Math.min(255, (c[0] * 0.95 + 70) * k), Math.min(255, (c[1] * 0.55 + 28) * k), Math.min(255, (c[2] * 0.22 + 6) * k), 255];

  function create(W, H) {
    const px = paintRoom();
    const base = toCanvas(px, (c) => c && rgb(c));
    // Near light (the bright bands close to the fire) and far light, flickering separately.
    const near = toCanvas(px, (c, x, y) => { const b = band(x, y); return c && b >= 0.7 ? lit(rgb(c), b * LIGHT) : null; });
    const far = toCanvas(px, (c, x, y) => { const b = band(x, y); return c && b < 0.7 ? lit(rgb(c), b * LIGHT) : null; });
    const both = document.createElement('canvas'); both.width = PW; both.height = PH;
    { const g = both.getContext('2d'); g.drawImage(near, 0, 0); g.drawImage(far, 0, 0); }
    // The same two lights for any room image (the repo's room.png or one replaced in 🎨): built once
    // per image from its own pixels, so the flicker always matches the art.
    const lightCache = new Map();
    function lightOf(img) {
      if (!img) return { near, far, both };
      if (lightCache.has(img)) return lightCache.get(img);
      const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      const src = document.createElement('canvas'); src.width = w; src.height = h;
      const sg = src.getContext('2d'); sg.drawImage(img, 0, 0);
      const d = sg.getImageData(0, 0, w, h).data;
      const layer = (wantNear) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'), out = g.createImageData(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (d[i + 3] < 128) continue;
          const f = bandFine(Math.floor(x * PW * 4 / w), Math.floor(y * PW * 4 / w));   // same scale both ways: a taller image only adds floor at the bottom
          if (f.near !== wantNear) continue;
          const v = lit([d[i], d[i + 1], d[i + 2]], f.b * LIGHT);
          out.data[i] = v[0]; out.data[i + 1] = v[1]; out.data[i + 2] = v[2]; out.data[i + 3] = 255;
        }
        g.putImageData(out, 0, 0);
        return c;
      };
      const L = { near: layer(true), far: layer(false) };
      L.both = document.createElement('canvas'); L.both.width = w; L.both.height = h;
      { const g = L.both.getContext('2d'); g.drawImage(L.near, 0, 0); g.drawImage(L.far, 0, 0); }
      lightCache.set(img, L);
      return L;
    }

    // Flicker: each light chases a random target that changes many times a second.
    const flick = (speed) => ({ v: 0.5, target: 0.5, t: 0, speed });
    const fl = [flick(9), flick(6)];
    function step(f, dt, fury) {
      f.t -= dt;
      if (f.t <= 0) { f.target = Math.random(); f.t = (0.04 + Math.random() * 0.1) / (fury ? 2 : 1); }
      f.v += (f.target - f.v) * Math.min(1, dt * f.speed * (fury ? 2 : 1));
      return f.v;
    }

    // Fury speed lines: thin streaks shooting up, denser toward the sides.
    const lines = [];
    function newLine(atBottom) {
      let x = Math.random() * W;
      if (Math.abs(x - W / 2) < 60 && Math.random() < 0.7) x = Math.random() < 0.5 ? Math.random() * 110 : W - Math.random() * 110;
      return { x: Math.round(x / 2) * 2, y: atBottom ? H + Math.random() * 200 : Math.random() * H, len: 40 + Math.random() * 150,
        w: Math.random() < 0.3 ? 4 : 2, speed: 1100 + Math.random() * 900, a: 0.35 + Math.random() * 0.5 };
    }
    for (let i = 0; i < 36; i++) lines.push(newLine(false));

    // up: the scene is drawn this many game pixels higher (its picture is taller, so the floor fills the bottom).
    function draw(ctx, dt, heat, furyMix, baseImg, lightImg, up = 0, s = 1) {   // s: scale to cover a taller screen
      const fury = furyMix > 0.5;
      const k1 = step(fl[0], dt, fury), k2 = step(fl[1], dt, fury);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const src = baseImg || base, rh = W * (src.naturalHeight || src.height) / (src.naturalWidth || src.width);
      const rx = (W - W * s) / 2, ry = -up * s, rw = W * s, rhs = rh * s;   // centred on the fire, covers the screen
      ctx.drawImage(src, rx, ry, rw, rhs);
      ctx.globalCompositeOperation = 'lighter';
      const boost = heat * 0.25 + furyMix * 0.2;
      if (lightImg) {                                                    // replaced in 🎨: one layer
        ctx.globalAlpha = Math.min(1, 0.2 + 0.8 * k1 + boost);
        ctx.drawImage(lightImg, rx, ry, rw, rhs);
      } else {
        const L = lightOf(baseImg);                                      // the room's own bright pixels
        ctx.globalAlpha = Math.min(1, 0.2 + 0.8 * k1 + boost);
        ctx.drawImage(L.near, rx, ry, rw, rhs);                               // the far light was removed: only the fireplace glows
      }
      // Fury: the room turns red, then speed lines shoot up.
      if (furyMix > 0) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.75 * furyMix;
        ctx.fillStyle = '#ff3b2a';
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.35 * furyMix;
        ctx.fillStyle = '#7a0c08';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffd6c4';
        for (let i = 0; i < lines.length; i++) {
          const L = lines[i];
          L.y -= L.speed * dt;
          if (L.y + L.len < 0) { lines[i] = newLine(true); continue; }
          const side = Math.min(1, Math.abs(L.x - W / 2) / 150);
          ctx.globalAlpha = L.a * furyMix * (0.3 + 0.7 * side);
          ctx.fillRect(L.x, Math.round(L.y / 2) * 2, L.w, Math.round(L.len / 2) * 2);
        }
      }
      ctx.restore();
    }

    // Vignette: a dark, soft edge around the screen that pulls the eye to the fire. Built once.
    // hole: size of the clear centre, 0 to 0.95 of the half-width (the dark ring gets thinner as it grows).
    const vignette = document.createElement('canvas'); vignette.width = W; vignette.height = H;
    let vignetteHole = -1, vignetteUp = 0, vignetteS = 1;
    function buildVignette(hole, up, s = 1) {
      vignetteHole = hole; vignetteUp = up; vignetteS = s;
      const g = vignette.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      const cx = W / 2, cy = (H / s * 0.52 - up) * s;
      g.translate(cx, cy); g.scale(1, H / W * 0.85);               // an ellipse, taller than wide
      const r = W * 0.5;                                            // reaches the screen sides: black there at full strength
      const gr = g.createRadialGradient(0, 0, r * Math.min(0.95, Math.max(0, hole)), 0, 0, r);
      gr.addColorStop(0, 'rgba(0,0,0,0)');                       // full strength: pure black at the edges
      gr.addColorStop(0.4, 'rgba(0,0,0,0.25)');
      gr.addColorStop(0.75, 'rgba(0,0,0,0.7)');
      gr.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = gr;
      g.fillRect(-r * 2, -r * 2, r * 4, r * 4);
    }
    // amount: 0 = no vignette, 1 = 100% black at the edges.
    function drawVignette(ctx, amount = 1, hole = 0.45, up = 0, s = 1) {
      if (amount <= 0) return;
      if (hole !== vignetteHole || up !== vignetteUp || s !== vignetteS) buildVignette(hole, up, s);
      ctx.save(); ctx.globalAlpha = Math.min(1, amount); ctx.drawImage(vignette, 0, 0, W, H); ctx.restore();
    }

    return { draw, drawVignette, base, light: both, lightOf, PW, PH };
  }

  window.EmberRoom = { create };
})();
