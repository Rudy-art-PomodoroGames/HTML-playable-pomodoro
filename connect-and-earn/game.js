// Connect & Earn — core gameplay prototype.
// A Flow Free-style board inside an incremental idle. The main generator in
// the middle has one colored port per generator (jelly pot), usually on the
// side away from its pot. Drag a line from a pot to its port, or from the port
// to its pot: once connected, the pot earns coins every tick. Lines can't cross, unless you spend a
// bridge (the line jumps over the other one). Buy gates to wake up the other
// generators, level generators up, and route lines through ×2 booster tiles.
// The whole world is one big grid made of 6×7 boards side by side, filling the
// screen: drag to look around. Pipes can run across boards. Locked boards are
// grayed out; coins unlock a board next to one you own.
// Boards are generated from a seed: each gets a gray block shape (square, bars,
// L, T) and pots placed by drawing the solution first, so every board can be
// solved without bridges. Some "frontier" pots plug into a port that faces the
// next board out: they can only be connected once that board is unlocked.

// Build number, shown in the corner. Bump it together with the ?v= in
// index.html on every push so phones load the new version.
const BUILD = 10;

// ---- Tunable values (all in one place) ------------------------------------

const CONFIG = {
  startCoins: 0,

  grid: {
    cellSize: 48,           // size of one tile in pixels
    gap: 4,                 // space between tiles
    cellRadius: 10,         // rounded corners of the tiles
    top: 70,                // the start board is centered between this and the tray
    framePadding: 10,       // wooden frame around the board
  },

  // Income of each generator, in coins per tick.
  // income = base × perGeneratorMult^(generator number − 1) × levelMult^(level − 1)
  //          × boosterMult per booster tile its line crosses × boardMult^(board − 1)
  income: {
    base: 1,
    perGeneratorMult: 3,    // each generator earns this much more than the previous one
    tickSeconds: 1,         // coins are paid every tick
    boosterMult: 2,         // ×2 per booster tile the line goes through
    boardMult: 10,          // each board you unlock pays this much more than the previous one
  },

  // Tap the gray block of an owned board to earn coins by hand.
  // tap = max(base × boardMult^(board − 1), share × that board's connected income per tick) × combo bonus
  tap: {
    share: 0.2,             // one tap = this many ticks of the board's connected income
    base: 1,                // minimum coins per tap (× income.boardMult per board of distance)
    comboWindow: 0.35,      // seconds between taps that keep the combo going
    comboStep: 0.05,        // each fast tap adds this much bonus…
    comboMax: 0.5,          // …up to this (0.5 = +50%)
    squash: 0.12,           // seconds the block squashes after a tap
    squashAmount: 0.08,     // how much it squashes (0.08 = 8% smaller)
  },

  // Gate price of generator 1, 2, 3… on board 1 (× gatePriceBoardMult on each next board).
  // 0 = free, already open.
  gatePrices: [0, 20, 120, 600, 3000, 15000],
  gatePriceBoardMult: 12,

  upgrade: {
    levelMult: 1.6,         // income × this per generator level
    costSeconds: 15,        // level-up price = this many ticks of the generator's current income
    costMultPerLevel: 1.35, // and × this for each level it already has
  },

  bridge: {
    startCount: 0,          // bridges you start each board with
    baseCost: 50,           // price of the first bridge on board 1
    costMultPerBuy: 2,      // each bridge bought costs this much more
    costBoardMult: 12,      // bridge prices × this on each next board
  },

  // The world: boards side by side. You start in the middle and unlock boards next to ones you own.
  // A board's tier = its distance (in boards) from the start board; income and prices grow with it.
  world: {
    cols: 5,                // world width, in boards
    rows: 5,                // world height, in boards
    borderWidth: 3,         // dark line between two boards, in pixels (0 = none)
    unlockBase: 20000,      // price of the 2nd board
    unlockMult: 15,         // each next board costs this much more
    lockedShade: 0.45,      // darkness of the gray over locked boards (0 = none, 1 = black)
    seed: 7,                // change it to get a different world
    pots: 5,                // pots per board (up to 6, one per color)
    frontierPots: 1,        // pots per board whose port faces the next board out (needs it unlocked)
    bridgePots: 1,          // extra pots per board walled in by other pipes: only a bridge gets them out
    bridgeFromTier: 1,      // bridge pots start this many boards away from the start board (0 = start board too)
    pipeMin: 5,             // shortest solution pipe, in tiles (pot and port tile included)
    pipeMax: 9,             // longest solution pipe, in tiles
    minPotDistance: 3,      // a pot is at least this many tiles (straight distance) from its port tile
    boostersPerBoard: 2,
    // Gray block shapes by distance from the start board (last line repeats).
    // square 2×2, bar3 3×1, bar4 4×1, L, T (any rotation).
    shapesByTier: [['square'], ['bar3', 'L'], ['L', 'T', 'bar3'], ['T', 'bar4', 'L']],
  },

  port: {
    radius: 0.24,           // port dot size on the main generator, × tile size
    outline: 3,             // dark edge around the port dot
    lockedOpacity: 0.55,    // locked port dot see-through amount (1 = solid)
    hitRadius: 0.5,         // how close to a port a tap counts, × tile size
    buyRadius: 0.3,         // on the gray block, a tap buys a locked port only this close to its dot (else it's a coin tap)
    pulseTime: 4,           // seconds a frontier port pulses when the board it faces is unlocked
  },

  pipe: {
    width: 16,             // line thickness in pixels
    outline: 3,             // darker edge around the line
    highlight: 0.35,        // light stripe on top of the pipe (0 = none)
    jumpScale: 1.3,         // a line jumping over another (bridge) is drawn this much thicker
    jumpShadow: 0.3,        // darkness of the shadow under a jump
  },

  // Colors of generator 1, 2, 3… and their lines (candy palette from the concept).
  colors: ['#ff9f43', '#4aa8ff', '#ffcf3f', '#ff7eb0', '#6cc96c', '#a77bff'],

  coinPopup: {
    show: true,
    duration: 0.9,          // seconds until fully faded
    rise: 22,               // pixels the "+N" floats up
    fontSize: 13,
    color: '#ffe066',
  },

  ui: {
    textColor: '#ffffff',
    outlineColor: '#3b2412',
    outlineWidth: 0.28,
    coinFontSize: 20,
    coinIconSize: 30,
    boardFontSize: 16,
    cellPriceFontSize: 10,  // price under locked and connected generators
    trayHeight: 84,
    trayBottom: 18,         // space under the tray (iPhone home bar)
    uiStroke: 3,            // dark edge around the tray, buttons and counters, in pixels
    uiStrokeColor: '#2b1a0c',
    trayFontSize: 14,
    traySmallFontSize: 12,
    buttonColor: '#7cc35a',
    unlockColor: '#ff9f43',
    coreColor: '#8e959e',   // main generator block
    coreDarkColor: '#5f6670',
    coreRadius: 12,
    disabledOpacity: 0.5,
    pressScale: 0.92,
    backgroundColor: '#f3dcae',
    frameColor: '#c98a4b',
    frameDarkColor: '#8a5a2b',
    cellColor: '#fbf1df',
    cellShadeColor: '#ead7b6',
    trayColor: '#a86d3a',
  },

  maxPixelRatio: 2,

  // Drawing size of each image, × its normal size (1 = unchanged). Same as the Scale slider in 🎨.
  artScale: {
    main_generator: 1, generator_1: 1, generator_2: 1, generator_3: 1, generator_4: 1, generator_5: 1, generator_6: 1,
    cell: 1, cell_booster: 1, icon_coin: 1, icon_lock: 1, icon_bridge: 1,
  },

  textWeight: 900,

  loading: {
    text: 'Loading...',
    fontSize: 20,
    backgroundColor: '#f3dcae',
    barColor: '#ff9f43',
    barWidth: 0.6,
    barHeight: 18,
    maxWait: 10,
  },
  cheat: {
    size: 50,
    doubleTapTime: 0.4,
    coinAmount: 1000000,
  },
};

