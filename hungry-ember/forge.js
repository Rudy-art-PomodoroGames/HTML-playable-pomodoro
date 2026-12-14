// Hungry Ember: the bottom nav bar (shop, forge, collection) and the FORGE and COLLECTION pages.
// Loaded after game.js: it uses its globals (ctx, W, H, CONFIG, count, stage, pixelText, ...).
// The 12 knives: recipe (at most 2 ingot types), coin fee and perk. Amounts and perks are first guesses.
// Perks are shown but not applied yet. Ingots don't drop from the fire yet: use 🕹 → Give ingots.
(function () {
  const METALS = EmberFoods.ORDER;                     // tin, copper, bronze, iron, steel, silver, gold, star
  const METAL_NAME = { tin: 'Tin', copper: 'Copper', bronze: 'Bronze', iron: 'Iron', steel: 'Steel', silver: 'Silver', gold: 'Gold', star: 'Meteorite' };
  const KNIVES = [
    { key: 'tin-shiv', name: 'Tin Shiv', cost: { tin: 5 }, fee: 20, perk: '+5% tap attack' },
    { key: 'copper-paring', name: 'Copper Paring Knife', cost: { copper: 6, tin: 3 }, fee: 60, perk: '+5% coins' },
    { key: 'bronze-dagger', name: 'Bronze Dagger', cost: { bronze: 8, copper: 4 }, fee: 120, perk: '+5% auto damage' },
    { key: 'iron-cleaver', name: 'Iron Cleaver', cost: { iron: 10 }, fee: 250, perk: '+5% auto speed' },
    { key: 'hunter', name: "Hunter's Knife", cost: { iron: 8, bronze: 6 }, fee: 400, perk: 'Fury lasts +0.5 s' },
    { key: 'steel-chef', name: "Steel Chef's Knife", cost: { steel: 12, iron: 6 }, fee: 800, perk: '+10% tap attack' },
    { key: 'kukri', name: 'Copper-Steel Kukri', cost: { steel: 10, copper: 8 }, fee: 1200, perk: '+10% Fury charge' },
    { key: 'silver-stiletto', name: 'Silver Stiletto', cost: { silver: 12, steel: 6 }, fee: 2000, perk: 'Perfect window +10%' },
    { key: 'butterfly', name: 'Silver Butterfly Knife', cost: { silver: 10, bronze: 10 }, fee: 3000, perk: '+10% coins' },
    { key: 'gold-dagger', name: 'Golden Ceremonial Dagger', cost: { gold: 12, silver: 6 }, fee: 5000, perk: 'Fury coins +0.5x' },
    { key: 'gold-kris', name: 'Golden Kris', cost: { gold: 10, steel: 10 }, fee: 8000, perk: '+15% auto damage' },
    { key: 'meteorite', name: 'Meteorite Blade', cost: { star: 10, gold: 5 }, fee: 15000, perk: '+20% all damage' },
  ];

  // ---- Images ----
  const imgs = {};
  const load = (src) => { if (!imgs[src]) { const i = new Image(); i.src = src; imgs[src] = i; } const i = imgs[src]; return i.complete && i.naturalWidth ? i : null; };
  const knifeImg = (k) => load(`assets/knives/${k.key}.png?v=${BUILD}`);
  const ingotImg = (m) => load(`assets/ingots/${m}.png?v=${BUILD}`);
  const navImg = (n) => load(`assets/nav-${n}.png?v=${BUILD}`);
  const darkCache = new WeakMap();
  function darkOf(img) {                                // a black silhouette: unknown knives
    if (darkCache.has(img)) return darkCache.get(img);
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1a0d06'; g.fillRect(0, 0, c.width, c.height);
    darkCache.set(img, c); return c;
  }
  function fit(img, cx, cy, size, alpha = 1) {
    if (!img) return;
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = size / Math.max(w, h);
    ctx.save(); ctx.globalAlpha *= alpha; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, cx - w * k / 2, cy - h * k / 2, w * k, h * k); ctx.restore();
  }

  // ---- State (saved with the game's progress) ----
  const ingots = Object.fromEntries(METALS.map((m) => [m, 0]));
  const forged = {};
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (d && d.ingots) for (const m of METALS) if (Number.isFinite(d.ingots[m])) ingots[m] = d.ingots[m];
    if (d && d.knives) for (const k of KNIVES) if (d.knives[k.key]) forged[k.key] = true;
  } catch (e) {}

  let page = null;                                      // null (the fire), 'forge' or 'collection'
  let sel = 0;                                          // selected knife on the open page
  let flash = 0;                                        // "NEW KNIFE!" animation timer
  let shopNote = 0;                                     // "Coming soon" timer for the greyed shop button

  const metalIndex = (m) => METALS.indexOf(m) + 1;
  const unlocked = (k) => Object.keys(k.cost).every((m) => metalIndex(m) <= stage);   // its metals reached
  const canForge = (k) => unlocked(k) && !forged[k.key] && count >= k.fee && Object.entries(k.cost).every(([m, n]) => ingots[m] >= n);

  // ---- Layout ----
  const navH = () => (CONFIG.nav && CONFIG.nav.on ? CONFIG.nav.height : 0);
  const panel = () => ({ x: 10, y: 30, w: W - 20, h: H - navH() - 30 - 8 });
  function navButtons() {
    const h = navH(), y = H - h, bw = 96, gap = 12;
    return [
      { id: 'shop', label: 'SHOP', x: W / 2 - bw * 1.5 - gap, y, w: bw, h, off: true },
      { id: 'forge', label: 'FORGE', x: W / 2 - bw / 2, y, w: bw, h },
      { id: 'collection', label: 'COLLECTION', x: W / 2 + bw / 2 + gap, y, w: bw, h },
    ];
  }
  function detailRect() { const p = panel(); return { x: p.x + 10, y: p.y + 42, w: p.w - 20, h: 150 }; }
  function gridCells() {
    const p = panel(), d = detailRect(), cols = 4, gap = 6, top = d.y + d.h + 10;
    const cw = (p.w - 20 - gap * (cols - 1)) / cols, ch = Math.min(cw, (p.y + p.h - 34 - top - gap * 2) / 3);
    return KNIVES.map((k, i) => ({ k, i, x: p.x + 10 + (i % cols) * (cw + gap), y: top + Math.floor(i / cols) * (ch + gap), w: cw, h: ch }));
  }
  const closeRect = () => { const p = panel(); return { x: p.x + p.w - 30, y: p.y - 6, w: 34, h: 34 }; };
  const forgeBtn = () => { const d = detailRect(); return { x: d.x + d.w - 118, y: d.y + d.h - 46, w: 108, h: 36 }; };
  const inside = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  // ---- Drawing ----
  const C = { panel: '#f3e3c0', edge: '#5a3418', card: '#e6cf9f', cardDark: '#b59a72', gold: '#ffd23f', green: '#5cb83a', greenDark: '#2f6e1c', red: '#e8322a' };
  function box(x, y, w, h, fill, edge, r = 8, lw = 3) {
    roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    if (edge) { ctx.lineWidth = lw; ctx.strokeStyle = edge; ctx.stroke(); }
  }
  const text = (t, x, y, size, fill = '#ffffff', align = 'center') => { ctx.textAlign = align; ctx.textBaseline = 'middle'; pixelText(t, x, y, size, fill, CONFIG.textOutline, 1); };

  function drawNav() {
    if (!navH()) return;
    const h = navH();
    ctx.save();
    ctx.fillStyle = '#2a160c'; ctx.fillRect(0, H - h, W, h);
    ctx.fillStyle = '#6b3d1e'; ctx.fillRect(0, H - h, W, 3);
    for (const b of navButtons()) {
      const on = page === b.id, lift = b.id === 'forge' ? 8 : 0;
      ctx.globalAlpha = b.off ? 0.45 : 1;
      box(b.x + 4, b.y + 6 - lift, b.w - 8, b.h - 10 + lift, on ? C.gold : C.panel, C.edge, 8, 3);
      const im = navImg(b.id), is = CONFIG.nav.iconSize;
      if (im) { if (b.off) ctx.filter = 'grayscale(1)'; fit(im, b.x + b.w / 2, b.y + 6 - lift + is / 2 + 2, is); ctx.filter = 'none'; }
      text(b.label, b.x + b.w / 2, b.y + b.h - 13, CONFIG.nav.labelSize);
      ctx.globalAlpha = 1;
    }
    if (shopNote > 0) { const b = navButtons()[0]; text('COMING SOON', b.x + b.w / 2, b.y - 12, 12, C.gold); }
    ctx.restore();
  }

  function drawPage() {
    if (!page) return;
    const p = panel();
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H - navH());
    box(p.x, p.y, p.w, p.h, C.panel, C.edge, 12, 4);
    // title ribbon
    box(W / 2 - 90, p.y - 14, 180, 40, C.card, C.edge, 8, 3);
    text(page === 'forge' ? 'FORGE' : 'COLLECTION', W / 2, p.y + 6, 22);
    // close X
    const c = closeRect();
    ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + c.h / 2, 15, 0, Math.PI * 2); ctx.fillStyle = C.red; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.edge; ctx.stroke();
    text('X', c.x + c.w / 2, c.y + c.h / 2 + 1, 18);
    drawDetail();
    drawGrid();
    const done = KNIVES.filter((k) => forged[k.key]).length;
    text(`KNIVES ${done} / ${KNIVES.length}`, W / 2, p.y + p.h - 16, 15);
    ctx.restore();
  }

  // The selected knife: big picture, name, perk; on the forge page also its recipe and the FORGE button.
  function drawDetail() {
    const d = detailRect(), k = KNIVES[sel], known = forged[k.key], open = unlocked(k);
    box(d.x, d.y, d.w, d.h, C.card, C.edge, 10, 3);
    box(d.x + 8, d.y + 8, 112, d.h - 16, '#d9bd88', null, 8);
    const im = knifeImg(k), pulse = flash > 0 ? 1 + Math.sin(flash * 20) * 0.08 : 1;
    const showColor = page === 'forge' ? open : known;
    if (im) fit(showColor ? im : darkOf(im), d.x + 64, d.y + d.h / 2, 104 * pulse, showColor ? 1 : 0.6);
    const tx = d.x + 130, tw = d.w - 140;
    ctx.font = `400 15px ${gameFont()}`;
    const lines = wrapText(showColor ? k.name.toUpperCase() : '???', tw);
    lines.slice(0, 2).forEach((ln, i) => text(ln, tx, d.y + 20 + i * 17, 15, '#ffffff', 'left'));
    const py = d.y + 22 + Math.min(2, lines.length) * 17;
    text(showColor ? k.perk : 'Forge it to discover it', tx, py, 12, showColor ? C.gold : '#ffffff', 'left');
    if (page === 'collection') {
      text(known ? 'IN YOUR COLLECTION' : open ? 'NOT FORGED YET' : 'LOCKED', tx, d.y + d.h - 22, 12, known ? '#9dff7a' : '#ffffff', 'left');
      return;
    }
    // recipe: ingots (have / need), then the coin fee
    let ry = py + 22;
    for (const [m, n] of Object.entries(k.cost)) {
      fit(ingotImg(m), tx + 10, ry, 20);
      text(`${Math.floor(ingots[m])}/${n}`, tx + 24, ry, 13, ingots[m] >= n ? '#9dff7a' : '#ff8a7a', 'left');
      ry += 22;
    }
    const ci = assetImg('coin') || coinFallback;
    drawCoinFrame(ci, coinFrames(ci), 0, tx + 10, ry, 18);
    text(String(k.fee), tx + 24, ry, 13, count >= k.fee ? '#9dff7a' : '#ff8a7a', 'left');
    // FORGE button (grey when it can't be forged)
    const b = forgeBtn(), ok = canForge(k);
    if (known) { text('FORGED', b.x + b.w / 2, b.y + b.h / 2, 16, '#9dff7a'); return; }
    if (!open) { text('LOCKED', b.x + b.w / 2, b.y + b.h / 2, 16); return; }
    ctx.globalAlpha = ok ? 1 : 0.5;
    box(b.x, b.y, b.w, b.h, ok ? C.green : '#8a8a8a', ok ? C.greenDark : '#4a4a4a', 8, 3);
    text('FORGE', b.x + b.w / 2, b.y + b.h / 2, 17);
    ctx.globalAlpha = 1;
  }

  function drawGrid() {
    for (const c of gridCells()) {
      const k = c.k, open = unlocked(k), known = forged[k.key];
      box(c.x, c.y, c.w, c.h, open ? C.card : C.cardDark, c.i === sel ? C.gold : C.edge, 8, c.i === sel ? 4 : 2);
      const im = knifeImg(k), color = page === 'forge' ? open : known;
      if (im) fit(color ? im : darkOf(im), c.x + c.w / 2, c.y + c.h / 2, c.w * 0.78, color ? 1 : 0.5);
      if (!open) text('LOCKED', c.x + c.w / 2, c.y + c.h - 10, 10);
      else if (known) text('✓', c.x + c.w - 10, c.y + 11, 14, '#9dff7a');
    }
  }

  // ---- Input: returns true when the tap was used here ----
  function tap(x, y) {
    if (navH() && y >= H - navH()) {
      for (const b of navButtons()) if (inside(b, x, y)) {
        if (b.off) { shopNote = 1.2; return true; }
        page = page === b.id ? null : b.id;
        if (page) sel = Math.max(0, page === 'forge' ? KNIVES.findIndex((k) => unlocked(k) && !forged[k.key]) : KNIVES.findIndex((k) => forged[k.key]));
        return true;
      }
      return true;
    }
    if (!page) return false;
    if (inside(closeRect(), x, y)) { page = null; return true; }
    for (const c of gridCells()) if (inside(c, x, y)) { sel = c.i; return true; }
    if (page === 'forge' && inside(forgeBtn(), x, y)) {
      const k = KNIVES[sel];
      if (canForge(k)) {
        for (const [m, n] of Object.entries(k.cost)) ingots[m] -= n;
        count -= k.fee;
        forged[k.key] = true;
        flash = 0.6;
        if (CONFIG.haptics.on && canVibrate) haptic(CONFIG.haptics.swallowMs);
        saveProgress();
      }
    }
    return true;                                        // a page is open: taps never reach the fire
  }

  function update(dt) { flash = Math.max(0, flash - dt); shopNote = Math.max(0, shopNote - dt); }
  function draw(dt) { update(dt); drawPage(); drawNav(); }

  window.Forge = {
    KNIVES, ingots, forged, tap, draw, navH,
    get page() { return page; },
    give(n) { for (const m of METALS) ingots[m] += n; saveProgress(); },
    save: () => ({ ingots, knives: forged }),
    reset() { for (const m of METALS) ingots[m] = 0; for (const k in forged) delete forged[k]; page = null; },
  };
})();
