// Flip Quest: Idle Card RPG — core gameplay prototype.
// Flip 7 on mobile: flip number cards, stop before you draw a double.
// ATTACK banks the cards: the hero hits the monster for (sum of cards ×
// combo multiplier), then the monster hits back. A double = BUST: save the
// hand (fake ad) or take a small consolation hit. 7 different numbers =
// FLIP 7 bonus and an automatic attack.

// Build number, shown in the corner. Bump it together with the ?v= in
// index.html on every push so phones load the new version.
const BUILD = 23;

// ---- Tunable values (all in one place) ------------------------------------

const CONFIG = {
  // Deck (Flip 7 rules): number n has n copies, 0 has zeroCopies.
  deck: {
    maxNumber: 12,
    zeroCopies: 1,
    showCount: true,         // cards left in the deck, under the cards
  },

  // Combo multiplier: 1 card = ×1, each extra card adds multPerExtraCard.
  combo: {
    multPerExtraCard: 0.25,
  },

  flip7: {
    uniqueNeeded: 7,          // different numbers needed for the bonus
    bonusPoints: 15,          // added to the card sum
    extraMult: 1.5,           // multiplies the final hit
  },

  bust: {
    consolation: 0.25,        // part of the card sum you still hit with after a bust
    luck: 0,                  // 0 = real deck odds, 0.5 = half the busts are avoided, 1 = never bust
  },

  // Blackjack rules (test of a known mechanic): a normal 52-card deck,
  // get close to 21 without going over. Off = Flip 7 rules.
  blackjack: {
    on: false,
    target: 21,               // over this = bust
    decks: 1,                 // 52-card decks shuffled together
    pointDamage: 2.5,         // damage per point of the hand total (before the hero level)
    perfectMult: 1.5,         // extra multiplier when the hand is exactly 21 (attacks automatically)
    autoStandAt: 17,          // default auto "stop at N points" (the player changes it with ▲ ▼)
    minStand: 12,             // lowest value of the auto picker
  },

  // Player progress saved in this browser (stage, HP, cards, deck).
  progress: {
    save: true,
  },

  // Coins: won by beating monsters, spent to save a hand after a bust.
  economy: {
    startCoins: 0,
    coinsPerWin: 10,          // coins for beating the stage 1-1 monster
    coinsGrowthPerStage: 1.15,// coin reward × this per stage
    coinsOnDefeat: 0.3,       // when the hero dies, he still gets this part of the win reward (never stuck)
    saveCost: 10,             // first save of a stage
    saveCostMult: 2,          // each save in the same stage costs × this (10, 20, 40…)
    costResetsEachStage: true,// the save price goes back to saveCost at each new stage
    coinFlyCount: 8,          // coins flying to the counter when you win
    coinFlyTime: 0.55,
  },

  // Auto battle: flips until the hand has stopAt cards, then attacks.
  // On a bust it always takes the weak hit (never pays coins, never shows an ad).
  auto: {
    unlockStage: 4,           // 0 = 1-1, 4 = 1-5
    stopAt: 4,                // default "stop at N cards" (the player changes it with ▲ ▼)
    maxStop: 7,
    thinkTime: 0.45,          // pause between two auto actions, in seconds
    bustWait: 1.0,            // how long the bust screen stays before auto takes the hit
  },

  // Hero level: bought with coins (LEVEL UP button, top right).
  level: {
    damagePerLevel: 0.15,     // +15% damage per level (added to the × multiplier)
    hpPerLevel: 15,           // +15 max HP per level
    cost: 20,                 // price of level 2
    costMult: 1.25,           // each level costs × this
  },

  saveHand: {
    enabled: true,
    adPerStage: 1,            // ad saves per stage, offered only when you can't pay with coins
  },

  hero: {
    maxHp: 100,
    healOnStageClear: true,
    x: 95,                    // feet position
    size: 115,                // drawn height in px
    weaponLength: 0.75,       // × size
    weaponGrip: 0.12,         // where the hand holds the sword, from its bottom (× sword length)
    handX: 0.3, handY: 0.34,  // hand (sword pivot) in the idle and hurt poses, × size, from the feet (forward / up)
    attackHandX: 0.44, attackHandY: 0.43, // hand in the attack pose (arm stretched forward)
    attackPoseFrom: 0.3,      // part of the attack animation where the attack pose shows (0 = start, 1 = end)
    attackPoseTo: 0.85,
    weaponRest: 40,           // sword angle in degrees (0 = straight up)
    weaponWindup: -15,
    weaponSwing: 95,
  },

  monster: {
    baseHp: 60,
    hpGrowthPerStage: 1.25,      // HP × this per stage
    baseDamage: 12,
    damageGrowthPerStage: 1.1,   // damage × this per stage
    x: 265,
    size: 100,
    stagesPerWorld: 5,           // 1-1 … 1-5, then 2-1
  },

  // Single-sprite animation (squash and stretch, lunge, flash, shake).
  anim: {
    breathSpeed: 1.3,         // idle breaths per second
    breathAmount: 0.035,
    squash: 0.15,             // squash/stretch strength on attacks
    lunge: 70,                // px the attacker moves forward
    attackTime: 0.5,
    hitTime: 0.3,
    flashTime: 0.1,
    knockback: 14,
    hitShake: 4,
    deathTime: 0.6,
    spawnTime: 0.35,
    enemyDelay: 0.3,          // pause before the monster hits back
    flipTime: 0.28,           // card flip
    cardFlyTime: 0.32,        // card flying up to the hero
    cardFlyStagger: 0.09,     // delay between cards
    popupTime: 0.9,
    screenShake: 7,           // px on a big hit
    bigHitRatio: 0.3,         // a hit ≥ this part of max HP shakes the screen
    bannerTime: 1.0,
    gameSpeed: 1,
  },

  // Card → score juice: each new card glows, sends an orb to the score badge,
  // and the badge bumps when it lands.
  juice: {
    cardGlowTime: 0.45,      // halo around a newly flipped card
    cardGlowSize: 1.0,       // halo size, × card height
    orbTime: 0.38,           // orb flight time to the badge
    orbSize: 16,             // orb radius in px
    orbArc: 50,              // how high (px) the orb curves on its way
    trail: 7,                // sparkles left behind by the orb (0 = none)
    badgeBump: 0.28,         // badge bump length in seconds
    badgeBumpScale: 0.35,    // how much the badge grows on the bump
    sparks: 10,              // sparks bursting from the badge on impact
    sparkSpeed: 120,         // px per second
    sparkTime: 0.45,
  },

  // Hit effects.
  fx: {
    starSize: 90,
    starTime: 0.45,
    starOnHero: true,
    procedural: true,          // On: impact star drawn and animated in code. Off: the image from 🎨
    starSpikes: 9,
    starColor: '#ffd23f',
    starCoreColor: '#fff8d0',
    starShards: 7,             // little triangles flying out when the star breaks
    starLines: 8,              // speed lines around the star
    outlineWidth: 3,
  },

  ui: {
    outlineColor: '#1a1a1a',
    outlineWidth: 0.28,
    textColor: '#ffffff',
    flipColor: '#4aa3ff',
    attackColor: '#ff5a4a',
    saveColor: '#3fcf6a',
    hpHeroColor: '#5ee36b',
    hpMonsterColor: '#ff4f5e',
    badgeColor: '#ffffff',
    flip7Color: '#4fd83a',
    numberTextColor: '#ffffff',
    cardWidth: 40,
    cardHeight: 60,
    // Card color per number (the grey card art is tinted with it): first = 0, second = 1…
    numberColors: ['#9aa3b5', '#ff6fa8', '#3fa0ff', '#a45cff', '#ffc21a', '#25d0e8', '#ff8a3d',
      '#4bd44b', '#ff5a5a', '#5a7bff', '#ff6fd0', '#20c9a0', '#c98a3a'],
  },

  artScale: { hero: 1, hero_weapon: 1, monster: 1 },

  maxPixelRatio: 2,
  textWeight: 1000,

  loading: {
    minTime: 1.8,             // the loading screen (with the logo) stays at least this long, in seconds
    logoWidth: 300,
    text: 'Loading...',
    fontSize: 20,
    backgroundColor: '#1c2b3a',
    barColor: '#ffd23f',
    barWidth: 0.6,
    barHeight: 18,
    maxWait: 10,
  },
  cheat: {
    size: 50,
    doubleTapTime: 0.4,
  },
};