const CONFIG_HELP = {
  startCoins: 'Coins you start with. Applies on Restart.',
  'grid.cellSize': 'Size of one board tile, in pixels.',
  'grid.gap': 'Space between two tiles, in pixels.',
  'grid.cellRadius': 'Roundness of the tile corners, in pixels.',
  'grid.top': 'The start board is centered between this height (in pixels) and the tray. Applies on Restart.',
  'grid.framePadding': 'Thickness of the wooden frame around the board, in pixels.',
  'income.base': 'Coins per tick earned by generator 1 at level 1, on board 1.',
  'income.perGeneratorMult': 'Each generator earns this much more than the previous one. 3 = generator 2 earns 3×, generator 3 earns 9×.',
  'income.tickSeconds': 'Coins are paid every this many seconds.',
  'income.boosterMult': 'Income × this for each booster tile a generator\'s line goes through. 2 = ×2, two boosters = ×4.',
  'income.boardMult': 'Income × this per board of distance from the start board (next to it ×this, two away ×this², …).',
  gatePrices: 'Price to unlock the port of generator 1, 2, 3… on board 1 (tap the padlock or the pot). 0 = free, already open. Applies on Restart or to boards unlocked after the change.',
  gatePriceBoardMult: 'Gate prices × this per board of distance from the start board.',
  'tap.share': 'Tapping a gray block pays this many ticks of the income of the connected pots on that board. 0.2 = a fifth of a tick per tap.',
  'tap.base': 'Least coins a block tap pays (also with no pot connected), × income.boardMult per board of distance from the start.',
  'tap.comboWindow': 'Taps closer together than this many seconds build up the combo bonus.',
  'tap.comboStep': 'Bonus added per fast tap. 0.05 = +5% per tap.',
  'tap.comboMax': 'Highest combo bonus. 0.5 = taps pay up to +50%. 0 = no combo.',
  'tap.squash': 'Seconds the gray block squashes after a tap.',
  'tap.squashAmount': 'How much the gray block squashes on a tap. 0.08 = 8% smaller. 0 = no squash.',
  'upgrade.levelMult': 'Generator income × this for each level. Tap a connected generator to level it up.',
  'upgrade.costSeconds': 'Level-up price = this many ticks of the generator\'s current income.',
  'upgrade.costMultPerLevel': 'Level-up price also × this for each level the generator already has.',
  'bridge.startCount': 'Bridges you start with. Bridges work on any board. Applies on Restart.',
  'bridge.baseCost': 'Price of the first bridge on board 1.',
  'bridge.costMultPerBuy': 'Each bridge bought costs this much more than the previous one.',
  'bridge.costBoardMult': 'Bridge prices × this per board of distance of your farthest unlocked board.',
  'world.cols': 'Width of the world, in boards. Applies on Restart.',
  'world.rows': 'Height of the world, in boards. Applies on Restart.',
  'world.borderWidth': 'Thickness of the dark line between two boards, in pixels. 0 = none.',
  'world.unlockBase': 'Price of the 2nd board you unlock. Only boards next to one you own show the Unlock button.',
  'world.unlockMult': 'Each next board costs this much more than the previous one.',
  'world.lockedShade': 'Darkness of the gray over locked boards. 0 = not grayed, 1 = black.',
  'world.seed': 'Number the world is generated from. Change it to get different boards. Applies on Restart.',
  'world.pots': 'Pots on each board (1 to 6). Applies on Restart.',
  'world.frontierPots': 'Pots per board whose port faces the next board out, so they can only be connected after unlocking it. 0 = none. Applies on Restart.',
  'world.bridgePots': 'Extra pots per board that are walled in by the other pipes of the solution, so they can only be connected by jumping a line with a bridge. 0 = none. Applies on Restart.',
  'world.bridgeFromTier': 'Bridge pots appear from this many boards away from the start board. 0 = on the start board too. Applies on Restart.',
  'world.pipeMin': 'Shortest pipe of the hidden solution, in tiles. Higher = pots farther from their ports. Applies on Restart.',
  'world.pipeMax': 'Longest pipe of the hidden solution, in tiles. Applies on Restart.',
  'world.minPotDistance': 'A pot is at least this many tiles away from its port (straight distance). Applies on Restart.',
  'world.boostersPerBoard': '×2 booster tiles on each board. Applies on Restart.',
  'world.shapesByTier': 'Gray block shapes for the start board, the boards next to it, then farther out (the last line repeats). Names: square, bar3, bar4, L, T. Applies on Restart.',
  'port.radius': 'Size of the colored port dots on the main generator, × tile size.',
  'port.outline': 'Thickness of the dark edge around the port dots, in pixels.',
  'port.lockedOpacity': 'How visible a locked port dot is. 1 = solid.',
  'port.buyRadius': 'On the gray block, a tap buys a locked port only when this close to its dot, × tile size. Farther away it is a coin tap on the block.',
  'port.hitRadius': 'How close to a port dot a tap or drag start counts, × tile size.',
  'port.pulseTime': 'Seconds a frontier port pulses when you unlock the board it faces.',
  'pipe.width': 'Thickness of the lines, in pixels.',
  'pipe.outline': 'Thickness of the darker edge around the lines, in pixels.',
  'pipe.highlight': 'Strength of the light stripe on top of the pipes. 0 = flat.',
  'pipe.jumpScale': 'A line jumping over another (bridge) is drawn this much thicker, so it reads as passing above.',
  'pipe.jumpShadow': 'Darkness of the shadow a jump casts on the line below. 0 = no shadow.',
  colors: 'Color of generator 1, 2, 3… and its line, when it has no art.',
  'coinPopup.show': 'Show a "+N" above each generator when it pays.',
  'coinPopup.duration': 'Seconds a "+N" stays before it has fully faded.',
  'coinPopup.rise': 'How far a "+N" floats up, in pixels.',
  'coinPopup.fontSize': 'Text size of the "+N".',
  'coinPopup.color': 'Color of the "+N".',
  'ui.textColor': 'Color of all game text.',
  'ui.outlineColor': 'Color of the outline around all game text.',
  'ui.outlineWidth': 'Outline thickness compared to the text size.',
  'ui.coinFontSize': 'Text size of the coin counter.',
  'ui.coinIconSize': 'Size of the coin icon next to the counter.',
  'ui.boardFontSize': 'Text size of "Boards N/M" at the top right.',
  'ui.cellPriceFontSize': 'Text size of the prices under generators (gate price, level-up price).',
  'ui.trayHeight': 'Height of the bottom tray, in pixels.',
  'ui.trayBottom': 'Space under the bottom tray, in pixels (keeps it above the iPhone home bar).',
  'ui.uiStroke': 'Thickness of the dark edge around the tray, buttons and counters. 0 = none.',
  'ui.uiStrokeColor': 'Color of the dark edge around the tray, buttons and counters.',
  'ui.trayFontSize': 'Text size of the first line in the tray buttons.',
  'ui.traySmallFontSize': 'Text size of the second line in the tray buttons (price).',
  'ui.buttonColor': 'Color of the drawn bridge button (not used once you load button art in 🎨).',
  'ui.unlockColor': 'Color of the Unlock button on locked boards.',
  'ui.coreColor': 'Color of the main generator block (when it has no art).',
  'ui.coreDarkColor': 'Darker bottom edge of the main generator block.',
  'ui.coreRadius': 'Roundness of the main generator block corners, in pixels.',
  'ui.disabledOpacity': 'How visible a button is when you can\'t afford it.',
  'ui.pressScale': 'Button size for a moment after a tap. 1 = no bounce.',
  'ui.backgroundColor': 'Background color when there is no background art.',
  'ui.frameColor': 'Color of the wooden frame around the board.',
  'ui.frameDarkColor': 'Darker edge of the wooden frame.',
  'ui.cellColor': 'Color of an empty tile.',
  'ui.cellShadeColor': 'Color of the bottom edge of the tiles.',
  'ui.trayColor': 'Color of the bottom tray when it has no art.',
  maxPixelRatio: 'How sharp the game draws. 2 = sharp (recommended). Applies when the page is resized or reloaded.',
  textWeight: 'Thickness of all game text. 400 = regular, 700 = bold, up to 1000 with a variable font.',
};
for (const key of Object.keys(CONFIG.artScale)) {
  CONFIG_HELP[`artScale.${key}`] = `Drawing size of the ${key} image, × its normal size. 1 = unchanged. Same as the Scale slider in 🎨.`;
}

// ---- World generator -------------------------------------------------------------
// Every board is 6×7. For each board (start board first, then outward): pick a block
// shape and spot, then for each pot grow its pipe from a free port tile and put the pot
// where the pipe ends. Pipes never overlap, so the hidden solution needs no bridge.
// A frontier pot's port faces the next board out: its pipe starts on that board's edge
// tiles (reserved, so that board leaves them free) and comes back to this board.

const SHAPES = {
  square: [[0, 0], [1, 0], [0, 1], [1, 1]],
  bar3: [[0, 0], [1, 0], [2, 0]],
  bar4: [[0, 0], [1, 0], [2, 0], [3, 0]],
  L: [[0, 0], [0, 1], [0, 2], [1, 2]],
  T: [[0, 0], [1, 0], [2, 0], [1, 1]],
};

