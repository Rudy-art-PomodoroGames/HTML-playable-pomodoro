// Hungry Ember: the bottom nav bar (shop, forge) and the FORGE page, which is also the knife collection
// (forged knives get a ✓, KNIVES n / 12 counts them).
// Loaded after game.js: it uses its globals (ctx, W, H, CONFIG, count, stage, pixelText, ...).
// The 12 knives: recipe (at most 2 ingot types), coin fee and perk. Every metal reached keeps being thrown
// (food.newShare), so older metals can always be farmed again.
// Each forged knife's perk is applied for good: stat + amt (see STATS). Several knives on one stat add up.
(function () {
  const METALS = EmberFoods.ORDER;                     // tin, copper, bronze, iron, steel, silver, gold, star
  const METAL_NAME = { tin: 'Tin', copper: 'Copper', bronze: 'Bronze', iron: 'Iron', steel: 'Steel', silver: 'Silver', gold: 'Gold', star: 'Meteorite' };
  const KNIVES = [
    { key: 'tin-shiv', name: 'Tin Shiv', cost: { tin: 150 }, fee: 20, perk: '+5% tap attack', stat: 'tap', amt: 0.05 },
    { key: 'copper-paring', name: 'Copper Paring Knife', cost: { copper: 200, tin: 100 }, fee: 60, perk: '+5% coins', stat: 'coins', amt: 0.05 },
    { key: 'bronze-dagger', name: 'Bronze Dagger', cost: { bronze: 250, copper: 150 }, fee: 120, perk: '+5% auto damage', stat: 'auto', amt: 0.05 },
    { key: 'iron-cleaver', name: 'Iron Cleaver', cost: { iron: 300 }, fee: 250, perk: '+5% auto speed', stat: 'speed', amt: 0.05 },
    { key: 'hunter', name: "Hunter's Knife", cost: { iron: 250, bronze: 200 }, fee: 400, perk: 'Fury lasts +0.5 s', stat: 'furyTime', amt: 0.5 },
    { key: 'steel-chef', name: "Steel Chef's Knife", cost: { steel: 350, iron: 200 }, fee: 800, perk: '+10% tap attack', stat: 'tap', amt: 0.1 },
    { key: 'kukri', name: 'Copper-Steel Kukri', cost: { steel: 300, copper: 150 }, fee: 1200, perk: '+10% Fury charge', stat: 'furyCharge', amt: 0.1 },
    { key: 'silver-stiletto', name: 'Silver Stiletto', cost: { silver: 400, steel: 200 }, fee: 2000, perk: 'Perfect window +10%', stat: 'perfect', amt: 0.1 },
    { key: 'butterfly', name: 'Silver Butterfly Knife', cost: { silver: 350, bronze: 200 }, fee: 3000, perk: '+10% coins', stat: 'coins', amt: 0.1 },
    { key: 'gold-dagger', name: 'Golden Ceremonial Dagger', cost: { gold: 500, silver: 250 }, fee: 5000, perk: 'Fury coins +0.5x', stat: 'furyCoins', amt: 0.5 },
    { key: 'gold-kris', name: 'Golden Kris', cost: { gold: 450, steel: 200 }, fee: 8000, perk: '+15% auto damage', stat: 'auto', amt: 0.15 },
    { key: 'meteorite', name: 'Meteorite Blade', cost: { star: 500, gold: 300 }, fee: 15000, perk: '+20% all damage', stat: 'all', amt: 0.2 },
  ];

  // What each perk stat does: popup title, explanation ({amt} = the knife's amount), and the KPI value
  // for a given set of perk bonuses b(stat). Uses game.js globals (tapBase, autoBase, ...).
  const pct = (a) => Math.round(a * 100);
  const STATS = {
    tap: { title: 'TAP ATTACK', info: 'Every tap on the screen bites {amt}% harder. For good.', value: (b) => num(tapBase() * (1 + b('tap')) * (1 + b('all'))) },
    all: { title: 'ALL DAMAGE', info: 'Your taps and the fire\'s own bites do {amt}% more damage. For good.', value: (b) => num(tapBase() * (1 + b('tap')) * (1 + b('all'))) },
    auto: { title: 'AUTO ATTACK', info: 'The fire\'s own bites do {amt}% more damage. For good.', value: (b) => num(autoBase() * (1 + b('auto')) * (1 + b('all'))) },
    speed: { title: 'AUTO SPEED', info: 'The fire bites on its own {amt}% faster. For good.', value: (b) => secs(autoEveryBase() / (1 + b('speed'))) },
    coins: { title: 'COINS', info: 'Every object eaten gives {amt}% more coins. For good.', value: (b) => num(CONFIG.foods[stageKey()].value * (1 + b('coins'))) },
    furyTime: { title: 'FURY TIME', info: 'Fury lasts {amt} s longer. For good.', value: (b) => secs(CONFIG.fury.duration + b('furyTime')) },
    furyCharge: { title: 'FURY CHARGE', info: 'The Fury bar fills {amt}% faster. For good.', value: (b) => num(CONFIG.fury.perSwallow * (1 + b('furyCharge'))) + '%' },
    perfect: { title: 'PERFECT TAP', info: 'The Perfect tap zone around the mouth is {amt}% bigger. For good.', value: (b) => (100 + pct(b('perfect'))) + '%' },
    furyCoins: { title: 'FURY COINS', info: 'Everything eaten during Fury is worth +{amt}x more. For good.', value: (b) => 'x' + num(CONFIG.fury.valueMult + b('furyCoins')) },
  };
  const amtText = (k) => (k.stat === 'furyTime' || k.stat === 'furyCoins' ? num(k.amt) : pct(k.amt));
  // Total bonus of the forged knives on one stat. `skip`: leave this knife out; `plus`: count it even if not forged.
  const bonus = (stat, skip, plus) => KNIVES.reduce((t, k) => t + (k.stat === stat && k !== skip && (forged[k.key] || k === plus) ? k.amt : 0), 0);
  // Popup content for a knife: its KPI without it > with it.
  function perkInfo(i) {
    const k = KNIVES[i], st = STATS[k.stat];
    return { title: k.name.toUpperCase(), sub: st.title, text: st.info.replace('{amt}', amtText(k)),
      now: st.value((s) => bonus(s, k)), nxt: st.value((s) => bonus(s, null, k)), owned: !!forged[k.key] };
  }

  // ---- Images ----
  const imgs = {};
  const load = (src) => { if (!imgs[src]) { const i = new Image(); i.src = src; imgs[src] = i; } const i = imgs[src]; return i.complete && i.naturalWidth ? i : null; };
  const knifeImg = (k) => load(`assets/knives/${k.key}.png?v=${BUILD}`);
  // Ingots are drawn by code as clean isometric pixel art: one 3D ingot (a box whose top is inset by b
  // on every side), projected 2:1 (2 px across per 1 px down), every corner on whole pixels, so all
  // edges are clean 2:1, 1:1 or vertical lines. Recoloured per metal with a 5-colour ramp (outline, dark,
  // mid, light, shine). 'big' pops out of the fire (drawn x2 = the room's pixel size), 'small' is the
  // forge recipe icon. L = length, D = depth, b = top inset, H = height (all even, for whole pixels).
  const INGOT_RAMP = {
    tin: ['#2c3d2c', '#5c7a5c', '#86a886', '#b4d2b2', '#e4ffe4'],
    copper: ['#4a1c0c', '#a24a26', '#d0703e', '#f0a070', '#ffd8b8'],
    bronze: ['#3e2808', '#8a5a1c', '#b88a34', '#dcb45a', '#fff0b0'],
    iron: ['#1e2026', '#4a4e58', '#6e7480', '#9aa0aa', '#d0d4dc'],
    steel: ['#1c2a3c', '#4a6a8c', '#78a0c8', '#a8cbee', '#eef8ff'],
    silver: ['#3a3440', '#8a8494', '#bcb6c6', '#e2dcea', '#ffffff'],
    gold: ['#5a3600', '#c07a00', '#f0b020', '#ffd84a', '#fff6c0'],
    star: ['#140c30', '#3a2a8a', '#5a48d0', '#8a7cf0', '#d4ccff'],
  };
  const INGOT_SHAPE = { big: { L: 20, D: 10, b: 2, H: 4 }, small: { L: 10, D: 6, b: 2, H: 2 } };
  const ingotCache = {};
  function makeIngot(m, size) {
    const { L, D, b, H } = INGOT_SHAPE[size], R = INGOT_RAMP[m] || INGOT_RAMP.iron;
    const P = (X, Y, Z) => [X - Y + D, (X + Y) / 2 - Z + H];                  // isometric 2:1 projection
    const faces = [                                                          // [colour index, corners]
      [2, [P(0, D, 0), P(L, D, 0), P(L - b, D - b, H), P(b, D - b, H)]],    // long front face (lit)
      [1, [P(L, 0, 0), P(L, D, 0), P(L - b, D - b, H), P(L - b, b, H)]],    // short end face (shade)
      [3, [P(b, b, H), P(L - b, b, H), P(L - b, D - b, H), P(b, D - b, H)]], // top
    ];
    const w = L + D, h = (L + D) / 2 + H;
    const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const px = Array.from({ length: h }, () => Array(w).fill(-1));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      for (const [ci, pts] of faces) if (inPoly(pts, x + 0.5, y + 0.5)) px[y][x] = ci;   // later faces on top
    const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? px[y][x] : -1);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let ci = px[y][x];
      if (ci < 0) continue;
      if (at(x - 1, y) < 0 || at(x + 1, y) < 0 || at(x, y - 1) < 0 || at(x, y + 1) < 0) ci = 0;   // outline
      else if (ci === 3 && (at(x, y + 1) === 2 || at(x + 1, y) === 1 || at(x, y + 1) === 1)) ci = 4;   // bright rim of the top
      g.fillStyle = R[ci]; g.fillRect(x, y, 1, 1);
    }
    // shine: a short streak on the top, near its back-left corner
    const [sx, sy] = P(b + 2, b + 1, H);
    g.fillStyle = R[4]; g.fillRect(Math.round(sx), Math.round(sy), size === 'big' ? 4 : 2, 1);
    return c;
  }
  const ingotImg = (m, size = 'small') => ingotCache[m + size] || (ingotCache[m + size] = makeIngot(m, size));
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
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    // Small pixel art (the 32 x 32 knives) is drawn at a fixed scale step (x1.25, x1.5, x2, x3), never in between.
    // and each art pixel is rounded to whole device pixels (snapPx), so all pixels are exactly the same size.
    const k = Math.max(w, h) <= 64 ? snapPx(Math.max(1, Math.floor(size * 4 / Math.max(w, h)) / 4)) : size / Math.max(w, h);
    ctx.save(); ctx.globalAlpha *= alpha; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, snapPos(cx - w * k / 2), snapPos(cy - h * k / 2), w * k, h * k); ctx.restore();
  }

  // The padlock from the collection mockup, redrawn as true pixel art (12 x 14), drawn at whole-pixel scales.
  const LOCK = [
    '....KKKK....',
    '...KsSSSK...',
    '..KSKKKKSK..',
    '..KSK..KSK..',
    '..KSK..KSK..',
    '.KKKKKKKKKK.',
    '.KLLLLLLLLK.',
    '.KOOOOOOOOK.',
    '.KOOOKKOOOK.',
    '.KOOOKKOOOK.',
    '.KOOOOKOOOK.',
    '.KOOOOKOOOK.',
    '.KDDDDDDDDK.',
    '.KKKKKKKKKK.',
  ];
  const LOCK_COL = { K: '#3a2014', S: '#b9b9c2', s: '#f0f0f4', L: '#e8b273', O: '#c98a52', D: '#9a5f34' };
  function drawLock(cx, cy, px) {
    const x0 = Math.round(cx - 6 * px), y0 = Math.round(cy - 7 * px);
    LOCK.forEach((row, j) => [...row].forEach((ch, i) => { if (LOCK_COL[ch]) { ctx.fillStyle = LOCK_COL[ch]; ctx.fillRect(x0 + i * px, y0 + j * px, px, px); } }));
  }

  // Blue "i" button on the top right corner of each knife slot (overlaps the corner, never the next slot).
  // Blue "i" button on the top right corner of each knife slot (overlaps the corner, never the next slot).
  const infoRect = (c) => ({ x: c.x + c.w - 14, y: c.y - 6, w: 20, h: 20 });
  function drawInfoBtn(r) {
    const x = Math.round(r.x), y = Math.round(r.y), w = r.w, h = r.h;
    ctx.fillStyle = '#0e1f42'; ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4); ctx.fillRect(x + 1, y + 1, w - 2, h - 2);  // dark edge, cut corners
    ctx.fillStyle = '#2f62b8'; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);                 // depth
    ctx.fillStyle = '#4f8fe8'; ctx.fillRect(x + 2, y + 2, w - 4, h - 6);                 // face
    ctx.fillStyle = '#9cc8ff'; ctx.fillRect(x + 3, y + 2, w - 6, 2);                     // light top
    // the letter i: dot 4 x 4, gap 2, stem 4 x 8, with a 1 px dark shadow
    const ix = x + w / 2 - 2, iy = y + 3;
    for (const [dx, dy, ww, hh] of [[0, 0, 4, 3], [0, 5, 4, 8]]) {
      ctx.fillStyle = '#0e1f42'; ctx.fillRect(ix + dx, iy + dy + 1, ww, hh);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ix + dx, iy + dy, ww, hh);
    }
  }

  // ---- State (saved with the game's progress) ----
  const ingots = Object.fromEntries(METALS.map((m) => [m, 0]));
  const forged = {};
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (d && d.ingots) for (const m of METALS) if (Number.isFinite(d.ingots[m])) ingots[m] = d.ingots[m];
    if (d && d.knives) for (const k of KNIVES) if (d.knives[k.key]) forged[k.key] = true;
  } catch (e) {}

  let page = null;                                      // null (the fire) or 'forge'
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
    const h = navH(), bw = 84, gap = 10, y = H - h + 7, bh = h - 16, x0 = W / 2 - bw - gap / 2;   // centred on the panel
    return [
      { id: 'shop', label: 'SHOP', x: x0, y, w: bw, h: bh, off: true },
      { id: 'forge', label: 'FORGE', x: x0 + bw + gap, y, w: bw, h: bh },
    ];
  }
  function detailRect() { const p = panel(); return { x: p.x + 10, y: p.y + 42, w: p.w - 20, h: 150 }; }
  function gridCells() {
    const p = panel(), d = detailRect(), cols = 4, gap = 14, top = d.y + d.h + 14;   // wide gaps: room for the i buttons
    const cw = (p.w - 20 - gap * (cols - 1)) / cols, ch = Math.min(cw, (p.y + p.h - 34 - top - gap * 2) / 3);
    return KNIVES.map((k, i) => ({ k, i, x: p.x + 10 + (i % cols) * (cw + gap), y: top + Math.floor(i / cols) * (ch + gap), w: cw, h: ch }));
  }
  const closeRect = () => { const p = panel(); return { x: p.x + p.w - 30, y: p.y - 6, w: 34, h: 34 }; };
  const forgeBtn = () => { const d = detailRect(); return { x: d.x + d.w - 118, y: d.y + d.h - 46, w: 108, h: 36 }; };
  const inside = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  // ---- Drawing ----
  const C = { gold: '#ffd23f', red: '#e8322a' };
  // The mockup's look: pixel-stepped corners, a dark stroke, a lighter inner stroke and a darker
  // band at the bottom that gives the thickness. Each theme: edge, depth (thickness), fill, light.
  const T = {
    panel: ['#673828', '#bd916a', '#ebcf9f', '#f8e5c5'],
    card: ['#a27354', '#c69970', '#ebcda1', '#fee8c6'],
    inset: ['#a27354', '#c69970', '#dcbc8a', '#ead2a8'],
    locked: ['#7a5a42', '#8f7356', '#b89c78', '#c9b08c'],
    green: ['#2f4a1c', '#708c46', '#a5c55a', '#c6de86'],
    blue: ['#14305e', '#2f62b8', '#4f8fe8', '#9cc8ff'],
    grey: ['#3e3e3e', '#7a7a7a', '#a9a9a9', '#c6c6c6'],
    gold: ['#6e4210', '#c98f1c', '#ffd23f', '#ffeb94'],
    red: ['#4e120c', '#a32018', '#e8322a', '#ff8070'],
    navPanel: ['#1a0c05', '#3a2012', '#5a321c', '#80502e'],   // the bottom bar: dark wood
    navSlot: ['#1a0c05', '#2e180c', '#472716', '#5e3822'],    // a nav button at rest (darker, sunk in the bar)
  };
  function step(x, y, w, h, c, col) {                  // a rectangle with cut (pixel-stepped) corners
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = col; ctx.fillRect(x + c, y, w - 2 * c, h); ctx.fillRect(x, y + c, w, h - 2 * c);
  }
  function pxBox(x, y, w, h, theme, sel) {
    const [edge, depth, fill, light] = T[theme], D = 4;
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    step(x, y, w, h, 3, sel ? C.gold : edge);
    if (sel) step(x + 2, y + 2, w - 4, h - 4, 2, edge);
    const i = sel ? 4 : 2;
    step(x + i, y + i, w - 2 * i, h - 2 * i, 2, depth);
    step(x + i, y + i, w - 2 * i, h - 2 * i - D, 2, light);
    step(x + i + 2, y + i + 2, w - 2 * i - 4, h - 2 * i - D - 4, 2, fill);
  }
  // UI text like the mockup: a thin condensed sans serif, dark, no outline (bundled: assets/fonts).
  const UI_FONT = '"UI Condensed", "Roboto Condensed", "Arial Narrow", system-ui, sans-serif';
  if (window.FontFace) new FontFace('UI Condensed', 'url(assets/fonts/roboto-condensed-latin.woff2)', { weight: '100 900' }).load().then((f) => document.fonts.add(f)).catch(() => {});
  const INK = '#4a2a18', OK = '#3f7a1c', NO = '#b3261e', PERK = '#9a5a00';
  const text = (t, x, y, size, fill = INK, align = 'center', weight = 600) => {
    ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.font = `${weight} ${size}px ${UI_FONT}`; ctx.fillStyle = fill; ctx.fillText(t, x, y);
  };

  // The red X button (FORGE page and the info popups): 30 x 30, a white X.
  function drawCloseBtn(c) {
    pxBox(c.x + 2, c.y + 2, c.w - 4, c.h - 4, 'red');
    text('X', c.x + c.w / 2, c.y + c.h / 2 - 2, 18, '#ffffff', 'center', 700);
  }
  function drawNav() {
    if (!navH()) return;
    const h = navH();
    ctx.save();
    pxBox(4, H - h, W - 8, h - 2, 'navPanel');                   // one panel across the bottom, the buttons sit on it
    for (const b of navButtons()) {
      const on = page === b.id;
      pxBox(b.x, b.y, b.w, b.h, b.off ? 'navSlot' : on ? 'gold' : 'navSlot');
      const im = navImg(b.id), is = CONFIG.nav.iconSize;
      ctx.globalAlpha = (b.off ? 0.4 : 1) * uiAlpha;
      // inside the fill (4 px border on top, 8 px border + depth at the bottom), 2 px clear margins
      const ls = CONFIG.nav.labelSize, top = b.y + 6, bot = b.y + b.h - 10;
      if (im) { if (b.off) ctx.filter = 'grayscale(1)'; fit(im, b.x + b.w / 2, top + is / 2, is); ctx.filter = 'none'; }
      text(b.label, b.x + b.w / 2, bot - ls / 2, ls, on ? INK : '#f8e5c5', 'center', 700);
      ctx.globalAlpha = uiAlpha;
    }
    if (shopNote > 0) { const b = navButtons()[0]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; pixelText('COMING SOON', b.x + b.w / 2, b.y - 12, 12, C.gold, CONFIG.textOutline, 1); }
    ctx.restore();
  }

  function drawPage() {
    if (!page) return;
    const p = panel();
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H - navH());
    pxBox(p.x, p.y, p.w, p.h, 'panel');
    // title ribbon
    pxBox(W / 2 - 90, p.y - 14, 180, 40, 'card');
    text('FORGE', W / 2, p.y + 5, 22, INK, 'center', 700);
    // close X
    drawCloseBtn(closeRect());
    drawDetail();
    drawGrid();
    const done = KNIVES.filter((k) => forged[k.key]).length;
    text(`KNIVES ${done} / ${KNIVES.length}`, W / 2, p.y + p.h - 16, 16, INK, 'center', 700);
    ctx.restore();
  }

  // The selected knife: big picture, name, perk; on the forge page also its recipe and the FORGE button.
  function drawDetail() {
    const d = detailRect(), k = KNIVES[sel], known = forged[k.key], open = unlocked(k);
    pxBox(d.x, d.y, d.w, d.h, 'card');
    pxBox(d.x + 8, d.y + 8, 112, d.h - 18, 'inset');
    const im = knifeImg(k), pulse = flash > 0 ? 1 + Math.sin(flash * 20) * 0.08 : 1;
    const showColor = page === 'forge' ? open : known;
    if (im) fit(showColor ? im : darkOf(im), d.x + 64, d.y + d.h / 2 + (pulse - 1) * 40,  104, showColor ? 1 : open ? 0.6 : 0.35);
    if (!open) drawLock(d.x + 64, d.y + d.h / 2, 3);
    const tx = d.x + 130, tw = d.w - 140;
    ctx.font = `700 16px ${UI_FONT}`;
    const lines = wrapText(showColor ? k.name.toUpperCase() : '???', tw);
    lines.slice(0, 2).forEach((ln, i) => text(ln, tx, d.y + 20 + i * 18, 16, INK, 'left', 700));
    const py = d.y + 22 + Math.min(2, lines.length) * 17;
    text(showColor ? k.perk : 'Forge it to discover it', tx, py, 14, showColor ? PERK : INK, 'left', 600);
    // recipe: ingots (have / need), then the coin fee
    let ry = py + 22;
    for (const [m, n] of Object.entries(k.cost)) {
      fit(ingotImg(m), tx + 14, ry, 32);
      text(`${Math.floor(ingots[m])}/${n}`, tx + 32, ry, 15, ingots[m] >= n ? OK : NO, 'left', 700);
      ry += 23;
    }
    const ci = assetImg('coin') || coinFallback;
    drawCoinFrame(ci, coinFrames(ci), 0, tx + 14, ry, 18);
    text(String(k.fee), tx + 32, ry, 15, count >= k.fee ? OK : NO, 'left', 700);
    // FORGE button (grey when it can't be forged)
    const b = forgeBtn(), ok = canForge(k);
    if (known) { text('FORGED', b.x + b.w / 2, b.y + b.h / 2, 17, OK, 'center', 700); return; }
    if (!open) { text('LOCKED', b.x + b.w / 2, b.y + b.h / 2, 17, INK, 'center', 700); return; }
    pxBox(b.x, b.y, b.w, b.h, ok ? 'green' : 'grey');
    text('FORGE', b.x + b.w / 2, b.y + b.h / 2 - 2, 19, ok ? '#24401a' : '#3e3e3e', 'center', 700);
  }

  function drawGrid() {
    const cells = gridCells();
    for (const c of cells) {
      const k = c.k, open = unlocked(k), known = forged[k.key];
      pxBox(c.x, c.y, c.w, c.h, open ? 'card' : 'locked', c.i === sel);
      const im = knifeImg(k), color = page === 'forge' ? open : known;
      // locked: a smaller knife higher up, so the LOCKED text below never touches it
      if (im) fit(color ? im : darkOf(im), c.x + c.w / 2, c.y + c.h / 2 - (open ? 0 : 6), open ? 48 : 40, color ? 1 : open ? 0.5 : 0.3);
      if (!open) { drawLock(c.x + c.w / 2, c.y + c.h / 2 - 6, snapPx(1.5)); text('LOCKED', c.x + c.w / 2, c.y + c.h - 10, 10, INK); }
      else if (known) text('✓', c.x + 11, c.y + 12, 15, OK, 'center', 700);

    }
    for (const c of cells) if (page === 'forge' ? unlocked(c.k) : forged[c.k.key]) drawInfoBtn(infoRect(c));   // on top of the slots
  }

  // ---- Input: returns true when the tap was used here ----
  function tap(x, y) {
    if (navH() && y >= H - navH()) {
      for (const b of navButtons()) if (inside(b, x, y)) {
        sfx('button');
        if (b.off) { shopNote = 1.2; return true; }
        page = page === b.id ? null : b.id;
        if (page) sel = Math.max(0, page === 'forge' ? KNIVES.findIndex((k) => unlocked(k) && !forged[k.key]) : KNIVES.findIndex((k) => forged[k.key]));
        return true;
      }
      return true;
    }
    if (!page) return false;
    if (inside(closeRect(), x, y)) { page = null; sfx('button'); return true; }
    for (const c of gridCells()) {
      const color = page === 'forge' ? unlocked(c.k) : forged[c.k.key];
      if (color && inside(infoRect(c), x, y)) { sel = c.i; infoKey = 'knife:' + c.i; sfx('button'); return true; }
    }
    for (const c of gridCells()) if (inside(c, x, y)) { sel = c.i; sfx('button'); return true; }
    if (page === 'forge' && inside(forgeBtn(), x, y)) {
      const k = KNIVES[sel];
      if (canForge(k)) {
        for (const [m, n] of Object.entries(k.cost)) ingots[m] -= n;
        count -= k.fee;
        forged[k.key] = true;
        flash = 0.6;
        sfx('anvil');
        if (CONFIG.haptics.on && canVibrate) haptic(CONFIG.haptics.swallowMs);
        saveProgress();
      }
    }
    return true;                                        // a page is open: taps never reach the fire
  }

  function update(dt) { flash = Math.max(0, flash - dt); shopNote = Math.max(0, shopNote - dt); }
  function draw(dt) { update(dt); drawPage(); drawNav(); }

  window.Forge = {
    KNIVES, ingots, forged, tap, draw, navH, perkInfo,
    bonus: (stat) => bonus(stat),
    get page() { return page; },
    addIngot(m, n) { if (m in ingots) ingots[m] += n; },
    ingotImage: (m) => ingotImg(m, 'big'),
    smallIngot: (m) => ingotImg(m, 'small'),
    drawPanel: (x, y, w, h) => pxBox(x, y, w, h, 'panel'),
    drawBox: (x, y, w, h, theme = 'card') => pxBox(x, y, w, h, theme),
    drawCloseBtn: (x, y) => drawCloseBtn({ x, y, w: 34, h: 34 }),
    give(n) { for (const m of METALS) ingots[m] += n; saveProgress(); },
    save: () => ({ ingots, knives: forged }),
    reset() { for (const m of METALS) ingots[m] = 0; for (const k in forged) delete forged[k]; page = null; },
  };
})();