// Explanations shown when tapping a setting's name in the ⚙ panel.
const CONFIG_HELP = {
  'deck.maxNumber': 'Highest card number. Number n has n copies in the deck (Flip 7 rules), so high numbers come up more. Applies on the next reshuffle (or Restart).',
  'deck.zeroCopies': 'How many 0 cards are in the deck. A 0 adds no points but counts toward Flip 7. Applies on the next reshuffle (or Restart).',
  'deck.showCount': 'Show how many cards are left in the deck (left of the Flip 7 bar).',
  'level.damagePerLevel': 'Extra damage per hero level, as a multiplier: 0.15 = +15% per level. It shows in the × number under the score.',
  'level.hpPerLevel': 'Extra max HP per hero level. Leveling up also heals that amount.',
  'level.cost': 'Coins needed for level 2.',
  'level.costMult': 'Each level costs × this (20, 25, 31…).',
  'economy.coinsOnDefeat': 'When the hero dies, he still gets this part of the coins a win would give (0.3 = 30%), so a stuck player can always level up. 0 = nothing.',
  'auto.unlockStage': 'Stage where the AUTO button unlocks. 0 = 1-1, 4 = 1-5. Before that it shows a padlock.',
  'auto.stopAt': 'Default number of cards auto battle flips before it attacks. The player changes it with the ▲ ▼ under the AUTO button.',
  'auto.maxStop': 'Highest "stop at" the player can pick.',
  'auto.thinkTime': 'Pause between two auto actions (flip, attack), in seconds.',
  'auto.bustWait': 'After a bust in auto, how long the bust screen stays before the weak hit, in seconds. The player can still tap SAVE HAND in that time.',
  'combo.multPerExtraCard': 'Combo multiplier added by each card after the first. 0.25 means 1 card ×1, 2 cards ×1.25, 3 cards ×1.5, 4 cards ×1.75…',
  'flip7.uniqueNeeded': 'Different numbers needed for the Flip 7 bonus. Reaching it attacks automatically.',
  'flip7.bonusPoints': 'Points added to the card sum on a Flip 7 (before the multipliers).',
  'flip7.extraMult': 'Extra multiplier on a Flip 7 hit, on top of the combo multiplier.',
  'bust.luck': 'Chance that a flip which would bust gets another card instead (one that does not bust). 0 = real deck odds, 0.5 = half the busts are avoided, 1 = never bust. The "Next flip = bust" cheat ignores it.',
  'bust.consolation': 'After a bust (and no save), the hero still hits for the sum of the cards before the double × this, rounded. The bust button shows the full hit crossed out. 0.1 = 10%. 0 = nothing.',
  'blackjack.on': 'On: blackjack rules instead of Flip 7. A normal 52-card deck (A = 1 or 11, J Q K = 10). Get close to 21: over 21 is a bust. The hand total is the attack. Switches at the next player turn and reshuffles the deck.',
  'blackjack.target': 'The number to reach. Over it = bust. Exactly it = perfect hit (attacks automatically).',
  'blackjack.decks': 'How many 52-card decks are shuffled together. Applies on the next reshuffle.',
  'blackjack.pointDamage': 'Damage per point of the hand total, before the hero level. 2.5 = a hand of 18 hits for 45.',
  'blackjack.perfectMult': 'Extra multiplier on the hit when the hand is exactly the target (21).',
  'blackjack.autoStandAt': 'Default auto "stop at N points" (the player changes it with ▲ ▼ under AUTO). Applies on Restart.',
  'blackjack.minStand': 'Lowest value of the auto "stop at N points" picker.',
  'saveHand.enabled': 'Show the "Save hand" button after a bust (a fake rewarded ad: removes the double and you keep playing).',
  'progress.save': 'On: the run (stage, hero and monster HP, cards on the table, deck) is saved in this browser and comes back after a reload. Restart (⚙) starts a new run from 1-1.',
  'saveHand.adPerStage': 'How many times per stage you can save a hand by watching an ad. The ad is only offered when you do not have enough coins.',
  'economy.startCoins': 'Coins at the start of a new run. Applies on Restart.',
  'economy.coinsPerWin': 'Coins for beating the monster of stage 1-1.',
  'economy.coinsGrowthPerStage': 'Coin reward is multiplied by this at each stage. 1.15 = +15% per stage.',
  'economy.saveCost': 'Price in coins of the first hand save of a stage.',
  'economy.saveCostMult': 'Each hand save in the same stage costs this many times the previous one. 2 = 10, 20, 40, 80…',
  'economy.costResetsEachStage': 'On: the save price goes back to saveCost at each new stage. Off: it keeps growing for the whole run.',
  'economy.coinFlyCount': 'How many coins fly from the monster to the counter when you win.',
  'economy.coinFlyTime': 'Flight time of each coin, in seconds.',
  'hero.maxHp': 'Hero HP. Applies on Restart or the next stage.',
  'hero.healOnStageClear': 'On: the hero is back to full HP at each new stage.',
  'hero.x': 'Hero position from the left (feet), in px.',
  'hero.size': 'Hero height in px.',
  'hero.weaponLength': 'Sword length, × hero size.',
  'hero.weaponGrip': 'Where the hand holds the sword, measured from the bottom of the sword image, × sword length. 0 = the very bottom (pommel).',
  'hero.handX': 'Hand position (the sword turns around it), forward from the feet, × hero size.',
  'hero.handY': 'Hand position (the sword turns around it), up from the feet, × hero size.',
  'hero.attackHandX': 'Hand position in the attack pose (arm stretched), forward from the feet, × hero size.',
  'hero.attackHandY': 'Hand position in the attack pose, up from the feet, × hero size.',
  'hero.attackPoseFrom': 'When the attack pose starts during the attack animation: 0 = at the start, 0.3 = after the wind-up.',
  'hero.attackPoseTo': 'When the hero goes back to the idle pose during the attack animation: 1 = at the very end.',
  'juice.cardGlowTime': 'How long a newly flipped card glows, in seconds.',
  'juice.cardGlowSize': 'Size of the glow around a new card, × card height.',
  'juice.orbTime': 'Flight time of the orb from the new card to the score badge, in seconds. The score goes up when it lands.',
  'juice.orbSize': 'Orb radius in px.',
  'juice.orbArc': 'How high (px) the orb curves on its way to the badge.',
  'juice.trail': 'How many sparkles the orb leaves behind it. 0 = no trail.',
  'juice.badgeBump': 'Length of the score badge bump when an orb lands, in seconds.',
  'juice.badgeBumpScale': 'How much the score badge grows on the bump. 0.35 = +35%.',
  'juice.sparks': 'Sparks bursting out of the badge when an orb lands.',
  'juice.sparkSpeed': 'Spark speed in px per second.',
  'juice.sparkTime': 'How long the sparks last, in seconds.',
  'fx.starSize': 'Impact star size in px.',
  'fx.starTime': 'How long the impact star shows, in seconds.',
  'fx.starOnHero': 'Also show the impact star when the monster hits the hero.',
  'fx.procedural': 'On: the impact star is drawn and animated in code (pops, then breaks apart). Off: the fx_star image from 🎨 (scale and fade only).',
  'fx.starSpikes': 'Procedural impact star: number of spikes (random lengths each hit).',
  'fx.starColor': 'Procedural impact star: outer color.',
  'fx.starCoreColor': 'Procedural impact star: center color.',
  'fx.starShards': 'Procedural impact star: little triangles that fly out when it breaks.',
  'fx.starLines': 'Procedural impact star: speed lines bursting out around it.',
  'fx.outlineWidth': 'Outline thickness of the procedural effects, in px.',
  'hero.weaponRest': 'Sword angle when idle, in degrees. 0 = straight up, positive = tilted forward.',
  'hero.weaponWindup': 'Sword angle at the end of the wind-up (before the lunge).',
  'hero.weaponSwing': 'Sword angle at the end of the swing.',
  'monster.baseHp': 'Monster HP on stage 1-1.',
  'monster.hpGrowthPerStage': 'Monster HP is multiplied by this at each stage. 1.25 = +25% per stage.',
  'monster.baseDamage': 'Damage the monster deals to the hero on stage 1-1, each time it hits back.',
  'monster.damageGrowthPerStage': 'Monster damage is multiplied by this at each stage.',
  'monster.x': 'Monster position from the left (feet), in px.',
  'monster.size': 'Monster height in px.',
  'monster.stagesPerWorld': 'Stages per world: with 5, the stages go 1-1 to 1-5, then 2-1.',
  'anim.breathSpeed': 'Idle breathing: breaths per second.',
  'anim.breathAmount': 'Idle breathing strength (squash and stretch). 0 = still.',
  'anim.squash': 'Squash and stretch strength on attacks.',
  'anim.lunge': 'How far (px) the attacker jumps forward.',
  'anim.attackTime': 'Length of an attack animation, in seconds (wind-up, lunge, return).',
  'anim.hitTime': 'Length of the "got hit" reaction, in seconds.',
  'anim.flashTime': 'How long the white flash lasts when hit, in seconds.',
  'anim.knockback': 'How far (px) a hit pushes back.',
  'anim.hitShake': 'How much (px) the character shakes when hit.',
  'anim.deathTime': 'Length of the death fall, in seconds.',
  'anim.spawnTime': 'Length of the new monster pop-in, in seconds.',
  'anim.enemyDelay': 'Pause before the monster hits back, in seconds.',
  'anim.flipTime': 'Length of a card flip, in seconds.',
  'anim.cardFlyTime': 'Time for one card to fly up to the hero on ATTACK, in seconds.',
  'anim.cardFlyStagger': 'Delay between two cards flying up, in seconds.',
  'anim.popupTime': 'How long damage numbers float, in seconds.',
  'anim.screenShake': 'Screen shake (px) on a big hit.',
  'anim.bigHitRatio': 'A hit counts as big (screen shake) when it is at least this part of the target\'s max HP.',
  'anim.bannerTime': 'How long big messages (BUST!, FLIP 7!) stay, in seconds.',
  'anim.gameSpeed': 'Speed of everything. 2 = twice as fast (handy to test).',
  'ui.outlineColor': 'Outline color of texts and shapes.',
  'ui.outlineWidth': 'Text outline thickness, × text size.',
  'ui.textColor': 'Main text color.',
  'ui.flipColor': 'FLIP button color (when there is no button art).',
  'ui.attackColor': 'ATTACK button color (when there is no button art).',
  'ui.saveColor': 'Save hand button color (when there is no button art).',
  'ui.hpHeroColor': 'Hero HP bar color.',
  'ui.hpMonsterColor': 'Monster HP bar color.',
  'ui.badgeColor': 'Color of the damage preview number (in the gold badge).',
  'ui.flip7Color': 'Color of the Flip 7 progress bar.',
  'ui.numberTextColor': 'Color of the numbers on the cards.',
  'ui.cardWidth': 'Card width in px.',
  'ui.cardHeight': 'Card height in px.',
  'ui.numberColors': 'Card color for each number (the grey card art is tinted with it): first = 0, second = 1, and so on.',
  artScale: 'Size multiplier of each image (same as the Scale slider in 🎨).',
  'artScale.hero': 'Hero size multiplier (same as 🎨 Scale).',
  'artScale.hero_weapon': 'Sword size multiplier (same as 🎨 Scale).',
  'artScale.monster': 'Monster size multiplier (same as 🎨 Scale).',
  maxPixelRatio: 'How sharp the game draws. 2 = sharp (recommended). 1 = softer but lighter. Applies when the page is resized or reloaded.',
  textWeight: 'Thickness of all game text. 400 = regular, 700 = bold, up to 1000 (needs a variable font).',
};

// ---- Setup -----------------------------------------------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

let renderScale = 1;
function fitCanvas() {
  const cssW = canvas.getBoundingClientRect().width || W;
  const ratio = Math.min(window.devicePixelRatio || 1, Math.max(1, CONFIG.maxPixelRatio));
  renderScale = (cssW * ratio) / W;
  const pw = Math.round(W * renderScale), ph = Math.round(H * renderScale);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

// Layout (game space 360×560).
const BATTLE_H = 262;       // top half: the fight
const GROUND_Y = 228;       // feet line
const BADGE_Y = 300;
const ROW_Y = 378;          // card row center
const PIPS_Y = 440;
const BTN_Y = 476, BTN_H = 66;

const state = {
  stage: 0,                 // 0 = 1-1
  deck: [],
  hand: [],                 // cards on the table { n, t, bad, fly }
  flying: [],               // cards flying up to the hero
  phase: 'player',          // player | flipping | bust | attacking | enemy | busy
  saves: 0,                 // ad saves used this stage
  coins: 0,
  coinSaves: 0,              // paid saves (sets the price)
  coinsShown: 0,             // counter value (goes up as coins land)
  coinPop: 0,
  coinFly: [],               // coins flying to the counter
  hero: null,
  monster: null,
  charge: null,             // { value, target, popT } number above the hero while cards fly in
  popups: [],
  fx: [],                   // impact star effects playing
  banner: null,
  timers: [],
  shakeT: 0,
  badgePop: 0,
  orbs: [],                 // glowing orbs flying from a new card to the score badge
  sparks: [],               // sparks around the badge and orb trails
  press: null,
  paused: false,
  forceBust: false,
  level: 1,                 // hero level
  auto: false,              // auto battle on
  autoStop: 4,              // stop at N cards
  autoStand: 17,            // blackjack: stop at N points
  deckBJ: false,            // the deck in play is a blackjack deck
  autoT: 0,
};

const later = (delay, fn) => state.timers.push({ t: delay, fn });

// ---- Rules -----------------------------------------------------------------

// Blackjack mode: a card's n is its code, rank × 4 + suit (rank 0 = Ace … 12 = King).
const BJ = () => !!CONFIG.blackjack.on;
const BJ_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const BJ_SUITS = ['♠', '♥', '♦', '♣'];
const bjRank = (code) => Math.floor(code / 4) % 13;
const bjSuit = (code) => code % 4;
const bjValue = (code) => Math.min(10, bjRank(code) + 1);
const bjRed = (code) => bjSuit(code) === 1 || bjSuit(code) === 2;

// Total of some cards: the sum (Flip 7), or the blackjack total (an Ace counts 11 when that does not bust).
function handTotal(cards) {
  if (!BJ()) return cards.reduce((t, c) => t + c.n, 0);
  let t = 0, ace = false;
  for (const c of cards) { t += bjValue(c.n); if (bjRank(c.n) === 0) ace = true; }
  return ace && t + 10 <= CONFIG.blackjack.target ? t + 10 : t;
}

function buildDeck() {
  const d = [];
  if (BJ()) {
    for (let k = 0; k < Math.max(1, Math.round(CONFIG.blackjack.decks)); k++) for (let code = 0; code < 52; code++) d.push(code);
  } else {
    for (let i = 0; i < CONFIG.deck.zeroCopies; i++) d.push(0);
    for (let n = 1; n <= CONFIG.deck.maxNumber; n++) for (let i = 0; i < n; i++) d.push(n);
  }
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

const comboMult = (count) => 1 + CONFIG.combo.multPerExtraCard * Math.max(0, count - 1);
// Hero level makes every hit stronger: it multiplies the combo.
const heroPower = () => 1 + CONFIG.level.damagePerLevel * (state.level - 1);
const handMult = (count) => comboMult(count) * heroPower();
const heroMaxHp = () => Math.round(CONFIG.hero.maxHp + CONFIG.level.hpPerLevel * (state.level - 1));
const levelCost = () => Math.round(CONFIG.level.cost * Math.pow(CONFIG.level.costMult, state.level - 1));
const handSum = () => handTotal(state.hand);
// After a bust: the hand before the busting card was drawn (the last card is the double, or the card over 21).
const bustHand = () => state.hand.slice(0, -1);
const pointDamage = () => (BJ() ? CONFIG.blackjack.pointDamage : 1);
const bustHit = () => Math.round(handTotal(bustHand()) * pointDamage() * heroPower() * CONFIG.bust.consolation);
const bustFullHit = () => handValue(bustHand());

// The hit these cards make.
function handValue(cards) {
  const n = cards.length;
  if (!n) return 0;
  const total = handTotal(cards);
  if (BJ()) {
    const B = CONFIG.blackjack;
    if (total > B.target) return 0;
    return Math.round(total * B.pointDamage * heroPower() * (total === B.target ? B.perfectMult : 1));
  }
  if (n >= CONFIG.flip7.uniqueNeeded) return Math.round((total + CONFIG.flip7.bonusPoints) * handMult(n) * CONFIG.flip7.extraMult);
  return Math.round(total * handMult(n));
}
const handDamage = () => handValue(state.hand);

const monsterMaxHp = (stage) => Math.round(CONFIG.monster.baseHp * Math.pow(CONFIG.monster.hpGrowthPerStage, stage));
const monsterDamage = (stage) => Math.round(CONFIG.monster.baseDamage * Math.pow(CONFIG.monster.damageGrowthPerStage, stage));
const stageLabel = () => {
  const per = Math.max(1, Math.round(CONFIG.monster.stagesPerWorld));
  return `${Math.floor(state.stage / per) + 1}-${(state.stage % per) + 1}`;
};

// Hero attack points: under his HP bar (sword icon + number). Cards fly into it.
const atkPos = () => ({ x: CONFIG.hero.x, y: GROUND_Y - CONFIG.hero.size * 1.2 - 22 + 14 + 13 });

function makeActor(kind, hp) {
  return { kind, hp, maxHp: hp, shownHp: hp, anim: null, hitT: 0, deathT: -1, spawnT: 0, time: Math.random() * 3 };
}

// One monster per stage, in this order; after the last one the list starts again.
const MONSTERS = [
  { key: 'monster', name: 'Green Slime' },
  { key: 'monster_2', name: 'Mushroom Imp' },
  { key: 'monster_3', name: 'Cave Bat' },
  { key: 'monster_4', name: 'Goblin' },
  { key: 'monster_5', name: 'Grey Wolf' },
  { key: 'monster_6', name: 'Skeleton Warrior' },
  { key: 'monster_7', name: 'Orc Brute' },
  { key: 'monster_8', name: 'Angry Treant' },
  { key: 'monster_9', name: 'Stone Golem' },
  { key: 'monster_10', name: 'Baby Dragon' },
];
const monsterInfo = (stage) => MONSTERS[stage % MONSTERS.length];

function spawnMonster() {
  state.monster = makeActor('monster', monsterMaxHp(state.stage));
  state.monster.key = monsterInfo(state.stage).key;
  state.monster.spawnT = CONFIG.anim.spawnTime;
}

function restart() {
  state.stage = 0;
  state.level = 1;
  state.hero = makeActor('hero', heroMaxHp());
  state.deck = buildDeck();
  resetRound();
  spawnMonster();
  state.saves = 0;
  state.coins = state.coinsShown = CONFIG.economy.startCoins;
  state.coinSaves = 0; state.coinFly = [];
  state.auto = false; state.autoStop = CONFIG.auto.stopAt; state.autoStand = CONFIG.blackjack.autoStandAt;
  state.deckBJ = BJ();
  state.popups = []; state.timers = []; state.banner = null; state.charge = null;
  state.phase = 'player';
  saveProgress();
}

// ---- Player progress (localStorage) ----------------------------------------

const PROGRESS_KEY = 'flip-quest.progress';

// Saved each time it is the player's turn again (a calm moment).
function saveProgress() {
  if (!CONFIG.progress.save) return;
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({
      stage: state.stage,
      heroHp: state.hero.hp,
      monsterHp: state.monster.hp,
      saves: state.saves,
      coins: state.coins,
      coinSaves: state.coinSaves,
      level: state.level,
      auto: state.auto,
      autoStop: state.autoStop,
      autoStand: state.autoStand,
      bj: state.deckBJ,
      hand: state.hand.map((c) => c.n),
      deck: state.deck,
    }));
  } catch (e) { /* storage full or blocked: play on without saving */ }
}

