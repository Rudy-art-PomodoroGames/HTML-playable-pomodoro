# Hungry Forge: Idle Smith — Game Design Document

Living document. Read it before working on the game, and update it when a design decision changes.
The numbers below are the defaults in `game.js` (`CONFIG`) and `forge.js` (`KNIVES`); the code wins if they differ.

- Playable: https://rudy-art-pomodorogames.github.io/HTML-playable-pomodoro/hungry-ember/
- Folder and URL stay `hungry-ember/` (the old name was Hungry Ember).
- Last updated: 2026-12-16, build 137.

## 1. Pitch

A cute pixel-art fire monster lives in a cozy living-room fireplace and eats metal. You feed it,
it pays you in coins and ingots, and you forge a collection of knives that make it stronger.

- Genre: idle / clicker with a light dexterity skill (the Perfect tap).
- Origin: a notebook sketch by Rudy of a mobile forge.
- Audience (from Paul, 2026-12-14): whales who exhaust the game, and players who stay about 45
  minutes, with nothing in between. Both need their own monetization.

## 2. Core loop

1. Metal objects are thrown into the fire on their own (one every 0.8 to 2.2 s).
2. Food the fire catches falls into a pile in its mouth. **Tap anywhere** to bite the oldest piece
   (tap damage). The fire also bites on its own (auto damage every 1 s).
3. When a piece's HP reaches 0 it is swallowed: coins pop out of the mouth, plus 1 ingot of its metal.
4. Coins buy upgrades. Ingots and coins forge knives. Knives give permanent perks.

## 3. Perfect tap and combo

- **Perfect:** tap while a flying piece is near the mouth (radius 34) and it is swallowed at once,
  with no chewing. You get a luminous ring and "Perfect!".
- A Perfect fills Fury 3× more than a normal swallow (3.75% vs 1.25%).
- **Combo:** Perfects in a row show `PERFECT COMBO: N` under the milestone bar, from 2 up. A piece
  arriving without a Perfect breaks it and the text fades out. Fury doesn't break it.
- The combo has no reward yet. It is only feedback.

## 4. Fury

- A thermometer on the left fills with every swallow (more with Perfects).
- When full: 6 s of Fury. Food arrives non-stop (every 0.11 s), everything eaten is worth ×2, and
  ingots ×2. The flame grows, shakes, and the room turns red with manga speed lines.
- Ends with a burp and a bonus equal to what you ate during Fury × 0.5.

## 5. Foods (metals) and milestones

Level 1 is the house. There are 8 foods, unlocked in order by eating enough food (the top bar shows
the next ones).

| # | Food | Metal | HP | Coins | Foods to eat to unlock the next one |
|---|---|---|---|---|---|
| 1 | Tin can | tin | 4 | 1 | 400 |
| 2 | Copper pan | copper | 6 | 3 | 600 |
| 3 | Bronze bell | bronze | 9 | 6 | 800 |
| 4 | Horseshoe | iron | 14 | 15 | 1000 |
| 5 | Wrench | steel | 20 | 40 | 1200 |
| 6 | Silver teapot | silver | 30 | 100 | 1600 |
| 7 | Gold trophy | gold | 45 | 250 | 2000 |
| 8 | Meteorite | star | 70 | 600 | — |

Every metal reached keeps being thrown (40% are the newest one), so older ingots can always be
farmed again.

## 6. Upgrades (bottom panels, coins)

Price = base × growth^level. Tap a panel title for an explanation popup.

| Panel | Effect per level | Base | Growth |
|---|---|---|---|
| ATTACK | tap damage ×1.1 | 10 | 1.6 |
| AUTO ATT | auto damage ×1.1 | 20 | 1.7 |
| AUTO SPEED | auto delay ×0.85, minimum 0.1 s | 25 | 1.8 |
| FOOD RATE (hidden) | arrival delay ×0.9 | 15 | 1.7 |

### Rule for the full game (decided with Paul, 2026-12-16; not in the playable yet)

- **Timing upgrades cap toward 0**, so they cannot be infinite. AUTO SPEED reaching 0.1 s made
  later upgrades useless. All timing upgrades (auto speed, food rate, Fury charge and duration)
  move to a **skill tree** (or unlockable cards), where being finite is fine.
- **The bottom buttons become infinite upgrades tied to gains** (the money you get per interaction):
  1. Fire power.
  2. Revenue from eating.
  3. The incoming food, or Fury: to confirm in Paul's Fire GDD. Leaning to the incoming food,
     since Paul put Fury in the skill tree.
- Skill tree (Paul, 2026-12-14): mostly KPI variations (faster Fury charge, longer Fury, better
  percentages, new metals). Worth testing, but not in version 1.

## 7. Forge and knives (collection, permanent perks)

- The bottom nav bar has SHOP (greyed out, later) and FORGE. The forge page is also the collection
  (`KNIVES n / 12`).
- Each knife costs ingots (at most 2 metals) and a coin fee. It unlocks when its metals are reached.
  Forging plays 3 anvil hits.
- An unforged knife shows "Forge it to discover it". A blue eye opens its perk popup (KPI now > with it).
- Perks are permanent. Several knives on one stat add up.

