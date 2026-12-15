// Hungry Forge: Idle Smith (was Hungry Ember) — chewing test.
// Food arrives on its own from the screen edges and piles up in the fire's mouth (seen
// through the mouth, which works as a window). Each tap on the Chew button chomps and
// damages the oldest piece; at 0 HP it's swallowed. Tapping as a piece reaches the mouth
// is a Perfect: that piece is swallowed at once. Every value is in ⚙, the art in 🎨.

// Build number, shown right-middle with the settings buttons (double tap). Bump it with the ?v= in index.html on every push.
const BUILD = 137;

// ---- Tunable values -------------------------------------------------------

const CONFIG = {
  fire: {
    width: 36, height: 48,
    pixelScale: 4.5,
    resolution: 2,
    fps: 20,
    bodyRadius: 0.34,
    tipStretch: 2.4,
    coreLow: 1.0,
    flicker: 0.55,
    riseSpeed: 35,
    sway: 4,
    swaySpeed: 2.6,
    eyeSpacing: 0.4, eyeY: -0.07, eyeW: 0.17, eyeH: 0.21,
    blinkEvery: 3.5,
    happyEyes: true, happyWidth: 1, happyThickness: 2, happyY: -0.06,
    hue: 0, colorSteps: 5,
    rimColor: '#ffe27a', rimWidth: 22, rimSide: 1, holeColor: '#2a0c04',
    eyeShine: '#ffffff', shineSize: 0.35, teethColor: '#fff4dc', teethSize: 1, mouthStroke: 2, faceStyle: 'smooth', facePixel: 2, smoothLine: 0.07, smoothSmileW: 0.95, smoothSmileH: 1.7, smoothFangW: 0.2, smoothFangH: 0.2, smoothGrinTeeth: '#ffd9b0', faceRes: 3, teethShade: '#d9bf91', teethMid: '#ecd9b8', teethW: 12, teethH: 11, tongueShade: '#b8304a', tongueLight: '#ff8a96', tongueColor: '#e8455a', tongueSize: 1,
    mouthY: 0.36, mouthW: 0.3, mouthH: 0.12,
    mouthOpen: 0,
    faceMargin: 3, faceWake: 3.5, faceCalm: 0.2, facePart: 3, faceHeat: 29,
    objDent: 150, objMargin: 3, objWake: 2.5, objPart: 3, objCool: -70,
    biteFlare: 65, biteSquash: 0.2, biteBounce: 0.8, biteWhoosh: 43,
    swallowHold: 0.32, swallowSquash: 0.32, swallowStretch: 0.3, smileTime: 0.7, smileSize: 1.5,
    arriveOpen: 1.5, arriveScale: 0.08, arriveDrop: 7, arriveBounce: 0.7,
    furyMouth: 0.9, furyEyes: 1.1,
    chewsMin: 2, chewsMax: 3, chewTime: 0.24, chewOpen: 0.45,
    biteSparks: 2,
    biteSpeed: 260, biteDrag: 8, biteLife: 0.7, biteSpread: 140, popNoise: 260, popNoiseSize: 1, popColor: '#ffe066', popEdge: '#a8300a',
    sparks: 15,
    glow: 0,
    eatBrightness: 1, eatGlow: 0.25, heatPerFeed: 0.4, heatDecay: 0.8,
    palette: ['#000000', '#3a0a04', '#9a1c08', '#d83a0c', '#f56e14', '#ffa62a', '#ffd95a', '#fff6d2'],
    seed: 7,
  },
  food: {
    minDelay: 0.8, maxDelay: 2.2,     // seconds between two arrivals (random in between)
    pileSize: 0.55,                   // size of a piece in the mouth, compared to a flying one
    pileZone: 3.5,                    // size of the pile area, compared to the mouth width
    pileY: -0.35,                     // pile area height offset (share of its height, negative = higher)
    gravity: 520,                     // how fast pieces fall in the pile
    bounce: 0.25,                     // how bouncy pieces are against the pile walls
    kick: 160,                        // how hard each chomp shakes the pile
    sway: 0.7,                        // how much the pile lags behind the flame's movement (0..1)
    puffPerPiece: 0.025,              // fuller flame per piece held
    maxPuff: 0.3,                     // fullest the flame gets
    maxShown: 30,                     // pieces simulated and drawn (the count can be higher)
    newShare: 0.4,                    // every food reached is thrown: share that is the newest one (0 = all equal)
  },
  // Level 1 (the house): the 8 foods, in order. HP = chew damage needed; value = added when swallowed.
  vignette: 0.46,
  vignetteHole: 0.83,
  uiAngle: { tin: 0, copper: 0, bronze: 0, iron: 0, steel: 45, silver: 0, gold: 0, star: 0 },   // tilt of each food in the UI (badges, top right, Food rate icon), degrees
  menu: { x: 330, y: 31, btnSize: 38, rowGap: 32, textSize: 18, iconScale: 2.1, coinSize: 17, unitColor: '#ff6a5a' },   // top right: the menu card button; its popup lists every food, HP and coins
  textOutline: '#000000',            // art guideline: every text in the game uses this outline colour
  hudCoin: 28,                        // size of the coin icon next to the coin counter at the top                      // dark soft edge on top of the scene: 0 = none, 1 = 100% black at the edges
  stage: 1,                           // which food arrives now, 1..8 (to review the stages until the meta is in)
  foods: {
    tin: { hp: 4, value: 1 },
    copper: { hp: 6, value: 3 },
    bronze: { hp: 9, value: 6 },
    iron: { hp: 14, value: 15 },
    steel: { hp: 20, value: 40 },
    silver: { hp: 30, value: 100 },
    gold: { hp: 45, value: 250 },
    star: { hp: 70, value: 600 },
  },
  chewDamage: 1,
  idle: { damage: 1, every: 1 },
  att: { size: 16, valueSize: 24, color: '#ffffff', tapColor: '#ffd84a', y: -78, life: 0.75, rise: 34, spread: 26 },   // damage text "ATT / value" on each hit
  coin: { size: 50, speed: 300, spread: 0.7, gravity: 1100, bounce: 0.55, friction: 0.8, spin: 9, life: 1.4, max: 20, floorGap: -40 },   // coin popping out of the mouth when a food is eaten
  puff: { scale: 3 },               // cloud puff when a coin disappears     // the flame burns the food in its mouth on its own: `damage` HP every `every` seconds (to upgrade later)
  perfectRadius: 34,
  perfectRing: { color: '#fff0a0', time: 0.55, startSize: 0.45, endSize: 1.3, width: 7, brightness: 1 },
  throw: {
    minTime: 0.6, maxTime: 0.85,      // flight time of a log, in seconds (random in between)
    arcMin: 50, arcMax: 130,          // how high the log arcs on the way, in game units
    spin: 9,                          // max spin speed of a flying log
    colliderRadius: 5,                // how big the log is for the flame (fire pixels); other foods scale with their size
  },
  fury: {
    perSwallow: 1.25,       // % of the bar filled by each piece swallowed
    perPerfect: 3.75,       // % filled by a piece swallowed with a Perfect tap
    duration: 6,            // seconds of Fury
    valueMult: 2,           // value of everything swallowed during Fury (×)
    bonusMult: 0.5,         // end bonus = what you ate during Fury × this
    foodDelay: 0.11,        // seconds between two arrivals during Fury (nonstop)
    scale: 1.15,            // flame size during Fury (×)
    brightness: 0.8,        // flame heat during Fury, 0..1 (brighter, more glow)
    shake: 1.5,             // flame shake during Fury, in game units
    tintColor: '#ff7a1a',   // warm screen tint during Fury
    tintAlpha: 0.16,        // strength of the tint
    blendTime: 0.3,         // seconds to blend the Fury look in and out
    burpOpen: 3,            // end burp: how wide the mouth opens
    burpScale: 0.3,         // end burp: how much the flame pops up
    barColor: '#ffd23f',
    liquidColor: '#e8322a',
    thermoX: 26, thermoY: 0.44, thermoHeight: 130, thermoWidth: 1, textSize: 13,   // the vertical thermometer on the left
  },
  combo: { y: 130, size: 18 },        // "PERFECT COMBO: n" under the milestone bar, while Perfects follow each other
  milestones: {                       // top bar: the next foods. Eating `need[i]` foods unlocks the next one.
    need: [400, 600, 800, 1000, 1200, 1600, 2000],   // foods to eat to go 1→2 (tin can→copper pan), 2→3, … 7→8
    y: 82, width: 220, barHeight: 18, badge: 58, icon: 0.68, fillColor: '#ffd23f', greyAlpha: 1,
  },
  info: { width: 300, titleSize: 30, textSize: 17, lineGap: 4, dim: 0.55 },   // popup explaining an upgrade (tap a panel's title)
  intro: { on: true, minTime: 1.6, envTime: 1.1, uiDelay: 0.15, uiTime: 0.8, uiMove: 40, barY: 0.8, barScale: 3, logoWidth: 250, logoY: 0.04 },   // loading intro: the flame alone on black + heating-ingot bar, then the room, then the UI
  haptics: { on: true, onTap: true, onSwallow: true, tapMs: 12, swallowMs: 30 },
  sound: { on: true, volume: 0.8, fire: 0.39, chew: 0.1, glurp: 0.2, coin: 0, bounce: 0, fury: 0.9, button: 0.3, anvil: 0.8, pitchJitter: 0.06 },   // sounds (Layer), volumes 0..1
  shop: { bottomGap: 6, width: 96, height: 128, gap: 6, titleSize: 14, priceSize: 18, titleY: 0.1, iconY: 0.415, iconSize: 0.36, badgeSize: 0.5, titleTap: 0.25, valueY: 0.645, valueSize: 11, nextSize: 14, nextColor: '#ffd84a', priceY: 0.84, buttonWidth: 0.86, pressDepth: 3 },
  upgrades: {                         // bought with coins in the 4 panels at the bottom; price = base × growth^level
    att: { title: 'ATTACK', base: 10, growth: 1.6, mult: 1.1, info: 'Every tap on the screen bites the food in the fire\'s mouth. Each level makes your bites {pct}% stronger.' },          // damage per tap × mult per level
    food: { title: 'FOOD RATE', hidden: true, base: 15, growth: 1.7, mult: 0.9, info: 'Food is thrown to the fire on its own. Each level makes it come {pct}% faster.' },      // time between food arrivals × mult
    autoTime: { title: 'AUTO SPEED', base: 25, growth: 1.8, mult: 0.85, min: 0.1, info: 'The fire chews on its own, even when you don\'t tap. Each level makes it chew {pct}% faster.' },   // seconds between auto hits × mult
    autoAtt: { title: 'AUTO ATT', base: 20, growth: 1.7, mult: 1.1, info: 'The fire chews on its own, even when you don\'t tap. Each level makes its chewing {pct}% stronger.' },    // damage per auto hit × mult per level
  },
  showStats: true,
  sceneUp: 56,
  ingot: { size: 60, perObject: 1, furyMult: 2, speed: 280, spread: 0.9, life: 1.4 },
  nav: { on: true, height: 82, iconSize: 36, labelSize: 12 },
  cheat: { size: 50, doubleTapTime: 0.4 },
};