function clearProgress() { try { localStorage.removeItem(PROGRESS_KEY); } catch (e) { /* ignore */ } }

// Back to the saved run. Returns false when there is none.
function loadProgress() {
  if (!CONFIG.progress.save) return false;
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PROGRESS_KEY)); } catch (e) { p = null; }
  if (!p || typeof p.stage !== 'number') return false;
  state.stage = Math.max(0, p.stage);
  state.level = Math.max(1, p.level || 1);
  state.hero = makeActor('hero', heroMaxHp());
  state.hero.hp = state.hero.shownHp = Math.max(1, Math.min(heroMaxHp(), p.heroHp));
  spawnMonster();
  state.monster.hp = state.monster.shownHp = Math.max(1, Math.min(state.monster.maxHp, p.monsterHp));
  state.saves = p.saves || 0;
  state.coins = state.coinsShown = p.coins || 0;
  state.coinSaves = p.coinSaves || 0;
  state.auto = !!p.auto;
  state.autoStop = p.autoStop || CONFIG.auto.stopAt;
  state.coinFly = [];
  state.autoStand = p.autoStand || CONFIG.blackjack.autoStandAt;
  const same = !!p.bj === BJ();   // the rules changed since the save: new deck, empty hand
  state.deckBJ = BJ();
  state.deck = same && Array.isArray(p.deck) && p.deck.length ? p.deck : buildDeck();
  resetRound();
  state.hand = same ? (p.hand || []).map((n) => ({ n, t: 9, bad: false, scored: true })) : [];
  state.popups = []; state.timers = []; state.banner = null; state.charge = null;
  state.phase = 'player';
  return true;
}

function resetRound() { state.hand = []; state.flying = []; state.orbs = []; }

function flip() {
  if (state.phase !== 'player') return;
  if (!state.deck.length) state.deck = buildDeck();
  let n = state.deck.pop();
  if (state.forceBust && state.hand.length) {
    const bad = BJ() ? buildDeck().find((d) => busts(d)) : state.hand[0].n;
    if (bad != null) { n = bad; state.forceBust = false; }
  } else if (busts(n) && Math.random() < CONFIG.bust.luck) {
    // Lucky: swap the busting card for one from the deck that does not bust.
    const i = state.deck.findIndex((d) => !busts(d));
    if (i >= 0) { const safe = state.deck[i]; state.deck[i] = n; n = safe; }
    else {   // deck almost empty with no safe card: take one from a fresh deck
      const fresh = buildDeck().find((d) => !busts(d));
      if (fresh != null) n = fresh;
    }
  }
  const card = { n, t: 0, bad: false };
  state.hand.push(card);
  state.phase = 'flipping';
  later(CONFIG.anim.flipTime, () => {
    const twin = BJ() ? null : state.hand.find((c) => c !== card && c.n === n);
    const total = handTotal(state.hand);
    const bust = BJ() ? total > CONFIG.blackjack.target : !!twin;
    if (!bust) sendOrb(card);
    if (bust) {
      card.bad = true; if (twin) twin.bad = true;
      state.phase = 'bust';
      state.bustReady = false;
      showBanner('BUST!', CONFIG.ui.attackColor);
      later(0.45, () => { state.bustReady = true; });
    } else if (BJ() ? total === CONFIG.blackjack.target : state.hand.length >= CONFIG.flip7.uniqueNeeded) {
      if (BJ()) showBanner(state.hand.length === 2 ? 'BLACKJACK!' : `${total}!`, '#ffd23f');
      else showBanner('FLIP 7!', CONFIG.ui.flip7Color);
      state.phase = 'busy';
      later(0.7, () => attack(handDamage()));
    } else state.phase = 'player';
  });
}

// Would this card bust the hand? (a double in Flip 7, over 21 in blackjack)
const busts = (n) => (BJ() ? handTotal([...state.hand, { n }]) > CONFIG.blackjack.target : state.hand.some((c) => c.n === n));

const cardColor = (n) => (BJ() ? (bjRed(n) ? '#ff5a6e' : '#8fb4ff') : CONFIG.ui.numberColors[n % CONFIG.ui.numberColors.length] || '#ffffff');

// The new card glows and sends an orb to the score badge; the score counts it when it lands.
function sendOrb(card) {
  const J = CONFIG.juice;
  card.glowT = J.cardGlowTime;
  const i = state.hand.indexOf(card);
  const x = cardPositions(state.hand.length)[i];
  state.orbs.push({ card, color: cardColor(card.n), x0: x, y0: ROW_Y, x1: W / 2, y1: BADGE_Y - 4, t: 0, trailT: 0 });
}

function orbLanded(o) {
  const J = CONFIG.juice;
  o.card.scored = true;
  state.badgePop = J.badgeBump;
  for (let i = 0; i < J.sparks; i++) {
    const a = (i / Math.max(1, J.sparks)) * Math.PI * 2 + Math.random() * 0.4;
    const v = J.sparkSpeed * (0.7 + Math.random() * 0.6);
    state.sparks.push({ x: o.x1, y: o.y1, vx: Math.cos(a) * v * 1.4, vy: Math.sin(a) * v, t: 0, dur: J.sparkTime, r: 3 + Math.random() * 2.5, color: i % 2 ? '#fff6c2' : o.color });
  }
}

// Coins burst out of the beaten monster and fly to the counter; each one adds its share.
const COIN_HUD = { x: 22, y: 24 };
function dropCoins(total) {
  state.coins += total;                 // counted now (saved), shown as they land
  const E = CONFIG.economy, n = Math.max(1, Math.min(total, Math.round(E.coinFlyCount)));
  const x0 = CONFIG.monster.x, y0 = GROUND_Y - CONFIG.monster.size * 0.5;
  for (let i = 0; i < n; i++) {
    const share = Math.floor(total / n) + (i < total % n ? 1 : 0);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const t0 = -i * 0.06 - 0.2;
    state.coinFly.push({ value: share, x0, y0, bx: x0 + Math.cos(a) * 55, by: y0 + Math.sin(a) * 45, t: t0, t0, spin: Math.random() * 6 });
  }
}

const saveCost = () => Math.round(CONFIG.economy.saveCost * Math.pow(CONFIG.economy.saveCostMult, state.coinSaves));
const canPaySave = () => CONFIG.saveHand.enabled && state.coins >= saveCost();
// The ad is the fallback: only when coins can't pay.
const canAdSave = () => CONFIG.saveHand.enabled && !canPaySave() && state.saves < CONFIG.saveHand.adPerStage;
const canSave = () => canPaySave() || canAdSave();
const coinReward = (stage) => Math.round(CONFIG.economy.coinsPerWin * Math.pow(CONFIG.economy.coinsGrowthPerStage, stage));

function saveHand() {
  if (canPaySave()) {
    const cost = saveCost();
    state.coins -= cost; state.coinsShown = state.coins; state.coinPop = 0.25;
    state.coinSaves++;
    state.popups.push({ x: 60, y: 44, text: `-${cost}`, color: '#ffd23f', size: 18, t: 0 });
  } else state.saves++;
  const card = state.hand.pop();     // the double goes away
  state.hand.forEach((c) => { c.bad = false; });
  state.popups.push({ x: W / 2, y: ROW_Y - 40, text: 'SAVED!', color: CONFIG.ui.saveColor, size: 26, t: 0 });
  state.discard = { n: card.n, t: 0 };
  state.banner = null;
  state.phase = 'player';
}

function levelUp() {
  const cost = levelCost();
  if (state.phase !== 'player' || state.coins < cost) return;
  state.coins -= cost; state.coinsShown = state.coins; state.coinPop = 0.25;
  state.popups.push({ x: 60, y: 44, text: `-${cost}`, color: '#ffd23f', size: 18, t: 0 });
  state.level++;
  const add = heroMaxHp() - state.hero.maxHp;
  state.hero.maxHp = heroMaxHp(); state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + add);
  const hx = CONFIG.hero.x, hy = GROUND_Y - CONFIG.hero.size * 0.5;
  state.popups.push({ x: hx, y: hy - 40, text: 'LEVEL UP!', color: '#ffe066', size: 26, t: 0 });
  const L = CONFIG.level;
  state.popups.push({ x: hx + 10, y: hy - 8, text: `+${L.hpPerLevel} HP  +${Math.round(L.damagePerLevel * 100)}% ATK`, color: '#ffffff', size: 14, t: 0 });
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120;
    state.sparks.push({ x: hx, y: hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, dur: 0.6, r: 3 + Math.random() * 3, color: '#ffe066' });
  }
  state.levelPop = 0.3;
  saveProgress();
}

function skipBust() {
  const dmg = bustHit();
  state.banner = null;
  if (dmg > 0) attack(dmg, true);
  else { resetRound(); state.phase = 'busy'; later(CONFIG.anim.enemyDelay, enemyTurn); }
}

// ATTACK: the cards fly up to the hero one by one, the number above him
// grows, then he lunges and hits for `dmg`.
function attack(dmg, consolation = false) {
  if (!state.hand.length) return;
  state.phase = 'attacking';
  state.hand.forEach((c) => { c.scored = true; });
  state.orbs = [];
  const A = CONFIG.anim;
  const hx = atkPos().x, hy = atkPos().y;
  const sum = handSum();
  state.charge = { value: dmg, target: dmg, sum, consolation, popT: 0, mult: false };
  const cards = state.hand;
  const pos = cardPositions(cards.length);
  cards.forEach((c, i) => {
    state.flying.push({ n: c.n, bad: c.bad, x0: pos[i], y0: ROW_Y, x1: hx, y1: hy, t: -i * A.cardFlyStagger });
  });
  state.hand = [];
  const allIn = (cards.length - 1) * A.cardFlyStagger + A.cardFlyTime;
  // Multiplier stamp, then the hit.
  later(allIn + 0.12, () => {
    state.charge.value = dmg; state.charge.mult = true; state.charge.popT = 0.25;
  });
  later(allIn + 0.45, () => {
    startAttack(state.hero, state.monster, () => {
      hit(state.monster, dmg);
      state.charge = null;
    }, () => {
      if (state.monster.hp <= 0) stageClear();
      else later(A.enemyDelay, enemyTurn);
    });
  });
}

function enemyTurn() {
  state.phase = 'enemy';
  startAttack(state.monster, state.hero, () => hit(state.hero, monsterDamage(state.stage)), () => {
    if (state.hero.hp <= 0) heroDefeated();
    else state.phase = 'player';
  });
}

function stageClear() {
  state.phase = 'busy';
  dropCoins(coinReward(state.stage));
  later(CONFIG.anim.deathTime + 0.2, () => {
    showBanner('STAGE CLEAR', CONFIG.ui.saveColor);
    later(0.6, () => {
      state.stage++;
      state.saves = 0;
      if (CONFIG.economy.costResetsEachStage) state.coinSaves = 0;
      if (CONFIG.hero.healOnStageClear) { state.hero.maxHp = heroMaxHp(); state.hero.hp = state.hero.maxHp; }
      spawnMonster();
      state.phase = 'player';
    });
  });
}

