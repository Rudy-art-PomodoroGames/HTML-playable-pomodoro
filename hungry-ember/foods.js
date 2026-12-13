// Hungry Ember: the 8 foods of level 1 (the house), as pixel art built pixel by pixel.
// All sprites share one pixel density: 1 sprite pixel = 1/3 of a "game pixel" (2 game units at
// the fire's default pixel scale), so sizes compare honestly: a match is small, a chair is big.
// Each food also gets a strip of 4 frames: normal, bitten once, twice, three times.
//
// EmberFoods.ORDER = ['tin', ...]; EmberFoods.build() -> { key: { name, sprite, strip, w, h } }

(function () {
  // The 8 metal objects (one per metal). The pictures are the Layer art in assets/food-<key>.png;
  // the pixel-built wooden foods below are only a fallback when a picture is missing.
  const ORDER = ['tin', 'copper', 'bronze', 'iron', 'steel', 'silver', 'gold', 'star'];
  const NAMES = { tin: 'Tin can', copper: 'Copper pan', bronze: 'Bronze bell', iron: 'Horseshoe', steel: 'Wrench', silver: 'Silver teapot', gold: 'Gold trophy', star: 'Meteorite' };
  const OUTLINE = '#2a1409';
  const hsh = (x, y, s = 0) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

  // A blank grid with drawing helpers; finish() adds a 1px outline and returns a canvas.
  function grid(W, H) {
    const g = Array.from({ length: H }, () => Array(W).fill(null));
    const put = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
    const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
    const ell = (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) put(x, y, c); };
    function finish(outline = true) {
      if (outline) {
        const filled = g.map((r) => r.map((v) => v !== null));
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (filled[y][x]) continue;
          for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (filled[y + ay] && filled[y + ay][x + ax]) { g[y][x] = OUTLINE; break; }
        }
      }
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const cx = c.getContext('2d');
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x]) { cx.fillStyle = g[y][x]; cx.fillRect(x, y, 1, 1); }
      return c;
    }
    return { g, put, rect, ell, finish, W, H };
  }

  // 1. Match: beige stick, round red head with a highlight. (30×8)
  function match() {
    const s = grid(30, 8);
    s.rect(1, 3, 22, 3, '#f0d39c'); s.rect(1, 4, 22, 4, '#d9b277'); s.rect(1, 5, 22, 5, '#b98f55');
    s.ell(25, 4, 4.4, 3.6, '#c42a24');
    s.ell(25, 4, 3.4, 2.6, '#de3a2c');
    s.rect(23, 2, 25, 2, '#ff7a5c'); s.put(23, 3, '#ff7a5c');
    s.rect(24, 6, 27, 6, '#8e1a17'); s.put(28, 5, '#8e1a17');
    return s.finish();
  }

  // 2. Crumpled paper ball: white lumps, grey folds, a few blue notebook lines. (20×19)
  function paper() {
    const s = grid(20, 19);
    s.ell(10, 9.5, 9, 8.6, '#d9d4c6');
    s.ell(9, 8.5, 7.6, 7, '#f4f1e8');
    s.ell(4, 13, 3, 2.4, '#cfc9bb'); s.ell(16, 5, 2.4, 2.4, '#e6e2d6');
    s.ell(15, 14, 3.2, 2.6, '#c4bdae');
    for (const [y, x0, x1] of [[5, 4, 9], [9, 10, 16], [12, 3, 8], [15, 9, 13]]) for (let x = x0; x <= x1; x++) if (s.g[y][x]) s.put(x, y, '#9ab8d8');
    for (const [x, y] of [[7, 3], [8, 4], [9, 5], [9, 6], [10, 7], [6, 10], [7, 11], [12, 11], [13, 12], [13, 13], [5, 7], [14, 8], [15, 9]]) s.put(x, y, '#a69f90');
    s.put(5, 4, '#ffffff'); s.put(6, 4, '#ffffff'); s.put(5, 5, '#ffffff'); s.put(11, 3, '#ffffff');
    s.ell(2.2, 9, 1.2, 1.6, null);
    return s.finish();
  }

  // 3. Pencil: pink eraser, silver ferrule, yellow hexagon body, wood cone, graphite tip. (44×9)
  function pencil() {
    const s = grid(44, 9);
    s.rect(1, 2, 5, 6, '#f29bb0'); s.rect(1, 2, 5, 2, '#ffc4d2'); s.rect(1, 6, 5, 6, '#c96a82'); s.put(0, 3, '#f29bb0'); s.put(0, 4, '#f29bb0'); s.put(0, 5, '#c96a82');
    s.rect(6, 1, 10, 7, '#c8ccd4'); s.rect(6, 1, 10, 1, '#eef0f4'); s.rect(6, 7, 10, 7, '#8a8f99');
    for (const x of [7, 9]) s.rect(x, 2, x, 6, '#9aa0aa');
    s.rect(11, 1, 33, 2, '#ffe27a'); s.rect(11, 3, 33, 5, '#ffcc2e'); s.rect(11, 6, 33, 7, '#d99a16');
    s.rect(11, 3, 33, 3, '#f0b81e');
    for (let x = 34; x <= 40; x++) { const h = Math.round((40 - x) * 0.55); s.rect(x, 4 - h, x, 4 + h, x < 37 ? '#f0c890' : '#e2b478'); }
    s.rect(34, 1, 34, 7, '#d99a16');
    s.rect(41, 3, 42, 5, '#3a3a44'); s.put(43, 4, '#3a3a44'); s.put(41, 3, '#6a6a78');
    return s.finish();
  }

  // 4. Wooden spoon: round bowl with a dip and shine, long handle with a hanging hole. (44×14)
  function spoon() {
    const s = grid(44, 14);
    s.ell(8, 7, 7.6, 6.2, '#c98f52');
    s.ell(8, 7, 6.2, 4.8, '#e3b06c');
    s.ell(8.6, 7.6, 4.2, 3, '#b8783e');
    s.ell(7.4, 6.4, 3.2, 2, '#c98f52');
    s.put(5, 4, '#ffe0a8'); s.put(6, 4, '#ffe0a8'); s.put(4, 5, '#ffe0a8');
    for (let x = 15; x <= 41; x++) {
      const t = (x - 15) / 26, half = 1.4 + t * 0.6;
      for (let y = Math.round(7 - half); y <= Math.round(7 + half); y++) s.put(x, y, y <= 6 ? '#ecc185' : y >= 8 ? '#b8783e' : '#d9a362');
    }
    s.ell(41, 7, 2.6, 2.6, '#d9a362'); s.put(40, 6, '#ecc185');
    s.put(41, 7, null);
    for (const x of [20, 27, 34]) s.put(x, 7, '#c48a4e');
    return s.finish();
  }

  // 5. Book: red cover with gold title and spine bands, cream pages on top and side. (30×27)
  function book() {
    const s = grid(30, 27);
    for (let y = 0; y <= 3; y++) for (let x = 5 - y; x <= 27 - y; x++) s.put(x + y, y, y % 2 ? '#e6d9b8' : '#f6ecd0');   // page block, top (slanted)
    for (let x = 24; x <= 27; x++) for (let y = x - 23; y <= x - 1; y++) s.put(x, y, '#f6ecd0');                            // page block, side
    for (let x = 24; x <= 27; x++) for (let y = x - 23; y <= x - 1; y += 2) s.put(x, y, '#d9caa2');
    s.rect(1, 4, 23, 26, '#c8384a');
    s.rect(1, 4, 4, 26, '#9a2636');
    for (const y of [7, 23]) s.rect(1, y, 4, y, '#e8c25a');
    s.rect(5, 4, 23, 4, '#e2546a');
    s.rect(8, 9, 20, 13, '#e8c25a'); s.rect(9, 10, 19, 12, '#c8384a'); s.rect(11, 11, 17, 11, '#e8c25a');
    s.rect(10, 18, 18, 18, '#e8c25a');
    s.rect(5, 26, 23, 26, '#8e2234');
    return s.finish();
  }

  // 6. Log: cylinder with grooves and a knot, cut end with growth rings and a crack. (42×24)
  function log() {
    const W = 42, H = 24;
    const s = grid(W, H);
    const P = { b0: '#d8a05a', b1: '#b77836', b2: '#93582b', b3: '#6e3e1c', b4: '#4f2a12', rim: '#7a4520', sap: '#f6dfae', r1: '#f0cf98', r2: '#b67d44', heart: '#a0652f', crack: '#5a3216' };
    const cy = 11.5, ry = 10.5, ex = 6.5, erx = 5.6, endX = 38, endRx = 3;
    for (let y = 0; y < H; y++) {
      const v = (y + 0.5 - cy) / ry;
      if (Math.abs(v) > 1) continue;
      for (let x = Math.floor(ex); x < W; x++) {
        if (x + 0.5 > endX) { const dx = (x + 0.5 - endX) / endRx; if (dx * dx + v * v > 1) continue; }
        let shade = v < -0.62 ? 0 : v < -0.2 ? 1 : v < 0.38 ? 2 : v < 0.78 ? 3 : 4;
        for (const gy of [-0.35, 0.15, 0.55]) {
          const wob = Math.sin(x * 0.45 + gy * 9) * 0.07;
          const dash = Math.sin(x * 0.7 + gy * 13) > -0.35;
          if (dash && Math.abs(v - gy - wob) < 0.07) shade = Math.min(4, shade + 1);
        }
        if (shade <= 2 && hsh(x, y) > 0.93) shade = Math.max(0, shade - 1);
        if (x + 0.5 > endX - 1.5 && shade < 4) shade++;
        s.put(x, y, P['b' + shade]);
      }
    }
    for (let y = 4; y <= 10; y++) for (let x = 24; x <= 31; x++) {
      const d = Math.hypot((x + 0.5 - 27.5) / 2.6, (y + 0.5 - 7) / 1.8);
      if (d <= 1 && s.g[y][x]) s.put(x, y, d < 0.45 ? P.b4 : d < 0.75 ? P.b2 : P.b4);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < 14; x++) {
      const dx = (x + 0.5 - ex) / erx, dy = (y + 0.5 - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1) continue;
      let col = d > 0.88 ? 'rim' : d > 0.76 ? 'sap' : d < 0.16 ? 'heart' : Math.floor(d * 6.5) % 2 ? 'r2' : 'r1';
      if (d > 0.2 && d < 0.72 && Math.abs(Math.atan2(dy, dx) - 0.9) < 0.16) col = 'crack';
      if (col === 'sap' && dx + dy > 0.7) col = 'r1';
      s.put(x, y, P[col]);
    }
    return s.finish();
  }

  // 7. Cardboard box: tan front, darker side, flaps on top, tape strip, "this side up" arrows. (36×33)
  function box() {
    const s = grid(36, 33);
    for (let y = 0; y <= 7; y++) for (let x = 7 - y; x <= 33 - y; x++) s.put(x + 1, y, y < 4 ? '#e2b57c' : '#d6a66c');   // top
    for (let x = 27; x <= 34; x++) for (let y = 34 - x; y <= 58 - x; y++) s.put(x, y, x > 31 ? '#966438' : '#a87444');   // side
    s.rect(0, 8, 26, 32, '#c8915a');
    s.rect(0, 8, 26, 8, '#dba673');
    for (let y = 9; y <= 32; y++) s.put(26, y, '#b07a46');
    for (let y = 0; y <= 7; y++) for (let x = 20 - y; x <= 23 - y; x++) s.put(x, y, "#f0d6a2");                          // tape on top
    s.rect(12, 8, 15, 15, '#f0d6a2'); s.rect(12, 8, 12, 15, '#ffe9c0');                                                 // tape down the front
    for (const ax of [4, 20]) {                                                                                          // ↑ arrows
      s.rect(ax, 22, ax, 27, '#6e4422'); s.put(ax - 1, 23, '#6e4422'); s.put(ax + 1, 23, '#6e4422');
      s.rect(ax + 2, 22, ax + 2, 27, '#6e4422'); s.put(ax + 1, 23, '#6e4422'); s.put(ax + 3, 23, '#6e4422');
    }
    s.rect(1, 29, 25, 29, '#b8834e');
    return s.finish();
  }

  // 8. Wooden chair: backrest with two slats, a green seat cushion, four legs and a stretcher. (34×46)
  function chair() {
    const s = grid(34, 46);
    const L = '#d39a5c', M = '#b0703c', D = '#8a5228', K = '#5e3418';
    for (const x0 of [9, 22]) s.rect(x0, 25, x0 + 2, 39, K);                                   // back legs (behind)
    s.rect(4, 0, 7, 26, M); s.rect(4, 0, 4, 26, L); s.rect(7, 0, 7, 26, D);                  // back posts
    s.rect(26, 0, 29, 26, M); s.rect(26, 0, 26, 26, L); s.rect(29, 0, 29, 26, D);
    s.rect(4, 0, 7, 1, L); s.rect(26, 0, 29, 1, L);
    s.rect(8, 3, 25, 7, M); s.rect(8, 3, 25, 3, L); s.rect(8, 7, 25, 7, D);                  // top slat
    s.rect(8, 12, 25, 14, M); s.rect(8, 12, 25, 12, L); s.rect(8, 14, 25, 14, D);            // middle slat
    for (let y = 21; y <= 26; y++) { const i = 26 - y; s.rect(1 + Math.floor(i / 2), y, 32 - Math.floor(i / 2), y, y === 21 ? '#7cc4a0' : '#4f9a7a'); }   // cushion
    for (let x = 6; x <= 28; x += 5) s.put(x, 23, '#3c7a60');
    s.rect(0, 27, 33, 29, M); s.rect(0, 27, 33, 27, L); s.rect(0, 29, 33, 29, D);           // seat
    for (const x0 of [2, 28]) { s.rect(x0, 30, x0 + 3, 45, M); s.rect(x0, 30, x0, 45, L); s.rect(x0 + 3, 30, x0 + 3, 45, D); }   // front legs
    s.rect(6, 38, 27, 39, D); s.rect(6, 38, 27, 38, M);                                      // stretcher
    return s.finish();
  }

  const MAKERS = { tin: match, copper: paper, bronze: pencil, iron: spoon, steel: book, silver: log, gold: box, star: chair };

  // 4 frames side by side: normal, then 1, 2, 3 bites (scallops of 3 circles) taken from the edges.
  function strip(sprite) {
    const W = sprite.width, H = sprite.height, F = 4;
    const c = document.createElement('canvas'); c.width = W * F; c.height = H;
    const g = c.getContext('2d');
    const thin = H * 3 < W;                                     // match, pencil, spoon: bitten from the end
    const r0 = thin ? Math.max(2.4, H * 0.62) : Math.max(1.6, Math.min(W, H) * 0.22);
    const bites = thin ? [[W * 0.98, H * 0.5], [W * 0.84, H * 0.1], [W * 0.7, H * 0.9]]
      : [[W * 0.88, H * 0.12], [W * 0.93, H * 0.82], [W * 0.52, H * 0.06]];
    for (let f = 0; f < F; f++) {
      g.drawImage(sprite, f * W, 0);
      g.save();
      g.beginPath(); g.rect(f * W, 0, W, H); g.clip();
      g.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < f; k++) {
        const [bx, by] = bites[k], up = by < H / 2 ? -1 : 1;
        for (const [dx, dy, r] of [[0, 0, r0], [-r0 * 0.85, r0 * 0.35, r0 * 0.72], [r0 * 0.85, r0 * 0.35, r0 * 0.72]]) {
          g.beginPath(); g.arc(f * W + bx + dx, by + up * dy, r, 0, Math.PI * 2); g.fill();
        }
      }
      g.restore();
    }
    return c;
  }

  function build() {
    const out = {};
    for (const k of ORDER) {
      const sprite = MAKERS[k]();
      out[k] = { key: k, name: NAMES[k], sprite, strip: strip(sprite), w: sprite.width, h: sprite.height };
    }
    return out;
  }

  window.EmberFoods = { ORDER, NAMES, build, strip };
})();