const CONFIG_HELP = {
  'fire.width': 'Fire grid width, in fire pixels. Smaller = chunkier pixels and cheaper. Applies right away.',
  'fire.height': 'Fire grid height, in fire pixels. Applies right away.',
  'vignetteHole': 'Size of the clear hole in the middle of the vignette. Bigger = the dark only stays near the screen edges. 0 = dark starts right at the centre, 0.95 = only a thin dark rim.',
  'vignette': 'Dark soft edge around the screen, drawn on top to pull the eye to the fire. 0 = none, 1 = 100% black at the edges. Applies right away.',
  'fire.pixelScale': 'How big one fire pixel is on screen. 6 = each fire pixel covers 6×6 game units.',
  'fire.resolution': 'Pixel density of the flame, same size on screen: 2 = twice as many smaller pixels (finer), 0.5 = big chunky pixels. Costs more CPU as it goes up (2 = about 4× the pixels).',
  'fire.fps': 'How many times per second the fire is recomputed. 12–20 looks right for pixel art and saves battery.',
  'fire.bodyRadius': 'Size of the round body, as a share of the grid width.',
  'fire.tipStretch': 'How tall the flame rises above the body. 1 = round blob, 2+ = tall flame.',
  'fire.coreLow': 'Moves the white-hot core down toward the base of the flame, away from the face. 0 = centred on the face.',
  'fire.flicker': 'How much the moving noise eats into the flame. Higher = wilder, more licks breaking off.',
  'fire.riseSpeed': 'How fast the flame pattern climbs, in fire pixels per second.',
  'fire.sway': 'How far the top of the flame wobbles sideways, in fire pixels.',
  'fire.swaySpeed': 'How fast the flame wobbles.',
  'fire.eyeSpacing': 'Distance of each eye from the centre, as a share of the body radius.',
  'fire.eyeY': 'Eye height: negative = higher, positive = lower, as a share of the body radius.',
  'fire.eyeW': 'Eye width, as a share of the body radius.',
  'fire.eyeH': 'Eye height, as a share of the body radius.',
  'fire.blinkEvery': 'Seconds between blinks. 0 = never blinks.',
  'fire.happyEyes': 'On each chomp (tap), the eyes become happy ^^ carets for a moment.',
  'fire.happyWidth': 'Width of the happy ^^ eyes, compared to the normal eye width.',
  'fire.happyY': 'Moves the happy ^^ eyes down (positive) or up (negative), as a share of the body radius, to sit them in the brighter part of the flame.',
  'fire.happyThickness': 'Line thickness of the happy ^^ eyes, in fire pixels: 1 = thin, 2 = bold.',
  'fire.mouthY': 'Mouth height below the eyes, as a share of the body radius.',
  'fire.mouthW': 'Mouth width, as a share of the body radius.',
  'fire.mouthH': 'Mouth height, as a share of the body radius.',
  'fire.mouthOpen': 'Resting mouth: 0 = smile, 1 = wide open.',
  'fire.faceMargin': 'How far around the eyes and mouth the flame reacts to the face, in fire pixels.',
  'fire.faceWake': 'How far that reaction trails upward above the eyes and mouth, as the flame rises past them.',
  'fire.faceCalm': '0 to 1: how much calmer the flicker is around the face, so the flame flows smoothly around it.',
  'fire.facePart': 'How far the flame pattern is pushed aside around the face, so it parts around the eyes and mouth. In fire pixels.',
  'fire.faceHeat': 'Heat of the flame flowing around the face. Negative = cooler orange/red streaks wrapping the eyes and mouth (this is what makes the flow visible); -60 light, -100 medium, -150 strong. 0 = off.',
  'fire.biteFlare': 'How much the flame flares up on each chomp (each tap).',
  'fire.biteSquash': 'How much the fire squashes on each chomp (tap). 0.25 = 25% shorter and a bit wider. The fire is recomputed squashed (feet on the ground, face moving with it), not stretched.',
  'fire.biteBounce': '0 to 1: how much it overshoots when springing back from a bite (stretching taller before settling). 0 = no overshoot.',
  'fire.biteWhoosh': 'How much faster the flame pattern rises right after a bite, like a whoosh.',
  'fire.chewsMin': 'After the bite, the fire chews (mouth only) at least this many times.',
  'fire.chewsMax': 'After the bite, the fire chews at most this many times. Each feed picks a number between min and max.',
  'fire.chewTime': 'How long one chew takes, in seconds.',
  'fire.chewOpen': 'How wide the mouth opens when chewing, from 0 (closed) to 1 (as wide as the bite).',
  'fire.biteSparks': 'Number of particles popping out of the mouth on each chomp (tap).',
  'fire.biteSpeed': 'Starting speed of the bite particles, in fire pixels per second. They start fast and slow down.',
  'fire.biteDrag': 'How fast the bite particles slow down. Higher = they stop sooner, closer to the mouth.',
  'fire.biteLife': 'How long the bite particles live, in seconds (each one varies a little).',
  'fire.biteSpread': 'Width of the fan the particles pop in, in degrees, centred straight up. 360 = all around.',
  'fire.popNoise': 'Turbulence pushing the bite particles around, so their paths curl and wobble. 0 = straight paths.',
  'fire.popNoiseSize': 'Size of the turbulence swirls. Higher = smaller, twitchier swirls; lower = big lazy curves.',
  'fire.popColor': 'Colour of the bite particles. A saturated yellow stays readable over the white-hot core.',
  'fire.popEdge': 'Dark edge colour around and behind each particle, so it stands out from the fire.',
  'fire.sparks': 'Number of hot pixels rising off the flame.',
  'fire.glow': 'Strength of the soft light behind the fire. 0 = none.',
  'fire.eatBrightness': 'How much brighter all the fire\'s colours get when it eats, at full heat. 0.2 = 20% brighter. Each log adds heat, then it cools down.',
  'fire.eatGlow': 'How much the glow around the fire grows when it eats, at full heat (added to glow).',
  'fire.heatPerFeed': 'Heat added by each tap, from 0 to 1. 0.4 = about 3 quick taps reach full heat.',
  'fire.heatDecay': 'How fast the fire cools back down, in heat per second. 0.35 = from full heat to normal in about 3 seconds.',
  'fire.hue': 'Turns the colour of the whole fire around the colour wheel, in degrees (0 = original). The rim light, glow and bite particles turn with it.',
  'fire.colorSteps': 'How many colour bands the flame uses, from dark edge to white-hot core. 5 by default; fewer = bolder and more graphic, more = smoother.',
  'fire.seed': 'Changes the flame pattern without changing its style.',
  'food.minDelay': 'Shortest time between two food arrivals, in seconds. Food arrives on its own; tapping doesn\'t spawn it.',
  'food.maxDelay': 'Longest time between two food arrivals, in seconds. Each arrival picks a time in between.',
  stage: 'Starting food: 1 tin can, 2 copper pan, 3 bronze bell, 4 horseshoe, 5 wrench, 6 silver teapot, 7 gold trophy, 8 meteorite. The milestones then move it up as you eat. Moving it jumps there now.',
  ...Object.fromEntries(EmberFoods.ORDER.flatMap((k) => [
    [`foods.${k}.hp`, `HP of the ${k}: each tap removes Chew Damage from the oldest piece in the mouth. Applies to the next arrival.`],
    [`foods.${k}.value`, `Added to the counter when a ${k} is swallowed (or eaten with a Perfect).`],
  ])),
  'food.pileSize': 'Size of a piece inside the mouth, compared to a flying piece.',
  'food.pileZone': 'Size of the area where pieces pile up behind the mouth, compared to the mouth width. You only see it through the mouth.',
  'food.pileY': 'Moves the pile area up (negative) or down (positive), as a share of its height.',
  'food.gravity': 'How fast pieces fall to the bottom of the pile.',
  'food.bounce': 'How bouncy pieces are against the walls of the pile area. 0 = no bounce.',
  'food.kick': 'How hard each chomp shakes the pieces in the pile.',
  'food.sway': 'How much the pile lags behind when the flame moves, 0 to 1. Higher = more sloshing.',
  'food.puffPerPiece': 'How much fuller (wider, puffier) the flame gets per piece it holds.',
  'food.maxPuff': 'The fullest the flame can get, however much it holds.',
  'food.maxShown': 'How many pieces are simulated and drawn in the pile. The count of pieces held can be higher.',
  chewDamage: 'Damage each tap on the screen does to the oldest piece in the mouth (before Attack upgrades). Food HP ÷ Chew Damage = taps per piece.',
  'idle.damage': 'Idle burn: HP the flame takes off the oldest piece in its mouth on its own, without tapping. 0 = off. Pieces finished this way do not fill the Fury bar.',
  'shop.bottomGap': 'Space between the upgrade panels and the bottom bar (or the screen bottom).',
  'shop.height': 'Height of one upgrade panel. The panel art stretches in the middle only (its title bar and bottom keep their shape).',
  'shop.width': 'Width of one upgrade panel, in game units (the screen is 360 wide).',
  'shop.gap': 'Space between two upgrade panels.',
  'shop.titleSize': 'Size of the title text at the top of each panel.',
  'shop.priceSize': 'Size of the price text in the green button.',
  'shop.titleY': 'Where the title sits, from the top of the panel (0) to the bottom (1). Matches the panel art.',
  'shop.iconY': 'Where the icon sits, from the top of the panel (0) to the bottom (1).',
  'shop.iconSize': 'Icon size, as a share of the panel width.',
  'shop.badgeSize': 'Size of the small timer / ATT badge on the top right of the icon, as a share of the icon.',
  'shop.titleTap': 'Tapping the top of a panel down to this point (0 = top, 1 = bottom) opens the upgrade\'s info popup instead of buying.',
  'shop.valueY': 'Where the "now > next" values sit, from the top of the panel (0) to the bottom (1).',
  'shop.valueSize': 'Size of the current value (left of the arrow), white.',
  'shop.nextSize': 'Size of the value after the upgrade (right of the arrow).',
  'shop.nextColor': 'Colour of the value after the upgrade.',
  'shop.priceY': 'Where the green button and its price sit (their middle), from the top of the panel (0) to the bottom (1).',
  'shop.buttonWidth': 'Width of the green button, as a share of the panel width. Its height follows the button art.',
  'shop.pressDepth': 'How far the green button sinks when tapped.',
  'upgrades.att.info': 'Text of the popup explaining this upgrade (tap the panel title). {pct} is replaced by the % of one level.',
  ...Object.fromEntries(['att', 'food', 'autoTime', 'autoAtt'].map((k) => [`upgrades.${k}.hidden`, 'Hide this upgrade panel (the others close the gap). Its level and effect are kept.'])),
  'upgrades.att.title': 'Attack upgrade: title on the panel.',
  'upgrades.att.base': 'Attack upgrade: price of the first level, in coins.',
  'upgrades.att.growth': 'Attack upgrade: price × this at each level.',
  'upgrades.att.mult': 'Attack upgrade: tap damage × this per level (1.1 = +10% each level, starting from chewDamage).',
  'upgrades.food.info': 'Text of the popup explaining this upgrade (tap the panel title). {pct} is replaced by the % of one level.',
  'upgrades.food.title': 'Food rate upgrade: title on the panel.',
  'upgrades.food.base': 'Food rate upgrade: price of the first level, in coins.',
  'upgrades.food.growth': 'Food rate upgrade: price × this at each level.',
  'upgrades.food.mult': 'Food rate upgrade: time between two food arrivals × this per level (0.9 = 10% faster each level).',
  'upgrades.autoTime.info': 'Text of the popup explaining this upgrade (tap the panel title). {pct} is replaced by the % of one level.',
  'upgrades.autoTime.title': 'Auto speed upgrade: title on the panel.',
  'upgrades.autoTime.base': 'Auto speed upgrade: price of the first level, in coins.',
  'upgrades.autoTime.growth': 'Auto speed upgrade: price × this at each level.',
  'upgrades.autoTime.mult': 'Auto speed upgrade: seconds between two auto hits × this per level.',
  'upgrades.autoTime.min': 'Auto speed upgrade: the auto hits never come faster than this (seconds).',
  'upgrades.autoAtt.info': 'Text of the popup explaining this upgrade (tap the panel title). {pct} is replaced by the % of one level.',
  'upgrades.autoAtt.title': 'Auto attack upgrade: title on the panel.',
  'upgrades.autoAtt.base': 'Auto attack upgrade: price of the first level, in coins.',
  'upgrades.autoAtt.growth': 'Auto attack upgrade: price × this at each level.',
  'upgrades.autoAtt.mult': 'Auto attack upgrade: auto hit damage × this per level (1.1 = +10% each level, starting from idle.damage).',
  'menu.x': 'Right column of buttons (sound on top, menu at the thermometer level): centre, from the left.',
  'menu.y': 'Sound button (top right): centre, from the top. The menu button sits at the top of the Fury thermometer.',
  'menu.btnSize': 'Size of the sound and menu buttons (their panel), in game units.',
  'menu.rowGap': 'Menu popup: height of one row (one food).',
  'menu.iconScale': 'Menu list: size of the food pictures.',
  'menu.coinSize': 'Menu list: size of the coin next to each value.',
  'menu.textSize': 'Menu popup: size of the names, HP and coins.',
  'menu.unitColor': 'Menu popup: colour of the word HP.',
  'food.newShare': 'Every food reached so far is thrown, not only the newest. Share of throws that are the newest food (0.4 = 40%); the older ones share the rest equally. 0 = all foods equally likely.',
  textOutline: 'Outline colour of every text in the game (art guideline: one outline colour for all texts).',
  hudCoin: 'Size of the coin icon next to the total coins at the top of the screen.',
  'att.size': 'Damage text: size of the word ATT.',
  'att.valueSize': 'Damage text: size of the damage number under ATT.',
  'att.color': 'Damage text: colour of the idle (auto) attacks (black outline).',
  'att.tapColor': 'Damage text: colour of your tap attacks, to tell them from the idle ones.',
  'att.y': 'Damage text: where it appears, above the mouth (negative = higher). -78 = above the eyes.',
  'att.life': 'Damage text: seconds it stays on screen.',
  'att.rise': 'Damage text: how far it floats up while fading.',
  'att.spread': 'Damage text: random left/right spread around the mouth, so hits do not stack.',
  'coin.size': 'Coin: size on screen (width).',
  'coin.speed': 'Coin: how hard it is spat out of the mouth.',
  'coin.spread': 'Coin: sideways spread of the spit (0 = straight up, 1 = wide).',
  'coin.gravity': 'Coin: gravity. Higher = falls faster.',
  'coin.bounce': 'Coin: bounciness on the floor and walls (0 = no bounce, 1 = no energy lost).',
  'coin.friction': 'Coin: sideways speed kept at each floor bounce (1 = slides forever).',
  'coin.spin': 'Coin: how fast it spins in the air (flips through the spin frames). When it stops, it lands on a front frame.',
  'coin.life': 'Coin: seconds before it disappears in a puff.',
  'coin.max': 'Coin: most coins on screen at once; the oldest puffs away early.',
  'coin.floorGap': 'Coin: the floor is this many pixels above the middle of the Chew button (0 = the middle, negative = lower). The sides of the screen are walls.',
  'puff.scale': 'Puff: size of the cloud puff when a coin disappears (1 = 32×28 art pixels). The +coins text pops up there too.',
  'idle.every': 'Idle burn: seconds between two idle hits (1 = once a second). Lower = faster.',
  'perfectRing.color': 'Colour of the glowing ring that pops around the flame on a Perfect.',
  'perfectRing.time': 'How long the Perfect ring lasts, in seconds.',
  'perfectRing.startSize': 'Perfect ring size when it appears, compared to the flame width.',
  'perfectRing.endSize': 'Perfect ring size when it fades out, compared to the flame width.',
  'perfectRing.width': 'Thickness of the Perfect ring.',
  'perfectRing.brightness': 'How bright the Perfect ring is (0 to 1).',
  'fire.arriveOpen': 'When a piece reaches the mouth: how wide the mouth opens. 1 = as wide as a chomp, more = wider.',
  'fire.arriveScale': 'When a piece reaches the mouth: how much bigger the flame gets for a moment, then bounces back. 0.08 = 8%.',
  'fire.arriveDrop': 'When a piece reaches the mouth: how far the flame dips down, then bounces back up, in game units.',
  'fire.furyMouth': 'Fury face >o<: size of the round o mouth, compared to the normal mouth width.',
  'fire.furyEyes': 'Fury face >o<: size of the > < eyes, compared to the normal eye width.',
  'fire.arriveBounce': 'When a piece reaches the mouth: 0 to 1, how much the scale and the dip overshoot when bouncing back.',
  perfectRadius: 'Perfect tap: how close to the mouth (in game units) a flying piece must be when you tap, to be swallowed at once.',
  'fire.swallowHold': 'Swallow: how long the squash is held, with a -_- face, in seconds.',
  'fire.swallowSquash': 'Swallow: how much the fire squashes while holding.',
  'fire.swallowStretch': 'Swallow: how much taller it shoots up when released.',
  'fire.smileTime': 'After a swallow: how long the big :) smile lasts, in seconds.',
  'fire.smileSize': 'Size of the big smile after a swallow, compared to the normal mouth.',
  'fire.objDent': 'How strongly a flying log pushes the flame away: the flame dents and parts around it.',
  'fire.objMargin': 'How far around the log the flame reacts, in fire pixels.',
  'fire.objWake': 'How far the flame\'s reaction trails upward above the log as it passes.',
  'fire.objPart': 'How far the flame pattern is pushed aside around the log, in fire pixels.',
  'fire.objCool': 'Heat of the flame right around the log. Negative = a cooler edge that makes the dent visible.',
  'throw.minTime': 'Shortest flight time of a thrown log, in seconds.',
  'throw.maxTime': 'Longest flight time of a thrown log, in seconds. Each throw picks a time in between.',
  'throw.arcMin': 'Lowest arc of a thrown log, in game units.',
  'throw.arcMax': 'Highest arc of a thrown log. Each throw picks a height in between.',
  'throw.spin': 'Fastest spin of a flying log. Each throw spins a random amount up to this, either way.',
  'throw.colliderRadius': 'Size of the log for the flame (how big a dent it makes), in fire pixels. Other foods scale with their size (a tin can is smaller, a meteorite bigger).',
  'fury.perSwallow': 'Fury bar: % filled by each piece swallowed (normal play only).',
  'fury.perPerfect': 'Fury bar: % filled by a piece swallowed with a Perfect tap (normal play only).',
  'fury.duration': 'How long Fury lasts, in seconds. The bar drains as a timer.',
  'fury.valueMult': 'During Fury, everything swallowed is worth this many times more.',
  'fury.bonusMult': 'End of Fury: bonus paid with the burp = what you ate during Fury × this (0.5 = half).',
  'fury.foodDelay': 'During Fury: seconds between two arrivals. Food pours in nonstop, no random gaps.',
  'fury.scale': 'During Fury: flame size (1.15 = 15% bigger).',
  'fury.brightness': 'During Fury: how hot the flame stays, 0 to 1 (brighter colours and more glow).',
  'fury.shake': 'During Fury: how much the flame shakes, in game units. 0 = no shake.',
  'fury.tintColor': 'During Fury: colour of the warm tint over the screen.',
  'fury.tintAlpha': 'During Fury: strength of the screen tint, 0 to 1.',
  'fury.blendTime': 'Seconds for the Fury look (size, shake, tint) to blend in and out.',
  'fury.burpOpen': 'End of Fury burp: how wide the mouth opens (1 = as wide as a chomp).',
  'fury.burpScale': 'End of Fury burp: how much the flame pops up for a moment (0.3 = 30%).',
  'fury.barColor': 'Colour of the word FURY.',
  'fury.liquidColor': 'Colour of the liquid in the Fury thermometer (fully opaque).',
  'fury.thermoX': 'Fury thermometer: horizontal position of its centre (the screen is 360 wide).',
  'fury.thermoWidth': 'Fury thermometer: width compared to the art (1 = as drawn, 0.5 = half as wide).',
  'fury.thermoY': 'Fury thermometer: vertical position of its centre (0 = top, 1 = bottom).',
  'fury.thermoHeight': 'Fury thermometer: height, in game units (FURY is written vertically above it).',
  'fury.textSize': 'Fury thermometer: size of the letters of FURY.',
  'milestones.need': 'Foods to eat to reach each next food: the 1st number takes you from tin can to copper pan, the 2nd from copper pan to bronze bell, and so on (7 numbers).',
  'combo.y': 'Perfect combo text: height on the screen, in game units from the top (under the milestone bar).',
  'combo.size': 'Perfect combo text: size of the letters.',
  'milestones.y': 'Milestone bar: height on the screen, in game units from the top.',
  'milestones.width': 'Milestone bar: width (from the 1st to the 3rd badge centre).',
  'milestones.barHeight': 'Milestone bar: height of the bar.',
  'milestones.badge': 'Milestone bar: size of the round badges.',
  'milestones.icon': 'Milestone bar: size of the food in its badge (1 = as wide or tall as the badge).',
  'milestones.fillColor': 'Milestone bar: colour of the progress fill.',
  'milestones.greyAlpha': 'Milestone bar: opacity of the passed (greyed out) milestones.',
  'info.width': 'Upgrade info popup: width.',
  'info.titleSize': 'Upgrade info popup: title size.',
  'info.textSize': 'Upgrade info popup: text size.',
  'info.lineGap': 'Upgrade info popup: extra space between lines.',
  'info.dim': 'Upgrade info popup: how dark the screen gets behind it.',
  'haptics.on': 'Phone haptics (vibration ticks). Android: real vibration. iPhone (Safari or Chrome): a small system tick, which Apple only allows during a tap. Usually not available inside ad networks.',
  'haptics.onTap': 'Tick when tapping the CHEW button. Works on Android.',
  'haptics.onSwallow': 'Stronger tick when a piece is swallowed. Works on Android.',
  'haptics.tapMs': 'Length of the tap vibration on Android, in milliseconds (iPhone has one fixed tick).',
  'haptics.swallowMs': 'Length of the swallow vibration on Android, in milliseconds.',
  'intro.on': 'Loading intro: the flame alone on a black screen with a heating-ingot loading bar, then the room fades in, then the UI slides in. No taps during it.',
  'intro.minTime': 'Shortest time the loading screen stays, in seconds (it waits longer if the game is still loading).',
  'intro.envTime': 'Seconds for the room to fade in after loading.',
  'intro.uiDelay': 'Seconds between the room starting to fade in and the UI starting to appear.',
  'intro.uiTime': 'Seconds for the UI to slide and fade in.',
  'intro.uiMove': 'How far the UI slides in, in game units (top UI comes down, bottom UI comes up).',
  'intro.barY': 'Loading bar height on screen, 0 = top, 1 = bottom.',
  'intro.logoWidth': 'Width of the game logo on the loading screen, in game units.',
  'intro.logoY': 'Top of the logo on the loading screen, 0 = top of the screen, 1 = bottom.',
  'intro.barScale': 'Loading bar pixel size (the bar is 64 x 14 art pixels).',
  'sound.on': 'All sounds on or off. Sound starts at the first tap (phones block sound before a tap).',
  'sound.volume': 'Master volume for every sound, 0..1.',
  'sound.fire': 'Volume of the cozy fire loop playing all the time.',
  'sound.chew': 'Volume of the fire breath puff on every tap.',
  'sound.glurp': 'Volume of the gulp when a piece is swallowed (also the end-of-Fury burp).',
  'sound.coin': 'Volume of the coin popping out of the mouth.',
  'sound.bounce': 'Volume of a coin hitting the floor (softer on small bounces).',
  'sound.fury': 'Volume of the fire whoosh when Fury starts.',
  'sound.button': 'Volume of the click on buttons (upgrades, nav, forge, menu).',
  'sound.anvil': 'Volume of the 3 hammer hits on the anvil when a knife is forged.',
  'sound.pitchJitter': 'Random pitch change on each play so repeats sound less robotic. 0.06 = up to 6% higher or lower.',
  'fire.rimColor': 'Colour of the rim light just inside the fire\'s outline, on one side (cyan in the neon look).',
  'fire.rimWidth': 'How thick the rim light is. 0 = no rim light.',
  'fire.eyeShine': 'Colour of the white shine dot in each round eye. Empty = no shine.',
  'fire.shineSize': 'Size of the eye shine dot, compared to the eye width.',
  'fire.teethColor': 'Light colour of the two fangs at the top of the open mouth. Empty = no teeth.',
  'fire.teethSize': 'Fangs: size multiplier on top of teethW / teethH (1 = normal).',
  'fire.tongueColor': 'Colour of the tongue at the bottom of the mouth. Empty = no tongue.',
  'fire.tongueSize': 'Size of the tongue (1 = normal).',
  'fire.mouthStroke': 'Dark inner border of the mouth, in face pixels (faceRes). It hides the edges of the teeth, tongue and food, like the logo. 0 = none.',
  'fire.faceStyle': 'smooth = the face is drawn with round curves at full screen resolution. pixel = the older pixel face.',
  'fire.facePixel': 'Smooth face: size of its pixels, in game units. 0 = pure smooth curves (vector look); 1 = small pixels; 2-3 = chunkier, closer to the flame (3 = the flame\'s own pixel size).',
  'fire.smoothLine': 'Smooth face: thickness of the dark lines (mouth outline; eyes are a bit thicker), compared to the flame size.',
  'fire.smoothSmileW': 'Smooth face: width of the resting smile, compared to the mouth width.',
  'fire.smoothSmileH': 'Smooth face: height of the resting smile.',
  'fire.smoothFangW': 'Smooth face: width of each fang, compared to the flame size.',
  'fire.smoothFangH': 'Smooth face: length of each fang, compared to the flame size.',
  'fire.smoothGrinTeeth': 'Smooth face: colour of the teeth row in the chewing grin.',
  'fire.faceRes': 'The face (eyes, mouth, teeth, tongue) is drawn this many times finer than the fire, for rounder lines. 1 = same pixels as the fire.',
  'fire.teethShade': 'Fangs: colour of the shaded outer side.',
  'fire.teethMid': 'Fangs: the mid tone between the shade and the light colour.',
  'fire.teethW': 'Fangs: width, in game units (the same for every mouth).',
  'fire.teethH': 'Fangs: visible height, in game units (the same for every mouth).',
  'fire.tongueShade': 'Colour of the tongue shadow (bottom and middle groove).',
  'fire.tongueLight': 'Colour of the small highlight on the tongue.',
  'fire.holeColor': 'Colour of the eye and mouth holes. The fire is never drawn there; this fills them so the face reads. Empty = see-through.',
  'fire.rimSide': 'Which side the rim light is on: 1 = right, -1 = left.',
  sceneUp: 'How many game pixels the room and the fire are drawn higher, to leave a margin above the upgrade panels. Reload the page to apply.',
  'ingot.size': 'Width of an ingot popping out of the fire, in game pixels. Snaps to a whole pixel scale of the 15 px ingot art (the 30 px wide ingot art: 60 = x2, same pixel size as the room).',
  'ingot.perObject': 'Ingots of that metal given for each object eaten.',
  'ingot.furyMult': 'In Fury, ingots per object are multiplied by this (the metal jackpot).',
  'ingot.speed': 'How hard the ingot is thrown out of the mouth.',
  'ingot.spread': 'How wide the ingot throw can go, left or right (0 = straight up).',
  'ingot.life': 'Seconds an ingot stays on screen before it goes puff.',
  'nav.on': 'Show the bottom bar: SHOP (greyed, later) and FORGE (middle; the forge page is also the knife collection). The upgrade panels move up to make room.',
  'nav.height': 'Height of the bottom bar, in game pixels.',
  'nav.iconSize': 'Size of the icons in the bottom bar.',
  'nav.labelSize': 'Text size of the labels under the icons in the bottom bar.',
  'cheat.size': 'Size of the invisible top-left square. Double-tap it to show or hide ⚙, 🎨 and the perf specs.',
  'cheat.doubleTapTime': 'Max seconds between the 2 taps on the cheat square.',
  showStats: 'Show the fire\'s cost per update (milliseconds), its grid size, and CPU used: the share of the phone\'s time this whole test takes (fire, drawing, particles), averaged over the last second. Under 5% is light.',
};