function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
function shuffle(rnd, list) {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
// All rotations and mirrors of a shape, each normalized to start at (0, 0).
function variants(cells) {
  const out = new Map();
  let cur = cells;
  for (let m = 0; m < 2; m++) {
    for (let r = 0; r < 4; r++) {
      cur = cur.map(([x, y]) => [y, -x]);
      const mx = Math.min(...cur.map((p) => p[0])), my = Math.min(...cur.map((p) => p[1]));
      const norm = cur.map(([x, y]) => [x - mx, y - my]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      out.set(JSON.stringify(norm), norm);
    }
    cur = cur.map(([x, y]) => [-x, y]);
  }
  return [...out.values()];
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Random self-avoiding path from start, length in [minLen, maxLen] tiles (start included),
// staying on tiles where ok(c, r) is true, ending where endOk(c, r) is true.
// Tries a random target length first, then shorter ones if the board is too crowded.
function growPath(rnd, start, minLen, maxLen, ok, endOk) {
  const first = minLen + Math.floor(rnd() * (maxLen - minLen + 1));
  for (let target = first; target >= minLen; target--) {
    const p = growPathOf(rnd, start, target, maxLen, ok, endOk);
    if (p) return p;
  }
  return null;
}
function growPathOf(rnd, start, target, maxLen, ok, endOk) {
  const path = [start], seen = new Set([key(start.c, start.r)]);
  let budget = 1500;
  function dfs() {
    if (--budget < 0) return false;
    const last = path[path.length - 1];
    if (path.length >= target && endOk(last.c, last.r)) return true;
    if (path.length >= maxLen) return false;
    for (const [dc, dr] of shuffle(rnd, DIRS.slice())) {
      const c = last.c + dc, r = last.r + dr, k = key(c, r);
      if (seen.has(k) || !ok(c, r)) continue;
      seen.add(k); path.push({ c, r });
      if (dfs()) return true;
      path.pop(); seen.delete(k);
    }
    return false;
  }
  return dfs() ? path : null;
}

// Build every board. reserved: tiles already used by blocks, pots or solution pipes.
function generateWorld() {
  const Wd = CONFIG.world, rnd = makeRng(Wd.seed);
  const sc = Math.floor(Wd.cols / 2), sr = Math.floor(Wd.rows / 2);
  const reserved = new Set();
  const boards = [];
  for (let r = 0; r < Wd.rows; r++) for (let c = 0; c < Wd.cols; c++) {
    boards.push({ mc: c, mr: r, tier: Math.abs(c - sc) + Math.abs(r - sr), owned: false, cells: [], blockSet: new Set(), shape: 'square', generators: [] });
  }
  const at = (c, r) => boards[r * Wd.cols + c];
  const tileBoard = (c, r) => (c >= 0 && r >= 0 && c < Wd.cols * BW && r < Wd.rows * BH ? at(Math.floor(c / BW), Math.floor(r / BH)) : null);
  const order = boards.slice().sort((a, b) => a.tier - b.tier);
  const potCount = Math.max(1, Math.min(6, Math.round(Wd.pots)));
  for (const b of order) {
    const ox = b.mc * BW, oy = b.mr * BH;
    const inB = (c, r) => c >= ox && c < ox + BW && r >= oy && r < oy + BH;
    // Neighbors farther from the start can hold a frontier port.
    const outward = DIRS.filter(([dc, dr]) => { const n = boards.find((o) => o.mc === b.mc + dc && o.mr === b.mr + dr); return n && n.tier > b.tier; });
    const tierShapes = Wd.shapesByTier[Math.min(b.tier, Wd.shapesByTier.length - 1)] || ['square'];
    let done = false;
    for (let attempt = 0; attempt < 720 && !done; attempt++) {
      // If the board is too crowded, relax step by step: shorter pipes and closer pots, then no frontier pot.
      // The first 240 tries also place bridge pots; then the board is retried without them.
      const bridgePhase = attempt < 240;
      const relax = Math.floor((bridgePhase ? attempt : attempt - 240) / 80);
      const wantFrontier = Math.min(Math.max(0, Math.round(Wd.frontierPots)), outward.length, relax < 4 ? 9 : 0);
      const fronts = shuffle(rnd, outward.slice()).slice(0, wantFrontier);
      let name = pick(rnd, tierShapes); if (!SHAPES[name]) name = 'square';
      const shape = pick(rnd, variants(SHAPES[name]));
      const sw = Math.max(...shape.map((p) => p[0])) + 1, sh = Math.max(...shape.map((p) => p[1])) + 1;
      // Keep one free tile around the block, except on a frontier side where it touches the edge.
      const fx = fronts.find(([dc]) => dc), fy = fronts.find(([, dr]) => dr);
      let bx, by;
      if (fx) bx = fx[0] > 0 ? BW - sw : 0; else { if (sw > BW - 2) continue; bx = 1 + Math.floor(rnd() * (BW - 1 - sw)); }
      if (fy) by = fy[1] > 0 ? BH - sh : 0; else { if (sh > BH - 2) continue; by = 1 + Math.floor(rnd() * (BH - 1 - sh)); }
      if (bx < 0 || by < 0 || bx + sw > BW || by + sh > BH) continue;
      const cells = shape.map(([x, y]) => ({ c: ox + bx + x, r: oy + by + y }));
      if (cells.some((p) => reserved.has(key(p.c, p.r)))) continue;
      const blockSet = new Set(cells.map((p) => key(p.c, p.r)));
      const used = new Set(blockSet);
      const free = (c, r) => !used.has(key(c, r)) && !reserved.has(key(c, r));
      // Port tiles: next to the block, free.
      const portTiles = [];
      for (const p of cells) for (const [dc, dr] of DIRS) {
        const c = p.c + dc, r = p.r + dr;
        if (!blockSet.has(key(c, r)) && tileBoard(c, r) && free(c, r) && !portTiles.some((q) => q.c === c && q.r === r)) portTiles.push({ c, r, main: p });
      }
      const gens = [];
      let failed = false;
      const wanted = [...fronts.map((d) => ({ front: d })), ...Array.from({ length: potCount - fronts.length }, () => ({ front: null }))];
      // Pick every port tile first, so one pot's pipe never covers another pot's port.
      const chosen = new Set();
      for (const want of wanted) {
        const nb = want.front ? at(b.mc + want.front[0], b.mr + want.front[1]) : null;
        const cands = shuffle(rnd, portTiles.filter((q) => !chosen.has(q) && (nb ? tileBoard(q.c, q.r) === nb : inB(q.c, q.r))));
        if (!cands.length) { failed = true; break; }
        want.port = cands[0]; want.nb = nb; chosen.add(cands[0]);
      }
      const portKeys = new Set([...chosen].map((q) => key(q.c, q.r)));
      for (const want of failed ? [] : wanted) {
        const q = want.port, nb = want.nb;
        // Frontier pipes may use the 2 tile rows/columns of the next board along the shared edge.
        const okTile = (c, r) => {
          if (!free(c, r) || portKeys.has(key(c, r))) return false;
          if (inB(c, r)) return true;
          if (!nb || tileBoard(c, r) !== nb) return false;
          const depth = want.front[0] ? Math.abs(c - (want.front[0] > 0 ? ox + BW : ox - 1)) : Math.abs(r - (want.front[1] > 0 ? oy + BH : oy - 1));
          return depth <= 1;
        };
        const endOk = (c, r) => inB(c, r) && Math.abs(c - q.c) + Math.abs(r - q.r) >= Math.max(2, Wd.minPotDistance - relax);
        let path = null;
        for (let tries = 0; tries < 4 && !path; tries++) {
          path = growPath(rnd, { c: q.c, r: q.r }, Math.max(3, Wd.pipeMin - relax), Math.max(Wd.pipeMin, Wd.pipeMax), okTile, endOk);
        }
        if (!path) { failed = true; break; }
        for (const t of path) used.add(key(t.c, t.r));
        gens.push({ port: q, path, front: !!want.front });
      }
      // Bridge pots: their pipe jumps straight over another pipe, and without jumping
      // there is no way from the pot to its port (other pipes, blocks and pots wall it in).
      const wantBridge = b.tier >= Wd.bridgeFromTier && bridgePhase ? Math.max(0, Math.round(Wd.bridgePots)) : 0;
      for (let n = 0; n < wantBridge && !failed; n++) {
        const pipeAt = new Map();
        for (const g of gens) g.path.forEach((t, i) => { if (inB(t.c, t.r)) pipeAt.set(key(t.c, t.r), { path: g.path, i }); });
        const crossed = new Set(gens.flatMap((g) => g.path.filter((t) => t.jump).map((t) => key(t.c, t.r))));
        const freeT = (c, r) => inB(c, r) && free(c, r);
        const ports = shuffle(rnd, portTiles.filter((q) => inB(q.c, q.r) && freeT(q.c, q.r)));
        let made = null;
        for (const q of ports) {
          // Can a line get from the pot to q without jumping? Walls: blocks, pipes, pots.
          const reachable = (pc, pr, own) => {
            const seen = new Set([key(pc, pr)]), todo = [[pc, pr]];
            while (todo.length) {
              const [c, r] = todo.pop();
              if (c === q.c && r === q.r) return true;
              for (const [dc, dr] of DIRS) {
                const nc = c + dc, nr = r + dr, k = key(nc, nr);
                if (seen.has(k) || !tileBoard(nc, nr)) continue;
                if ((used.has(k) || reserved.has(k)) && !own.has(k)) continue;
                seen.add(k); todo.push([nc, nr]);
              }
            }
            return false;
          };
          const path = [{ c: q.c, r: q.r }], seen = new Set([key(q.c, q.r)]);
          let budget = 3000;
          const maxLen = Math.max(Wd.pipeMin, Wd.pipeMax) + 2;
          const dfs = () => {
            if (--budget < 0) return false;
            const last = path[path.length - 1];
            if (path.some((t) => t.jump) && path.length >= 4 && !last.jump
              && Math.abs(last.c - q.c) + Math.abs(last.r - q.r) >= 2) {
              // The pipe's own tiles (except the jumped ones) are open ground for this check.
              const own = new Set(path.filter((t) => !t.jump).map((t) => key(t.c, t.r)));
              if (!reachable(last.c, last.r, own)) return true;
            }
            if (path.length >= maxLen) return false;
            for (const [dc, dr] of shuffle(rnd, DIRS.slice())) {
              const c = last.c + dc, r = last.r + dr, k = key(c, r);
              if (seen.has(k)) continue;
              if (freeT(c, r) && !last.jump) {
                seen.add(k); path.push({ c, r });
                if (dfs()) return true;
                path.pop(); seen.delete(k);
                continue;
              }
              // Jump: the other pipe goes straight through (c, r) across our direction, and we land on a free tile.
              const o = pipeAt.get(k);
              if (!o || crossed.has(k) || last.jump) continue;
              const before = o.path[o.i - 1], after = o.path[o.i + 1];
              if (!before || !after) continue;
              const across = (before.c === after.c && dc !== 0) || (before.r === after.r && dr !== 0);
              const c2 = c + dc, r2 = r + dr, k2 = key(c2, r2);
              if (!across || seen.has(k2) || !freeT(c2, r2)) continue;
              seen.add(k); seen.add(k2); path.push({ c, r, jump: true }, { c: c2, r: r2 });
              if (dfs()) return true;
              path.pop(); path.pop(); seen.delete(k); seen.delete(k2);
            }
            return false;
          };
          if (dfs()) { made = { port: q, path: path.slice(), front: false, bridge: true }; break; }
        }
        if (!made) { failed = true; break; }
        for (const t of made.path) if (!t.jump) used.add(key(t.c, t.r));
        gens.push(made);
      }
      if (failed) continue;
      // Commit the board.
      b.cells = cells; b.blockSet = blockSet; b.shape = name;
      for (const k of used) reserved.add(k);
      // Cheapest pots first: shortest pipes get the low numbers, frontier pots the highest (most valuable).
      const rank = (g) => (g.bridge ? 2 : g.front ? 1 : 0);
      gens.sort((p, q) => (rank(p) - rank(q)) || (p.path.length - q.path.length));
      b.generators = gens.map((g, id) => {
        const pot = g.path[g.path.length - 1];
        return { id, b, bi: b.tier, c: pot.c, r: pot.r, level: 1, line: [{ c: pot.c, r: pot.r }], from: 'pot',
          connected: false, tickT: 0, open: false, frontier: g.front, bridge: !!g.bridge,
          port: { c: g.port.c, r: g.port.r }, portMain: { c: g.port.main.c, r: g.port.main.r }, solution: g.path };
      });
      // Boosters on free tiles of this board.
      const spots = [];
      for (let r = oy; r < oy + BH; r++) for (let c = ox; c < ox + BW; c++) if (!blockSet.has(key(c, r)) && !b.generators.some((g) => g.c === c && g.r === r)) spots.push({ c, r });
      for (const p of shuffle(rnd, spots).slice(0, Math.max(0, Wd.boostersPerBoard))) state.boosters.add(key(p.c, p.r));
      done = true;
    }
    if (!done) console.warn('board could not be generated', b.mc, b.mr);
  }
  return boards;
}

// ---- Setup -----------------------------------------------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// The game is 360 wide; its height follows the phone screen so the world fills it.
const W = 360;
let H = 560;

let renderScale = 1;
function fitCanvas() {
  const rect = canvas.getBoundingClientRect();
  const cssW = rect.width || W, cssH = rect.height || H;
  H = Math.max(480, Math.round((W * cssH) / cssW));
  const ratio = Math.min(window.devicePixelRatio || 1, Math.max(1, CONFIG.maxPixelRatio));
  renderScale = (cssW * ratio) / W;
  const pw = Math.round(W * renderScale), ph = Math.round(H * renderScale);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
}
fitCanvas();
window.addEventListener('resize', () => { fitCanvas(); if (state.boards.length) clampCam(); });

const state = {
  coins: 0,
  boards: [],               // every board in the world: { mc, mr, tier, owned, cells (gray block tiles), blockSet, shape, generators }
  generators: [],           // every generator in the world (world tile coordinates):
                            // { id, b, bi, c, r, port, portMain, frontier, open, level, line: [{c, r}], from, connected, tickT }
  boosters: new Set(),      // booster tiles, 'c,r'
  cam: { x: 0, y: 0 },      // world scroll, in pixels
  pan: null,                // { x, y, cx, cy } while dragging the world
  bridgesBought: 0,
  bridgesOwned: 0,
  drag: null,               // { gen, moved } while drawing a line
  tapping: null,            // { b, cell, x, y } while a finger is down on a gray block
  tapCombo: 0,
  lastTapT: -9,
  popups: [],
  press: null,
  paused: false,
  flash: '',
  flashT: 0,
};

// ---- World geometry (one big grid of tiles) ------------------------------------------

const BW = 6, BH = 7;        // board size, in tiles
const cols = () => CONFIG.world.cols * BW;
const rows = () => CONFIG.world.rows * BH;
const step = () => CONFIG.grid.cellSize + CONFIG.grid.gap;
const boardW = () => BW * step() - CONFIG.grid.gap;
const boardH = () => BH * step() - CONFIG.grid.gap;
const boardX = () => -state.cam.x;   // world origin on screen
const boardY = () => -state.cam.y;
const viewTop = () => CONFIG.grid.top;
const viewBottom = () => trayRect().y - 6;
const cellX = (c) => boardX() + c * step();
const cellY = (r) => boardY() + r * step();
const cellCX = (c) => cellX(c) + CONFIG.grid.cellSize / 2;
const cellCY = (r) => cellY(r) + CONFIG.grid.cellSize / 2;
const key = (c, r) => `${c},${r}`;
const inGrid = (c, r) => c >= 0 && r >= 0 && c < cols() && r < rows();

function cellAt(p) {
  const c = Math.floor((p.x - boardX() + CONFIG.grid.gap / 2) / step());
  const r = Math.floor((p.y - boardY() + CONFIG.grid.gap / 2) / step());
  return inGrid(c, r) ? { c, r } : null;
}

const boardOf = (c, r) => state.boards[Math.floor(r / BH) * CONFIG.world.cols + Math.floor(c / BW)];
const tileOpen = (c, r) => inGrid(c, r) && boardOf(c, r).owned;
const inMain = (b, c, r) => b.blockSet.has(key(c, r));
const isMain = (c, r) => inGrid(c, r) && inMain(boardOf(c, r), c, r);
// Port dot position: on the main generator's edge, facing the port tile.
function portPos(g) {
  const m = g.portMain;
  const k = 0.5 - CONFIG.grid.gap / 2 / step();
  return { x: cellCX(m.c) + (g.port.c - m.c) * step() * k, y: cellCY(m.r) + (g.port.r - m.r) * step() * k };
}
function portAt(p) {
  const R = CONFIG.grid.cellSize * CONFIG.port.hitRadius;
  let best = null, bd = R * R;
  for (const g of state.generators) {
    if (!g.b.owned) continue;
    const q = portPos(g), d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
    if (d <= bd) { bd = d; best = g; }
  }
  return best;
}
const genAt = (c, r) => state.generators.find((g) => g.c === c && g.r === r);
const isBooster = (c, r) => state.boosters.has(key(c, r));

// Which lines go through each tile: key → [{ gen, i }]
function occupancy(gens = state.generators) {
  const map = new Map();
  for (const g of gens) {
    g.line.forEach((cell, i) => {
      if (i === 0) return; // the generator's own tile
      const k = key(cell.c, cell.r);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push({ gen: g, i });
    });
  }
  return map;
}
const bridgesUsed = () => [...occupancy().values()].filter((list) => list.length > 1).length;
const bridgesFree = () => state.bridgesOwned - bridgesUsed();

// ---- Economy -------------------------------------------------------------------

const boardFactor = (mult, bi) => Math.pow(mult, bi);

function boostersOn(g) {
  return g.line.filter((cell, i) => i > 0 && isBooster(cell.c, cell.r)).length;
}
function income(g) {
  const I = CONFIG.income;
  return I.base
    * Math.pow(I.perGeneratorMult, g.id)
    * Math.pow(CONFIG.upgrade.levelMult, g.level - 1)
    * Math.pow(I.boosterMult, boostersOn(g))
    * boardFactor(I.boardMult, g.bi);
}
// Coins for one tap on board b's gray block (before the combo bonus).
const tapValue = (b) => Math.max(
  CONFIG.tap.base * boardFactor(CONFIG.income.boardMult, b.tier),
  CONFIG.tap.share * b.generators.filter((g) => g.connected).reduce((t, g) => t + income(g), 0));
function tapBlock(b, cell) {
  const T = CONFIG.tap, now = performance.now() / 1000;
  state.tapCombo = now - state.lastTapT <= T.comboWindow ? Math.min(Math.max(0, T.comboMax), state.tapCombo + T.comboStep) : 0;
  state.lastTapT = now;
  const n = tapValue(b) * (1 + state.tapCombo);
  state.coins += n;
  b.tapT = Math.max(0.01, T.squash);
  state.popups.push({ c: cell.c, r: cell.r, text: `+${fmt(Math.max(1, n))}`, t: 0 });
}
const gatePrice = (g) => {
  const list = CONFIG.gatePrices;
  const base = list.length ? list[Math.min(g.id, list.length - 1)] : 0;
  return Math.round(base * boardFactor(CONFIG.gatePriceBoardMult, g.bi));
};
const upgradeCost = (g) => {
  const base = CONFIG.income.base * Math.pow(CONFIG.income.perGeneratorMult, g.id)
    * Math.pow(CONFIG.upgrade.levelMult, g.level - 1) * boardFactor(CONFIG.income.boardMult, g.bi);
  return Math.ceil(base * CONFIG.upgrade.costSeconds * Math.pow(CONFIG.upgrade.costMultPerLevel, g.level - 1));
};
const bridgeCost = () => Math.ceil(CONFIG.bridge.baseCost
  * Math.pow(CONFIG.bridge.costMultPerBuy, state.bridgesBought)
  * boardFactor(CONFIG.bridge.costBoardMult, Math.max(0, ...state.boards.filter((b) => b.owned).map((b) => b.tier))));

function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return `${n}`;
  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let u = -1;
  while (n >= 1000 && u < units.length - 1) { n /= 1000; u++; }
  return `${n >= 100 ? Math.floor(n) : n.toFixed(1).replace(/\.0$/, '')}${units[u]}`;
}

function flash(text) { state.flash = text; state.flashT = 1.4; }

// ---- Board setup ---------------------------------------------------------------

function clampCam() {
  const m = 60;
  const worldW = cols() * step() - CONFIG.grid.gap, worldH = rows() * step() - CONFIG.grid.gap;
  const fit = (v, size, a, z) => {
    const lo = -a - m, hi = size - z + m;   // world edge may come m pixels inside the view [a, z]
    return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
  };
  state.cam.x = fit(state.cam.x, worldW, 0, W);
  state.cam.y = fit(state.cam.y, worldH, viewTop(), viewBottom());
}

function centerOn(b) {
  state.cam.x = b.mc * BW * step() - (W - boardW()) / 2;
  state.cam.y = b.mr * BH * step() - viewTop() - (viewBottom() - viewTop() - boardH()) / 2;
  clampCam();
}

function restart() {
  state.coins = CONFIG.startCoins;
  state.flashT = 0;
  state.drag = null;
  state.pan = null;
  state.popups = [];
  state.bridgesBought = 0;
  state.bridgesOwned = CONFIG.bridge.startCount;
  state.boosters = new Set();
  const Wd = CONFIG.world, sc = Math.floor(Wd.cols / 2), sr = Math.floor(Wd.rows / 2);
  state.boards = generateWorld();
  state.generators = state.boards.flatMap((b) => b.generators);
  for (const g of state.generators) g.open = gatePrice(g) <= 0;
  const start = boardOnMap(sc, sr);
  start.owned = true;
  centerOn(start);
}

// ---- World -----------------------------------------------------------------------

const boardOnMap = (c, r) => state.boards.find((b) => b.mc === c && b.mr === r);
const ownedCount = () => state.boards.filter((b) => b.owned).length;
const unlockPrice = () => Math.round(CONFIG.world.unlockBase * Math.pow(CONFIG.world.unlockMult, ownedCount() - 1));
// A locked board can be bought when it touches a board you own.
// A frontier pot's port tile is on another board: usable once that board is unlocked.
const portReady = (g) => boardOf(g.port.c, g.port.r).owned;
const canUnlock = (b) => !b.owned && state.boards.some((o) => o.owned && Math.abs(o.mc - b.mc) + Math.abs(o.mr - b.mr) === 1);

function tryUnlock(b) {
  if (!canUnlock(b)) return;
  const price = unlockPrice();
  if (state.coins < price) { flash(`Need ${fmt(price)}`); return; }
  state.coins -= price;
  b.owned = true;
  // Old boards' frontier ports facing this board are now usable: make them pulse.
  const woke = state.generators.filter((g) => g.frontier && g.b.owned && g.b !== b && boardOf(g.port.c, g.port.r) === b);
  for (const g of woke) g.pulseT = CONFIG.port.pulseTime;
  flash(woke.length ? 'New board! Old ports open too' : 'New board unlocked!');
}

// Screen rectangle of board b's tiles.
function boardRect(b) {
  return { x: cellX(b.mc * BW), y: cellY(b.mr * BH), w: boardW(), h: boardH() };
}
// Board under point p (screen), or null.
function boardAtPoint(p) {
  const c = Math.floor((p.x - boardX()) / step()), r = Math.floor((p.y - boardY()) / step());
  return inGrid(c, r) ? boardOf(c, r) : null;
}
// Unlock button in the middle of a locked board.
function unlockButtonRect(b) {
  const q = boardRect(b), w = 150, h = 56;
  return { x: q.x + (q.w - w) / 2, y: q.y + (q.h - h) / 2, w, h };
}

// ---- Line drawing --------------------------------------------------------------

// Can the line being drawn (g) step from its last tile into (c, r)?
// Returns 'move', 'back', 'connect', or null.
function stepInto(g, c, r) {
  const line = g.line;
  const last = line[line.length - 1];
  const dc = c - last.c, dr = r - last.r;
  if (Math.abs(dc) + Math.abs(dr) !== 1) return null;            // only one tile, no diagonals
  if (line.length > 1 && line[line.length - 2].c === c && line[line.length - 2].r === r) return 'back';
  if (!tileOpen(c, r)) return null;                                // locked boards are walls
  // After jumping over a line, keep going straight.
  if (last.jump) {
    const prev = line[line.length - 2];
    if (c - last.c !== last.c - prev.c || r - last.r !== last.r - prev.r) return null;
  }
  if (g.from === 'port' && line.length === 1) {               // leaving the port: only onto its own tile
    if (c !== g.port.c || r !== g.port.r) return null;
  }
  if (isMain(c, r)) {                                              // a pot's line plugs into its own port only
    const ok = g.from === 'pot' && !last.jump && c === g.portMain.c && r === g.portMain.r
      && last.c === g.port.c && last.r === g.port.r;
    return ok ? 'connect' : null;
  }
  const pot = genAt(c, r);
  if (pot) return g.from === 'port' && pot === g && !last.jump ? 'connect' : null;
  if (line.some((cell) => cell.c === c && cell.r === r)) return null;  // no loops
  const others = (occupancy().get(key(c, r)) || []).filter((o) => o.gen !== g);
  if (!others.length) return 'move';
  // Jump over another line: one line only, going straight across ours, and a free bridge.
  if (others.length > 1) return null;
  const { gen: o, i } = others[0];
  const before = o.line[i - 1], after = o.line[i + 1];
  if (!before || !after) return null;
  const straightAcross = (before.c === after.c && dc !== 0) || (before.r === after.r && dr !== 0);
  if (!straightAcross || bridgesFree() < 1) return null;
  return 'jump';
}

function dragTo(cell) {
  const d = state.drag;
  if (!d || !cell) return;
  const g = d.gen;
  if (d.fresh) {
    if (d.from === 'port' ? isMain(cell.c, cell.r) : (cell.c === g.c && cell.r === g.r)) return;
    d.fresh = false;
    d.moved = true;
    clearLine(g, d.from);
  }
  // Walk one tile at a time toward the finger, so fast swipes don't skip tiles.
  for (let guard = 0; guard < 20 && !g.connected; guard++) {
    const last = g.line[g.line.length - 1];
    if (last.c === cell.c && last.r === cell.r) return;
    const dc = Math.sign(cell.c - last.c), dr = Math.sign(cell.r - last.r);
    // Prefer the axis with the larger distance.
    const options = Math.abs(cell.c - last.c) >= Math.abs(cell.r - last.r)
      ? [[last.c + dc, last.r], [last.c, last.r + dr]]
      : [[last.c, last.r + dr], [last.c + dc, last.r]];
    let done = false;
    for (const [nc, nr] of options) {
      if ((nc === last.c && nr === last.r) || !inGrid(nc, nr)) continue;
      const res = stepInto(g, nc, nr);
      if (!res) continue;
      d.moved = true;
      if (res === 'back') g.line.pop();
      else if (res === 'connect') connect(g);
      else g.line.push({ c: nc, r: nr, jump: res === 'jump' });
      done = true;
      break;
    }
    if (!done) return;
  }
}

function endDrag() {
  const d = state.drag;
  if (!d) return;
  const g = d.gen;
  // A line can't stop on top of another one.
  while (!g.connected && g.line.length > 1 && g.line[g.line.length - 1].jump) g.line.pop();
  if (!d.moved && d.tapUpgrade) tryUpgrade(g);
  state.drag = null;
}

// from = 'pot' (line starts on the pot) or 'port' (starts in the main generator, at the port).
function clearLine(g, from = 'pot') {
  g.from = from;
  g.line = [from === 'port' ? { c: g.portMain.c, r: g.portMain.r } : { c: g.c, r: g.r }];
  g.connected = false;
  g.end = null;
}

// Connected lines are always stored pot first, ending on the port tile.
function connect(g) {
  if (g.from === 'port') {
    // The jump flag stays on the tile that was jumped over.
    g.line = [{ c: g.c, r: g.r }, ...g.line.slice(1).reverse()];
    g.from = 'pot';
  }
  g.connected = true;
  g.end = { c: g.portMain.c, r: g.portMain.r };
  flash('Connected!');
}

// ---- Actions -------------------------------------------------------------------

function tryOpenGate(g) {
  if (!portReady(g)) { flash('Unlock the next board first!'); return; }
  const price = gatePrice(g);
  if (state.coins < price) { flash(`Need ${fmt(price)}`); return; }
  state.coins -= price;
  g.open = true;
  flash('Gate open!');
}

function tryUpgrade(g) {
  const cost = upgradeCost(g);
  if (state.coins < cost) { flash(`Need ${fmt(cost)}`); return; }
  state.coins -= cost;
  g.level++;
}

function buyBridge() {
  const cost = bridgeCost();
  if (state.coins < cost) { flash(`Need ${fmt(cost)}`); return; }
  state.coins -= cost;
  state.bridgesBought++;
  state.bridgesOwned++;
}

// ---- Update --------------------------------------------------------------------

function update(dt) {
  if (state.flashT > 0) state.flashT -= dt;
  for (const g of state.generators) if (g.pulseT > 0) g.pulseT -= dt;
  for (const b of state.boards) if (b.tapT > 0) b.tapT -= dt;
  for (const p of state.popups) p.t += dt;
  state.popups = state.popups.filter((p) => p.t < CONFIG.coinPopup.duration);
  if (state.paused) return;
  const tick = Math.max(0.05, CONFIG.income.tickSeconds);
  for (const g of state.generators) {
    if (!g.connected) { g.tickT = 0; continue; }
    g.tickT += dt;
    while (g.tickT >= tick) {
      g.tickT -= tick;
      const n = income(g);
      state.coins += n;
      if (CONFIG.coinPopup.show) state.popups.push({ c: g.c, r: g.r, text: `+${fmt(n)}`, t: 0 });
    }
  }
}

// ---- Input ---------------------------------------------------------------------

function toCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(W, ((e.clientX - rect.left) * W) / rect.width)),
    y: Math.max(0, Math.min(H, ((e.clientY - rect.top) * H) / rect.height)),
  };
}

