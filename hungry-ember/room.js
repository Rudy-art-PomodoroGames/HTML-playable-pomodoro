// Hungry Ember: the cozy living room behind the fire (level 1, the house).
// Pixel art built pixel by pixel on a 90×140 grid (4 game units per pixel), plus:
//  - a light layer: the bright pixels the fireplace throws on the room, drawn additively with an
//    opacity that keeps changing, so the light seems to vibrate with the flame;
//  - the Fury look: the room turns red and manga speed lines shoot up the screen.
// No settings on purpose. The room and its light can be replaced in 🎨 (room, roomLight).
//
// Usage: const room = EmberRoom.create(W, H);  room.draw(ctx, dt, heat, furyMix, baseImg, lightImg)

(function () {
  const PW = 90, PH = 140;                     // room pixels
  const FX = 45, FY = 82;                      // light centre: the fire, in room pixels

  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const hsh = (x, y, s = 0) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

  // ---- The room, pixel by pixel ---------------------------------------------------
  function paintRoom() {
    const px = Array.from({ length: PH }, () => Array(PW).fill(null));
    const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < PW && y < PH) px[y][x] = c; };
    const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
    const ell = (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) put(x, y, c); };

    // Wallpaper: warm burgundy, soft stripes, little diamonds.
    for (let y = 0; y < 84; y++) for (let x = 0; x < PW; x++) {
      let c = '#4a2422';
      if (x % 8 >= 6) c = '#42201f';
      if (x % 8 === 3 && y % 10 === 5) c = '#63322b';
      if (x % 8 === 3 && (y % 10 === 4 || y % 10 === 6)) c = '#562a26';
      if ((x % 8 === 2 || x % 8 === 4) && y % 10 === 5) c = '#562a26';
      put(x, y, c);
    }
    rect(0, 0, PW - 1, 2, '#2c1513'); rect(0, 3, PW - 1, 3, '#5c2f28');            // crown moulding
    // Wood wainscot with panels.
    rect(0, 84, PW - 1, 103, '#3a2218');
    rect(0, 84, PW - 1, 84, '#6e4429'); rect(0, 85, PW - 1, 85, '#5a3622'); rect(0, 86, PW - 1, 86, '#2a170f');
    for (let x0 = 2; x0 < PW; x0 += 15) {
      rect(x0, 89, x0 + 11, 99, '#2a180f'); rect(x0 + 1, 90, x0 + 10, 98, '#331e15');
      rect(x0 + 1, 90, x0 + 10, 90, '#45291b'); rect(x0 + 1, 90, x0 + 1, 98, '#45291b');
    }
    rect(0, 101, PW - 1, 103, '#2a170f');
    // Floor: planks, a bit taller toward the bottom (perspective), staggered joints.
    let y = 104, row = 0;
    while (y < PH) {
      const h = 3 + Math.floor(row / 2);
      for (let yy = y; yy < Math.min(PH, y + h); yy++) for (let x = 0; x < PW; x++) {
        let c = row % 2 ? '#54301d' : '#5b3520';
        if (yy === y) c = '#2f1a0f';
        else if (hsh(x, yy, 3) > 0.94) c = '#66402a';
        put(x, yy, c);
      }
      for (let k = 0; k < 4; k++) {
        const jx = Math.floor((hsh(row, k, 9) * 22) + k * 24);
        for (let yy = y + 1; yy < Math.min(PH, y + h); yy++) put(jx, yy, '#3a2113');
      }
      y += h; row++;
    }
    // Rug (mostly under the CHEW button; its ends show).
    ell(45, 125, 38, 11, '#e8d7b0');                                               // fringe
    ell(45, 125, 36, 10, '#7a1f22');
    ell(45, 125, 34, 9, '#c9973c');
    ell(45, 125, 31, 8, '#a3292c');
    for (let yy = 116; yy < 135; yy++) for (let xx = 10; xx < 81; xx++) {
      if (px[yy][xx] !== '#a3292c') continue;
      if ((Math.abs(xx - 45) + Math.abs(yy - 125) * 3) % 8 === 0) put(xx, yy, '#c4483f');
    }
    ell(45, 125, 9, 3.4, '#d9a441'); ell(45, 125, 6, 2, '#a3292c');

    // Fireplace: brick surround.
    for (let yy = 34; yy <= 103; yy++) for (let xx = 16; xx <= 73; xx++) {
      const br = Math.floor((yy - 34) / 3), off = br % 2 ? 3 : 0;
      const mortar = (yy - 34) % 3 === 2 || (xx + off) % 6 === 0;
      const bi = Math.floor((xx + off) / 6) + br * 17;
      const shades = ['#7a3a2a', '#6e3324', '#84412e', '#733626'];
      put(xx, yy, mortar ? '#3b231c' : shades[Math.floor(hsh(bi, br, 5) * 4)]);
    }
    // Opening: straight sides, round arch on top; sooty bricks inside.
    const inArch = (xx, yy, grow = 0) => {
      if (xx < 23 - grow || xx > 66 + grow || yy > 101) return false;
      if (yy >= 56) return true;
      return ((xx + 0.5 - 44.5) / (21.5 + grow)) ** 2 + ((yy + 0.5 - 56) / (14 + grow)) ** 2 <= 1;
    };
    for (let yy = 38; yy <= 101; yy++) for (let xx = 18; xx <= 71; xx++) {
      if (inArch(xx, yy, 2) && !inArch(xx, yy)) put(xx, yy, (xx + yy) % 3 ? '#8a4a32' : '#5a2c1e');   // header bricks around the arch
      if (!inArch(xx, yy)) continue;
      const br = Math.floor(yy / 3), off = br % 2 ? 2 : 0;
      const mortar = yy % 3 === 2 || (xx + off) % 5 === 0;
      const soot = Math.max(0, Math.min(1, (70 - yy) / 26));
      let c = mortar ? '#120807' : hsh(xx, br, 2) > 0.5 ? '#24120f' : '#1e0f0c';
      if (soot > BAYER[(yy % 4) * 4 + (xx % 4)]) c = mortar ? '#0c0505' : '#160a09';
      put(xx, yy, c);
    }
    rect(24, 97, 65, 101, '#2a1b17');                                              // ash bed
    for (let i = 0; i < 26; i++) put(25 + Math.floor(hsh(i, 1, 7) * 40), 97 + Math.floor(hsh(i, 2, 7) * 5), hsh(i, 3, 7) > 0.5 ? '#8a3a1a' : '#4a2a20');
    // Mantel shelf and corbels.
    rect(11, 29, 78, 33, '#6a4128'); rect(11, 29, 78, 29, '#8a5a36'); rect(11, 33, 78, 33, '#3e2416');
    rect(12, 30, 77, 30, '#7a4c2e');
    for (const cx of [16, 70]) { rect(cx, 34, cx + 3, 37, '#5a3622'); rect(cx + 1, 38, cx + 2, 38, '#5a3622'); rect(cx, 34, cx + 3, 34, '#3e2416'); }
    // Hearth slab.
    rect(12, 102, 77, 106, '#554a44'); rect(12, 102, 77, 102, '#8a7d72'); rect(12, 103, 77, 103, '#6e625a');
    rect(12, 107, 77, 107, '#2e2622');
    for (const sx of [28, 46, 62]) rect(sx, 104, sx, 106, '#3e3530');

    // Mantel decor: two candles, a small photo, a clock, a plant.
    rect(13, 27, 16, 28, '#c9973c'); rect(13, 28, 16, 28, '#8a6424');
    rect(14, 19, 15, 26, '#efe2c4'); rect(15, 19, 15, 26, '#cdb894');
    rect(18, 27, 21, 28, '#c9973c'); rect(18, 28, 21, 28, '#8a6424');
    rect(19, 22, 20, 26, '#efe2c4'); rect(20, 22, 20, 26, '#cdb894');
    put(14, 18, '#3a2a20'); put(19, 21, '#3a2a20');                                // wicks
    rect(24, 20, 31, 28, '#c9973c'); rect(25, 21, 30, 27, '#6a8fb0');
    rect(25, 25, 30, 27, '#4f7a4a'); put(27, 24, '#4f7a4a'); put(28, 24, '#4f7a4a'); put(29, 22, '#f4ecc8');
    rect(24, 28, 31, 28, '#8a6424');
    rect(57, 19, 66, 28, '#5a3622'); rect(58, 18, 65, 18, '#6a4128'); rect(57, 28, 66, 28, '#3e2416');
    ell(61.5, 23, 3.4, 3.4, '#efe2c4'); put(61, 21, '#2a1a12'); put(61, 22, '#2a1a12'); put(62, 23, '#2a1a12'); put(63, 23, '#2a1a12');
    rect(70, 23, 76, 28, '#b0583a'); rect(70, 23, 76, 23, '#c86e4a'); rect(71, 28, 75, 28, '#7a3a26');
    for (const [lx, ly, c] of [[72, 22, '#4f8a4a'], [73, 21, '#6aa85a'], [74, 22, '#4f8a4a'], [71, 21, '#4f8a4a'], [75, 20, '#6aa85a'], [73, 19, '#4f8a4a'], [70, 19, '#6aa85a'], [76, 22, '#4f8a4a'], [72, 20, '#6aa85a'], [74, 18, '#6aa85a'], [69, 21, '#4f8a4a']]) put(lx, ly, c);

    // Left: a snowy night window with curtains.
    rect(1, 13, 13, 62, '#3a2218');
    for (let yy = 15; yy <= 60; yy++) for (let xx = 3; xx <= 11; xx++) put(xx, yy, yy < 38 ? '#1d2a52' : '#24346a');
    rect(7, 15, 7, 60, '#3a2218'); rect(3, 37, 11, 38, '#3a2218');
    for (const [sx, sy] of [[4, 17], [10, 20], [9, 31], [5, 42], [10, 46], [4, 52]]) put(sx, sy, '#c8d4ff');
    rect(4, 21, 5, 24, '#f4ecc8'); put(6, 21, '#f4ecc8'); put(6, 24, '#f4ecc8'); put(5, 22, '#1d2a52'); put(5, 23, '#1d2a52');   // crescent moon
    rect(3, 34, 6, 36, '#dfe8f5'); rect(8, 35, 11, 36, '#dfe8f5'); rect(3, 57, 6, 60, '#dfe8f5'); rect(8, 58, 11, 60, '#dfe8f5');  // snow on the panes
    rect(0, 63, 15, 64, '#5a3622'); rect(0, 63, 15, 63, '#6e4429');
    for (let yy = 8; yy <= 66; yy++) {
      for (let xx = 0; xx <= 2; xx++) put(xx, yy, (xx + Math.floor(yy / 4)) % 3 ? '#6a1e26' : '#521820');
      for (let xx = 12; xx <= 14 + (yy > 40 ? 1 : 0); xx++) put(xx, yy, (xx + Math.floor(yy / 4)) % 3 ? '#6a1e26' : '#521820');
    }
    rect(0, 7, 16, 7, '#c9973c');                                                    // curtain rod
    // Right: a bookshelf, cut by the screen edge.
    rect(77, 10, 89, 103, '#3a2218'); rect(78, 11, 89, 102, '#24140d');
    const BOOKS = ['#8e2a2a', '#2f5a7a', '#c9973c', '#3f6a3a', '#6a3f7a', '#d9c9a0', '#a84a2a'];
    for (const sy of [30, 50, 70, 90]) {
      rect(77, sy, 89, sy + 1, '#4a2c1c'); rect(77, sy, 89, sy, '#6a4128');
      let bx = 79, i = sy;
      while (bx < 90) {
        const w = 2 + (hsh(bx, sy, 4) > 0.7 ? 1 : 0), hgt = 11 + Math.floor(hsh(bx, sy, 6) * 6);
        const c = BOOKS[Math.floor(hsh(bx, i, 8) * BOOKS.length)];
        rect(bx, sy - hgt, bx + w - 1, sy - 1, c);
        put(bx, sy - hgt + 2, '#e8c25a'); if (w > 2) put(bx + 1, sy - hgt + 2, '#e8c25a');
        bx += w + (hsh(bx, sy, 1) > 0.85 ? 1 : 0);
      }
    }
    rect(80, 9, 84, 9, '#3a2218');                                                  // a vase on top of the shelf
    rect(81, 3, 83, 8, '#2f5a7a'); rect(80, 5, 84, 8, '#2f5a7a'); put(81, 5, '#5a86a8'); put(81, 6, '#5a86a8');
    // Bottom left: an armchair, cut by the screen edge.
    rect(0, 80, 9, 106, '#6a2224'); rect(0, 80, 9, 81, '#8e3436');
    for (let yy = 84; yy <= 104; yy += 5) rect(0, yy, 8, yy, '#521a1c');
    rect(0, 94, 12, 101, '#7a2a2c'); rect(0, 94, 12, 95, '#a03e40'); rect(11, 96, 12, 101, '#4e1a1c');
    rect(1, 102, 10, 108, '#521a1c'); rect(2, 109, 3, 113, '#3a2113'); rect(8, 109, 9, 112, '#3a2113');
    // Right of the hearth: a wicker basket of logs.
    for (const [lx, ly] of [[80, 96], [84, 95], [82, 93], [87, 97]]) {
      ell(lx, ly, 2.6, 2.6, '#6e3e1c'); ell(lx, ly, 1.8, 1.8, '#d8a05a'); put(Math.floor(lx), Math.floor(ly), '#93582b');
    }
    for (let yy = 98; yy <= 110; yy++) for (let xx = 77; xx <= 89; xx++) {
      const c = (xx + yy) % 4 < 2 ? '#9a6a3a' : '#7a4e28';
      put(xx, yy, yy === 98 ? '#b8854a' : yy === 110 ? '#4e3018' : c);
    }
    return px;
  }

  // Flame pixels of the two candles (they flicker on their own).
  const CANDLE_FLAMES = [[14, 17, '#ffd86a'], [14, 16, '#ffb347'], [15, 17, '#fff3b0'], [19, 20, '#ffd86a'], [19, 19, '#ffb347'], [20, 20, '#fff3b0']];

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
  // What the fire's light adds to a surface of colour c, at strength k (warm, stronger on light surfaces).
  const lit = (c, k) => [Math.min(255, (c[0] * 0.95 + 70) * k), Math.min(255, (c[1] * 0.55 + 28) * k), Math.min(255, (c[2] * 0.22 + 6) * k), 255];

  function create(W, H) {
    const px = paintRoom();
    const base = toCanvas(px, (c) => c && rgb(c));
    // Near light (the bright bands close to the fire) and far light, flickering separately.
    const near = toCanvas(px, (c, x, y) => { const b = band(x, y); return c && b >= 0.7 ? lit(rgb(c), b * 0.75) : null; });
    const far = toCanvas(px, (c, x, y) => { const b = band(x, y); return c && b < 0.7 ? lit(rgb(c), b * 0.75) : null; });
    const both = document.createElement('canvas'); both.width = PW; both.height = PH;
    { const g = both.getContext('2d'); g.drawImage(near, 0, 0); g.drawImage(far, 0, 0); }
    const candles = document.createElement('canvas'); candles.width = PW; candles.height = PH;
    { const g = candles.getContext('2d');
      for (const [x, y, c] of CANDLE_FLAMES) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
      g.globalAlpha = 0.35; g.fillStyle = '#ffb347';
      for (const [x, y] of [[13, 17], [16, 17], [14, 15], [18, 20], [21, 20], [19, 18]]) g.fillRect(x, y, 1, 1); }

    // Flicker: each light chases a random target that changes many times a second.
    const flick = (speed) => ({ v: 0.5, target: 0.5, t: 0, speed });
    const fl = [flick(9), flick(6), flick(14), flick(12)];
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

    function draw(ctx, dt, heat, furyMix, baseImg, lightImg) {
      const fury = furyMix > 0.5;
      const k1 = step(fl[0], dt, fury), k2 = step(fl[1], dt, fury), k3 = step(fl[2], dt, false), k4 = step(fl[3], dt, false);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(baseImg || base, 0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const boost = heat * 0.25 + furyMix * 0.2;
      if (lightImg) {                                                    // replaced in 🎨: one layer
        ctx.globalAlpha = Math.min(1, 0.2 + 0.8 * k1 + boost);
        ctx.drawImage(lightImg, 0, 0, W, H);
      } else {
        ctx.globalAlpha = Math.min(1, 0.2 + 0.8 * k1 + boost);
        ctx.drawImage(near, 0, 0, W, H);
        ctx.globalAlpha = Math.min(1, 0.15 + 0.85 * (k2 * 0.6 + k1 * 0.4) + boost);
        ctx.drawImage(far, 0, 0, W, H);
      }
      ctx.globalAlpha = 0.55 + 0.45 * Math.max(k3, k4);
      ctx.drawImage(candles, 0, 0, W, H);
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

    return { draw, base, light: both, PW, PH };
  }

  window.EmberRoom = { create };
})();