| Knife | Recipe | Fee | Perk |
|---|---|---|---|
| Tin Shiv | 150 tin | 20 | +5% tap attack |
| Copper Paring Knife | 200 copper, 100 tin | 60 | +5% coins |
| Bronze Dagger | 250 bronze, 150 copper | 120 | +5% auto damage |
| Iron Cleaver | 300 iron | 250 | +5% auto speed |
| Hunter's Knife | 250 iron, 200 bronze | 400 | Fury +0.5 s |
| Steel Chef's Knife | 350 steel, 200 iron | 800 | +10% tap attack |
| Copper-Steel Kukri | 300 steel, 150 copper | 1200 | +10% Fury charge |
| Silver Stiletto | 400 silver, 200 steel | 2000 | Perfect zone +10% |
| Silver Butterfly Knife | 350 silver, 200 bronze | 3000 | +10% coins |
| Golden Ceremonial Dagger | 500 gold, 250 silver | 5000 | Fury coins +0.5× |
| Golden Kris | 450 gold, 200 steel | 8000 | +15% auto damage |
| Meteorite Blade | 500 star, 300 gold | 15000 | +20% all damage |

Open design points:
- Rudy: the blueprint / forging model involves heavy grinding. Reference: Coin Bounce (a simple shop
  plus a Collection section with permanent perks).
- Paul: forged items should feed the meta, like Zombie Miner's permanent passive cards. Idea:
  industrial items, such as a "turbo tisonnier" (turbo poker) that passively boosts income.
- 2026-12-14 decision: the first test keeps a single gameplay, with no added complexity.

## 8. Screen and UI

- **Top:** coin counter, milestone bar (next foods), then the combo text under it.
- **Top right:** sound on/off button (a red bar crosses it when off), then the menu button level with
  the top of the Fury thermometer. The menu lists every food with HP and coins.
- **Left:** the Fury thermometer.
- **Bottom:** upgrade panels, then the nav bar (SHOP, FORGE).
- **Intro:** the flame alone on black, a heating-ingot loading bar, the text-only logo, then the room,
  then the UI slides in.
- Every text uses `CONFIG.textOutline` (black). Popups and buttons are drawn by code in one card style
  (`Forge.drawBox`, `drawPanel`, `drawCloseBtn`).
- The ⚙ panel exposes every value, 🎨 the art, and 🕹 cheats (Fill Fury, Next food, Food stage,
  Give 20 ingots). Rudy wants as few settings as possible.

## 9. Art direction

- **Style:** cute, round, cozy pixel art. No sharp corners: when there are corners, they are rounded.
- **The fire (`fire.js`):** procedural pixel fire. The eyes and mouth are holes in the flame. It
  blinks, chews, swallows, burps, and has 9 face states.
- **The face:** drawn as smooth vector curves (`faceStyle: 'smooth'`), then pixelated a little
  (`facePixel: 2`). History:
  - The pure pixel face looked jagged, even at 3× resolution.
  - Triangular, round-tipped and sketched fangs were all rejected as "too pointy / too triangular".
  - The smooth face looked too vector. The `facePixel` slider fixed that.
  - Keep: round eyes with a shine, a dark inner stroke on the mouth, soft drop-shaped fangs, a
    tongue with a highlight.
- **The room (`room.js`):** one-point perspective living room (vanishing point at the flame), with teal
  walls, a cream brick hood, a red-brick firebox and flickering firelight.
- **Foods:** Layer art in `assets/food-<metal>.png`, with 4 bite frames.
- **Ingots:** one shape drawn by code, recoloured per metal with a 5-colour ramp. Variants differ in hue
  or in luminosity.
- **Logo:** `assets/logo.png` (with fire, for the store and ads) and `assets/logo-text.png` (text only,
  in game, because the live flame is the mascot).

## 10. Sound and feel

- All sounds come from Layer (ElevenLabs model), normalized with ffmpeg.
  - Fire: ASMR crackling loop.
  - Chew, glurp (swallow), Fury, anvil.
  - Button: a short cute pop.
  - Coin and bounce sounds exist but are muted (0).
- Volumes: master 0.8, fire 0.39, chew 0.1, glurp 0.2, fury 0.9, button 0.3, anvil 0.8, with a
  small random pitch change.
- Haptics: short vibration on tap and on swallow.

## 11. Production notes

- **Unity port:** Paul and Ethan rebuild the game in Unity from this GDD, not from the raw HTML
  (2026-12-14 decision: raw HTML gets copied badly).
- **Save:** localStorage (coins, levels, stage, Fury, ingots, knives). Restart clears it.
- **Performance target:** phones. The fire update is about 0.06 ms, the 3× face about 0.1 ms per frame.

## 12. Decision log

| Date | Decision |
|---|---|
| 2026-12-14 | First test keeps one gameplay. Skill tree: worth testing, not in v1. GDD from HTML for Unity. |
| 2026-12-16 | Infinite upgrades tied to gains on the bottom buttons; timing upgrades go to a finite skill tree. |
| Dec 2026, builds 120–137 | Renamed Hungry Forge: Idle Smith. Smooth face with facePixel 2. Sound button. Perfect combo text (from 2). |
| 2026-12-29 | Unity (Idle-Fire, branch assets-art): Rudy integrates visuals himself (OK from Chadi). Fire face = sprites exported from the playable; room light = room-light.png with the room.js flicker. |