let lastCheatTap = 0;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const p = toCanvas(e);
  if (p.x < CONFIG.cheat.size && p.y < CONFIG.cheat.size) {
    const now = performance.now() / 1000;
    if (now - lastCheatTap < CONFIG.cheat.doubleTapTime) { lastCheatTap = 0; document.body.classList.toggle('tools-on'); }
    else lastCheatTap = now;
    return;
  }
  if (isLoading() || state.paused) return;
  const btn = buttonAt(p);
  if (btn) {
    state.press = { key: btn, t: 0.12 };
    if (btn === 'bridge') buyBridge();
    return;
  }
  if (p.y >= trayRect().y) return;
  const startPan = () => { state.pan = { x: p.x, y: p.y, cx: state.cam.x, cy: state.cam.y }; canvas.setPointerCapture(e.pointerId); };
  const b = boardAtPoint(p);
  if (!b) { startPan(); return; }
  if (!b.owned) {
    const u = unlockButtonRect(b);
    if (canUnlock(b) && p.x >= u.x && p.x <= u.x + u.w && p.y >= u.y && p.y <= u.y + u.h) {
      state.press = { key: b, t: 0.12 };
      tryUnlock(b);
    } else startPan();
    return;
  }
  // A port dot on the main generator: buy it when locked, else draw from it.
  let pg = portAt(p);
  if (pg && !pg.open) {
    const q = portPos(pg), cellP = cellAt(p);
    const onDot = Math.hypot(q.x - p.x, q.y - p.y) <= CONFIG.grid.cellSize * CONFIG.port.buyRadius;
    if (onDot || !cellP || !isMain(cellP.c, cellP.r)) { tryOpenGate(pg); return; }
    pg = null; // on the block, away from the dot: a coin tap
  }
  if (pg) {
    state.drag = { gen: pg, from: 'port', moved: false, fresh: true, tapUpgrade: false };
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  const cell = cellAt(p);
  if (!cell) { startPan(); return; }
  // The gray block: a tap pays coins (paid on release, so dragging it still moves the world).
  if (isMain(cell.c, cell.r)) { state.tapping = { b, cell, x: p.x, y: p.y }; startPan(); return; }
  const g = genAt(cell.c, cell.r);
  if (g) {
    if (!g.open) { tryOpenGate(g); return; }  // its port is locked: tapping the pot buys it too
    // Tap a connected generator = level up. Drag from any open generator = redraw its line
    // (the old line is only cleared once the finger leaves the generator's tile).
    state.drag = { gen: g, from: 'pot', moved: false, fresh: true, tapUpgrade: g.connected };
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  // Continue an unfinished line from its end.
  const owner = state.generators.find((o) => o.b.owned && o.open && !o.connected && o.line.length > 1
    && o.line[o.line.length - 1].c === cell.c && o.line[o.line.length - 1].r === cell.r);
  if (owner) { state.drag = { gen: owner, from: owner.from, moved: true }; canvas.setPointerCapture(e.pointerId); return; }
  startPan(); // empty tile: drag the world
});