function heroDefeated() {
  state.phase = 'busy';
  const consolation = Math.round(coinReward(state.stage) * CONFIG.economy.coinsOnDefeat);
  if (consolation > 0) dropCoins(consolation);
  later(CONFIG.anim.deathTime + 0.2, () => {
    showBanner('DEFEATED', CONFIG.ui.attackColor);
    later(0.9, () => {           // retry the same stage
      state.hero = makeActor('hero', heroMaxHp());
      state.hero.spawnT = CONFIG.anim.spawnTime;
      spawnMonster();
      resetRound();
      state.saves = 0;
      state.phase = 'player';
    });
  });
}

function hit(target, dmg) {
  const A = CONFIG.anim, F = CONFIG.fx;
  const tx = target.kind === 'hero' ? CONFIG.hero.x : CONFIG.monster.x;
  const ts = target.kind === 'hero' ? CONFIG.hero.size : CONFIG.monster.size;
  const cy = GROUND_Y - ts * 0.45;
  if (target.kind === 'monster') {
    state.fx.push(makeStar(tx - ts * 0.3, cy, F.starSize));
  } else if (F.starOnHero) {
    state.fx.push(makeStar(tx + ts * 0.2, cy, F.starSize * 0.8));
  }
  target.hp = Math.max(0, target.hp - dmg);
  target.hitT = A.hitTime;
  if (target.hp <= 0) target.deathT = 0;
  const x = target.kind === 'hero' ? CONFIG.hero.x : CONFIG.monster.x;
  const size = target.kind === 'hero' ? CONFIG.hero.size : CONFIG.monster.size;
  const big = dmg >= target.maxHp * A.bigHitRatio;
  state.popups.push({ x, y: GROUND_Y - size * 0.9, text: `-${dmg}`, color: target.kind === 'hero' ? '#ff6b6b' : '#ffffff', size: big ? 34 : 24, t: 0 });
  if (big) state.shakeT = 0.25;
}

function startAttack(attacker, target, onImpact, onDone) {
  attacker.anim = { t: 0, onImpact, onDone, impacted: false };
}

function showBanner(text, color) { state.banner = { text, color, t: 0 }; }

// ---- Update ----------------------------------------------------------------

function update(dt) {
  if (state.paused) return;
  if (state.deckBJ !== BJ() && state.phase === 'player') {   // rules switched in ⚙: new deck, empty hand
    state.deckBJ = BJ(); state.deck = buildDeck(); resetRound(); saveProgress();
  }
  dt *= Math.max(0.1, CONFIG.anim.gameSpeed);
  const A = CONFIG.anim;

  for (const tm of state.timers.slice()) {
    tm.t -= dt;
    if (tm.t <= 0) { state.timers.splice(state.timers.indexOf(tm), 1); tm.fn(); }
  }

  for (const a of [state.hero, state.monster]) {
    a.time += dt;
    a.hitT = Math.max(0, a.hitT - dt);
    a.spawnT = Math.max(0, a.spawnT - dt);
    if (a.deathT >= 0) a.deathT += dt;
    a.shownHp += (a.hp - a.shownHp) * Math.min(1, dt * 8);
    if (a.anim) {
      a.anim.t += dt;
      const p = a.anim.t / A.attackTime;
      if (!a.anim.impacted && p >= 0.5) { a.anim.impacted = true; a.anim.onImpact(); }
      if (p >= 1) { const done = a.anim.onDone; a.anim = null; done(); }
    }
  }

  for (const c of state.hand) c.t += dt;
  if (state.discard && (state.discard.t += dt) > 0.5) state.discard = null;

  for (const f of state.flying.slice()) {
    f.t += dt;
    if (f.t >= A.cardFlyTime) {
      state.flying.splice(state.flying.indexOf(f), 1);
      if (state.charge && !state.charge.mult) state.charge.popT = 0.15;   // each card lands: bump
    }
  }
  if (state.charge) state.charge.popT = Math.max(0, state.charge.popT - dt);

  state.popups = state.popups.filter((p) => (p.t += dt) < A.popupTime);
  state.fx = state.fx.filter((f) => (f.t += dt) < f.dur);
  if (state.banner && (state.banner.t += dt) > A.bannerTime && state.phase !== 'bust') state.banner = null;
  state.shakeT = Math.max(0, state.shakeT - dt);
  if (state.phase === 'player' && state.prevPhase !== 'player') saveProgress();
  updateAuto(dt);
  state.coinPop = Math.max(0, state.coinPop - dt);
  state.levelPop = Math.max(0, (state.levelPop || 0) - dt);
  for (const c of state.coinFly.slice()) {
    c.t += dt;
    if (c.t >= CONFIG.economy.coinFlyTime) {
      state.coinFly.splice(state.coinFly.indexOf(c), 1);
      state.coinsShown = Math.min(state.coins, state.coinsShown + c.value);
      state.coinPop = 0.2;
    }
  }
  if (!state.coinFly.length) state.coinsShown = state.coins;
  state.prevPhase = state.phase;
  state.badgePop = Math.max(0, state.badgePop - dt);
  const J = CONFIG.juice;
  for (const c of state.hand) if (c.glowT > 0) c.glowT = Math.max(0, c.glowT - dt);
  for (const o of state.orbs.slice()) {
    o.t += dt;
    const k = Math.min(1, o.t / Math.max(0.01, J.orbTime));
    o.x = lerp(o.x0, o.x1, easeInOut(k)); o.y = lerp(o.y0, o.y1, easeInOut(k)) - Math.sin(k * Math.PI) * J.orbArc;
    if (J.trail > 0 && (o.trailT -= dt) <= 0) {
      o.trailT = J.orbTime / J.trail;
      state.sparks.push({ x: o.x, y: o.y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, t: 0, dur: 0.3, r: J.orbSize * 0.45, color: o.color });
    }
    if (k >= 1) { state.orbs.splice(state.orbs.indexOf(o), 1); orbLanded(o); }
  }
  state.sparks = state.sparks.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; return (p.t += dt) < p.dur; });
}

// ---- Auto battle -----------------------------------------------------------

const autoUnlocked = () => state.stage >= CONFIG.auto.unlockStage;
const stageName = (i) => {
  const per = Math.max(1, Math.round(CONFIG.monster.stagesPerWorld));
  return `${Math.floor(i / per) + 1}-${(i % per) + 1}`;
};

function updateAuto(dt) {
  if (!state.auto || !autoUnlocked()) return;
  if (state.phase !== state.prevPhase) state.autoT = state.phase === 'bust' ? CONFIG.auto.bustWait : CONFIG.auto.thinkTime;
  if (state.phase === 'bust') {
    if (state.bustReady && (state.autoT -= dt) <= 0) skipBust();
  } else if (state.phase === 'player' && (state.autoT -= dt) <= 0) {
    state.autoT = CONFIG.auto.thinkTime;
    const stop = BJ() ? handSum() >= state.autoStand : state.hand.length >= Math.min(state.autoStop, CONFIG.flip7.uniqueNeeded);
    if (stop) attack(handDamage());
    else flip();
  }
}

// ---- Input -----------------------------------------------------------------

function toCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(W, ((e.clientX - rect.left) * W) / rect.width)),
    y: Math.max(0, Math.min(H, ((e.clientY - rect.top) * H) / rect.height)),
  };
}

const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function buttonRects() {
  return {
    flip: { x: 16, y: BTN_Y, w: 158, h: BTN_H },
    attack: { x: 186, y: BTN_Y, w: 158, h: BTN_H },
    save: { x: 50, y: 428, w: 260, h: 62 },
    skip: { x: 105, y: 502, w: 150, h: 44 },
    level: { x: 252, y: 6, w: 100, h: 44 },        // LEVEL UP (top right)
    auto: { x: 308, y: 412, w: 40, h: 36 },        // round AUTO button (right of the Flip 7 bar)
    stopDown: { x: 290, y: 448, w: 24, h: 26 },     // ▼ [cards 4] ▲ under it
    stopUp: { x: 340, y: 448, w: 20, h: 26 },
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
  const r = buttonRects();
  if (inRect(p, r.level) && state.phase === 'player') { state.press = { key: 'level', t: 0.12 }; levelUp(); return; }
  if (autoUnlocked()) {
    if (inRect(p, r.auto)) { state.press = { key: 'auto', t: 0.12 }; state.auto = !state.auto; state.autoT = CONFIG.auto.thinkTime; saveProgress(); return; }
    if (state.phase !== 'bust') {
      const B = CONFIG.blackjack;
      const key = BJ() ? 'autoStand' : 'autoStop';
      const min = BJ() ? B.minStand : 1;
      const max = BJ() ? B.target : Math.max(1, Math.min(CONFIG.auto.maxStop, CONFIG.flip7.uniqueNeeded));
      if (inRect(p, r.stopDown)) { state[key] = Math.max(min, state[key] - 1); saveProgress(); return; }
      if (inRect(p, r.stopUp)) { state[key] = Math.min(max, state[key] + 1); saveProgress(); return; }
    }
  }
  if (state.phase === 'bust') {
    if (!state.bustReady) return;
    if (canSave() && inRect(p, r.save)) { state.press = { key: 'save', t: 0.12 }; saveHand(); }
    else if (inRect(p, r.skip)) { state.press = { key: 'skip', t: 0.12 }; skipBust(); }
    return;
  }
  if (state.auto && autoUnlocked()) return;   // auto plays: FLIP / ATTACK are off
  if (inRect(p, r.flip)) { state.press = { key: 'flip', t: 0.12 }; flip(); }
  else if (inRect(p, r.attack) && state.phase === 'player' && state.hand.length) {
    state.press = { key: 'attack', t: 0.12 }; attack(handDamage());
  }
});

// ---- Shapes (placeholder art; each one is also an asset fallback) ----------

const gameFont = () => (window.AssetPanel ? AssetPanel.fontStack : 'system-ui, sans-serif');
const OUTLINE = () => CONFIG.ui.outlineColor;