// ---- Setup -------------------------------------------------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// Responsive: the game is always 360 game units wide; its height follows the browser window (at least 560,
// the height everything was designed for). The canvas is drawn at the phone's real resolution (VIEW_K device
// pixels per game unit). The room covers the screen (scaled by SCENE_S) and the fire stays on its fireplace.
const BASE_H = 560;
const W = 360;
const H = Math.round(Math.max(BASE_H, Math.min(W * 2.4, W * innerHeight / Math.max(1, innerWidth))));
const SCENE_S = H / BASE_H;
const FIRE_X = W / 2, FIRE_Y = (BASE_H * 0.72 - CONFIG.sceneUp) * SCENE_S;
let VIEW_K = 1;
function fitCanvas() {
  const vw = innerWidth, vh = innerHeight, cssW = Math.min(vw, vh * W / H), dpr = window.devicePixelRatio || 1;
  document.documentElement.style.setProperty('--w', cssW + 'px');
  canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssW * H / W * dpr);
  VIEW_K = canvas.width / W;
}
fitCanvas();
addEventListener('resize', fitCanvas);
// Pixel art: a size in game units rounded to whole device pixels (so every art pixel has the same size).
const snapPx = (v) => Math.max(1, Math.round(v * VIEW_K)) / VIEW_K;
const snapPos = (v) => Math.round(v * VIEW_K) / VIEW_K;

if (window.SettingsPanel) {
  SettingsPanel.init({
    config: CONFIG,
    storageKey: 'hungry-ember.config',
    help: CONFIG_HELP,
    sliders: { vignette: [0, 1, 0.01], vignetteHole: [0, 0.95, 0.01], stage: [1, 8, 1], 'fire.eatBrightness': [0, 1, 0.01], 'fire.eatGlow': [0, 2, 0.05], 'fire.hue': [-180, 180, 1], 'fire.colorSteps': [3, 12, 1], 'fire.resolution': [0.5, 3, 0.25], 'fire.facePixel': [0, 3, 0.25] },
    hide: ['fire.palette', 'fire.chewsMin', 'fire.chewsMax', 'fire.chewTime', 'fire.chewOpen'],   // palette: set with hue / colour steps; chews: not used here
    mount: canvas.parentElement,
    restartLabel: 'Reset progress',
    buttons: [{ label: 'Export save', onClick: () => exportSave() }, { label: 'Import save', onClick: () => importSave() }],
    restartConfirm: 'Reset all progress (coins, upgrades, food, Fury, ingots, knives) to zero? Your settings are kept.',
    onRestart: () => { clearSave(); stage = Math.max(1, Math.min(8, Math.round(CONFIG.stage))); stageEaten = 0; infoKey = null; for (const k in levels) levels[k] = 0; hits.length = 0; coins.length = 0; puffs.length = 0; furyMeter = 0; furyOn = false; furyT = 0; furyEaten = 0; count = 0; logs.length = 0; pile.length = 0; popups.length = 0; combo = 0; comboFade = 0; rings.length = 0; nextArrival = 0.5; if (window.Forge) Forge.reset(); },
  });
}

const fire = EmberFire.create(CONFIG.fire);

// ---- Foods (the 8 stages of level 1) and the room, built pixel by pixel; replaceable in 🎨 ----

const FOODS = EmberFoods.build();           // key -> { name, sprite, strip (4 frames), w, h }
// On-screen width of each metal object, in sprite pixels (3 per game pixel); its height follows its art.
const REF_W = 42;                             // the old log's width: the reference size (colliders, icons)
// Width of each food picture in art pixels (assets/food-<key>.png). One art pixel = 2 game pixels, like the room,
// at the fire's default pixel scale: w (sprite units) = art pixels x 2 x FOOD_RES / 4.5.
for (const [k, n] of Object.entries({ tin: 20, copper: 27, bronze: 22, iron: 22, steel: 33, silver: 27, gold: 25, star: 27 })) FOODS[k].w = n * 2 * 3 / 4.5;
const FOOD_RES = 3;                         // sprite pixels per game pixel
const FOOD_FRAMES = 4;
const LOG_GW = REF_W / FOOD_RES;            // the reference width in game pixels (14)
const room = EmberRoom.create(W, H);
// The food arriving now: 1..8, starts at CONFIG.stage and moves up with the milestones.
let stage = Math.max(1, Math.min(8, Math.round(CONFIG.stage))), stageEaten = 0, cfgStage = CONFIG.stage;
const stageKey = (n = stage) => EmberFoods.ORDER[Math.max(1, Math.min(8, Math.round(n))) - 1];

// White silhouettes of a food strip, for the hit flash. Cached per image.
const whiteCache = new WeakMap();
function whiteOf(img) {
  let w = whiteCache.get(img);
  if (!w) {
    w = document.createElement('canvas');
    w.width = img.width; w.height = img.height;
    const g = w.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w.width, w.height);
    whiteCache.set(img, w);
  }
  return w;
}

// Fallbacks drawn in code if coin.png / puff.png are missing.
const coinFallback = (() => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  g.fillStyle = '#7a4a10'; g.beginPath(); g.arc(8, 8, 7.5, 0, 7); g.fill(); g.fillStyle = '#f5b82a'; g.beginPath(); g.arc(8, 7.5, 6.5, 0, 7); g.fill();
  g.fillStyle = '#ffe680'; g.fillRect(5, 4, 2, 6); return c; })();