canvas.addEventListener('pointermove', (e) => {
  if (state.pan) {
    const p = toCanvas(e);
    if (state.tapping && Math.hypot(p.x - state.tapping.x, p.y - state.tapping.y) > 8) state.tapping = null;
    state.cam.x = state.pan.cx - (p.x - state.pan.x);
    state.cam.y = state.pan.cy - (p.y - state.pan.y);
    clampCam();
    return;
  }
  if (!state.drag) return;
  e.preventDefault();
  dragTo(cellAt(toCanvas(e)));
});
const endPointer = (e) => {
  if (state.tapping && e.type === 'pointerup') tapBlock(state.tapping.b, state.tapping.cell);
  // A tap on an open port that didn't start a line is a tap on the block too.
  const d = state.drag;
  if (d && d.from === 'port' && !d.moved && e.type === 'pointerup') tapBlock(d.gen.b, d.gen.portMain);
  state.tapping = null; state.pan = null; endDrag();
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

// ---- Assets --------------------------------------------------------------------

const ASSETS = [
  { key: 'background', label: 'Background', size: '720×1120 (fills the play area)',
    draw: (c, w, h) => { c.fillStyle = CONFIG.ui.backgroundColor; c.fillRect(0, 0, w, h); } },
  { key: 'board_frame', label: 'Board frame', size: '~700×800, stretched around the board (transparent middle optional)',
    draw: (c, w, h) => drawFrameShape(c, 2, 2, w - 4, h - 4) },
  { key: 'cell', label: 'Empty tile', size: '104×104',
    draw: (c, w, h) => drawCellShape(c, 0, 0, w, h) },
  { key: 'cell_booster', label: 'Booster tile (×2)', size: '104×104',
    draw: (c, w, h) => { drawCellShape(c, 0, 0, w, h); drawBoosterShape(c, w / 2, h / 2, w); } },
  { key: 'main_generator', label: 'Main generator (2×2 square block only; other shapes are drawn)', size: '224×224, transparent',
    draw: (c, w, h) => drawMainShape(c, w / 2, h / 2, w * 0.48) },
  ...CONFIG.colors.map((col, i) => ({
    key: `generator_${i + 1}`, label: `Generator ${i + 1}`, size: '104×104, transparent (drawn awake; the game greys it when locked)',
    draw: (c, w, h) => drawGeneratorShape(c, w / 2, h / 2, w * 0.4, CONFIG.colors[i], 'awake'),
  })),
  { key: 'icon_coin', label: 'Coin icon', size: '64×64, transparent',
    draw: (c, w, h) => drawCoinShape(c, w / 2, h / 2, w * 0.42) },
  { key: 'icon_lock', label: 'Lock icon (locked gate)', size: '64×64, transparent',
    draw: (c, w, h) => drawLockShape(c, w / 2, h / 2, w * 0.8) },
  { key: 'icon_bridge', label: 'Bridge icon (tray)', size: '96×96, transparent',
    draw: (c, w, h) => drawBridgeIconShape(c, w / 2, h / 2, w * 0.8) },
  { key: 'tray', label: 'Bottom tray', size: '720×184 (stretched)',
    draw: (c, w, h) => drawTrayShape(c, 0, 0, w, h) },
  { key: 'button_bridge', label: 'Bridge button', size: '~340×140 (stretched; text drawn on top)',
    draw: (c, w, h) => drawButtonShape(c, 2, h * 0.2, w - 4, h * 0.6, CONFIG.ui.buttonColor) },
  { key: 'button_unlock', label: 'Unlock button (locked boards)', size: '~300×112 (stretched; text drawn on top)',
    draw: (c, w, h) => drawButtonShape(c, 2, h * 0.15, w - 4, h * 0.7, CONFIG.ui.unlockColor) },
];

const art = (k) => (window.AssetPanel ? AssetPanel.image(k) : null);
const artScale = (k) => (k in CONFIG.artScale ? Math.max(0, CONFIG.artScale[k]) : 1);
const gameFont = () => (window.AssetPanel ? AssetPanel.fontStack : 'system-ui, sans-serif');

// Draw image k centered at (x, y) in a box of size s, else run the shape fallback.
function drawArt(k, x, y, s, fallback) {
  const img = art(k);
  const sc = artScale(k);
  if (img) { const d = s * sc; ctx.drawImage(img, x - d / 2, y - d / 2, d, d); }
  else { ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y); fallback(); ctx.restore(); }
}