function roundRectPath(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// Knight, feet at (0,0), height s.
function drawHeroShape(c, s) {
  c.save();
  c.lineWidth = s * 0.035; c.lineJoin = 'round'; c.strokeStyle = OUTLINE();
  // legs
  c.fillStyle = '#3b4a6b';
  roundRectPath(c, -s * 0.18, -s * 0.28, s * 0.14, s * 0.28, s * 0.04); c.fill(); c.stroke();
  roundRectPath(c, s * 0.04, -s * 0.28, s * 0.14, s * 0.28, s * 0.04); c.fill(); c.stroke();
  // body
  c.fillStyle = '#4aa3ff';
  roundRectPath(c, -s * 0.25, -s * 0.62, s * 0.5, s * 0.4, s * 0.1); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.3)';
  roundRectPath(c, -s * 0.19, -s * 0.58, s * 0.2, s * 0.1, s * 0.05); c.fill();
  // belt
  c.fillStyle = '#8d5a2b'; c.fillRect(-s * 0.25, -s * 0.33, s * 0.5, s * 0.06);
  c.strokeRect(-s * 0.25, -s * 0.33, s * 0.5, s * 0.06);
  // head / helmet
  c.fillStyle = '#c9d3df';
  c.beginPath(); c.arc(0, -s * 0.78, s * 0.2, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#2a2f3a';
  roundRectPath(c, -s * 0.02, -s * 0.83, s * 0.2, s * 0.07, s * 0.03); c.fill();
  c.fillStyle = '#ff5a4a';
  c.beginPath(); c.ellipse(-s * 0.02, -s * 1.0, s * 0.05, s * 0.09, -0.3, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore();
}

// Sword, pivot (handle) at (0,0), pointing up, length L.
function drawSwordShape(c, L) {
  c.save();
  c.lineWidth = Math.max(2, L * 0.04); c.lineJoin = 'round'; c.strokeStyle = OUTLINE();
  c.fillStyle = '#8d5a2b';
  roundRectPath(c, -L * 0.04, -L * 0.18, L * 0.08, L * 0.22, L * 0.03); c.fill(); c.stroke();
  c.fillStyle = '#ffd23f';
  roundRectPath(c, -L * 0.14, -L * 0.22, L * 0.28, L * 0.06, L * 0.03); c.fill(); c.stroke();
  c.fillStyle = '#e8eef5';
  c.beginPath();
  c.moveTo(-L * 0.06, -L * 0.22); c.lineTo(-L * 0.06, -L * 0.9); c.lineTo(0, -L); c.lineTo(L * 0.06, -L * 0.9); c.lineTo(L * 0.06, -L * 0.22);
  c.closePath(); c.fill(); c.stroke();
  c.restore();
}

// Slime, feet at (0,0), height s.
function drawMonsterShape(c, s) {
  c.save();
  c.lineWidth = s * 0.035; c.lineJoin = 'round'; c.strokeStyle = OUTLINE();
  c.fillStyle = '#7ad04a';
  c.beginPath();
  c.moveTo(-s * 0.5, 0);
  c.bezierCurveTo(-s * 0.55, -s * 0.6, -s * 0.25, -s * 0.95, 0, -s * 0.95);
  c.bezierCurveTo(s * 0.25, -s * 0.95, s * 0.55, -s * 0.6, s * 0.5, 0);
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath(); c.ellipse(-s * 0.2, -s * 0.7, s * 0.08, s * 0.12, -0.5, 0, Math.PI * 2); c.fill();
  // eyes (looking left, at the hero)
  for (const ex of [-s * 0.22, s * 0.05]) {
    c.fillStyle = '#fff';
    c.beginPath(); c.ellipse(ex, -s * 0.52, s * 0.1, s * 0.13, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = OUTLINE();
    c.beginPath(); c.arc(ex - s * 0.035, -s * 0.5, s * 0.05, 0, Math.PI * 2); c.fill();
  }
  c.beginPath(); c.moveTo(-s * 0.2, -s * 0.28); c.quadraticCurveTo(-s * 0.08, -s * 0.2, s * 0.04, -s * 0.28); c.stroke();
  c.restore();
}

function drawCardFrontShape(c, w, h) {
  c.save();
  c.fillStyle = '#fffaf0'; c.strokeStyle = OUTLINE(); c.lineWidth = Math.max(2, w * 0.06);
  roundRectPath(c, 0, 0, w, h, w * 0.16); c.fill(); c.stroke();
  c.restore();
}

function drawCardBackShape(c, w, h) {
  c.save();
  c.fillStyle = '#7b4bd6'; c.strokeStyle = OUTLINE(); c.lineWidth = Math.max(2, w * 0.06);
  roundRectPath(c, 0, 0, w, h, w * 0.16); c.fill(); c.stroke();
  c.fillStyle = '#ffd23f';
  c.font = `${CONFIG.textWeight} ${Math.round(h * 0.42)}px ${gameFont()}`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('7', w / 2, h / 2 + h * 0.03);
  c.restore();
}

function drawBattleBgShape(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#6fb7d8'); g.addColorStop(0.75, '#a9d6dc');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#5c9e6e';
  c.beginPath(); c.ellipse(w * 0.2, h * 0.88, w * 0.45, h * 0.2, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(w * 0.85, h * 0.9, w * 0.4, h * 0.18, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6aa85a'; c.fillRect(0, h * (GROUND_Y / BATTLE_H), w, h);
}

function drawTableShape(c, w, h) {
  c.fillStyle = '#1f5a44'; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, 0, w, h * 0.03);
}

// Two fanned cards (AUTO "stop at N cards" icon), fallback for icon_cards.
function drawCardsIconShape(c, w, h) {
  c.save(); c.lineWidth = Math.max(1.5, w * 0.06); c.strokeStyle = CONFIG.ui.outlineColor;
  c.save(); c.translate(w * 0.32, h * 0.5); c.rotate(-0.2);
  roundRectPath(c, -w * 0.28, -h * 0.42, w * 0.56, h * 0.8, w * 0.08); c.fillStyle = '#d9581c'; c.fill(); c.stroke(); c.restore();
  roundRectPath(c, w * 0.3, h * 0.1, w * 0.66, h * 0.86, w * 0.08); c.fillStyle = '#ff8a1e'; c.fill(); c.stroke();
  roundRectPath(c, w * 0.38, h * 0.2, w * 0.5, h * 0.66, w * 0.05); c.fillStyle = '#fff1d6'; c.fill();
  c.restore();
}

function drawCoinShape(c, w, h) {
  c.save();
  c.translate(w / 2, h / 2);
  const r = Math.min(w, h) / 2 - 2;
  c.lineWidth = Math.max(2, r * 0.14); c.strokeStyle = OUTLINE();
  c.fillStyle = '#ffc21a'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#ffe066'; c.beginPath(); c.arc(0, 0, r * 0.66, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawScoreBadgeShape(c, w, h) {
  c.save();
  c.lineWidth = 3; c.strokeStyle = OUTLINE();
  c.fillStyle = '#ffc21a'; roundRectPath(c, w * 0.2, 0, w * 0.6, h, h * 0.3); c.fill(); c.stroke();
  c.fillStyle = '#6b3a14'; roundRectPath(c, w * 0.25, h * 0.16, w * 0.5, h * 0.68, h * 0.2); c.fill();
  c.restore();
}

function drawStagePlateShape(c, w, h) {
  c.save();
  c.lineWidth = 3; c.strokeStyle = OUTLINE();
  c.fillStyle = '#ffc21a'; roundRectPath(c, 0, 0, w, h, h * 0.4); c.fill(); c.stroke();
  c.fillStyle = '#6b3a14'; roundRectPath(c, w * 0.06, h * 0.16, w * 0.88, h * 0.68, h * 0.3); c.fill();
  c.restore();
}

function drawButtonShape(c, x, y, w, h, color) {
  const r = h * 0.3;
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.4)';
  roundRectPath(c, x, y + 5, w, h, r); c.fill();
  c.fillStyle = color;
  roundRectPath(c, x, y, w, h, r); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.28)';
  roundRectPath(c, x + 6, y + 4, w - 12, h * 0.36, r * 0.7); c.fill();
  c.lineWidth = 3; c.strokeStyle = OUTLINE();
  roundRectPath(c, x, y, w, h, r); c.stroke();
  c.restore();
}

// ---- Assets ------------------------------------------------------------------

const ASSETS = [
  { key: 'background', label: 'Battle background', size: '720×524 (top half, no outlines)',
    draw: (c, w, h) => drawBattleBgShape(c, w, h) },
  { key: 'table', label: 'Card table', size: '720×596 (bottom half)',
    draw: (c, w, h) => drawTableShape(c, w, h) },
  { key: 'hero', label: 'Hero (sprite sheet: idle, attack, hurt)', size: '840×280: 3 square frames in a row (idle, attack, hurt), facing right, feet at the bottom center of each frame. A single image also works (no pose change)',
    draw: (c, w, h) => { c.translate(w / 2, h * 0.98); drawHeroShape(c, h * 0.86); } },
  { key: 'hero_weapon', label: 'Hero sword', size: '68×200, transparent, pointing up, handle at the bottom (the hand holds it at hero.weaponGrip)',
    draw: (c, w, h) => { c.translate(w / 2, h); drawSwordShape(c, h); } },
  ...MONSTERS.map((m, i) => ({
    key: m.key, label: `Monster ${i + 1}: ${m.name} (stage ${i + 1})`, size: 'about 256 px tall, transparent, feet at the bottom center, facing left',
    draw: (c, w, h) => { c.translate(w / 2, h * 0.98); drawMonsterShape(c, h * 0.95); },
  })),
  { key: 'fx_star', label: 'Impact star effect', size: '200×200, transparent (shown where a hit lands)',
    draw: (c, w, h) => { c.translate(w / 2, h / 2); drawStarShape(c, w * 0.9); } },
  { key: 'card_front', label: 'Card front (grey master)', size: '160×246, neutral grey: tinted per number with ui.numberColors, number drawn on top',
    draw: (c, w, h) => drawCardFrontShape(c, w, h) },
  { key: 'card_back', label: 'Card back', size: '160×232',
    draw: (c, w, h) => drawCardBackShape(c, w, h) },
  { key: 'icon_attack', label: 'Attack icon (sword + impact)', size: '128×128, transparent (under the hero HP bar and on the score panel)',
    draw: (c, w, h) => drawAtkIconShape(c, w, h) },
  { key: 'icon_cards', label: 'Cards icon (AUTO stop at N)', size: '123×128, transparent, number drawn on the front card',
    draw: (c, w, h) => drawCardsIconShape(c, w, h) },
  { key: 'coin', label: 'Coin', size: '128×128, transparent (counter, flying coins)',
    draw: (c, w, h) => drawCoinShape(c, w, h) },
  { key: 'score_badge', label: 'Score badge', size: '440×138 (gold plate behind the damage preview, number drawn on top)',
    draw: (c, w, h) => drawScoreBadgeShape(c, w, h * 0.5) },
  { key: 'stage_plate', label: 'Stage plate', size: '320×101 (behind the stage number, top center)',
    draw: (c, w, h) => drawStagePlateShape(c, w, h * 0.4) },
  { key: 'button_flip', label: 'FLIP button', size: '632×264 (text drawn on top)',
    draw: (c, w, h) => drawButtonShape(c, 2, 2, w - 4, h - 10, CONFIG.ui.flipColor) },
  { key: 'button_attack', label: 'ATTACK button', size: '632×264 (text drawn on top)',
    draw: (c, w, h) => drawButtonShape(c, 2, 2, w - 4, h - 10, CONFIG.ui.attackColor) },
  { key: 'button_save', label: 'Save hand button', size: '1040×248 (text drawn on top)',
    draw: (c, w, h) => drawButtonShape(c, 2, 2, w - 4, h - 10, CONFIG.ui.saveColor) },
];

const art = (key) => (window.AssetPanel ? AssetPanel.image(key) : null);
const artScale = (key) => (key in CONFIG.artScale ? Math.max(0, CONFIG.artScale[key]) : 1);

// ---- Render ----------------------------------------------------------------

function outlinedText(text, x, y, { size = 16, color = CONFIG.ui.textColor, align = 'left', baseline = 'middle', width, c = ctx } = {}) {
  c.font = `${CONFIG.textWeight} ${size}px ${gameFont()}`;
  c.textAlign = align; c.textBaseline = baseline; c.lineJoin = 'round';
  c.lineWidth = width != null ? width : Math.max(2, size * CONFIG.ui.outlineWidth);
  c.strokeStyle = CONFIG.ui.outlineColor;
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
  c.textBaseline = 'alphabetic';
}

const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const easeInOut = (t) => { t = Math.min(1, Math.max(0, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const lerp = (a, b, k) => a + (b - a) * k;

// Pose of an actor this frame: offset, squash/stretch, sword angle, flash…
function actorPose(a, dir) {
  const A = CONFIG.anim, Hc = CONFIG.hero;
  const breath = Math.sin(a.time * Math.PI * 2 * A.breathSpeed) * A.breathAmount;
  const pose = { dx: 0, dy: 0, sx: 1 - breath, sy: 1 + breath, rot: 0, alpha: 1, flash: 0, weapon: Hc.weaponRest };
  if (a.anim) {
    const p = a.anim.t / A.attackTime, q = A.squash;
    if (p < 0.35) {
      const k = easeInOut(p / 0.35);
      pose.dx = -12 * dir * k; pose.sx = 1 + q * k; pose.sy = 1 - q * k;
      pose.weapon = lerp(Hc.weaponRest, Hc.weaponWindup, k);
    } else if (p < 0.55) {
      const k = ease((p - 0.35) / 0.2);
      pose.dx = lerp(-12 * dir, A.lunge * dir, k); pose.sx = lerp(1 + q, 1 - q, k); pose.sy = lerp(1 - q, 1 + q, k);
      pose.weapon = lerp(Hc.weaponWindup, Hc.weaponSwing, k);
    } else {
      const k = easeInOut((p - 0.55) / 0.45);
      pose.dx = A.lunge * dir * (1 - k); pose.sx = lerp(1 - q, 1, k); pose.sy = lerp(1 + q, 1, k);
      pose.weapon = lerp(Hc.weaponSwing, Hc.weaponRest, k);
    }
  }
  if (a.hitT > 0) {
    const k = a.hitT / A.hitTime;
    pose.dx += -dir * A.knockback * k + (Math.random() * 2 - 1) * A.hitShake * k;
    pose.sx *= 1 + 0.12 * k; pose.sy *= 1 - 0.12 * k;
    if (A.hitTime - a.hitT < A.flashTime) pose.flash = 1;
  }
  if (a.spawnT > 0) {
    const k = 1 - a.spawnT / A.spawnTime;
    const s = k < 0.7 ? ease(k / 0.7) * 1.15 : lerp(1.15, 1, (k - 0.7) / 0.3);
    pose.sx *= s; pose.sy *= s;
  }
  if (a.deathT >= 0) {
    const k = ease(a.deathT / A.deathTime);
    pose.rot = -dir * (Math.PI / 2) * k;
    pose.alpha = 1 - Math.min(1, a.deathT / A.deathTime);
    pose.dx += -dir * 20 * k;
  }
  // Sprite sheet frame: 0 idle, 1 attack, 2 hurt.
  if (a.hitT > 0 || a.deathT >= 0) pose.frame = 2;
  else if (a.anim) {
    const p = a.anim.t / A.attackTime;
    pose.frame = p >= Hc.attackPoseFrom && p < Hc.attackPoseTo ? 1 : 0;
  } else pose.frame = 0;
  return pose;
}

// Each actor is drawn into its own small canvas first, so the white hit
// flash covers only its shape (sword included).
const actorCanvas = {};
function actorLayer(key, w, h) {
  let l = actorCanvas[key];
  if (!l) { l = document.createElement('canvas'); actorCanvas[key] = l; }
  const pw = Math.ceil(w * renderScale), ph = Math.ceil(h * renderScale);
  if (l.width !== pw || l.height !== ph) { l.width = pw; l.height = ph; }
  const c = l.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, pw, ph);
  c.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  return { l, c };
}

// Frames in a sprite sheet: one row of square frames (840×280 = 3). A single image = 1.
const frameCount = (img) => Math.max(1, Math.round(img.naturalWidth / img.naturalHeight));

// isSheet: the image is a row of square frames (the hero). Other sprites are one
// image, whatever their width (a wide one like the bat must not be cut in frames).
function drawSprite(c, key, s, shape, frame = 0, isSheet = false) {
  const img = art(key);
  const size = s * artScale(key);
  if (img) {
    const n = isSheet ? frameCount(img) : 1;
    const fw = img.naturalWidth / n, f = Math.min(frame, n - 1);
    const h = size, w = h * fw / img.naturalHeight;
    c.drawImage(img, f * fw, 0, fw, img.naturalHeight, -w / 2, -h, w, h);
  } else {
    c.save(); c.scale(artScale(key), artScale(key)); shape(c, s); c.restore();
  }
}

function drawActor(a, isHero) {
  if (a.deathT >= CONFIG.anim.deathTime) return;
  const Hc = CONFIG.hero;
  const s = isHero ? Hc.size : CONFIG.monster.size;
  const dir = isHero ? 1 : -1;
  const pose = actorPose(a, dir);
  const LW = s * 2.6, LH = s * 2.2, fx = LW / 2, fy = LH * 0.92;
  const { l, c } = actorLayer(isHero ? 'hero' : 'monster', LW, LH);
  c.translate(fx, fy);
  if (isHero) {
    // sword first, so the fist covers its grip
    c.save();
    const sheet = art('hero');
    const attackPose = pose.frame === 1 && sheet && frameCount(sheet) > 1;
    const hs = s * artScale('hero');
    c.translate((attackPose ? Hc.attackHandX : Hc.handX) * hs, -(attackPose ? Hc.attackHandY : Hc.handY) * hs);
    c.rotate((pose.weapon * Math.PI) / 180);
    const L = Hc.weaponLength * s * artScale('hero_weapon');
    c.translate(0, Hc.weaponGrip * L);
    const img = art('hero_weapon');
    if (img) { const w = L * img.naturalWidth / img.naturalHeight; c.drawImage(img, -w / 2, -L, w, L); }
    else drawSwordShape(c, L);
    c.restore();
    drawSprite(c, 'hero', s, drawHeroShape, pose.frame, true);
  } else drawSprite(c, a.key || 'monster', s, drawMonsterShape);
  if (pose.flash) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.fillRect(0, 0, l.width, l.height);
    c.globalCompositeOperation = 'source-over';
  }
  // shadow
  const x = (isHero ? Hc.x : CONFIG.monster.x) + pose.dx;
  ctx.save();
  ctx.globalAlpha = 0.25 * pose.alpha;
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(x, GROUND_Y, s * 0.32 * pose.sx, s * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = pose.alpha;
  ctx.translate(x, GROUND_Y + pose.dy);
  ctx.rotate(pose.rot);
  ctx.scale(pose.sx, pose.sy);
  ctx.drawImage(l, -fx, -fy, LW, LH);
  ctx.restore();
}

function drawHpBar(a, x, y, color) {
  const w = 96, h = 14;
  ctx.save();
  roundRectPath(ctx, x - w / 2, y, w, h, h / 2); ctx.fillStyle = CONFIG.ui.outlineColor; ctx.fill();
  const k = Math.max(0, a.shownHp / a.maxHp);
  if (k > 0.01) { roundRectPath(ctx, x - w / 2 + 2, y + 2, (w - 4) * k, h - 4, (h - 4) / 2); ctx.fillStyle = color; ctx.fill(); }
  ctx.restore();
  outlinedText(`${Math.ceil(a.hp)}`, x, y + h / 2 + 1, { size: 11, align: 'center', width: 3 });
}

function cardPositions(count) {
  const cw = CONFIG.ui.cardWidth;
  const gap = Math.min(6, (W - 20 - count * cw) / Math.max(1, count - 1));
  const total = count * cw + (count - 1) * gap;
  const start = W / 2 - total / 2 + cw / 2;
  return Array.from({ length: count }, (_, i) => start + i * (cw + gap));
}

// Card front tinted with its number's color: the grey (or white) card art is
// multiplied by the color, so every number keeps exactly the same shape.
const tintCache = new Map();
function tintedCardFront(color, w, h) {
  const img = art('card_front');
  const key = `${color}|${w}|${h}|${renderScale}|${img ? img.src : 'shape'}`;
  let c = tintCache.get(key);
  if (c) return c;
  if (tintCache.size > 60) tintCache.clear();
  c = document.createElement('canvas');
  c.width = Math.ceil(w * renderScale); c.height = Math.ceil(h * renderScale);
  const g = c.getContext('2d');
  g.scale(renderScale, renderScale);
  const base = () => { if (img) g.drawImage(img, 0, 0, w, h); else drawCardFrontShape(g, w, h); };
  base();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in';
  base();
  tintCache.set(key, c);
  return c;
}

function drawCard(n, cx, cy, { scaleX = 1, scale = 1, faceUp = true, bad = false, alpha = 1, rot = 0 } = {}) {
  const w = CONFIG.ui.cardWidth, h = CONFIG.ui.cardHeight;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scaleX * scale, scale);
  if (faceUp && BJ()) {   // playing card: white card, rank + suit in red or black
    ctx.drawImage(tintedCardFront('#ffffff', w, h), -w / 2, -h / 2, w, h);
    const col = bjRed(n) ? '#e0283c' : '#1d2233', rank = BJ_RANKS[bjRank(n)];
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `${CONFIG.textWeight} ${Math.round(h * (rank.length > 1 ? 0.36 : 0.44))}px ${gameFont()}`;
    ctx.fillText(rank, 0, -h * 0.1);
    ctx.font = `${Math.round(h * 0.3)}px system-ui, sans-serif`;
    ctx.fillText(BJ_SUITS[bjSuit(n)], 0, h * 0.25);
    ctx.textBaseline = 'alphabetic';
  } else if (faceUp) {
    const col = CONFIG.ui.numberColors[n % CONFIG.ui.numberColors.length] || '#cccccc';
    ctx.drawImage(tintedCardFront(col, w, h), -w / 2, -h / 2, w, h);
    const size = Math.round(h * (n >= 10 ? 0.44 : 0.52));
    outlinedText(String(n), 0, 2, { size, align: 'center', color: CONFIG.ui.numberTextColor, width: 5 });
  } else {
    const img = art('card_back');
    if (img) ctx.drawImage(img, -w / 2, -h / 2, w, h);
    else { ctx.translate(-w / 2, -h / 2); drawCardBackShape(ctx, w, h); ctx.translate(w / 2, h / 2); }
  }
  if (bad) {
    ctx.strokeStyle = '#ff2b2b'; ctx.lineWidth = 4;
    roundRectPath(ctx, -w / 2 - 2, -h / 2 - 2, w + 4, h + 4, w * 0.18); ctx.stroke();
  }
  ctx.restore();
}

function drawHand() {
  const A = CONFIG.anim;
  const pos = cardPositions(state.hand.length);
  state.hand.forEach((c, i) => {
    const p = Math.min(1, c.t / A.flipTime);
    let scaleX = Math.abs(Math.cos(p * Math.PI));
    const faceUp = p >= 0.5;
    const drop = (1 - ease(p)) * -26;
    const after = c.t - A.flipTime;
    const pop = after > 0 && after < 0.15 ? 1 + 0.18 * Math.sin((after / 0.15) * Math.PI) : 1;
    const shake = c.bad && state.phase === 'bust' ? Math.sin(c.t * 60) * 2.5 : 0;
    if (c.glowT > 0) drawGlow(pos[i], ROW_Y, CONFIG.ui.cardHeight * CONFIG.juice.cardGlowSize * (1.2 - 0.4 * c.glowT / CONFIG.juice.cardGlowTime), cardColor(c.n), c.glowT / CONFIG.juice.cardGlowTime);
    drawCard(c.n, pos[i] + shake, ROW_Y + drop, { scaleX: Math.max(0.05, scaleX), scale: pop * (c.glowT > 0 ? 1 + 0.08 * Math.sin((1 - c.glowT / CONFIG.juice.cardGlowTime) * Math.PI) : 1), faceUp, bad: c.bad });
  });
  if (state.discard) {
    const k = state.discard.t / 0.5;
    drawCard(state.discard.n, W / 2 + k * 160, ROW_Y - k * 80, { alpha: 1 - k, rot: k * 2, bad: true });
  }
}

function drawFlying() {
  const A = CONFIG.anim;
  for (const f of state.flying) {
    if (f.t < 0) { drawCard(f.n, f.x0, f.y0, { bad: f.bad }); continue; }
    const k = easeInOut(f.t / A.cardFlyTime);
    const x = lerp(f.x0, f.x1, k), y = lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 60;
    drawCard(f.n, x, y, { scale: lerp(1, 0.45, k), rot: k * 6, bad: f.bad, alpha: f.bad ? 0.7 : 1 });
  }
}

// Soft round glow (radial gradient) in a color.
function drawGlow(x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawOrbs() {
  for (const p of state.sparks) {
    const k = p.t / p.dur;
    drawGlow(p.x, p.y, p.r * 2 * (1 - k * 0.5), p.color, 1 - k);
  }
  const J = CONFIG.juice;
  for (const o of state.orbs) {
    if (o.x == null) continue;
    drawGlow(o.x, o.y, J.orbSize * 2.4, o.color, 0.9);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(o.x, o.y, J.orbSize * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// Impact star: pops in, then fades.
// Impact star with its random look (spike lengths, shards, speed lines) picked once per hit.
function makeStar(x, y, size) {
  const F = CONFIG.fx;
  const n = Math.max(3, Math.round(F.starSpikes));
  const rot = Math.random() * Math.PI;
  const nl = Math.max(0, Math.round(F.starLines));
  return {
    key: 'fx_star', x, y, size, t: 0, dur: F.starTime, rot,
    spikes: Array.from({ length: n }, () => ({ len: 0.75 + Math.random() * 0.35, jit: (Math.random() - 0.5) * 0.35 })),
    shards: Array.from({ length: Math.max(0, Math.round(F.starShards)) }, () => ({
      a: Math.random() * Math.PI * 2, v: 0.55 + Math.random() * 0.5, spin: (Math.random() - 0.5) * 12, s: 0.07 + Math.random() * 0.06 })),
    lines: Array.from({ length: nl }, (_, i) => ({
      a: (i / nl) * Math.PI * 2 + (Math.random() - 0.5) * 0.4, len: 0.18 + Math.random() * 0.15 })),
  };
}

// Procedural impact star: pops in with overshoot, spikes thin out, then it breaks
// into flying shards while speed lines burst out.
function drawProcStar(f, k) {
  const F = CONFIG.fx, R = f.size * 0.5, out = CONFIG.ui.outlineColor;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // speed lines
  if (k < 0.75) {
    const lk = k / 0.75;
    ctx.strokeStyle = out; ctx.lineWidth = F.outlineWidth + 1.5;
    for (const L of f.lines) {
      const r1 = R * (0.7 + lk * 0.9), r2 = r1 + R * L.len * 2 * (1 - lk);
      ctx.beginPath(); ctx.moveTo(Math.cos(L.a) * r1, Math.sin(L.a) * r1); ctx.lineTo(Math.cos(L.a) * r2, Math.sin(L.a) * r2); ctx.stroke();
    }
    ctx.strokeStyle = F.starColor; ctx.lineWidth = Math.max(1, F.outlineWidth - 1);
    for (const L of f.lines) {
      const r1 = R * (0.7 + lk * 0.9), r2 = r1 + R * L.len * 2 * (1 - lk);
      ctx.beginPath(); ctx.moveTo(Math.cos(L.a) * r1, Math.sin(L.a) * r1); ctx.lineTo(Math.cos(L.a) * r2, Math.sin(L.a) * r2); ctx.stroke();
    }
  }
  // star body
  if (k < 0.6) {
    const pk = k / 0.6;
    const sc = pk < 0.35 ? lerp(0.25, 1.15, ease(pk / 0.35)) : lerp(1.15, 0.85, (pk - 0.35) / 0.65);
    const thin = pk < 0.35 ? 0.42 : lerp(0.42, 0.2, (pk - 0.35) / 0.65);   // inner radius: spikes get sharper
    const spin = f.rot + k * 0.8;
    const path = (scale) => {
      ctx.beginPath();
      const n = f.spikes.length;
      for (let i = 0; i < n; i++) {
        const sp = f.spikes[i];
        const a = spin + (i / n) * Math.PI * 2 + sp.jit * 0.3;
        const a2 = a + Math.PI / n;
        ctx.lineTo(Math.cos(a) * R * sp.len * sc * scale, Math.sin(a) * R * sp.len * sc * scale);
        ctx.lineTo(Math.cos(a2) * R * thin * sc * scale, Math.sin(a2) * R * thin * sc * scale);
      }
      ctx.closePath();
    };
    path(1); ctx.fillStyle = F.starColor; ctx.fill();
    ctx.lineWidth = F.outlineWidth; ctx.strokeStyle = out; ctx.stroke();
    path(0.55); ctx.fillStyle = F.starCoreColor; ctx.fill();
  }
  // shards
  if (k > 0.3) {
    const sk = (k - 0.3) / 0.7;
    ctx.globalAlpha *= 1 - Math.max(0, sk - 0.6) / 0.4;
    for (const s of f.shards) {
      const r = R * (0.5 + s.v * 1.6 * ease(sk));
      ctx.save();
      ctx.translate(Math.cos(s.a) * r, Math.sin(s.a) * r);
      ctx.rotate(s.a + s.spin * sk);
      const z = f.size * s.s * (1 - sk * 0.5);
      ctx.beginPath(); ctx.moveTo(z, 0); ctx.lineTo(-z * 0.6, z * 0.6); ctx.lineTo(-z * 0.6, -z * 0.6); ctx.closePath();
      ctx.fillStyle = F.starColor; ctx.fill();
      ctx.lineWidth = Math.max(1.5, F.outlineWidth - 1); ctx.strokeStyle = out; ctx.stroke();
      ctx.restore();
    }
  }
}

function drawFx() {
  if (CONFIG.fx.procedural) {
    for (const f of state.fx) {
      const k = f.t / f.dur;
      ctx.save();
      ctx.translate(f.x, f.y);
      drawProcStar(f, k);
      ctx.restore();
    }
    return;
  }
  for (const f of state.fx) {
    const k = f.t / f.dur;
    ctx.save();
    ctx.translate(f.x, f.y);
    {
      const sc = k < 0.3 ? lerp(0.2, 1.2, ease(k / 0.3)) : lerp(1.2, 1, (k - 0.3) / 0.7);
      ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      ctx.rotate(f.rot + k * 0.6); ctx.scale(sc, sc);
    }
    const img = art(f.key), z = f.size;
    if (img) { const h = z * img.naturalHeight / Math.max(img.naturalWidth, img.naturalHeight), w = z * img.naturalWidth / Math.max(img.naturalWidth, img.naturalHeight); ctx.drawImage(img, -w / 2, -h / 2, w, h); }
    else drawStarShape(ctx, z);
    ctx.restore();
  }
}

function drawStarShape(c, z) {
  c.save();
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = (i % 2 ? 0.22 : 0.5) * z * (i % 4 === 0 ? 1 : 0.85), a = (i / 16) * Math.PI * 2;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.fillStyle = '#ffd23f'; c.fill();
  c.lineWidth = 3; c.strokeStyle = OUTLINE(); c.stroke();
  c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(0, 0, z * 0.13, 0, Math.PI * 2); c.fill();
  c.restore();
}

// Sword icon + attack points under the hero HP bar: the hand's attack while you
// flip, the hit while the cards fly in.
function drawAtk() {
  if (state.hero.deathT >= 0) return;
  const ch = state.charge;
  const value = ch ? ch.value : state.phase === 'bust' ? 0 : liveAttack();
  const pop = 1 + (ch && ch.popT > 0 ? 0.35 * (ch.popT / 0.25) : 0) + (!ch && state.badgePop > 0 ? 0.2 * state.badgePop / Math.max(0.01, CONFIG.juice.badgeBump) : 0);
  const { x, y } = atkPos();
  drawAtkIcon(x - 12 * pop, y, 10 * pop);
  outlinedText(String(value), x - 1, y + 1, { size: Math.round(17 * pop), width: 3.5, color: ch && ch.mult ? '#ffe066' : '#ffffff' });
}

// Attack of the cards already counted on the table (same number as the score panel).
function liveAttack() {
  return handValue(state.hand.filter((c) => c.scored && !c.bad));
}

function drawAtkIcon(x, y, r) {
  const img = art('icon_attack');
  if (img) ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  else { ctx.save(); ctx.translate(x - r, y - r); drawAtkIconShape(ctx, r * 2, r * 2); ctx.restore(); }
}

// Sword with an impact star (fallback for icon_attack).
function drawAtkIconShape(c, w, h) {
  c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 4);
  c.lineWidth = Math.max(1.5, w * 0.08); c.strokeStyle = CONFIG.ui.outlineColor;
  c.fillStyle = '#d9dee8'; c.beginPath(); c.moveTo(0, -h * 0.45); c.lineTo(w * 0.1, -h * 0.3); c.lineTo(w * 0.1, h * 0.12); c.lineTo(-w * 0.1, h * 0.12); c.lineTo(-w * 0.1, -h * 0.3); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffc21a'; c.fillRect(-w * 0.22, h * 0.12, w * 0.44, h * 0.08); c.strokeRect(-w * 0.22, h * 0.12, w * 0.44, h * 0.08);
  c.fillStyle = '#8a5a2b'; c.fillRect(-w * 0.06, h * 0.2, w * 0.12, h * 0.22); c.strokeRect(-w * 0.06, h * 0.2, w * 0.12, h * 0.22);
  c.restore();
}

function drawBadge() {
  const n = state.hand.length;
  const visible = state.phase === 'player' || state.phase === 'flipping' || state.phase === 'bust' || (state.phase === 'busy' && n);
  if (!visible) return;
  const settled = state.hand.filter((c) => c.scored);
  const sum = handTotal(settled);
  const J = CONFIG.juice;
  const bk = state.badgePop > 0 ? state.badgePop / Math.max(0.01, J.badgeBump) : 0;   // 1 → 0
  const pop = 1 + J.badgeBumpScale * Math.sin(bk * Math.PI) * (bk > 0.5 ? 1 : bk * 2);
  if (!settled.length) {
    if (!state.hand.length) outlinedText('FLIP a card!', W / 2, BADGE_Y, { size: 20, align: 'center' });
    return;
  }
  if (state.phase === 'bust') {
    outlinedText(BJ() ? `Over ${CONFIG.blackjack.target}! Bust` : 'Double! Combo broken', W / 2, BADGE_Y, { size: 24, align: 'center', color: '#ff6b6b' });
    return;
  }
  const mult = handMult(settled.length);
  const f7 = settled.length >= CONFIG.flip7.uniqueNeeded;
  const dmg = handValue(settled);
  drawPlate('score_badge', W / 2, BADGE_Y - 4, 190 * (1 + (pop - 1) * 0.5), drawScoreBadgeShape);
  if (bk > 0.6) {   // white flash on impact
    ctx.save(); ctx.globalAlpha = (bk - 0.6) / 0.4 * 0.7;
    const g = ctx.createRadialGradient(W / 2, BADGE_Y - 4, 0, W / 2, BADGE_Y - 4, 60);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(W / 2 - 60, BADGE_Y - 64, 120, 120); ctx.restore();
  }
  const ns = Math.round(30 * pop);
  ctx.font = `${CONFIG.textWeight} ${ns}px ${gameFont()}`;
  const nw = ctx.measureText(String(dmg)).width, ir = 13 * pop, gap = 4;
  const left = W / 2 - (ir * 2 + gap + nw) / 2;
  drawAtkIcon(left + ir, BADGE_Y - 4, ir);
  outlinedText(String(dmg), left + ir * 2 + gap, BADGE_Y - 3, { size: ns, color: CONFIG.ui.badgeColor });
  const B = CONFIG.blackjack, perPoint = +(B.pointDamage * heroPower()).toFixed(2);
  const detail = BJ() ? `${sum} pts × ${perPoint}${sum === B.target ? ` × ${B.perfectMult}` : ''}` : f7 ? `(${sum} + ${CONFIG.flip7.bonusPoints}) × ${+mult.toFixed(2)} × ${CONFIG.flip7.extraMult}` : `${sum} × ${+mult.toFixed(2)}`;
  outlinedText(detail, W / 2, BADGE_Y + 33, { size: 12, align: 'center', width: 3 });
}

function drawPips() {
  const bj = BJ(), settled = state.hand.filter((c) => !c.bad && c.scored);
  const need = bj ? CONFIG.blackjack.target : Math.max(1, Math.round(CONFIG.flip7.uniqueNeeded));
  const have = Math.min(need, bj ? handTotal(settled) : new Set(settled.map((c) => c.n)).size);
  const bw = 220, bh = 20, bx = W / 2 - bw / 2, by = PIPS_Y - bh / 2;
  roundRectPath(ctx, bx, by, bw, bh, bh / 2);
  ctx.fillStyle = '#2b2b33'; ctx.fill();
  if (have > 0) {
    roundRectPath(ctx, bx + 3, by + 3, Math.max(bh - 6, (bw - 6) * have / need), bh - 6, (bh - 6) / 2);
    ctx.fillStyle = bj && have === need ? '#ffd23f' : CONFIG.ui.flip7Color; ctx.fill();
  }
  roundRectPath(ctx, bx, by, bw, bh, bh / 2);
  ctx.lineWidth = 3; ctx.strokeStyle = CONFIG.ui.outlineColor; ctx.stroke();
  outlinedText(`${have}/${need}`, W / 2, PIPS_Y + 1, { size: 14, align: 'center', width: 3.5 });
  if (CONFIG.deck.showCount) outlinedText(`Deck ${state.deck.length}`, bx - 8, PIPS_Y, { size: 11, width: 3, align: 'right' });
}

// A plate image (score badge, stage plate) centered on (x, y), width w.
function drawPlate(key, x, y, w, shape) {
  const img = art(key);
  if (img) { const h = w * img.naturalHeight / img.naturalWidth; ctx.drawImage(img, x - w / 2, y - h / 2, w, h); }
  else { const h = w * 0.32; ctx.save(); ctx.translate(x - w / 2, y - h / 2); shape(ctx, w, h); ctx.restore(); }
}

function drawButton(key, r, label, enabled, sub, strike) {
  const pressed = state.press && state.press.key === key;
  const img = art(`button_${key}`);
  ctx.save();
  ctx.globalAlpha = enabled ? 1 : 0.45;
  const k = pressed ? 0.94 : 1;
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.scale(k, k); ctx.translate(-r.w / 2, -r.h / 2);
  const color = key === 'flip' ? CONFIG.ui.flipColor : key === 'attack' ? CONFIG.ui.attackColor : key === 'save' ? CONFIG.ui.saveColor : key === 'level' ? CONFIG.ui.saveColor : '#6b7280';
  if (img) ctx.drawImage(img, 0, 0, r.w, r.h);
  else drawButtonShape(ctx, 0, 0, r.w, r.h, color);
  if (sub) {
    outlinedText(label, r.w / 2, r.h * 0.4, { size: Math.round(r.h * 0.36), align: 'center' });
    const ss = Math.round(r.h * 0.2), sy = r.h * 0.76;
    if (typeof sub === 'object') {   // [coin] N  text, like the coin HUD
      ctx.font = `${CONFIG.textWeight} ${ss}px ${gameFont()}`;
      const num = String(sub.coins), txt = sub.text;
      const ir = ss * 0.75, g1 = ss * 0.3, g2 = ss * 0.6;
      const wn = ctx.measureText(num).width, wt = ctx.measureText(txt).width;
      let x = r.w / 2 - (ir * 2 + g1 + wn + g2 + wt) / 2;
      drawCoinIcon(x + ir, sy, ir); x += ir * 2 + g1;
      outlinedText(num, x, sy, { size: ss, width: 3, color: '#ffe066' }); x += wn + g2;
      outlinedText(txt, x, sy, { size: ss, width: 3 });
    } else outlinedText(sub, r.w / 2, sy, { size: ss, align: 'center', width: 3 });
  } else if (strike) {   // "Hit for [crossed full hit] real hit"
    const size = Math.round(Math.min(26, r.h * 0.42));
    ctx.font = `${CONFIG.textWeight} ${size}px ${gameFont()}`;
    const gap = size * 0.55;
    const w2 = ctx.measureText(strike).width;
    const parts = label.split('|');   // "Hit for |2"
    const a = parts[0].trim(), b = parts[1].trim();
    const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    let x = r.w / 2 - (wa + gap + w2 + gap + wb) / 2;
    outlinedText(a, x, r.h / 2, { size }); x += wa + gap;
    outlinedText(strike, x, r.h / 2, { size, color: '#c9c9d1' });
    ctx.beginPath(); ctx.moveTo(x - 3, r.h / 2 + size * 0.22); ctx.lineTo(x + w2 + 3, r.h / 2 - size * 0.22);
    ctx.lineCap = "round"; ctx.lineWidth = 5; ctx.strokeStyle = CONFIG.ui.outlineColor; ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = "#ff4d4d"; ctx.stroke();
    x += w2 + gap;
    outlinedText(b, x, r.h / 2, { size, color: '#ffe066' });
  } else outlinedText(label, r.w / 2, r.h / 2, { size: Math.round(Math.min(26, r.h * 0.42)), align: 'center' });
  ctx.restore();
}

function drawBustOverlay() {
  if (state.phase !== 'bust' || !state.bustReady) return;
  const r = buttonRects();
  const top = ROW_Y + CONFIG.ui.cardHeight / 2 + 8;   // below the cards, hides FLIP / ATTACK
  ctx.fillStyle = 'rgba(10,20,16,0.85)';
  ctx.fillRect(-10, top, W + 20, H - top + 10);
  if (canPaySave()) drawButton('save', r.save, 'SAVE HAND', true, { coins: saveCost(), text: BJ() ? 'remove the last card' : 'remove the double' });
  else if (canAdSave()) drawButton('save', r.save, '▶ SAVE HAND', true, BJ() ? 'watch an ad: remove the last card' : 'watch an ad: remove the double');
  const c = bustHit(), full = bustFullHit();   // real hit vs the hit you had before the double
  if (c > 0 && full > c) drawButton('skip', r.skip, `Hit for|${c}`, true, null, String(full));
  else drawButton('skip', r.skip, c > 0 ? `Hit for ${c}` : 'Continue', true);
}

// Round AUTO button + "▼ N ▲" stop-at picker. Padlock + unlock stage before it unlocks.
function drawAutoButton() {
  const r = buttonRects(), b = r.auto;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, rad = 17;
  const unlocked = autoUnlocked(), on = state.auto && unlocked;
  const pressed = state.press && state.press.key === 'auto';
  ctx.save();
  ctx.translate(cx, cy); if (pressed) ctx.scale(0.9, 0.9);
  if (on) {   // glow
    const g = ctx.createRadialGradient(0, 0, rad * 0.6, 0, 0, rad * 1.7);
    g.addColorStop(0, 'rgba(255,224,102,0.8)'); g.addColorStop(1, 'rgba(255,224,102,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rad * 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fillStyle = !unlocked ? '#5d6270' : on ? '#ffb020' : '#3a7bd5'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = CONFIG.ui.outlineColor; ctx.stroke();
  if (!unlocked) {   // padlock
    ctx.fillStyle = '#d9dce3'; ctx.strokeStyle = CONFIG.ui.outlineColor; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -3, 5, Math.PI, 0); ctx.lineWidth = 3; ctx.strokeStyle = '#d9dce3'; ctx.stroke();
    roundRectPath(ctx, -7, -3, 14, 11, 2); ctx.fillStyle = '#d9dce3'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = CONFIG.ui.outlineColor; ctx.stroke();
  } else {
    if (on) {   // turning arrows ring
      ctx.save(); ctx.rotate(performance.now() / 600);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(0, 0, rad - 4, i * Math.PI, i * Math.PI + 2.2); ctx.stroke(); }
      ctx.restore();
    }
    outlinedText('AUTO', 0, 1, { size: 10, align: 'center', width: 3 });
  }
  ctx.restore();
  if (!unlocked) {
    outlinedText(stageName(CONFIG.auto.unlockStage), cx, r.stopDown.y + 13, { size: 11, align: 'center', width: 3, color: '#c9ccd6' });
    return;
  }
  if (state.phase === 'bust') return;
  const y = r.stopDown.y + 13;
  outlinedText('▼', r.stopDown.x + r.stopDown.w / 2, y, { size: 11, align: 'center', width: 3 });
  // two-cards icon with the number on the front card
  const ih = 28, img = art('icon_cards');
  const iw = img ? ih * img.naturalWidth / img.naturalHeight : ih * 0.96;
  if (img) ctx.drawImage(img, cx - iw / 2, y - ih / 2, iw, ih);
  else { ctx.save(); ctx.translate(cx - iw / 2, y - ih / 2); drawCardsIconShape(ctx, iw, ih); ctx.restore(); }
  outlinedText(String(BJ() ? state.autoStand : state.autoStop), cx - iw / 2 + iw * 0.63, y + ih * 0.06, { size: 13, align: 'center', width: 3 });
  outlinedText('▲', r.stopUp.x + r.stopUp.w / 2, y, { size: 11, align: 'center', width: 3 });
}

// LEVEL UP button (top right) + "Lv N" next to the hero HP bar.
function drawLevel() {
  const r = buttonRects();
  const can = state.phase === 'player' && state.coins >= levelCost();
  drawButton('level', r.level, 'LEVEL UP', can, { coins: levelCost(), text: '' });
  const y = GROUND_Y - CONFIG.hero.size * 1.2 - 22 + 7;
  const k = state.levelPop > 0 ? state.levelPop / 0.3 : 0;
  outlinedText(`Lv ${state.level}`, CONFIG.hero.x - 52, y + 1, { size: Math.round(13 * (1 + 0.4 * Math.sin(k * Math.PI))), align: 'right', width: 3, color: '#ffe066' });
}

function drawCoinIcon(x, y, r) {
  const img = art('coin');
  if (img) ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  else { ctx.save(); ctx.translate(x - r, y - r); drawCoinShape(ctx, r * 2, r * 2); ctx.restore(); }
}

function drawCoinHud() {
  const k = state.coinPop > 0 ? state.coinPop / 0.25 : 0;
  const s = 1 + 0.3 * Math.sin(k * Math.PI);
  roundRectPath(ctx, COIN_HUD.x - 4, COIN_HUD.y - 13, 92, 26, 13);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
  drawCoinIcon(COIN_HUD.x + 6, COIN_HUD.y, 14 * s);
  outlinedText(String(state.coinsShown), COIN_HUD.x + 26, COIN_HUD.y + 1, { size: Math.round(18 * s), color: '#ffe066' });
}

function drawCoinFly() {
  const T = CONFIG.economy.coinFlyTime;
  for (const c of state.coinFly) {
    let x, y;
    if (c.t < 0) {          // burst out of the monster
      const k = ease(Math.min(1, (c.t - c.t0) / Math.min(0.2, -c.t0)));
      x = lerp(c.x0, c.bx, k); y = lerp(c.y0, c.by, k);
    } else {
      const k = easeInOut(c.t / T);
      x = lerp(c.bx, COIN_HUD.x + 6, k); y = lerp(c.by, COIN_HUD.y, k) - Math.sin(k * Math.PI) * 30;
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(Math.abs(Math.cos((c.t + c.spin) * 9)) * 0.8 + 0.2, 1);
    drawCoinIcon(0, 0, 11);
    ctx.restore();
  }
}

function drawBanner() {
  const b = state.banner;
  if (!b) return;
  const k = Math.min(1, b.t / 0.18);
  const s = k < 1 ? lerp(2, 1, ease(k)) : 1;
  ctx.save();
  ctx.translate(W / 2, 150);
  ctx.scale(s, s);
  ctx.globalAlpha = Math.min(1, k * 2);
  outlinedText(b.text, 0, 0, { size: 40, align: 'center', color: b.color, width: 9 });
  ctx.restore();
}

function draw() {
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  let sx = 0, sy = 0;
  if (state.shakeT > 0) {
    const a = CONFIG.anim.screenShake * (state.shakeT / 0.25);
    sx = (Math.random() * 2 - 1) * a; sy = (Math.random() * 2 - 1) * a;
  }
  ctx.translate(sx, sy);

  // Top: battle
  const bg = art('background');
  if (bg) ctx.drawImage(bg, -10, -10, W + 20, BATTLE_H + 10);
  else { ctx.save(); ctx.translate(-10, -10); drawBattleBgShape(ctx, W + 20, BATTLE_H + 10); ctx.restore(); }
  // The one attacking is drawn in front.
  if (state.hero.anim) { drawActor(state.monster, false); drawActor(state.hero, true); }
  else { drawActor(state.hero, true); drawActor(state.monster, false); }
  if (state.hero.deathT < 0) drawHpBar(state.hero, CONFIG.hero.x, GROUND_Y - CONFIG.hero.size * 1.2 - 22, CONFIG.ui.hpHeroColor);
  if (state.monster.deathT < 0) drawHpBar(state.monster, CONFIG.monster.x, GROUND_Y - CONFIG.monster.size * 1.0 - 26, CONFIG.ui.hpMonsterColor);
  drawPlate('stage_plate', W / 2, 24, 120, drawStagePlateShape);
  outlinedText(stageLabel(), W / 2, 25, { size: 19, align: 'center' });
  if (state.phase === 'enemy') outlinedText('Monster turn', W / 2, 52, { size: 12, align: 'center', width: 3, color: '#ffb3b3' });

  // Bottom: card table
  const table = art('table');
  if (table) ctx.drawImage(table, -10, BATTLE_H, W + 20, H - BATTLE_H + 10);
  else { ctx.save(); ctx.translate(-10, BATTLE_H); drawTableShape(ctx, W + 20, H - BATTLE_H + 10); ctx.restore(); }
  ctx.fillStyle = CONFIG.ui.outlineColor; ctx.fillRect(-10, BATTLE_H - 2, W + 20, 4);

  drawBadge();
  drawHand();
  drawPips();
  const r = buttonRects();
  const ready = state.phase === 'player' && !(state.auto && autoUnlocked());
  drawButton('flip', r.flip, 'FLIP', ready);
  drawButton('attack', r.attack, 'ATTACK', ready && state.hand.length > 0);
  drawBustOverlay();
  drawAutoButton();

  // Overlays
  drawFlying();
  drawOrbs();
  drawFx();
  drawAtk();
  for (const p of state.popups) {
    const k = p.t / CONFIG.anim.popupTime;
    ctx.save(); ctx.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4;
    const s = k < 0.12 ? lerp(1.6, 1, k / 0.12) : 1;
    outlinedText(p.text, p.x, p.y - ease(k) * 40, { size: Math.round(p.size * s), align: 'center', color: p.color });
    ctx.restore();
  }
  drawCoinFly();
  drawCoinHud();
  drawLevel();
  drawBanner();

  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  if (document.body.classList.contains('tools-on')) outlinedText(`build ${BUILD}`, W / 2, 66, { size: 9, align: 'center', width: 2 });
}

// ---- Loop ------------------------------------------------------------------

let loadTime = 0;
let loadShown = 0;
function isLoading() {
  if (!window.AssetPanel || loadTime >= CONFIG.loading.maxWait) return false;
  return !AssetPanel.ready || loadTime < CONFIG.loading.minTime;
}
// The logo is loaded on its own, first, so the loading screen can show it.
const logoImg = new Image();
logoImg.src = `assets/logo.webp?v=${BUILD}`;

function drawLoading() {
  const L = CONFIG.loading;
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3d7fd6'); g.addColorStop(1, L.backgroundColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (logoImg.complete && logoImg.naturalWidth) {
    const lw = L.logoWidth, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
    const bob = Math.sin(loadTime * 2.5) * 4, s = 1 + Math.sin(loadTime * 2.5) * 0.015;
    ctx.save(); ctx.translate(W / 2, H * 0.36 + bob); ctx.scale(s, s);
    ctx.drawImage(logoImg, -lw / 2, -lh / 2, lw, lh); ctx.restore();
  }
  const assets = AssetPanel.progress ? AssetPanel.progress() : 0;
  const target = Math.min(assets, loadTime / Math.max(0.01, L.minTime));
  loadShown += (target - loadShown) * 0.25;
  const bw = W * L.barWidth, bh = L.barHeight, bx = (W - bw) / 2, by = H * 0.66;
  outlinedText(L.text, W / 2, by - 24, { size: L.fontSize, align: 'center' });
  roundRectPath(ctx, bx, by, bw, bh, bh / 2);
  ctx.fillStyle = CONFIG.ui.outlineColor; ctx.fill();
  const pad = 3;
  if (loadShown > 0.01) {
    roundRectPath(ctx, bx + pad, by + pad, Math.max(bh - pad * 2, (bw - pad * 2) * loadShown), bh - pad * 2, (bh - pad * 2) / 2);
    ctx.fillStyle = L.barColor; ctx.fill();
  }
  outlinedText(`Build ${BUILD}`, W / 2, by + bh + 22, { size: 13, align: 'center', width: 3, color: '#c9d6ea' });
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
    storageKey: 'flip-quest.config',
    help: CONFIG_HELP,
    mount: canvas.parentElement,
    onRestart: () => { clearProgress(); restart(); },
    onToggle: (open) => { state.paused = open; },
    hide: ['cheat', 'loading'],
  });
}

if (window.CheatPanel) {
  CheatPanel.init({
    mount: canvas.parentElement,
    onToggle: (open) => { state.paused = open; },
    cheats: [
      { label: 'Kill monster', onClick: () => { if (state.phase === 'player') { hit(state.monster, state.monster.hp); state.phase = 'busy'; stageClear(); } } },
      { label: 'Heal hero', onClick: () => { state.hero.hp = state.hero.maxHp; } },
      { label: 'Next flip = bust', onClick: () => { state.forceBust = true; } },
      { label: 'Unlock AUTO (go to its stage)', onClick: () => { if (state.phase === 'player' && state.stage < CONFIG.auto.unlockStage) { state.stage = CONFIG.auto.unlockStage; spawnMonster(); resetRound(); } } },
      { label: '+100 coins', onClick: () => { state.coins += 100; state.coinsShown = state.coins; } },
      { label: 'Reset progress (back to 1-1)', onClick: () => { clearProgress(); restart(); } },
    ],
  });
}

if (window.AssetPanel) {
  AssetPanel.init({
    storageKey: 'flip-quest.assets',
    basePath: 'assets/',
    mount: canvas.parentElement,
    uploadUrl: 'https://github.com/Rudy-art-PomodoroGames/HTML-playable-pomodoro/upload/main/flip-quest/assets',
    images: ASSETS,
    scale: {
      min: 0.2, max: 3, step: 0.05,
      has: (key) => key in CONFIG.artScale,
      get: (key) => CONFIG.artScale[key],
      set: (key, v) => { CONFIG.artScale[key] = v; if (window.SettingsPanel) SettingsPanel.save(); },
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

if (!loadProgress()) restart();
window.game = state;
window.CONFIG = CONFIG;
requestAnimationFrame(frame);