// The coin is one horizontal strip of spin frames (frame 1 = front, also used in the counter).
// Frames are found from the transparent gaps between them, so they don't need to be evenly spaced.
const coinSheets = new WeakMap();
function coinFrames(img) {
  let sh = coinSheets.get(img);
  if (sh) return sh;
  const w = img.width, h = img.height, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const a = g.getImageData(0, 0, w, h).data, col = new Uint8Array(w);
  let top = h, bot = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 20) { col[x] = 1; if (y < top) top = y; if (y > bot) bot = y; }
  const frames = [];
  for (let x = 0; x < w; x++) if (col[x]) { const s0 = x; while (x < w && col[x]) x++; frames.push([s0, x]); }
  if (!frames.length) { frames.push([0, w]); top = 0; bot = h - 1; }
  const maxW = Math.max(...frames.map(([s0, e]) => e - s0));
  sh = { frames, top, h: bot + 1 - top, maxW };
  coinSheets.set(img, sh);
  return sh;
}
// Draw frame f centred at (x, y); `size` = width of the widest (front) frame on screen.
function drawCoinFrame(img, sh, f, x, y, size) {
  const [s0, e] = sh.frames[Math.min(f, sh.frames.length - 1)], k = size / sh.maxW, fw = (e - s0) * k, fh = sh.h * k;
  ctx.imageSmoothingEnabled = sh.maxW > size * 1.5;              // big art shrunk down: smooth; small pixel art: crisp
  ctx.drawImage(img, s0, sh.top, e - s0, sh.h, x - fw / 2, y - fh / 2, fw, fh);
}
// Fallbacks drawn in code if the upgrade art is missing.
const iconFallbacks = {};
function iconFallback(k) {
  if (iconFallbacks[k]) return iconFallbacks[k];
  const c = document.createElement('canvas'), g = c.getContext('2d');
  if (k === 'panel') {
    c.width = 76; c.height = 88;
    g.fillStyle = '#4a2a1c'; g.fillRect(0, 0, 76, 88);
    g.fillStyle = '#dcae88'; g.fillRect(2, 2, 72, 84);
    g.fillStyle = '#f3e4cb'; g.fillRect(2, 21, 72, 64);
  } else if (k === 'thermo') {
    c.width = 12; c.height = 36;
    g.fillStyle = '#e8cfa6'; g.fillRect(3, 0, 6, 28); g.beginPath(); g.arc(6, 30, 6, 0, 7); g.fill();
    g.fillStyle = '#6b4f45'; g.fillRect(5, 2, 2, 26); g.beginPath(); g.arc(6, 30, 4, 0, 7); g.fill();
  } else if (k === 'bar') {
    c.width = 60; c.height = 10;
    g.fillStyle = '#e8cfa6'; g.fillRect(0, 0, 60, 10); g.fillStyle = '#6b4f45'; g.fillRect(2, 2, 56, 6);
  } else if (k === 'badge') {
    c.width = c.height = 32;
    g.fillStyle = '#aa7959'; g.beginPath(); g.arc(16, 16, 16, 0, 7); g.fill();
    g.fillStyle = '#f3e5c2'; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill();
  } else if (k === 'button') {
    c.width = 64; c.height = 22;
    g.fillStyle = '#16481b'; g.fillRect(0, 0, 64, 22);
    g.fillStyle = '#7ee04a'; g.fillRect(2, 2, 60, 16);
  } else {
    c.width = c.height = 16;
    g.fillStyle = { sword: '#c8d0dc', flame: '#f56e14', timer: '#f4f4f0' }[k];
    g.beginPath(); g.arc(8, 8, 7, 0, 7); g.fill();
  }
  return (iconFallbacks[k] = c);
}
// Greyed-out copy of an image (passed milestones). Cached per image.
const greyCache = new WeakMap();
function greyOf(img) {
  let gimg = greyCache.get(img);
  if (gimg) return gimg;
  gimg = document.createElement('canvas'); gimg.width = img.width; gimg.height = img.height;
  const g = gimg.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, gimg.width, gimg.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const v = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) * 0.8 + 30; a[i] = a[i + 1] = a[i + 2] = v; }
  g.putImageData(d, 0, 0);
  greyCache.set(img, gimg);
  return gimg;
}
// The dark inside of a gauge (thermometer, bar): flood-filled from its centre, so any art works.
// Returns a white mask canvas and the inside's bounds. Cached per image.
const maskCache = new WeakMap();
function insideOf(img, sx, sy) {
  let m = maskCache.get(img);
  if (m) return m;
  const w = img.width, h = img.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), a = d.data, seen = new Uint8Array(w * h);
  const x0 = Math.floor(sx * w), y0 = Math.floor(sy * h), i0 = (y0 * w + x0) * 4, r0 = a[i0], g0 = a[i0 + 1], b0 = a[i0 + 2];
  // a see-through inside (transparent seed) floods the transparent pixels; else pixels of the seed's colour
  const clear = a[i0 + 3] < 128;
  const like = clear ? (i) => a[i * 4 + 3] < 128
    : (i) => a[i * 4 + 3] > 128 && Math.abs(a[i * 4] - r0) + Math.abs(a[i * 4 + 1] - g0) + Math.abs(a[i * 4 + 2] - b0) < 60;
  const stack = [y0 * w + x0]; let top = h, bot = 0, left = w, right = 0;
  while (stack.length) {
    const i = stack.pop();
    if (seen[i] || !like(i)) continue;
    seen[i] = 1;
    const x = i % w, y = (i - x) / w;
    if (y < top) top = y; if (y > bot) bot = y; if (x < left) left = x; if (x > right) right = x;
    if (x > 0) stack.push(i - 1); if (x < w - 1) stack.push(i + 1); if (y > 0) stack.push(i - w); if (y < h - 1) stack.push(i + w);
  }
  // fill each row between its first and last inside pixel, so glass shines inside are filled too
  const out = g.createImageData(w, h), span = [];
  for (let y = top; y <= bot; y++) {
    let l = -1, r = -1;
    for (let x = 0; x < w; x++) if (seen[y * w + x]) { if (l < 0) l = x; r = x; }
    span[y] = l < 0 ? 0 : r - l + 1;
    for (let x = l; l >= 0 && x <= r; x++) { const i = (y * w + x) * 4; out.data[i] = out.data[i + 1] = out.data[i + 2] = out.data[i + 3] = 255; }
  }
  // neck: going up from the bottom, the first row clearly narrower than the widest row (top of the bulb)
  let widest = 0, neck = top;
  for (let y = bot; y >= top; y--) { widest = Math.max(widest, span[y]); if (widest > 0 && span[y] < widest * 0.8) { neck = y + 1; break; } }
  const mask = document.createElement('canvas'); mask.width = w; mask.height = h; mask.getContext('2d').putImageData(out, 0, 0);
  m = { mask, top, bot: bot + 1, left, right: right + 1, neck };
  maskCache.set(img, m);
  return m;
}
// Draw `img` at (x, y, w, h) and paint `color` inside its dark part, only within the source rect (fx0..fx1, fy0..fy1).
const gaugeCanvas = document.createElement('canvas');
// A horizontal bar art stretched to an aspect (w/h) without stretching its round ends (3-slice). Cached.
const barCache = new WeakMap();
function stretchedBar(img, aspect) {
  let m = barCache.get(img); if (!m) barCache.set(img, m = new Map());
  const tw = Math.max(img.width, Math.round(img.height * aspect));
  let c = m.get(tw);
  if (c) return c;
  c = document.createElement('canvas'); c.width = tw; c.height = img.height;
  const g = c.getContext('2d'), cap = Math.min(img.height, Math.floor(img.width / 2) - 1), h = img.height;
  g.drawImage(img, 0, 0, cap, h, 0, 0, cap, h);
  g.drawImage(img, cap, 0, img.width - cap * 2, h, cap, 0, tw - cap * 2, h);
  g.drawImage(img, img.width - cap, 0, cap, h, tw - cap, 0, cap, h);
  m.set(tw, c);
  return c;
}
function drawGauge(img, inside, x, y, w, h, color, fx0, fy0, fx1, fy1) {
  ctx.drawImage(img, x, y, w, h);
  if (fx1 <= fx0 || fy1 <= fy0) return;
  gaugeCanvas.width = img.width; gaugeCanvas.height = img.height;
  const g = gaugeCanvas.getContext('2d');
  g.drawImage(inside.mask, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color; g.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
  g.globalCompositeOperation = 'source-atop';                   // shine only on the fill
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(fx0, fy0, fx1 - fx0, Math.max(1, (fy1 - fy0) * 0.15));   // a little shine
  ctx.drawImage(gaugeCanvas, x, y, w, h);
}
const PUFF = { w: 32, h: 28, cols: 4, frames: 13, fps: 30, pivot: [16, 16] };
const puffFallback = (() => { const c = document.createElement('canvas'); c.width = PUFF.w * PUFF.cols; c.height = PUFF.h * Math.ceil(PUFF.frames / PUFF.cols); const g = c.getContext('2d');
  for (let i = 0; i < PUFF.frames; i++) { const u = i / PUFF.frames, r = 3 + 8 * Math.sin(u * Math.PI); if (r < 1) continue;
    g.fillStyle = '#e8e4f4'; g.beginPath(); g.arc((i % PUFF.cols) * PUFF.w + PUFF.pivot[0], Math.floor(i / PUFF.cols) * PUFF.h + PUFF.pivot[1], r, 0, 7); g.fill(); }
  return c; })();
const fitDraw = (img) => (c, w, h) => {
  c.imageSmoothingEnabled = false;
  const sc = Math.min(w / img.width, h / img.height);
  c.drawImage(img, (w - img.width * sc) / 2, (h - img.height * sc) / 2, img.width * sc, img.height * sc);
};
const ASSETS = [
  ...EmberFoods.ORDER.map((k, i) => ({ key: 'food-' + k, label: `Food ${i + 1}: ${FOODS[k].name} (one picture, transparent; the game cuts the bites)`,
    size: `any scale (shown ${FOODS[k].w / FOOD_RES} game pixels wide)`, draw: fitDraw(FOODS[k].sprite) })),
  { key: 'upgrade-panel', label: 'Upgrade panel (empty: title bar on top, body below; the title, icon and button are added by the game, ⚙ shop.titleY / iconY / priceY place them)', size: 'about 760×884, any scale', draw: (c, w, h) => fitDraw(iconFallback('panel'))(c, w, h) },
  { key: 'upgrade-button', label: 'Upgrade buy button (green, empty; the price is added by the game)', size: 'wide, any scale', draw: (c, w, h) => fitDraw(iconFallback('button'))(c, w, h) },
  { key: 'fury-thermo', label: 'Fury thermometer (empty: the dark inside is found by the game and filled from the bulb up)', size: 'tall, any scale', draw: (c, w, h) => fitDraw(iconFallback('thermo'))(c, w, h) },
  { key: 'milestone-bar', label: 'Milestone progress bar (empty: the dark inside is found by the game and filled left to right)', size: 'wide, any scale', draw: (c, w, h) => fitDraw(iconFallback('bar'))(c, w, h) },
  { key: 'milestone-badge', label: 'Milestone badge: round frame, the food is drawn inside', size: 'square, any scale', draw: (c, w, h) => fitDraw(iconFallback('badge'))(c, w, h) },
  { key: 'icon-sword', label: 'Upgrade icon: sword (Attack)', size: 'square, any scale', draw: (c, w, h) => fitDraw(iconFallback('sword'))(c, w, h) },
  { key: 'icon-flame', label: 'Upgrade icon: flame (Auto speed, Auto attack)', size: 'square, any scale', draw: (c, w, h) => fitDraw(iconFallback('flame'))(c, w, h) },
  { key: 'icon-timer', label: 'Upgrade badge: timer, put on the top right of the food (Food rate) and flame (Auto speed) icons', size: 'square, any scale', draw: (c, w, h) => fitDraw(iconFallback('timer'))(c, w, h) },
  { key: 'coin', label: 'Coin spin: one horizontal strip of frames with transparent gaps between them (frame 1 = front, also used in the counter at the top)', size: 'any frame count and scale (front frame shown at ⚙ coin.size)', draw: (c, w, h) => fitDraw(coinFallback)(c, w, h) },
  { key: 'puff', label: 'Puff: sprite sheet of the cloud puff when a coin disappears (13 frames of 32×28, 4 per row, 30 fps)', size: '128×112', draw: (c, w, h) => fitDraw(puffFallback)(c, w, h) },
  { key: 'room', label: 'Room background (the living room)', size: `${room.PW}×${room.PH}, any scale (shown at 360×560)`, draw: fitDraw(room.base) },
  { key: 'roomLight', label: 'Room light: the bright pixels the fire throws on the room, added on top with a flickering opacity (transparent elsewhere). Leave it empty: it is then made from the room image', size: `${room.PW}×${room.PH}, same as the room`, draw: (c, w, h) => fitDraw(room.lightOf(assetImg('room')).both)(c, w, h) },
];
if (window.AssetPanel) {
  AssetPanel.init({
    storageKey: 'hungry-ember.assets',
    basePath: 'assets/',
    mount: canvas.parentElement,
    uploadUrl: 'https://github.com/Rudy-art-PomodoroGames/HTML-playable-pomodoro/upload/main/hungry-ember/assets',
    images: ASSETS,
    font: { family: 'GameFont', fallback: 'system-ui, sans-serif', files: ['Jersey10-Regular.ttf'] },   // pixel font Jersey 10 (OFL)
  });
}
const gameFont = () => (window.AssetPanel ? AssetPanel.fontStack : 'system-ui, sans-serif');
const assetImg = (key) => (window.AssetPanel && AssetPanel.image(key)) || null;
// A food's art (the Layer image in assets/food-<key>.png, one picture) becomes a strip of 4 frames
// (normal, bitten 1, 2, 3); the bites are cut by the game. Without the image: the pixel-built food.
const foodStrips = new WeakMap();
function foodImage(k) {
  const img = assetImg('food-' + k);
  if (!img) return FOODS[k].strip;
  let st = foodStrips.get(img);
  if (!st) foodStrips.set(img, st = EmberFoods.strip(img));
  return st;
}

// Draw one food frame centred at (x, y). `px` = size of one game pixel, `scale` shrinks it (pile),
// `frame` 0..3 = bite stage, `white` = hit flash. Each food keeps its own size (tin can small, meteorite big).
const uiRot = (k) => ((CONFIG.uiAngle && CONFIG.uiAngle[k]) || 0) * Math.PI / 180;   // a food's tilt in the UI
function drawFood(k, x, y, px, rot, frame = 0, scale = 1, white = false) {
  const img = foodImage(k);
  const fw = img.width / FOOD_FRAMES, fh = img.height;
  const lw = (FOODS[k].w / FOOD_RES) * px * scale, lh = (fh / fw) * lw;
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(white ? whiteOf(img) : img, Math.min(FOOD_FRAMES - 1, frame) * fw, 0, fw, fh, -lw / 2, -lh / 2, lw, lh);
  ctx.restore();
}
// Size of a food compared to the log (for colliders), from its biggest side.
const foodSize = (k) => { const img = foodImage(k), h = FOODS[k].w * img.height / (img.width / FOOD_FRAMES); return Math.max(FOODS[k].w, h) / REF_W; };

// ---- Haptics -------------------------------------------------------------------
// Android: navigator.vibrate. iPhone (any browser, they all use Safari's engine): there is
// no vibration API, but clicking a <label> around an <input type=checkbox switch> plays
// the system haptic tick (iOS 18+). iPhone only allows it from a completed tap (a "click"
// event), not from "finger down", so the iPhone tick is fired from the click handler below.
const canVibrate = typeof navigator.vibrate === 'function';
function iosTick() {
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  document.head.removeChild(label);
}
function haptic(ms) {
  if (!CONFIG.haptics.on) return;
  if (canVibrate) { try { navigator.vibrate(ms); } catch (e) { /* not allowed yet */ } return; }
  iosTick();   // only plays when called during a completed tap
}

// ---- Feeding ------------------------------------------------------------------

let count = 0;
let furyMeter = 0, furyOn = false, furyT = 0, furyEaten = 0, furyMix = 0;   // Fury bar (0..100), timer, eaten during Fury, look blend
const logs = [];    // food flying in from the screen edges
const pile = [];    // food in the mouth, oldest first: { x, y, vx, vy, rot, vr, hp, blink }
let combo = 0, comboPop = 0, comboFade = 0;   // Perfects in a row (a piece landing without a Perfect breaks it)
const popups = [];  // floating texts: "+1", "Perfect!"
const rings = [];   // Perfect rings
let press = 0;      // button press animation (1 = just pressed)
let idleT = 0;      // time since the last idle burn
const levels = { att: 0, food: 0, autoTime: 0, autoAtt: 0 };   // upgrade levels bought

// ---- Save -------------------------------------------------------------------------
// The progress (coins, upgrade levels, current food, milestone progress, Fury bar) is kept as JSON in
// this browser, saved every 2 s and when the page is hidden, and loaded on start. ⚙ → Reset progress clears it.
const SAVE_KEY = 'hungry-ember.save';
let saveBlocked = false;                  // true while an imported save is being loaded
function saveProgress() {
  if (saveBlocked) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, count, levels, stage, stageEaten, furyMeter, ...(window.Forge ? Forge.save() : {}) })); } catch (e) {}
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
// ⚙ → Export save: downloads the progress as a JSON file. Import save: loads such a file and restarts with it.
function exportSave() {
  saveProgress();
  const blob = new Blob([localStorage.getItem(SAVE_KEY) || '{}'], { type: 'application/json' });
  const a = document.createElement('a'), d = new Date(), p2 = (n) => String(n).padStart(2, '0');
  a.href = URL.createObjectURL(blob);
  a.download = `hungry-ember-save-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importSave() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json,application/json';
  input.onchange = async () => {
    const f = input.files && input.files[0]; if (!f) return;
    let d = null;
    try { d = JSON.parse(await f.text()); } catch (e) {}
    if (!d || typeof d !== 'object' || !('count' in d)) { alert('This file is not a Hungry Forge save.'); return; }
    saveBlocked = true;                                            // don't overwrite it on the way out
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
    location.reload();
  };
  input.click();
}
(function loadProgress() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
  if (!d) return;
  if (Number.isFinite(d.count)) count = d.count;
  for (const k in levels) if (d.levels && Number.isFinite(d.levels[k])) levels[k] = d.levels[k];
  if (Number.isFinite(d.stage)) stage = Math.max(1, Math.min(8, Math.round(d.stage)));
  if (Number.isFinite(d.stageEaten)) stageEaten = d.stageEaten;
  if (Number.isFinite(d.furyMeter)) furyMeter = Math.max(0, Math.min(99, d.furyMeter));
})();
// Sound on/off: the player's choice, kept apart from the progress save (Reset progress keeps it).
const SOUND_KEY = 'hungry-ember.sound';
function setSound(on) {
  CONFIG.sound.on = on;
  try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch (e) {}
  if (window.sfxUpdate) sfxUpdate();          // the fire loop goes quiet / comes back right away
  if (on) sfx('button');
}
try { const v = localStorage.getItem(SOUND_KEY); if (v !== null) CONFIG.sound.on = v === '1'; } catch (e) {}
setInterval(saveProgress, 2000);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveProgress(); });
window.addEventListener('pagehide', saveProgress);
let pressIdx = -1;  // which upgrade panel is pressed
const hits = [];    // damage texts: "ATT" + value
const coins = [];   // coins bouncing on screen: { x, y, vx, vy, a, age, rest }
const puffs = [];   // cloud puffs: { x, y, age }
let nextArrival = 0.6;
let lastMouthScreen = null;

// The row of 4 upgrade panels at the bottom: its centre and size, and each panel's rectangle.
const ALL_UPGRADES = ['att', 'food', 'autoTime', 'autoAtt'];
// The panels shown at the bottom: every upgrade not hidden in ⚙ (upgrades.<name>.hidden). A hidden one keeps its level and effect.
const shopKeys = () => ALL_UPGRADES.filter((k) => !CONFIG.upgrades[k].hidden);
const panelImg = () => assetImg('upgrade-panel') || iconFallback('panel');
function buttonPos() {
  const s = CONFIG.shop, h = s.height;
  const n = shopKeys().length;
  const navUp = window.Forge ? Forge.navH() : 0;             // the bottom bar pushes the panels up
  return { x: W / 2, y: H - navUp - s.bottomGap - h / 2, w: s.width * n + s.gap * (n - 1), h };
}
function panelRect(i) {
  const s = CONFIG.shop, b = buttonPos();
  return { x: b.x - b.w / 2 + i * (s.width + s.gap), y: b.y - b.h / 2, w: s.width, h: b.h };
}
// Upgrade effects and prices.
// Knife perks (forge.js): total bonus of the forged knives on one stat (0.1 = +10%).
const perk = (s) => (window.Forge ? Forge.bonus(s) : 0);
const tapBase = () => CONFIG.chewDamage * CONFIG.upgrades.att.mult ** levels.att;
const autoBase = () => CONFIG.idle.damage * CONFIG.upgrades.autoAtt.mult ** levels.autoAtt;
const tapDamage = () => tapBase() * (1 + perk('tap')) * (1 + perk('all'));
const autoDamage = () => autoBase() * (1 + perk('auto')) * (1 + perk('all'));
const num = (v) => String(Math.round(v * 100) / 100);   // any number as text: at most 2 decimals (1.21)
const autoEveryBase = () => { const u = CONFIG.upgrades.autoTime; return CONFIG.idle.every > 0 ? Math.max(u.min, CONFIG.idle.every * u.mult ** levels.autoTime) : 0; };
const autoEvery = () => autoEveryBase() / (1 + perk('speed'));
const furyDuration = () => CONFIG.fury.duration + perk('furyTime');
const foodMult = () => CONFIG.upgrades.food.mult ** levels.food;
const price = (k) => Math.round(CONFIG.upgrades[k].base * CONFIG.upgrades[k].growth ** levels[k]);
// What an upgrade does now and after one more level, as text ("3 > 4", "1.5s > 1.4s").
const secs = (v) => `${Math.round(v * 100) / 100}s`;
function upgradeValues(k) {
  const u = CONFIG.upgrades, L = levels[k], f = CONFIG.food;
  const pt = (1 + perk('tap')) * (1 + perk('all')), pa = (1 + perk('auto')) * (1 + perk('all'));   // knife perks included
  if (k === 'att') return [num(CONFIG.chewDamage * u.att.mult ** L * pt), num(CONFIG.chewDamage * u.att.mult ** (L + 1) * pt)];
  if (k === 'autoAtt') return [num(CONFIG.idle.damage * u.autoAtt.mult ** L * pa), num(CONFIG.idle.damage * u.autoAtt.mult ** (L + 1) * pa)];
  if (k === 'food') { const avg = (f.minDelay + f.maxDelay) / 2; return [secs(avg * u.food.mult ** L), secs(avg * u.food.mult ** (L + 1))]; }
  const ev = (l) => Math.max(u.autoTime.min, CONFIG.idle.every * u.autoTime.mult ** l) / (1 + perk('speed'));
  return [secs(ev(L)), secs(ev(L + 1))];
}
function buy(i) {
  const k = shopKeys()[i], p = price(k);
  if (count < p) return false;                                  // greyed out: no bounce
  pressIdx = i; press = 1;
  count -= p; levels[k]++;
  const r = panelRect(i);
  popup('UP!', r.x + r.w / 2, r.y - 6);
  return true;
}
const rand = (a, b) => a + Math.random() * Math.max(0, b - a);

// Food arrives on its own, from a random point on the left, right or top edge.
// Which food is thrown: every food reached so far (milestones add one, never remove one).
// The newest has `food.newShare` of the throws, the older ones share the rest equally.
function pickKind() {
  const n = Math.max(1, Math.min(8, Math.round(stage))), sh = CONFIG.food.newShare;
  if (n === 1) return stageKey(1);
  if (sh > 0 && Math.random() < sh) return stageKey(n);
  return stageKey(1 + Math.floor(Math.random() * (sh > 0 ? n - 1 : n)));
}
function throwLog() {
  const side = Math.floor(Math.random() * 3), m = 24;
  const sx = side === 0 ? -m : side === 1 ? W + m : 20 + Math.random() * (W - 40);
  const sy = side === 2 ? -m : 40 + Math.random() * (H * 0.55);
  const tc = CONFIG.throw;
  logs.push({
    kind: pickKind(), sx, sy, x: sx, y: sy, t: 0,
    dur: rand(tc.minTime, tc.maxTime), arc: rand(tc.arcMin, tc.arcMax),
    rot: Math.random() * Math.PI * 2, spin: (Math.random() * 2 - 1) * tc.spin,
  });
}

// The mouth on screen: centre, and the pile area behind it (only seen through the mouth).
function mouthScreen() {
  const o = fire.origin(FIRE_X, FIRE_Y);
  const [mx, my, mrx] = fire.mouthBox;
  const x = o.ox + (mx + 0.5) * o.s, y = o.oy + (my + 0.5) * o.s;
  const rx = Math.max(10, CONFIG.fire.mouthW * CONFIG.fire.bodyRadius * CONFIG.fire.width * CONFIG.fire.pixelScale) * CONFIG.food.pileZone;
  const ry = rx * 0.75;
  return { o, x, y, zx: x, zy: y + ry * CONFIG.food.pileY, rx, ry };
}

function popup(text, x, y, big) {
  if (furyOn) for (let i = popups.length - 1; i >= 0; i--) if (popups[i].text === text) popups.splice(i, 1);   // mashing: newest only, no pile-up
  popups.push({ text, x, y, age: 0, big: !!big });
}

// Damage text near the mouth: "ATT" with the damage under it (never "-HP": the fire is not the one losing HP).
function hit(v, m, tap = false) {
  const a = CONFIG.att;
  hits.push({ v, tap, x: m.x + (Math.random() * 2 - 1) * a.spread, y: m.y + a.y, age: 0 });
}
// One food eaten: progress to the next milestone; reaching it switches the arriving food.
function foodEaten() {
  if (stage >= 8) return;
  const need = CONFIG.milestones.need[stage - 1] || 1;
  if (++stageEaten >= need) {
    stage++; stageEaten = 0;
    popup(`NEW FOOD: ${FOODS[stageKey()].name}!`, W / 2, H * 0.3, true);
  }
}
// A coin spat out of the mouth, bouncing on the screen sides and on a floor above the button.
function spawnCoin(m, v, kind) {
  foodEaten();
  const c = CONFIG.coin;
  while (coins.length >= Math.max(1, c.max)) coinPuff(coins.shift());
  const ang = -Math.PI / 2 + (Math.random() * 2 - 1) * c.spread, sp = c.speed * rand(0.8, 1.15);
  coins.push({ v, x: m.x, y: m.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, a: Math.random() * 6, age: 0, rest: false });
  sfx('coin');
  if (kind) spawnIngot(m, kind, ang);
}
// The object's metal comes out as an ingot (more in Fury), thrown to the other side from the coin.
const ingotDrops = [];
function spawnIngot(m, kind, coinAng) {
  const g = CONFIG.ingot, n = Math.round(g.perObject * (furyOn ? g.furyMult : 1));
  if (n <= 0 || !window.Forge) return;
  Forge.addIngot(kind, n);
  while (ingotDrops.length >= 12) ingotDrops.shift();
  const side = Math.cos(coinAng) > 0 ? -1 : 1;
  const ang = -Math.PI / 2 + side * Math.random() * g.spread, sp = g.speed * rand(0.8, 1.15);
  ingotDrops.push({ kind, n, x: m.x, y: m.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, a: 0, age: 0, rest: false });
}
function updateIngots(dt) {
  const c = CONFIG.coin, g = CONFIG.ingot, r = g.size / 2, floor = buttonPos().y - c.floorGap - r;
  for (let i = ingotDrops.length - 1; i >= 0; i--) {
    const k = ingotDrops[i];
    k.age += dt;
    if (k.age >= g.life) { ingotDrops.splice(i, 1); puffs.push({ x: k.x, y: k.y, age: 0 }); popup(`+${num(k.n)}`, k.x, k.y - 10); continue; }
    if (k.rest) continue;
    k.vy += c.gravity * dt; k.x += k.vx * dt; k.y += k.vy * dt;
    k.a += k.vx * dt * 0.05;
    if (k.x < r) { k.x = r; k.vx = Math.abs(k.vx) * c.bounce; }
    if (k.x > W - r) { k.x = W - r; k.vx = -Math.abs(k.vx) * c.bounce; }
    if (k.y > floor) {
      k.y = floor; k.vy = -Math.abs(k.vy) * c.bounce; k.vx *= c.friction; k.a *= 0.5;
      if (Math.abs(k.vy) < 40) { k.vy = 0; if (Math.abs(k.vx) < 8) { k.rest = true; k.a = 0; } }
    }
  }
}
function drawIngots() {
  if (!window.Forge) return;
  const s = CONFIG.ingot.size;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  for (const k of ingotDrops) {
    const im = Forge.ingotImage(k.kind); if (!im) continue;
    const z = snapPx(Math.max(1, Math.round(s / im.width))), w = im.width * z, h = im.height * z;   // whole pixel scale (x2: the room's pixel size)
    ctx.drawImage(im, snapPos(k.x - w / 2), snapPos(k.y - h / 2), w, h);   // no rotation: stays pixel perfect
  }
  ctx.restore();
}
// A coin vanishes: a cloud puff, and its "+value" pops up right there.
function coinPuff(k) {
  puffs.push({ x: k.x, y: k.y, age: 0 });
  popup(`+${Math.max(1, Math.round(k.v))}`, k.x, k.y - 10);
}
function updateCoins(dt) {
  const c = CONFIG.coin, r = c.size / 2, b = buttonPos();
  const floor = b.y - c.floorGap - r;          // floor: the middle of the Chew button
  for (let i = coins.length - 1; i >= 0; i--) {
    const k = coins[i];
    k.age += dt;
    if (k.age >= c.life) { coins.splice(i, 1); coinPuff(k); continue; }
    if (k.rest) continue;
    k.vy += c.gravity * dt;
    k.x += k.vx * dt; k.y += k.vy * dt;
    k.a += c.spin * dt * Math.min(1, Math.hypot(k.vx, k.vy) / 200);
    if (k.x < r) { k.x = r; k.vx = Math.abs(k.vx) * c.bounce; }
    if (k.x > W - r) { k.x = W - r; k.vx = -Math.abs(k.vx) * c.bounce; }
    if (k.y > floor) {
      if (k.vy > 150) sfx('bounce', Math.min(1, k.vy / 700));
      k.y = floor; k.vy = -Math.abs(k.vy) * c.bounce; k.vx *= c.friction;
      if (Math.abs(k.vy) < 40) { k.vy = 0; if (Math.abs(k.vx) < 8) { k.rest = true; k.a = Math.round(k.a / Math.PI) * Math.PI; } }
    }
  }
  for (let i = puffs.length - 1; i >= 0; i--) if ((puffs[i].age += dt) >= PUFF.frames / PUFF.fps) puffs.splice(i, 1);
  for (let i = hits.length - 1; i >= 0; i--) if ((hits[i].age += dt) >= CONFIG.att.life) hits.splice(i, 1);
}
function drawCoins() {
  const c = CONFIG.coin, img = assetImg('coin') || coinFallback, sh = coinFrames(img);
  ctx.save();
  for (const k of coins) {
    const n = sh.frames.length, f = ((Math.floor((k.a / (Math.PI * 2)) * n) % n) + n) % n;   // spin = flip through the frames
    drawCoinFrame(img, sh, f, k.x, k.y, c.size);
  }
  const sheet = assetImg('puff') || puffFallback, ps = CONFIG.puff.scale;
  ctx.imageSmoothingEnabled = false;
  for (const p of puffs) {
    const f = Math.min(PUFF.frames - 1, Math.floor(p.age * PUFF.fps));
    ctx.drawImage(sheet, (f % PUFF.cols) * PUFF.w, Math.floor(f / PUFF.cols) * PUFF.h, PUFF.w, PUFF.h,
      Math.round(p.x - PUFF.pivot[0] * ps), Math.round(p.y - PUFF.pivot[1] * ps), PUFF.w * ps, PUFF.h * ps);
  }
  ctx.restore();
}
function drawHits() {
  const a = CONFIG.att;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of hits) {
    const k = t.age / Math.max(0.01, a.life), y = t.y - k * a.rise, pop = k < 0.12 ? 1 + (0.12 - k) * 3 : 1;
    ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    const col = t.tap ? a.tapColor : a.color;
    pixelText('ATT', t.x, y - a.valueSize * 0.55, Math.round(a.size * pop), col, CONFIG.textOutline, 1.5);
    pixelText(num(t.v), t.x, y + a.size * 0.35, Math.round(a.valueSize * pop), col, CONFIG.textOutline, 2);
  }
  ctx.restore();
}

// Adds a swallowed piece's value (× during Fury) and fills the Fury bar (not for idle burns). Returns the value.
function gain(perfect, kind, fills = true) {
  const v = CONFIG.foods[kind].value * (1 + perk('coins')) * (furyOn ? CONFIG.fury.valueMult + perk('furyCoins') : 1);
  count += v;
  if (furyOn) furyEaten += v;
  else if (fills) {
    furyMeter = Math.min(100, furyMeter + (perfect ? CONFIG.fury.perPerfect : CONFIG.fury.perSwallow) * (1 + perk('furyCharge')));
    if (furyMeter >= 100) startFury();
  }
  return v;
}

function startFury() {
  furyOn = true; furyMeter = 100; furyT = furyDuration(); furyEaten = 0;
  nextArrival = 0;
  popup('FURY!', W / 2, H * 0.3, true);
  sfx('fury');
}

// End of Fury: a big burp pays the bonus, the bar resets, normal play resumes.
function endFury() {
  furyOn = false; furyMeter = 0; furyT = 0;
  const bonus = Math.round(furyEaten * CONFIG.fury.bonusMult);
  count += bonus;
  const m = mouthScreen();
  popups.length = 0;                                            // clear the mashing popups for the burp
  fire.burp(CONFIG.fury.burpOpen, CONFIG.fury.burpScale);
  sfx('glurp', 1.2);
  rings.push({ age: 0 });
  popup('BURP!', m.x, m.y - 90, true);
  if (bonus > 0) popup(`+${Math.round(bonus)}`, m.x, m.y - 60);
  if (CONFIG.haptics.onSwallow && canVibrate) haptic(CONFIG.haptics.swallowMs * 3);
  nextArrival = rand(CONFIG.food.minDelay, CONFIG.food.maxDelay) * foodMult();
}

function swallowPiece(m, label, kind) {
  const v = gain(label === 'Perfect!', kind);
  if (label) popup(label, m.x, m.y - 70, true);
  spawnCoin(m, v, kind);
  fire.swallow();
  sfx('glurp');
  if (CONFIG.haptics.onSwallow && canVibrate) haptic(CONFIG.haptics.swallowMs);
}

// A tap on the Chew button: chomp; damage the oldest piece; Perfect if a piece is arriving.
function chewTap() {
  const m = mouthScreen();
  fire.chomp();
  sfx('chew');
  if (furyOn) { furyTap(m); return; }
  // Shake the pile.
  for (const p of pile) {
    p.vy -= CONFIG.food.kick * rand(0.5, 1.1);
    p.vx += (Math.random() - 0.5) * CONFIG.food.kick * 0.6;
    p.vr += (Math.random() - 0.5) * 6;
  }
  // Perfect: a flying piece right at the mouth is swallowed at once.
  let best = -1, bestD = CONFIG.perfectRadius * (1 + perk('perfect'));
  logs.forEach((L, i) => { const d = Math.hypot(L.x - m.x, L.y - m.y); if (d <= bestD) { bestD = d; best = i; } });
  if (best >= 0) {
    const L = logs.splice(best, 1)[0];
    swallowPiece(m, 'Perfect!', L.kind);
    rings.push({ age: 0 });                                     // luminous ring popping around the flame
    combo++; if (combo >= 2) { comboPop = 1; comboFade = 1; }
  }
  // Normal chew on the oldest piece in the mouth.
  const p = pile[0];
  if (p) {
    const d = tapDamage();
    p.hp -= d;
    p.blink = 0.12;
    hit(d, m, true);
    if (p.hp <= 0) {
      pile.shift();
      if (best < 0) swallowPiece(m, undefined, p.kind);
      else spawnCoin(m, gain(false, p.kind), p.kind);
    }
  }
}

// Fury tap: no timing, every tap is a Perfect and swallows the current piece at once (mashing allowed).
function furyTap(m) {
  let kind;
  if (pile.length) kind = pile.shift().kind;
  else {
    let best = -1, bestD = Infinity;                           // nothing in the mouth yet: the closest piece on its way
    logs.forEach((L, i) => { const d = Math.hypot(L.x - m.x, L.y - m.y); if (d < bestD) { bestD = d; best = i; } });
    if (best < 0) return;
    kind = logs.splice(best, 1)[0].kind;
  }
  swallowPiece(m, 'Perfect!', kind);
  rings.push({ age: 0 });
}

let lastCheatTap = 0, lastCheatSize = -1;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) * W) / r.width, y = ((e.clientY - r.top) * H) / r.height;
  // Cheat: double-tap the invisible top-left square to show/hide ⚙, 🎨 and the perf specs.
  if (x < CONFIG.cheat.size && y < CONFIG.cheat.size) {
    const now = performance.now() / 1000;
    if (now - lastCheatTap < CONFIG.cheat.doubleTapTime) { lastCheatTap = 0; document.body.classList.toggle('tools-on'); }
    else lastCheatTap = now;
    return;
  }
  if (!introState().done) return;                              // loading intro: no taps
  if (infoKey) { infoKey = null; sfx('button'); return; }                    // the info popup is open: any tap closes it
  if (window.Forge && Forge.tap(x, y)) return;                // bottom bar and the FORGE page
  { const r = menuRect(); if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { infoKey = 'menu'; sfx('button'); return; } }   // menu card
  { const r = soundRect(); if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { setSound(!CONFIG.sound.on); return; } }   // sound on / off
  // Upgrade panels at the bottom: the title opens the info popup, the rest buys; a tap anywhere else chews.
  for (let i = 0; i < shopKeys().length; i++) {
    const p = panelRect(i);
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h * CONFIG.shop.titleTap) { infoKey = shopKeys()[i]; sfx('button'); return; }
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
      if (buy(i)) { sfx('button'); if (CONFIG.haptics.onTap && canVibrate) haptic(CONFIG.haptics.tapMs); }
      return;
    }
  }
  if (y >= buttonPos().y - buttonPos().h / 2) return;            // between / below the panels: nothing
  chewTap();
  if (CONFIG.haptics.onTap && canVibrate) haptic(CONFIG.haptics.tapMs);
});

// Pile physics, in screen units relative to the pile area: gravity, walls, pieces pushing
// each other, and lag when the flame moves.
function updatePile(dt, m) {
  const fc = CONFIG.food;
  const n = Math.min(pile.length, fc.maxShown);
  const pr = LOG_GW * CONFIG.fire.pixelScale * fc.pileSize * 0.34;   // piece radius for collisions
  if (lastMouthScreen) {
    const dx = m.zx - lastMouthScreen[0], dy = m.zy - lastMouthScreen[1];
    for (let i = 0; i < n; i++) { pile[i].x -= dx * fc.sway; pile[i].y -= dy * fc.sway; }
  }
  lastMouthScreen = [m.zx, m.zy];
  for (let i = 0; i < n; i++) {
    const p = pile[i];
    p.vy += fc.gravity * dt;
    p.vx *= Math.exp(-2 * dt); p.vr *= Math.exp(-3 * dt);
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.blink > 0) p.blink -= dt;
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = pile[i], b = pile[j];
      let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= pr * 2) continue;
      if (d === 0) { dx = Math.random() - 0.5; dy = -1; d = Math.hypot(dx, dy); }
      const push = (pr * 2 - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rv < 0) { a.vx += nx * rv * 0.5; a.vy += ny * rv * 0.5; b.vx -= nx * rv * 0.5; b.vy -= ny * rv * 0.5; a.vr += rv * 0.01; }
    }
    // Walls: an ellipse.
    const ix = m.rx - pr, iy = m.ry - pr;
    for (let i = 0; i < n; i++) {
      const p = pile[i];
      const e = (p.x / ix) ** 2 + (p.y / iy) ** 2;
      if (e > 1) {
        const k = 1 / Math.sqrt(e);
        p.x *= k; p.y *= k;
        let nx = p.x / (ix * ix), ny = p.y / (iy * iy);
        const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        const vn = p.vx * nx + p.vy * ny;
        if (vn > 0) { p.vx -= (1 + fc.bounce) * vn * nx; p.vy -= (1 + fc.bounce) * vn * ny; }
      }
    }
  }
}

// Idle burn: the flame hurts the oldest piece in its mouth on its own. Never fills the Fury bar.
function idleBurn(dt) {
  const dmg = autoDamage(), every = autoEvery();
  if (!(dmg > 0) || !(every > 0)) { idleT = 0; return; }
  idleT += dt;
  while (idleT >= every) {
    idleT -= every;
    const p = pile[0];
    if (!p) { idleT = 0; return; }                                // nothing to burn: wait for food
    p.hp -= dmg;
    p.blink = Math.max(p.blink || 0, 0.08);
    const m = mouthScreen();
    hit(dmg, m);
    if (p.hp <= 0) {
      pile.shift();
      const v = gain(false, p.kind, false);
      spawnCoin(m, v, p.kind);
      fire.swallow();
    }
  }
}

function updateFeeding(dt) {
  press = Math.max(0, press - dt * 6);
  idleBurn(dt);
  updateCoins(dt);
  updateIngots(dt);
  // Arrivals: on their own, at random intervals. Tapping never spawns food.
  nextArrival -= dt;
  if (nextArrival <= 0) {
    throwLog();
    nextArrival = furyOn ? Math.max(0.03, CONFIG.fury.foodDelay) : rand(CONFIG.food.minDelay, CONFIG.food.maxDelay) * foodMult();   // Fury: nonstop
  }
  // Fury: the bar drains as a timer; the look (size, heat, shake, tint) blends in and out.
  if (furyOn) { furyT -= dt; if (furyT <= 0) endFury(); }
  const fc = CONFIG.fury;
  fire.setFuryFace(furyOn);                                     // >o< during Fury
  furyMix = Math.max(0, Math.min(1, furyMix + (furyOn ? 1 : -1) * dt / Math.max(0.01, fc.blendTime)));
  fire.setBoost(1 + (fc.scale - 1) * furyMix, (Math.random() * 2 - 1) * fc.shake * furyMix, (Math.random() * 2 - 1) * fc.shake * furyMix, fc.brightness * furyMix);
  const m = mouthScreen();
  const obstacles = [];
  for (let i = logs.length - 1; i >= 0; i--) {
    const L = logs[i];
    L.t += dt;
    const u = Math.min(1, L.t / L.dur);
    const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;          // slightly eased, still fast at the end
    L.x = L.sx + (m.x - L.sx) * e;                              // homes in on the mouth as the fire sways
    L.y = L.sy + (m.y - L.sy) * e - L.arc * 4 * u * (1 - u);
    L.rot += L.spin * dt;
    if (u >= 1) {
      // Arrived: into the mouth, on top of the pile. No queue outside: the mouth is never full.
      logs.splice(i, 1);
      fire.arrive();                                            // feedback: mouth opens, flame pops and dips
      if (!furyOn) combo = 0;                                     // missed the Perfect: the combo ends
      pile.push({ x: rand(-8, 8), y: -m.ry * 0.7, vx: rand(-30, 30), vy: 60, rot: L.rot, vr: rand(-3, 3), kind: L.kind, hp: CONFIG.foods[L.kind].hp, blink: 0 });
      continue;
    }
    obstacles.push({ x: (L.x - m.o.ox) / m.o.s, y: (L.y - m.o.oy) / m.o.s, r: CONFIG.throw.colliderRadius * foodSize(L.kind) });
  }
  fire.setObstacles(obstacles);
  updatePile(dt, m);
  // The more it holds, the fuller and puffier it looks (eased).
  const targetPuff = Math.min(CONFIG.food.maxPuff, pile.length * CONFIG.food.puffPerPiece);
  puffNow += (targetPuff - puffNow) * Math.min(1, dt * 4);
  fire.setPuff(puffNow);
  for (let i = popups.length - 1; i >= 0; i--) {
    popups[i].age += dt;
    if (popups[i].age > 0.9) popups.splice(i, 1);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    rings[i].age += dt;
    if (rings[i].age > CONFIG.perfectRing.time) rings.splice(i, 1);
  }
}
let puffNow = 0;

// Perfect: a glowing ring that pops out around the flame, grows and fades.
function drawRings() {
  if (!rings.length) return;
  const pr = CONFIG.perfectRing, fw = CONFIG.fire.width * CONFIG.fire.pixelScale;
  const cx = FIRE_X, cy = FIRE_Y - CONFIG.fire.height * CONFIG.fire.pixelScale * 0.42;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const r of rings) {
    const k = r.age / pr.time, e = 1 - (1 - k) * (1 - k);    // fast out, slowing down
    const rad = fw * (pr.startSize + (pr.endSize - pr.startSize) * e);
    ctx.globalAlpha = (1 - k) * pr.brightness;
    ctx.strokeStyle = pr.color;
    ctx.shadowColor = pr.color; ctx.shadowBlur = 18;
    ctx.lineWidth = pr.width * (1 - k * 0.7);
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = (1 - k) * pr.brightness * 0.9;            // a thin white core inside it
    ctx.strokeStyle = '#ffffff'; ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1, pr.width * 0.3 * (1 - k));
    ctx.stroke();
  }
  ctx.restore();
}

// The pile, seen only through the mouth: clipped to the mouth's own pixels.
function drawPile() {
  const runs = fire.mouthRuns;
  if (!pile.length) return;
  const m = mouthScreen(), o = m.o;
  ctx.save();
  ctx.beginPath();
  if (fire.mouthClip && fire.mouthClip(ctx)) { /* smooth face: its own mouth shape */ }
  else { if (!runs.length) { ctx.restore(); return; }
  const fs = o.s / (fire.faceRes || 1);           // mouthRuns are in face-layer pixels
  for (const [y, x0, x1] of runs) ctx.rect(o.ox + x0 * fs, o.oy + y * fs, (x1 - x0 + 1) * fs, fs);
  }
  ctx.clip();
  const n = Math.min(pile.length, CONFIG.food.maxShown);
  for (let i = n - 1; i >= 0; i--) {            // oldest drawn last, on top
    const p = pile[i];
    const stage = Math.max(0, Math.min(3, Math.floor((1 - p.hp / CONFIG.foods[p.kind].hp) * 4)));
    drawFood(p.kind, m.zx + p.x, m.zy + p.y, CONFIG.fire.pixelScale, p.rot, stage, CONFIG.food.pileSize, p.blink > 0);
  }
  ctx.restore();
}

// ---- Drawing --------------------------------------------------------------------

function outlinedText(text, x, y, size, fill) {
  pixelText(text, x, y, size, fill, CONFIG.textOutline, Math.max(1, Math.round(size / 13)));
}

// Text in the pixel font with a hard 1-step outline (no soft stroke), like pixel UI text.
function pixelText(text, x, y, size, fill, outline, step, weight = 400) {
  ctx.font = `${weight} ${size}px ${gameFont()}`;
  ctx.fillStyle = outline;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 2], [-1, 2], [1, 2]]) ctx.fillText(text, x + dx * step, y + dy * step);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
// The 4 upgrade panels: panel art, title, icon (with a timer or ATT badge), price with a coin in the green button.
function drawShop() {
  const s = CONFIG.shop, img = panelImg();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  shopKeys().forEach((k, i) => {
    const r = panelRect(i), sink = i === pressIdx ? Math.round(press * s.pressDepth) : 0, y = r.y;
    const pr = price(k);
    ctx.imageSmoothingEnabled = img.width > r.w * 1.5;
    // 3-slice: the panel art's top (title bar) and bottom keep their shape, only the middle stretches
    const iw = img.width, ih = img.height, nh = r.w * ih / iw, t = 0.3, bt = 0.2;
    ctx.drawImage(img, 0, 0, iw, ih * t, r.x, y, r.w, nh * t);
    ctx.drawImage(img, 0, ih * t, iw, ih * (1 - t - bt), r.x, y + nh * t, r.w, r.h - nh * (t + bt));
    ctx.drawImage(img, 0, ih * (1 - bt), iw, ih * bt, r.x, y + r.h - nh * bt, r.w, nh * bt);
    const cx = r.x + r.w / 2;
    pixelText(CONFIG.upgrades[k].title, cx, y + r.h * s.titleY, s.titleSize, '#ffffff', CONFIG.textOutline, 1);
    // icon
    const is = r.w * s.iconSize, iy = y + r.h * s.iconY, bs = is * s.badgeSize;
    const icon = (key) => { const im = assetImg(key) || iconFallback(key.replace('icon-', '')); const k2 = Math.min(is / im.width, is / im.height);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(im, cx - im.width * k2 / 2, iy - im.height * k2 / 2, im.width * k2, im.height * k2); };
    const timer = () => { const im = assetImg('icon-timer') || iconFallback('timer'), k2 = bs / Math.max(im.width, im.height);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(im, cx + is / 2 - im.width * k2 * 0.7, iy - is / 2 - im.height * k2 * 0.25, im.width * k2, im.height * k2); };
    if (k === 'att') icon('icon-sword');
    else if (k === 'food') { const sk = stageKey(); drawFood(sk, cx, iy, is / 12 / Math.max(1, foodSize(sk) ** 0.5), uiRot(sk)); timer(); }
    else { icon('icon-flame'); if (k === 'autoTime') timer(); else pixelText('ATT', cx + is / 2 - bs * 0.3, iy - is / 2 + bs * 0.25, Math.round(bs * 0.7), '#ffffff', CONFIG.textOutline, 1); }
    // "now > next": smaller than the price, the next value bigger and coloured
    const [now, nxt] = upgradeValues(k), vy = y + r.h * s.valueY, arrow = ' > ';
    ctx.font = `400 ${s.valueSize}px ${gameFont()}`;
    const w1 = ctx.measureText(now + arrow).width;
    ctx.font = `400 ${s.nextSize}px ${gameFont()}`;
    const w2 = ctx.measureText(nxt).width, vx = cx - (w1 + w2) / 2;
    ctx.textAlign = 'left';
    pixelText(now + arrow, vx, vy, s.valueSize, '#ffffff', CONFIG.textOutline, 1);
    pixelText(nxt, vx + w1, vy, s.nextSize, s.nextColor, CONFIG.textOutline, 1);
    ctx.textAlign = 'center';
    // green button, grey if too expensive (sinks when tapped), then the price on it: coin + number
    const bi = assetImg('upgrade-button') || iconFallback('button'), bw = r.w * s.buttonWidth, bh = bw * bi.height / bi.width;
    const py = y + r.h * s.priceY + sink;
    ctx.imageSmoothingEnabled = bi.width > bw * 1.5;
    ctx.drawImage(count >= pr ? bi : greyOf(bi), cx - bw / 2, py - bh / 2, bw, bh);   // grey when you can't afford it
    const ci = assetImg('coin') || coinFallback, txt = String(pr);
    ctx.font = `400 ${s.priceSize}px ${gameFont()}`;
    const tw = ctx.measureText(txt).width, cs = s.priceSize * 0.9, gap = 3, x0 = cx - (cs + gap + tw) / 2;
    drawCoinFrame(ci, coinFrames(ci), 0, x0 + cs / 2, py, cs);
    ctx.textAlign = 'left';
    pixelText(txt, x0 + cs + gap, py, s.priceSize, '#ffffff', CONFIG.textOutline, 1);
    ctx.textAlign = 'center';
  });
  ctx.restore();
}

function drawHud() {
  // Counter: coin icon + total coins gained, top centre. No glow.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  outlinedText(String(Math.floor(count + 1e-6)), W / 2 - 10, 31, 26, '#ffcf3f');
  const ci = assetImg('coin') || coinFallback;
  drawCoinFrame(ci, coinFrames(ci), 0, W / 2 - 22 - CONFIG.hudCoin / 2, 30, CONFIG.hudCoin);   // the first frame of the spin
  drawFuryBar();
  drawMilestones();
  drawCombo();
  // Top right: the current food (it changes with upgrades later), its full HP, and the HP unit.
  drawMenuBtn();
  drawSoundBtn();
  const hf0 = { x: CONFIG.menu.x - 60, y: CONFIG.menu.y + 26 };
  // Pieces waiting in the mouth: dev info, only with the double-tap tools on.
  if (pile.length && document.body.classList.contains('tools-on')) { ctx.textAlign = 'left'; outlinedText(`in mouth: ${pile.length}`, hf0.x, hf0.y, 12, '#e2d8ff'); }
  ctx.textAlign = 'center';
  for (const p of popups) {
    const k = p.age / 0.9;
    ctx.globalAlpha = (1 - k * k) * uiAlpha;
    const sz = (p.big ? 28 : 22) + (k < 0.15 ? (0.15 - k) * 60 : 0);
    outlinedText(p.text, p.x, p.y - k * 40, sz, p.big ? '#fff0a0' : '#ffcf3f');
  }
  ctx.globalAlpha = uiAlpha;
  ctx.textBaseline = 'alphabetic';
}

// Fury thermometer on the right: FURY written vertically above, fills from the bulb up with swallows,
// drains as a timer during Fury.
function drawFuryBar() {
  const fc = CONFIG.fury, img = assetImg('fury-thermo') || iconFallback('thermo'), ins = insideOf(img, 0.5, 0.8);
  const h = fc.thermoHeight, w = h * img.width / img.height * fc.thermoWidth, x = fc.thermoX - w / 2, y = H * fc.thermoY - h / 2;
  const k = furyOn ? Math.max(0, furyT / Math.max(0.01, furyDuration())) : furyMeter / 100;
  ctx.save();
  ctx.imageSmoothingEnabled = img.width > w * 1.5;
  const pulse = furyOn ? 0.5 + 0.5 * Math.sin(performance.now() / 70) : 0;
  if (furyOn) { ctx.shadowColor = fc.liquidColor; ctx.shadowBlur = 6 + pulse * 10; }
  const fy = ins.neck - k * (ins.neck - ins.top);                // k = 0: only the bulb is full
  drawGauge(img, ins, x, y, w, h, fc.liquidColor, 0, fy, img.width, ins.bot);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ls = fc.textSize;
  outlinedText('FURY', fc.thermoX, y - ls * 0.9, ls, fc.barColor);
  ctx.restore();
}

// "PERFECT COMBO: n" under the milestones: pops on each Perfect, fades out when the combo ends.
function drawCombo() {
  const dt = 1 / 60;
  comboPop = Math.max(0, comboPop - dt * 5);
  comboFade = combo >= 2 ? 1 : Math.max(0, comboFade - dt * 2.5);   // shown from 2 Perfects in a row
  if (comboFade <= 0) return;
  const c = CONFIG.combo, sz = c.size * (1 + 0.35 * comboPop * comboPop);
  ctx.save();
  ctx.globalAlpha = comboFade * uiAlpha;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  outlinedText(`PERFECT COMBO: ${combo >= 2 ? combo : lastCombo}`, W / 2, c.y, sz, CONFIG.perfectRing.color);
  ctx.restore();
  if (combo >= 2) lastCombo = combo;
}
let lastCombo = 0;

// Milestones at the top: a bar with 3 round badges (the passed food, the next ones). It fills with the
// foods eaten; reaching a badge switches the arriving food to it. Passed badges are greyed out.
function drawMilestones() {
  const ms = CONFIG.milestones, bh = ms.barHeight, bw = ms.width;
  const bar = stretchedBar(assetImg('milestone-bar') || iconFallback('bar'), bw / bh), ins = insideOf(bar, 0.5, 0.5);
  const s0 = Math.max(1, Math.min(6, stage)), x0 = W / 2 - ms.width / 2, x2 = W / 2 + ms.width / 2, y = ms.y;
  // progress between the badges: badge 0 = stage s0, badge 2 = stage s0 + 2
  const frac = stage >= 8 ? 0 : stageEaten / (ms.need[stage - 1] || 1);
  const pos = Math.max(0, Math.min(1, (stage - s0 + frac) / 2));
  ctx.save();
  ctx.imageSmoothingEnabled = bar.width > bw * 1.5;
  const fx = ins.left + pos * (ins.right - ins.left);
  drawGauge(bar, ins, x0, y - bh / 2, bw, bh, ms.fillColor, ins.left, 0, fx, bar.height);
  const badge = assetImg('milestone-badge') || iconFallback('badge');
  for (let i = 0; i < 3; i++) {
    const n = s0 + i, bx = x0 + (x2 - x0) * i / 2, passed = n <= stage, r = ms.badge;
    ctx.globalAlpha = (passed ? ms.greyAlpha : 1) * uiAlpha;
    ctx.imageSmoothingEnabled = badge.width > r * 1.5;
    ctx.drawImage(passed ? greyOf(badge) : badge, bx - r / 2, y - r / 2, r, r);
    const k = stageKey(n), fimg = foodImage(k), fw = fimg.width / FOOD_FRAMES;
    const a = uiRot(k), c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
    const fit = r * ms.icon / Math.max(fw * c + fimg.height * sn, fw * sn + fimg.height * c), lw = fw * fit, lh = fimg.height * fit;   // the (tilted) food fits the badge
    ctx.imageSmoothingEnabled = false;
    ctx.save(); ctx.translate(bx, y); ctx.rotate(a);
    ctx.drawImage(passed ? greyOf(fimg) : fimg, 0, 0, fw, fimg.height, -lw / 2, -lh / 2, lw, lh);
    ctx.restore();
  }
  ctx.restore();
}

// ---- Menu card (top right): opens a popup listing every food, its HP and its coins ----
// The icon is hand-made pixel art, 12 x 14, drawn x2 like the room.
const MENU_ICON = [
  '..KKKKKKKK..',
  '.KLLLLLLLLK.',
  'KLLLLLLLLLLK',
  'KLLRRRRRRLLK',
  'KLLLLLLLLLLK',
  'KLdLLddddLLK',
  'KLLLLLLLLLLK',
  'KLdLLdddddLK',
  'KLLLLLLLLLLK',
  'KLdLLdddLLLK',
  'KLLLLLLLLLSK',
  'KSLLLLLLLSSK',
  '.KSSSSSSSSK.',
  '..KKKKKKKK..',
];
const MENU_COL = { K: '#3a2014', L: '#f8e5c5', S: '#d6b283', R: '#c8322a', d: '#8a5a3a' };
// Right column: the sound button at the top right, the menu button level with the top of the Fury thermometer.
function menuBtnY() {
  const fc = CONFIG.fury, s = CONFIG.menu.btnSize;
  return H * fc.thermoY - fc.thermoHeight / 2 - fc.textSize * 1.4 + s / 2;   // its top lines up with FURY's top
}
const btnRect = (cy) => { const s = CONFIG.menu.btnSize; return { x: CONFIG.menu.x - s / 2, y: cy - s / 2, w: s, h: s }; };
const menuRect = () => btnRect(menuBtnY());
const soundRect = () => btnRect(CONFIG.menu.y);
function drawBtnPanel(r) { if (window.Forge && Forge.drawBox) Forge.drawBox(r.x, r.y, r.w, r.h, 'card'); }
// Speaker icon (12 x 11, drawn x2): K outline, G grey body, W sound waves.
const SOUND_ICON = [
  '.....K......',
  '....KK...W..',
  '...KGK....W.',
  'KKKGGK..W..W',
  'KGGGGK...W.W',
  'KGGGGK...W.W',
  'KGGGGK...W.W',
  'KKKGGK..W..W',
  '...KGK....W.',
  '....KK...W..',
  '.....K......',
];
const SOUND_COL = { K: '#3a2014', G: '#8a5a3a', W: '#3a2014' };
function drawSoundBtn() {
  const r = soundRect(); drawBtnPanel(r);
  const px = snapPx(2), cx = CONFIG.menu.x, cy = CONFIG.menu.y;
  const x0 = snapPos(cx - 6 * px), y0 = snapPos(cy - 5.5 * px);
  SOUND_ICON.forEach((row, j) => [...row].forEach((ch, i) => { if (SOUND_COL[ch]) { ctx.fillStyle = SOUND_COL[ch]; ctx.fillRect(x0 + i * px, y0 + j * px, px, px); } }));
  if (!CONFIG.sound.on) {                        // off: a red bar across the icon (pixel diagonal, dark edge)
    for (let i = 0; i <= 11; i++) {
      const x = x0 + i * px, y = y0 + Math.round(i * 10 / 11) * px;
      ctx.fillStyle = '#3a0a06'; ctx.fillRect(x - px, y - px, px * 3, px * 3);
    }
    for (let i = 0; i <= 11; i++) {
      const x = x0 + i * px, y = y0 + Math.round(i * 10 / 11) * px;
      ctx.fillStyle = '#e8322a'; ctx.fillRect(x, y, px, px);
    }
  }
}
function drawMenuBtn() {
  drawBtnPanel(menuRect());
  const px = snapPx(2), x0 = snapPos(CONFIG.menu.x - 6 * px), y0 = snapPos(menuBtnY() - 7 * px);
  MENU_ICON.forEach((row, j) => [...row].forEach((ch, i) => { if (MENU_COL[ch]) { ctx.fillStyle = MENU_COL[ch]; ctx.fillRect(x0 + i * px, y0 + j * px, px, px); } }));
}
// Popup panel and its X, drawn by code (same panel and X as the FORGE page).
const POPUP_AR = 0.72;                          // popup height / width
function drawPopupPanel(x, y, w, h) {
  if (!window.Forge) return;
  Forge.drawPanel(x, y, w, h);
  Forge.drawCloseBtn(x + w - 30, y - 6);
}
// The menu popup: the list of every food, its HP and coins.
function drawMenu() {
  const c = CONFIG.info, mc = CONFIG.menu;
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${c.dim})`; ctx.fillRect(0, 0, W, H);
  const w = c.width, nat = w * POPUP_AR, rows = 8, h = Math.max(nat, nat * 0.3 + rows * mc.rowGap + 16);
  const x = W / 2 - w / 2, y = H * 0.45 - h / 2;
  drawPopupPanel(x, y, w, h);
  const cx = x + w / 2, bx = x + w * 0.08, bw = w * 0.84;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  pixelText('MENU', cx, y + nat * 0.15, c.titleSize, '#ffffff', CONFIG.textOutline, 2);
  const n = Math.max(1, Math.min(8, Math.round(stage))), ci = assetImg('coin') || coinFallback, y0 = y + nat * 0.3 + mc.rowGap / 2;
  for (let i = 0; i < rows; i++) {
    const kind = stageKey(i + 1), ry = y0 + i * mc.rowGap, known = i < n;
    const fpx = mc.iconScale * Math.min(1.6, 1 / foodSize(kind) ** 0.5);
    ctx.globalAlpha = known ? 1 : 0.45;
    drawFood(kind, bx + 13, ry, fpx, uiRot(kind), 0, 1, false);
    ctx.textAlign = 'left';
    pixelText(known ? FOODS[kind].name : '???', bx + 33, ry, mc.textSize, '#ffffff', CONFIG.textOutline, 1);
    if (known) {
      ctx.textAlign = 'right';
      const hp = num(CONFIG.foods[kind].hp);
      pixelText('HP', bx + bw * 0.76, ry + 1, mc.textSize - 5, mc.unitColor, CONFIG.textOutline, 1);
      ctx.font = `400 ${mc.textSize - 5}px ${gameFont()}`;
      pixelText(hp, bx + bw * 0.76 - ctx.measureText('HP').width - 3, ry, mc.textSize, '#ffffff', CONFIG.textOutline, 1);
      pixelText(num(CONFIG.foods[kind].value * (1 + perk('coins'))), bx + bw - mc.coinSize - 3, ry, mc.textSize, '#ffcf3f', CONFIG.textOutline, 1);
      drawCoinFrame(ci, coinFrames(ci), 0, bx + bw - mc.coinSize / 2, ry, mc.coinSize);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// Popup explaining an upgrade: opens when a panel's title is tapped, any tap closes it.
let infoKey = null;
function wrapText(text, maxW) {
  const words = text.split(' '), lines = []; let line = '';
  for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = wd; } else line = t; }
  if (line) lines.push(line);
  return lines;
}
function drawInfo() {
  if (!infoKey) return;
  if (infoKey === 'menu') { drawMenu(); return; }
  const c = CONFIG.info;
  // An upgrade (tap a panel title) or a knife perk (tap the blue eye on a knife: infoKey 'knife:<i>').
  const kn = String(infoKey).startsWith('knife:') && window.Forge ? Forge.perkInfo(+infoKey.slice(6)) : null;
  const u = kn ? { title: kn.title, info: kn.text } : CONFIG.upgrades[infoKey];
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${c.dim})`; ctx.fillRect(0, 0, W, H);
  const w = c.width, h = w * POPUP_AR, x = W / 2 - w / 2, y = H * 0.42 - h / 2;
  drawPopupPanel(x, y, w, h);
  const bx = x + w * 0.08, bw = w * 0.84, cx = x + w / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let ts = c.titleSize; ctx.font = `400 ${ts}px ${gameFont()}`;
  while (ts > 14 && ctx.measureText(u.title).width > bw) { ts -= 2; ctx.font = `400 ${ts}px ${gameFont()}`; }   // long knife names
  pixelText(u.title, cx, y + h * 0.2, ts, '#ffffff', CONFIG.textOutline, 2);
  const pct = Math.round(Math.abs(1 - (u.mult || 1)) * 100);
  ctx.font = `400 ${c.textSize}px ${gameFont()}`;
  const lines = wrapText((u.info || '').replace('{pct}', pct), bw);
  const lh = c.textSize + c.lineGap, ty = y + h * 0.36 + (kn ? c.textSize + 4 : 0);   // knife: room for the KPI name
  lines.forEach((ln, i) => pixelText(ln, cx, ty + i * lh, c.textSize, '#ffffff', CONFIG.textOutline, 1));
  if (kn) { pixelText(kn.sub + (kn.owned ? ' (FORGED)' : ''), cx, y + h * 0.2 + ts * 0.5 + c.textSize * 0.8, c.textSize, CONFIG.shop.nextColor, CONFIG.textOutline, 1); }
  const [now, nxt] = kn ? [kn.now, kn.nxt] : upgradeValues(infoKey), vy = ty + lines.length * lh + 10;
  ctx.font = `400 ${c.textSize}px ${gameFont()}`;
  const w1 = ctx.measureText(now + ' > ').width; ctx.font = `400 ${c.textSize + 4}px ${gameFont()}`;
  const vx = cx - (w1 + ctx.measureText(nxt).width) / 2;
  ctx.textAlign = 'left';
  pixelText(now + ' > ', vx, vy, c.textSize, '#ffffff', CONFIG.textOutline, 1);
  pixelText(nxt, vx + w1, vy, c.textSize + 4, CONFIG.shop.nextColor, CONFIG.textOutline, 1);
  ctx.restore();
}
function roundRect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---- Loading intro -------------------------------------------------------------
// The flame alone on black with a pixel ingot heating up as the loading bar (grey > red > orange > yellow).
// Once loaded: the room fades in (ease in-out), then the UI slides and fades in. No taps until it ends.
let uiAlpha = 1;                              // UI opacity during the intro (drawing code multiplies by it)
let pageLoaded = document.readyState === 'complete', introT = 0, introP = 0, introDoneAt = -1;
addEventListener('load', () => { pageLoaded = true; });
const easeIO3 = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeIO5 = (x) => (x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
function introState() {                      // env, ui: 0..1 eased; done when everything is in
  const c = CONFIG.intro;
  if (!c.on) return { load: false, env: 1, ui: 1, uiMove: 0, done: true, bar: 0 };
  const t = introDoneAt < 0 ? 0 : introT - introDoneAt;
  const env = clamp01(t / Math.max(0.01, c.envTime)), u = clamp01((t - c.uiDelay) / Math.max(0.01, c.uiTime));
  return { load: introDoneAt < 0, env: easeIO3(env), ui: easeIO3(u), uiMove: (1 - easeIO5(u)) * c.uiMove,
    done: introDoneAt >= 0 && env >= 1 && u >= 1, bar: introDoneAt < 0 ? 1 : 1 - easeIO3(clamp01(t / 0.35)) };
}
const INGOT_HEAT = [
  ['#3a3a44', '#6b6b78', '#9a9aa8'], ['#5a1410', '#9a2418', '#c8402a'], ['#8a2a08', '#e0601a', '#ff9a3a'],
  ['#b0600a', '#ffb02a', '#ffe070'], ['#d89a20', '#ffe070', '#fffbe0'],
];
function heatColor(h, i) {
  const x = Math.min(INGOT_HEAT.length - 1.001, Math.max(0, h) * (INGOT_HEAT.length - 1)), n = Math.floor(x), k = x - n;
  const a = parseInt(INGOT_HEAT[n][i].slice(1), 16), b = parseInt(INGOT_HEAT[n + 1][i].slice(1), 16);
  const ch = (sh) => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
const logoImg = new Image(); logoImg.src = `assets/logo-text.png?v=${BUILD}`;   // Hungry Forge: Idle Smith, text only (the live flame is the mascot)
const barCv = document.createElement('canvas'); barCv.width = 64; barCv.height = 9;
function drawLoadBar(p, alpha) {
  const g = barCv.getContext('2d'), BW = 64, BH = 9, L = 2, R = BW - 3, top = 2, bot = BH - 3;
  const w = Math.round(p * (R - L - 1)), now = performance.now();
  g.clearRect(0, 0, BW, BH);
  g.fillStyle = '#1a0c05';
  g.fillRect(L + 1, top - 1, R - L - 1, 1); g.fillRect(L, bot + 1, R - L + 1, 1);
  g.fillRect(L - 1, top, 1, bot - top + 1); g.fillRect(R + 1, top, 1, bot - top + 1);
  g.fillStyle = '#2a2a32'; g.fillRect(L, top, R - L + 1, bot - top + 1);
  g.fillStyle = '#3a3a44'; g.fillRect(L, top, R - L + 1, 1);
  if (w > 0) {
    const h = 0.15 + 0.85 * p, fl = 0.04 * Math.sin(now / 60);
    g.fillStyle = heatColor(h, 1); g.fillRect(L, top, w, bot - top + 1);
    g.fillStyle = heatColor(h + 0.1, 2); g.fillRect(L, top, w, 1);
    g.fillStyle = heatColor(h - 0.1, 0); g.fillRect(L, bot, w, 1);
    g.fillStyle = heatColor(h + 0.25 + fl, 2); g.fillRect(L + w - 1, top, 1, bot - top + 1);
  }
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(L + 2, top, 3, 1);
  const k = snapPx(CONFIG.intro.barScale), bw = BW * k, bh = BH * k;
  ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(barCv, snapPos(W / 2 - bw / 2), snapPos(H * CONFIG.intro.barY - bh / 2), bw, bh);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';                 // build number under the bar
  pixelText(`build ${BUILD}`, W / 2, H * CONFIG.intro.barY + bh / 2 + 14, 12, '#9a8a7a', CONFIG.textOutline, 1);
  ctx.restore();
}
function updateIntro(dt) {
  introT += dt;
  if (introDoneAt >= 0) return;
  const c = CONFIG.intro, ready = pageLoaded && introT >= c.minTime;
  const target = ready ? 1 : Math.min(0.9, introT / (c.minTime * 1.3));   // creeps to 90%, finishes when loaded
  introP += (target - introP) * Math.min(1, dt * 7);
  if (ready && introP > 0.99) { introP = 1; introDoneAt = introT + 0.25; }   // a short beat at full heat
}

// ---- Loop --------------------------------------------------------------------

let last = performance.now();
// CPU used: time spent on our own work (fire, drawing, particles, HUD) per second of real time.
let workMs = 0, windowStart = performance.now(), cpuPct = 0;
function frame() {
  const now = performance.now();
  const work0 = now;
  ctx.setTransform(VIEW_K, 0, 0, VIEW_K, 0, 0);                 // game units -> device pixels
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
  last = now;

  if (CONFIG.stage !== cfgStage) { cfgStage = CONFIG.stage; setStage(CONFIG.stage); }   // ⚙ stage moved
  updateIntro(dt);
  const intro = introState();
  if (intro.done) updateFeeding(dt);                            // no food during the loading intro
  fire.update(dt);

  // The living room, its flickering firelight, and the Fury look (red room, speed lines).
  // Loading intro: black, then the room fades in.
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (intro.env > 0) {
    ctx.globalAlpha = intro.env;
    room.draw(ctx, dt, fire.heat, furyMix, assetImg('room'), assetImg('roomLight'), CONFIG.sceneUp, SCENE_S);
    ctx.globalAlpha = 1;
  }
  fire.draw(ctx, FIRE_X, FIRE_Y);
  drawPile();
  drawRings();
  // Flying food, in front of the fire, at the fire's pixel size.
  for (const L of logs) drawFood(L.kind, L.x, L.y, CONFIG.fire.pixelScale, L.rot);
  if (furyMix > 0) {                                            // Fury: warm tint over the screen
    ctx.globalAlpha = CONFIG.fury.tintAlpha * furyMix;
    ctx.fillStyle = CONFIG.fury.tintColor;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  if (intro.env > 0) { ctx.globalAlpha = intro.env; room.drawVignette(ctx, CONFIG.vignette, CONFIG.vignetteHole, CONFIG.sceneUp, SCENE_S); ctx.globalAlpha = 1; }   // dark soft edge on top, to focus on the fire
  if (intro.bar > 0) {
    if (logoImg.complete && logoImg.naturalWidth) {            // the logo, fading out with the bar
      const lw = CONFIG.intro.logoWidth, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.save(); ctx.globalAlpha = intro.bar; ctx.imageSmoothingEnabled = true;
      ctx.drawImage(logoImg, W / 2 - lw / 2, H * CONFIG.intro.logoY, lw, lh); ctx.restore();
    }
    drawLoadBar(introP, intro.bar);
  }
  if (intro.ui > 0) {
    // UI slides in: the bottom (panels, bar) comes up, the top (HUD) comes down, both fading in.
    uiAlpha = intro.ui;
    ctx.save(); ctx.globalAlpha = intro.ui; ctx.translate(0, intro.uiMove);
    drawShop();
    ctx.restore();
    drawIngots();
    drawCoins();
    drawHits();
    ctx.save(); ctx.globalAlpha = intro.ui; ctx.translate(0, -intro.uiMove);
    drawHud();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = intro.ui; ctx.translate(0, intro.uiMove);
    if (window.Forge) Forge.draw(dt);                          // FORGE page and the bottom bar, on top of the game UI
    ctx.restore();
    uiAlpha = 1;
  }
  drawInfo();

  if (CONFIG.cheat.size !== lastCheatSize) {   // keep ⚙ and 🎨 just right of the double-tap square
    lastCheatSize = CONFIG.cheat.size;
    document.documentElement.style.setProperty('--cheat', String(lastCheatSize / W));
  }
  // Dev info (only with the settings buttons, double tap): right, middle of the screen.
  if (document.body.classList.contains('tools-on')) {
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    outlinedText(`build ${BUILD}`, W - 10, H / 2 - 30, 13, '#ffffff');
    if (CONFIG.showStats) {
      outlinedText(`fire ${fire.renderMs.toFixed(2)} ms`, W - 10, H / 2 - 12, 11, '#7fe8ff');
      outlinedText(`grid ${Math.round(CONFIG.fire.width * CONFIG.fire.resolution)}×${Math.round(CONFIG.fire.height * CONFIG.fire.resolution)} @${CONFIG.fire.fps}fps`, W - 10, H / 2 + 3, 11, '#e2d8ff');
      outlinedText(`CPU ${cpuPct < 10 ? cpuPct.toFixed(1) : Math.round(cpuPct)}%`, W - 10, H / 2 + 18, 11, '#e2d8ff');
    }
  }

  workMs += performance.now() - work0;
  if (now - windowStart >= 1000) {         // update the % once per second
    cpuPct = (workMs / (now - windowStart)) * 100;
    workMs = 0;
    windowStart = now;
  }
  requestAnimationFrame(frame);
}

window.CONFIG = CONFIG;
window.FOODS = FOODS;
window.room = room;
window.fire = fire;
window.feed = { get fury() { return { meter: furyMeter, on: furyOn, t: furyT, eaten: furyEaten }; }, fillFury: () => { if (!furyOn) startFury(); }, get count() { return count; }, get logs() { return logs; }, get pile() { return pile; }, throwLog, chewTap, mouthScreen };
requestAnimationFrame(frame);

// Cheat panel (🕹): testing shortcuts. Fill Fury starts Fury right away; Next food / Food pick the
// stage (1 tin can … 8 meteorite) to review the foods. Each closes the panel.
const closeCheats = () => document.querySelector('.cp-overlay .cp-head button').click();
function setStage(n) {
  stage = Math.max(1, Math.min(8, Math.round(n))); stageEaten = 0;
  popup(`${stage}. ${FOODS[stageKey()].name}`, W / 2, H * 0.3, true);
  nextArrival = Math.min(nextArrival, 0.3);
}
if (window.CheatPanel) {
  CheatPanel.init({
    mount: canvas.parentElement,
    onToggle: () => {},
    cheats: [
      { label: 'Give 20 ingots', onClick: () => { if (window.Forge) Forge.give(20); closeCheats(); } },
      { label: 'Give 5000 coins', onClick: () => { count += 5000; closeCheats(); } },
      { label: 'Fill Fury', onClick: () => { if (!furyOn) startFury(); closeCheats(); } },
      { label: 'Next food', onClick: () => { setStage(stage % 8 + 1); closeCheats(); } },
      { label: 'Food', fields: [{ key: 'stage', label: 'Stage', value: 1, min: 1, max: 8 }], onClick: ({ stage }) => { setStage(stage); closeCheats(); } },
    ],
  });
}