// ---- Shapes (fallback art) -----------------------------------------------------

function roundRectPath(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function shade(hex, amt) {
  const n = parseInt(hex.replace('#', ''), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function drawFrameShape(c, x, y, w, h) {
  const u = CONFIG.ui;
  c.fillStyle = u.frameDarkColor; roundRectPath(c, x, y + 4, w, h, 18); c.fill();
  c.fillStyle = u.frameColor; roundRectPath(c, x, y, w, h, 18); c.fill();
  c.fillStyle = shade(u.frameColor, 0.25); roundRectPath(c, x + 4, y + 3, w - 8, 6, 3); c.fill();
}

function drawCellShape(c, x, y, w, h) {
  const r = CONFIG.grid.cellRadius * (w / CONFIG.grid.cellSize);
  c.fillStyle = CONFIG.ui.cellShadeColor; roundRectPath(c, x, y + h * 0.06, w, h * 0.94, r); c.fill();
  c.fillStyle = CONFIG.ui.cellColor; roundRectPath(c, x, y, w, h * 0.94, r); c.fill();
}

function drawStar(c, x, y, R, r, n = 5) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const rad = i % 2 ? r : R;
    c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  c.closePath();
}

function drawBoosterShape(c, x, y, s) {
  c.fillStyle = 'rgba(255,207,63,0.35)';
  drawStar(c, x, y, s * 0.42, s * 0.2); c.fill();
  c.font = `${CONFIG.textWeight} ${Math.round(s * 0.3)}px ${gameFont()}`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = s * 0.07; c.strokeStyle = '#c98a1b'; c.lineJoin = 'round';
  c.strokeText('×2', x, y + 1); c.fillStyle = '#fff6d6'; c.fillText('×2', x, y + 1);
}

function drawFace(c, x, y, r, mood) {
  c.strokeStyle = '#5a3a1e'; c.fillStyle = '#5a3a1e'; c.lineCap = 'round'; c.lineWidth = Math.max(1.5, r * 0.1);
  const ex = r * 0.35, ey = y - r * 0.05;
  if (mood === 'awake') {
    c.beginPath(); c.arc(x - ex, ey, r * 0.09, 0, Math.PI * 2); c.arc(x + ex, ey, r * 0.09, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x, y + r * 0.15, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  } else {
    c.beginPath();
    c.moveTo(x - ex - r * 0.12, ey); c.lineTo(x - ex + r * 0.12, ey);
    c.moveTo(x + ex - r * 0.12, ey); c.lineTo(x + ex + r * 0.12, ey);
    c.moveTo(x - r * 0.1, y + r * 0.28); c.lineTo(x + r * 0.1, y + r * 0.28);
    c.stroke();
  }
  c.fillStyle = 'rgba(255,120,120,0.45)';
  c.beginPath(); c.ellipse(x - r * 0.55, y + r * 0.15, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
  c.ellipse(x + r * 0.55, y + r * 0.15, r * 0.14, r * 0.09, 0, 0, Math.PI * 2); c.fill();
}

// Little jelly-pot generator with a face. mood: 'awake' or 'asleep'.
function drawGeneratorShape(c, x, y, r, color, mood) {
  c.fillStyle = 'rgba(0,0,0,0.12)';
  c.beginPath(); c.ellipse(x, y + r * 0.95, r * 0.8, r * 0.2, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = shade(color, -0.25); roundRectPath(c, x - r, y - r * 0.8 + 3, r * 2, r * 1.75, r * 0.55); c.fill();
  c.fillStyle = color; roundRectPath(c, x - r, y - r * 0.8, r * 2, r * 1.7, r * 0.55); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.45)'; roundRectPath(c, x - r * 0.7, y - r * 0.65, r * 0.6, r * 0.25, r * 0.12); c.fill();
  c.fillStyle = '#9aa3ad'; roundRectPath(c, x - r * 0.35, y - r * 1.05, r * 0.7, r * 0.3, r * 0.1); c.fill();
  drawFace(c, x, y + r * 0.05, r, mood);
}

// Gray block of board b, any shape: rounded tiles merged into one piece, with a thick dark base.
// A 2×2 square uses the main_generator art when there is some.
function drawBlock(b) {
  const cs = CONFIG.grid.cellSize, gap = CONFIG.grid.gap, u = CONFIG.ui;
  if (b.shape === 'square' && art('main_generator')) {
    const c0 = Math.min(...b.cells.map((p) => p.c)), r0 = Math.min(...b.cells.map((p) => p.r));
    const mx = cellX(c0) + cs + gap / 2, my = cellY(r0) + cs + gap / 2;
    drawArt('main_generator', mx, my, cs * 2 + gap, () => {});
    return;
  }
  const rad = u.coreRadius, d = cs * 0.12;
  const layer = (dy, color, shrink) => {
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineJoin = 'round'; ctx.lineWidth = rad * 2;
    for (const p of b.cells) {
      const right = b.blockSet.has(key(p.c + 1, p.r)), down = b.blockSet.has(key(p.c, p.r + 1));
      const x = cellX(p.c) + rad, y = cellY(p.r) + rad + dy;
      const w = cs - rad * 2 + (right ? gap + rad * 2 : 0), h = cs - rad * 2 - shrink + (down ? gap + rad * 2 : 0);
      ctx.beginPath(); ctx.rect(x, y, Math.max(0.1, w), Math.max(0.1, h)); ctx.fill(); ctx.stroke();
    }
  };
  layer(4, 'rgba(0,0,0,0.18)', 0);
  layer(d, u.coreDarkColor, d);
  layer(0, u.coreColor, d);
  // light strip along the top edges
  ctx.fillStyle = shade(u.coreColor, 0.25);
  for (const p of b.cells) if (!b.blockSet.has(key(p.c, p.r - 1))) {
    roundRectPath(ctx, cellX(p.c) + cs * 0.12, cellY(p.r) + cs * 0.07, cs * 0.76 + (b.blockSet.has(key(p.c + 1, p.r)) ? gap : 0), cs * 0.1, cs * 0.05); ctx.fill();
  }
}

// Main generator: a big thick gray block. r = half its width.
function drawMainShape(c, x, y, r) {
  const u = CONFIG.ui, d = r * 0.12, rad = u.coreRadius * (r / CONFIG.grid.cellSize);
  c.fillStyle = 'rgba(0,0,0,0.18)'; roundRectPath(c, x - r + 2, y - r + d + 4, r * 2, r * 2 - d, rad); c.fill();
  c.fillStyle = u.coreDarkColor; roundRectPath(c, x - r, y - r + d, r * 2, r * 2 - d, rad); c.fill();
  c.fillStyle = u.coreColor; roundRectPath(c, x - r, y - r, r * 2, r * 2 - d, rad); c.fill();
  c.fillStyle = shade(u.coreColor, 0.25); roundRectPath(c, x - r + r * 0.12, y - r + r * 0.08, r * 1.76, r * 0.12, r * 0.06); c.fill();
}

function drawCoinShape(c, x, y, r) {
  c.fillStyle = '#d99a14'; c.beginPath(); c.arc(x, y + r * 0.08, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffcf3f'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(x, y, r * 0.65, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e8a91a'; roundRectPath(c, x - r * 0.12, y - r * 0.4, r * 0.24, r * 0.8, r * 0.1); c.fill();
}

function drawLockShape(c, x, y, s) {
  c.strokeStyle = '#8a5a2b'; c.lineWidth = s * 0.1;
  c.beginPath(); c.arc(x, y - s * 0.05, s * 0.2, Math.PI, 0); c.stroke();
  c.fillStyle = '#c98a4b'; roundRectPath(c, x - s * 0.3, y - s * 0.05, s * 0.6, s * 0.42, s * 0.08); c.fill();
  c.fillStyle = '#6b4423'; c.beginPath(); c.arc(x, y + s * 0.13, s * 0.06, 0, Math.PI * 2); c.fill();
}

function drawBridgeIconShape(c, x, y, s) {
  const w = s * 0.12;
  // yellow pipe below, straight
  pipeStroke(c, [[x, y - s * 0.45], [x, y + s * 0.45]], '#ffcf3f', w);
  // blue pipe jumping over it
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, y + s * 0.06, s * 0.16, s * 0.06, 0, 0, Math.PI * 2); c.fill();
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  const path = () => { c.beginPath(); c.moveTo(x - s * 0.45, y); c.quadraticCurveTo(x, y - s * 0.4, x + s * 0.45, y); };
  path(); c.strokeStyle = shade('#4aa8ff', -0.3); c.lineWidth = w * 1.3 + 4; c.stroke();
  path(); c.strokeStyle = '#4aa8ff'; c.lineWidth = w * 1.3; c.stroke();
  c.restore();
}

function drawTrayShape(c, x, y, w, h) {
  c.fillStyle = shade(CONFIG.ui.trayColor, -0.25); roundRectPath(c, x, y + 4, w, h - 4, 18); c.fill();
  c.fillStyle = CONFIG.ui.trayColor; roundRectPath(c, x, y, w, h - 6, 18); c.fill();
  if (CONFIG.ui.uiStroke > 0) {
    roundRectPath(c, x, y, w, h, 18); c.strokeStyle = CONFIG.ui.uiStrokeColor; c.lineWidth = CONFIG.ui.uiStroke; c.stroke();
  }
}

function drawButtonShape(c, x, y, w, h, color) {
  c.fillStyle = shade(color, -0.3); roundRectPath(c, x, y + 4, w, h, h * 0.35); c.fill();
  c.fillStyle = color; roundRectPath(c, x, y, w, h, h * 0.35); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.3)'; roundRectPath(c, x + 6, y + 4, w - 12, h * 0.22, h * 0.1); c.fill();
  if (CONFIG.ui.uiStroke > 0) {
    roundRectPath(c, x, y, w, h + 4, h * 0.35); c.strokeStyle = CONFIG.ui.uiStrokeColor; c.lineWidth = CONFIG.ui.uiStroke; c.stroke();
  }
}

// Rounded pipe along a polyline: dark edge, color, light stripe.
function pipeStroke(c, pts, color, width) {
  const P = CONFIG.pipe;
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  const path = () => { c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); };
  path(); c.strokeStyle = shade(color, -0.3); c.lineWidth = width + P.outline * 2; c.stroke();
  path(); c.strokeStyle = color; c.lineWidth = width; c.stroke();
  if (P.highlight > 0) {
    c.translate(0, -width * 0.18);
    path(); c.strokeStyle = `rgba(255,255,255,${P.highlight})`; c.lineWidth = width * 0.28; c.stroke();
  }
  c.restore();
}

// ---- Render --------------------------------------------------------------------

const genColor = (g) => CONFIG.colors[g.id % CONFIG.colors.length];

// Polyline of a generator's line, in pixels.
function linePoints(g) {
  const pts = g.line.map((cell) => [cellCX(cell.c), cellCY(cell.r)]);
  if (g.from === 'port') { const q = portPos(g); pts[0] = [q.x, q.y]; }
  if (g.connected && g.end) {
    const last = g.line[g.line.length - 1];
    pts.push([cellCX(last.c) + (g.end.c - last.c) * step() * 0.55, cellCY(last.r) + (g.end.r - last.r) * step() * 0.55]);
  }
  return pts;
}

function drawLines() {
  const w = CONFIG.pipe.width;
  for (const g of state.generators) if (g.line.length > 1) pipeStroke(ctx, linePoints(g), genColor(g), w);
  // Jumps on top: the jumping line is redrawn thicker across its tile, with a shadow below.
  const occ = occupancy();
  for (const g of state.generators) {
    g.line.forEach((cell, i) => {
      if (!cell.jump || i === 0 || (occ.get(key(cell.c, cell.r)) || []).length < 2) return;
      const pts = linePoints(g);
      const [px, py] = pts[i - 1], [cx, cy] = pts[i], [nx, ny] = pts[i + 1] || pts[i];
      const a = [(px + cx) / 2, (py + cy) / 2], b = [(cx + nx) / 2, (cy + ny) / 2];
      ctx.fillStyle = `rgba(0,0,0,${CONFIG.pipe.jumpShadow})`;
      ctx.beginPath(); ctx.ellipse(cx + 2, cy + 6, w * 0.9, w * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      // lift: pull the middle point up a little so it reads as a hump
      pipeStroke(ctx, [a, [cx, cy - w * 0.35], b], genColor(g), w * CONFIG.pipe.jumpScale);
    });
  }
}

function draw() {
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  const bg = art('background');
  if (bg) ctx.drawImage(bg, 0, 0, W, H);
  else { ctx.fillStyle = CONFIG.ui.backgroundColor; ctx.fillRect(0, 0, W, H); }

  drawWorld();
  // Coin popups
  for (const p of state.popups) {
    const k = p.t / CONFIG.coinPopup.duration;
    ctx.globalAlpha = Math.max(0, 1 - k * k);
    outlinedText(p.text, cellCX(p.c), cellY(p.r) + 4 - CONFIG.coinPopup.rise * k, { size: CONFIG.coinPopup.fontSize, color: CONFIG.coinPopup.color, align: 'center', width: 3 });
    ctx.globalAlpha = 1;
  }

  // UI on top of the world
  drawHud();
  drawTray();
  const hintY = 84;
  if (!state.generators.some((g) => g.connected) && !state.drag && state.flashT <= 0) {
    outlinedText('Connect each pot to its color on the gray block!', W / 2, hintY, { size: 13, align: 'center', width: 3.5 });
  }
  if (state.flashT > 0) {
    ctx.globalAlpha = Math.min(1, state.flashT * 2);
    outlinedText(state.flash, W / 2, hintY, { size: 18, align: 'center' });
    ctx.globalAlpha = 1;
  }
  if (document.body.classList.contains('tools-on')) outlinedText(`build ${BUILD}`, W / 2, 54, { size: 9, align: 'center', width: 2 });
}

function drawWorld() {
  const cs = CONFIG.grid.cellSize, gap = CONFIG.grid.gap, st = step(), fp = CONFIG.grid.framePadding;
  // One frame around the whole world
  const frame = art('board_frame');
  const fx = boardX() - fp, fy = boardY() - fp, fw = cols() * st - gap + fp * 2, fh = rows() * st - gap + fp * 2;
  if (frame) ctx.drawImage(frame, fx, fy, fw, fh); else drawFrameShape(ctx, fx, fy, fw, fh);

  // Visible tiles only
  const c0 = Math.max(0, Math.floor(-boardX() / st)), c1 = Math.min(cols() - 1, Math.floor((W - boardX()) / st));
  const r0 = Math.max(0, Math.floor(-boardY() / st)), r1 = Math.min(rows() - 1, Math.floor((H - boardY()) / st));
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (isMain(c, r)) continue;
      const k = isBooster(c, r) ? 'cell_booster' : 'cell';
      const img = art(k);
      if (img) ctx.drawImage(img, cellX(c), cellY(r), cs, cs);
      else {
        drawCellShape(ctx, cellX(c), cellY(r), cs, cs);
        if (k === 'cell_booster') drawBoosterShape(ctx, cellCX(c), cellCY(r), cs);
      }
    }
  }
  // Dark lines between boards
  const bw = CONFIG.world.borderWidth;
  if (bw > 0) {
    ctx.fillStyle = CONFIG.ui.frameDarkColor;
    for (let i = 1; i < CONFIG.world.cols; i++) ctx.fillRect(cellX(i * BW) - gap / 2 - bw / 2, boardY(), bw, rows() * st - gap);
    for (let i = 1; i < CONFIG.world.rows; i++) ctx.fillRect(boardX(), cellY(i * BH) - gap / 2 - bw / 2, cols() * st - gap, bw);
  }

  drawLines();

  const visible = (q) => q.x + q.w > -10 && q.x < W + 10 && q.y + q.h > -10 && q.y < H + 10;
  const shown = state.boards.filter((b) => visible(boardRect(b)));
  for (const b of shown) {
    // Main generator (gray block) and its ports
    if (b.tapT > 0 && b.cells.length) {
      // Squash after a tap, around the block's center.
      const k = 1 - CONFIG.tap.squashAmount * Math.sin(Math.PI * Math.min(1, b.tapT / Math.max(0.01, CONFIG.tap.squash)));
      const cx = b.cells.reduce((t, p) => t + cellCX(p.c), 0) / b.cells.length, cy = b.cells.reduce((t, p) => t + cellCY(p.r), 0) / b.cells.length;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
      drawBlock(b);
      ctx.restore();
    } else drawBlock(b);
    for (const g of b.generators) drawPort(g, b.owned);
    // Pots
    for (const g of b.generators) {
      const x = cellCX(g.c), y = cellCY(g.r);
      ctx.save();
      if (b.owned && !g.open) ctx.globalAlpha = 0.45;
      if (g.connected) { // soft glow
        ctx.fillStyle = 'rgba(255,240,160,0.55)';
        ctx.beginPath(); ctx.arc(x, y, cs * 0.5, 0, Math.PI * 2); ctx.fill();
      }
      drawArt(`generator_${(g.id % CONFIG.colors.length) + 1}`, x, y, cs,
        () => drawGeneratorShape(ctx, x, y, cs * 0.36, genColor(g), g.connected ? 'awake' : 'asleep'));
      ctx.restore();
      if (!b.owned) continue;
      const fs = CONFIG.ui.cellPriceFontSize;
      if (!g.open) {
        drawArt('icon_lock', x, y - 4, cs * 0.4, () => drawLockShape(ctx, x, y - 4, cs * 0.4));
      } else if (g.connected) {
        if (g.level > 1) outlinedText(`Lv${g.level}`, cellX(g.c) + 3, cellY(g.r) + 8, { size: fs, align: 'left', width: 2.5 });
        priceTag(x, cellY(g.r) + cs - fs * 0.5, upgradeCost(g), state.coins >= upgradeCost(g), '▲');
      } else if (!state.drag || state.drag.gen !== g) {
        if (g.line.length === 1) outlinedText('zZ', x + cs * 0.3, cellY(g.r) + 8, { size: fs, width: 2.5 });
      }
    }
  }
  // Locked boards: grayed out; boards next to yours get an Unlock button.
  for (const b of shown) {
    if (b.owned) continue;
    const q = boardRect(b);
    ctx.fillStyle = `rgba(70,70,70,${CONFIG.world.lockedShade})`;
    ctx.fillRect(q.x - gap / 2, q.y - gap / 2, q.w + gap, q.h + gap);
    if (canUnlock(b)) {
      const u = unlockButtonRect(b), price = unlockPrice(), ok = state.coins >= price;
      ctx.save();
      if (state.press && state.press.key === b) {
        const sc = CONFIG.ui.pressScale;
        ctx.translate(u.x + u.w / 2, u.y + u.h / 2); ctx.scale(sc, sc); ctx.translate(-(u.x + u.w / 2), -(u.y + u.h / 2));
      }
      if (!ok) ctx.globalAlpha = CONFIG.ui.disabledOpacity;
      const img = art('button_unlock');
      if (img) ctx.drawImage(img, u.x, u.y, u.w, u.h); else drawButtonShape(ctx, u.x, u.y, u.w, u.h - 4, CONFIG.ui.unlockColor);
      outlinedText('Unlock', u.x + u.w / 2, u.y + u.h * 0.34, { size: CONFIG.ui.trayFontSize, align: 'center' });
      ctx.restore();
      priceTag(u.x + u.w / 2, u.y + u.h * 0.68, price, ok);
    } else {
      const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
      drawArt('icon_lock', cx, cy, cs * 1.2, () => drawLockShape(ctx, cx, cy, cs * 1.2));
    }
  }
  // Frontier ports of owned boards: an arrow toward the board they need, or a pulse once it's unlocked.
  for (const g of state.generators) {
    if (!g.frontier || !g.b.owned) continue;
    const { x, y } = portPos(g), dx = g.port.c - g.portMain.c, dy = g.port.r - g.portMain.r;
    if (!portReady(g)) {
      const ax = x + dx * cs * 0.55, ay = y + dy * cs * 0.55, s = cs * 0.22;
      ctx.save();
      ctx.translate(ax, ay); ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.6, -s * 0.8); ctx.lineTo(-s * 0.6, s * 0.8); ctx.closePath();
      ctx.fillStyle = genColor(g); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = CONFIG.ui.uiStrokeColor; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
      drawArt('icon_lock', ax + dx * cs * 0.32, ay + dy * cs * 0.32, cs * 0.34, () => drawLockShape(ctx, ax + dx * cs * 0.32, ay + dy * cs * 0.32, cs * 0.34));
    } else if (g.pulseT > 0) {
      const k = (g.pulseT * 1.5) % 1;
      ctx.save();
      ctx.globalAlpha = Math.min(1, g.pulseT) * (1 - k);
      ctx.strokeStyle = genColor(g); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, cs * (0.25 + 0.5 * k), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
}

function drawPort(g, showLock = true) {
  const P = CONFIG.port, cs = CONFIG.grid.cellSize;
  const { x, y } = portPos(g);
  const r = cs * P.radius;
  ctx.save();
  if (showLock && !g.open) ctx.globalAlpha = P.lockedOpacity;
  ctx.fillStyle = CONFIG.ui.outlineColor; ctx.beginPath(); ctx.arc(x, y, r + P.outline, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = genColor(g); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.2, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (showLock && !g.open && portReady(g)) {
    drawArt('icon_lock', x, y, r * 1.7, () => drawLockShape(ctx, x, y, r * 1.7));
    // Price just outside the main generator, toward the port tile.
    const fs = CONFIG.ui.cellPriceFontSize;
    const dx = g.port.c - g.portMain.c, dy = g.port.r - g.portMain.r;
    priceTag(x + dx * cs * 0.5, y + dy * cs * 0.5 + (dy ? 0 : r + fs * 0.6), gatePrice(g), state.coins >= gatePrice(g));
  }
}

function priceTag(x, y, price, affordable, prefix = '') {
  ctx.save();
  if (!affordable) ctx.globalAlpha = 0.6;
  const fs = CONFIG.ui.cellPriceFontSize;
  const text = `${prefix}${fmt(price)}`;
  ctx.font = `${CONFIG.textWeight} ${fs}px ${gameFont()}`;
  const tw = ctx.measureText(text).width + fs * 1.5;
  const icon = fs * 1.1;
  outlinedText(text, x + icon / 2, y, { size: fs, align: 'center', width: 2.5 });
  drawArt('icon_coin', x - tw / 2 + icon * 0.2, y, icon, () => drawCoinShape(ctx, x - tw / 2 + icon * 0.2, y, icon * 0.42));
  ctx.restore();
}

function outlinedText(text, x, y, { size = 16, color = CONFIG.ui.textColor, align = 'left', baseline = 'middle', width } = {}) {
  ctx.font = `${CONFIG.textWeight} ${size}px ${gameFont()}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineJoin = 'round';
  ctx.lineWidth = width != null ? width : Math.max(2, size * CONFIG.ui.outlineWidth);
  ctx.strokeStyle = CONFIG.ui.outlineColor;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  const w = ctx.measureText(text).width;
  ctx.textBaseline = 'alphabetic';
  return w;
}

function fitSize(text, size, maxW) {
  ctx.font = `${CONFIG.textWeight} ${size}px ${gameFont()}`;
  const w = ctx.measureText(text).width + size * CONFIG.ui.outlineWidth;
  return w > maxW ? size * maxW / w : size;
}

// Rounded dark pill behind HUD text, with the dark UI edge.
function drawPill(x, y, w, h) {
  const u = CONFIG.ui;
  ctx.fillStyle = 'rgba(70,42,18,0.85)'; roundRectPath(ctx, x, y, w, h, h / 2); ctx.fill();
  if (u.uiStroke > 0) { ctx.strokeStyle = u.uiStrokeColor; ctx.lineWidth = u.uiStroke; ctx.stroke(); }
}

function drawHud() {
  const u = CONFIG.ui;
  const y = 30;
  const s = u.coinIconSize;
  const coins = fmt(state.coins);
  ctx.font = `${CONFIG.textWeight} ${u.coinFontSize}px ${gameFont()}`;
  const cw = Math.max(70, ctx.measureText(coins).width + 16);
  drawPill(14 + s / 2, y - 15, s / 2 + 6 + cw, 30);
  drawArt('icon_coin', 14 + s / 2, y, s, () => drawCoinShape(ctx, 14 + s / 2, y, s * 0.42));
  outlinedText(coins, 14 + s + 6, y, { size: u.coinFontSize });
  const perSec = state.generators.filter((g) => g.connected)
    .reduce((t, g) => t + income(g), 0) / Math.max(0.05, CONFIG.income.tickSeconds);
  outlinedText(`${fmt(perSec)}/s`, 14 + s + 6, y + 24, { size: 11, width: 3 });
  const bt = `Boards ${ownedCount()}/${state.boards.length}`;
  ctx.font = `${CONFIG.textWeight} ${u.boardFontSize}px ${gameFont()}`;
  const bwid = ctx.measureText(bt).width + 24;
  drawPill(W - 12 - bwid, y - 15, bwid, 30);
  outlinedText(bt, W - 24, y, { size: u.boardFontSize, align: 'right' });
}

// ---- Tray (bottom) ---------------------------------------------------------------

function trayRect() {
  const h = CONFIG.ui.trayHeight;
  return { x: 10, y: H - h - CONFIG.ui.trayBottom, w: W - 20, h };
}
function buttonRects() {
  const t = trayRect();
  const pad = 12, bh = t.h - pad * 2 - 6;
  const bw = (t.w - pad * 3) / 2;
  return {
    bridge: { x: t.x + pad, y: t.y + pad, w: bw, h: bh },
  };
}
function buttonAt(p) {
  const r = buttonRects();
  for (const k of Object.keys(r)) {
    const b = r[k];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return k;
  }
  return null;
}

function drawTray() {
  const u = CONFIG.ui;
  const t = trayRect();
  const tray = art('tray');
  if (tray) ctx.drawImage(tray, t.x, t.y, t.w, t.h); else drawTrayShape(ctx, t.x, t.y, t.w, t.h);
  const r = buttonRects();
  const drawBtn = (k, label, sub, enabled, color, icon) => {
    const b = r[k];
    ctx.save();
    if (state.press && state.press.key === k) {
      const s = u.pressScale;
      ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(s, s); ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    }
    if (!enabled) ctx.globalAlpha = u.disabledOpacity;
    const img = art(`button_${k}`);
    if (img) ctx.drawImage(img, b.x, b.y, b.w, b.h); else drawButtonShape(ctx, b.x, b.y, b.w, b.h - 4, color);
    let tx = b.x + b.w / 2;
    if (icon) {
      const is = b.h * 0.7;
      icon(b.x + 6 + is / 2, b.y + b.h / 2 - 2, is);
      tx = b.x + 6 + is + (b.w - 12 - is) / 2;
    }
    const maxW = b.w - (icon ? b.h * 0.7 + 18 : 16);
    outlinedText(label, tx, b.y + b.h * 0.36, { size: fitSize(label, u.trayFontSize, maxW), align: 'center' });
    if (sub) outlinedText(sub, tx, b.y + b.h * 0.7, { size: fitSize(sub, u.traySmallFontSize, maxW), align: 'center' });
    ctx.restore();
  };
  drawBtn('bridge', `Bridge ×${bridgesFree()}`, `Cost ${fmt(bridgeCost())}`, state.coins >= bridgeCost(), u.buttonColor,
    (x, y, s) => drawArt('icon_bridge', x, y, s, () => drawBridgeIconShape(ctx, x, y, s)));
  const hx = r.bridge.x + r.bridge.w * 1.5 + 12;
  outlinedText('Drag to explore', hx, t.y + t.h / 2 - 3, { size: u.traySmallFontSize, align: 'center' });
}

// ---- Loop ------------------------------------------------------------------------

let loadTime = 0;
let loadShown = 0;
function isLoading() {
  return !!window.AssetPanel && !AssetPanel.ready && loadTime < CONFIG.loading.maxWait;
}
function drawLoading() {
  const L = CONFIG.loading;
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  ctx.fillStyle = L.backgroundColor;
  ctx.fillRect(0, 0, W, H);
  const target = AssetPanel.progress ? AssetPanel.progress() : 0;
  loadShown += (target - loadShown) * 0.25;
  const bw = W * L.barWidth, bh = L.barHeight, bx = (W - bw) / 2, by = H / 2;
  outlinedText(L.text, W / 2, by - 24, { size: L.fontSize, align: 'center' });
  roundRectPath(ctx, bx, by, bw, bh, bh / 2);
  ctx.fillStyle = CONFIG.ui.outlineColor;
  ctx.fill();
  const pad = 3;
  if (loadShown > 0.01) {
    roundRectPath(ctx, bx + pad, by + pad, Math.max(bh - pad * 2, (bw - pad * 2) * loadShown), bh - pad * 2, (bh - pad * 2) / 2);
    ctx.fillStyle = L.barColor;
    ctx.fill();
  }
}

let last = performance.now();
function frame() {
  const now = performance.now();
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
  last = now;
  if (isLoading()) { loadTime += dt; drawLoading(); requestAnimationFrame(frame); return; }
  update(dt);
  if (state.press && (state.press.t -= dt) <= 0) state.press = null;
  draw();
  requestAnimationFrame(frame);
}

if (window.SettingsPanel) {
  SettingsPanel.init({
    config: CONFIG,
    storageKey: 'connect-and-earn.config',
    help: CONFIG_HELP,
    mount: canvas.parentElement,
    onRestart: restart,
    onToggle: (open) => { state.paused = open; },
    hide: ['cheat', 'loading'],
  });
}

if (window.CheatPanel) {
  CheatPanel.init({
    mount: canvas.parentElement,
    onToggle: (open) => { state.paused = open; },
    cheats: [
      { label: '+1M coins', onClick: () => { state.coins += CONFIG.cheat.coinAmount; } },
      { label: 'Open all gates', onClick: () => { for (const g of state.generators) if (g.b.owned) g.open = true; } },
      { label: '+5 bridges', onClick: () => { state.bridgesOwned += 5; } },
      { label: 'Unlock all boards', onClick: () => { for (const b of state.boards) b.owned = true; } },
    ],
  });
}

if (window.AssetPanel) {
  AssetPanel.init({
    storageKey: 'connect-and-earn.assets',
    basePath: 'assets/',
    mount: canvas.parentElement,
    uploadUrl: 'https://github.com/Rudy-art-PomodoroGames/HTML-playable-pomodoro/upload/main/connect-and-earn/assets',
    images: ASSETS,
    scale: {
      min: 0.2, max: 3, step: 0.05,
      has: (k) => k in CONFIG.artScale,
      get: (k) => CONFIG.artScale[k],
      set: (k, v) => { CONFIG.artScale[k] = v; if (window.SettingsPanel) SettingsPanel.save(); },
    },
    font: {
      family: 'GameFont', fallback: 'system-ui, sans-serif',
      files: ['Nunito-VariableFont_wght.ttf'],
      weight: {
        min: 200, max: 1000, step: 50,
        get: () => CONFIG.textWeight,
        set: (v) => { CONFIG.textWeight = v; if (window.SettingsPanel) SettingsPanel.save(); },
      },
    },
    onFontChange: (stack) => document.documentElement.style.setProperty('--game-font', stack),
    onToggle: (open) => { state.paused = open; },
  });
}

restart();
window.game = state;
window.CONFIG = CONFIG;
requestAnimationFrame(frame);
