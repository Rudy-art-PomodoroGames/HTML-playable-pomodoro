# Hungry Ember assets

Drop art here with these exact file names (WebP or PNG). Anything missing uses the built-in pixel art.

| File | What it is | Size |
| --- | --- | --- |
| `food-tin` | Metal object 1: tin can (Layer art). **One picture**, transparent; the game cuts the 3 bite stages | any scale |
| `food-copper` | Metal object 2: copper pan | any scale |
| `food-bronze` | Metal object 3: bronze bell | any scale |
| `food-iron` | Metal object 4: horseshoe | any scale |
| `food-steel` | Metal object 5: wrench | any scale |
| `food-silver` | Metal object 6: silver teapot | any scale |
| `food-gold` | Metal object 7: gold trophy | any scale |
| `food-star` | Metal object 8: meteorite (star metal) | any scale |
| `room` | The living room background. **In the repo**: `room.png` (the cozy stone fireplace) | 180×308 (shown 360 wide, drawn `sceneUp` higher), any scale |
| `roomLight` | Optional. The room's firelight: only the bright pixels, transparent elsewhere, added on top with a flickering opacity. Leave it out: the game makes it from `room` | Same size as `room` |

The size on screen of each metal object is set in game.js (width in sprite pixels, 3 per game pixel). The old wooden foods are kept in `assets/wood/`.
Add `.webp` or `.png` to the names. Easiest way to get them right: in the game, open 🎨, tap **Replace** to try your art, then **Download**.

Font: `Jersey10-Regular.ttf` (pixel font Jersey 10, SIL Open Font License, see `Jersey10-OFL.txt`). Replace it in 🎨 → Game font.

`button.png`: the Chew button, a 25×27 pixel-art 9-slice (borders: 3 left, 3 top, 3 right, 6 bottom, in ⚙ button.slice). Taken from the RefUI sheet (Sprout Lands UI pack): check its licence before shipping.

## Forge (build 79; the collection page was merged into it in build 97)
- `knives/<key>.png`: the 12 knives (256×256, Layer), keys listed in `forge.js`.
- Ingots: drawn by code in forge.js (makeIngot), one clean pixel shape recoloured per metal; big (pops out of the fire) and small (forge recipe).
- `nav-shop.png` (32×32), `nav-forge.png` (23×20): the bottom bar icons, Layer pixel art snapped to its pixel grid (shop x1, anvil x1.5).
- `sfx/*.mp3`: sounds made in Layer (ElevenLabs Sound Effects v3), mono mp3, about 90 KB in all.
  chew (tap: a fire breath puff), glurp (swallow, burp), coin (coin pops out), bounce (coin hits the floor), fury (Fury starts),
  button (UI taps: a soft cute pop, Layer), anvil (3 hammer hits when a knife is forged, built from one Layer hit), fire (10 s ASMR fire loop: soft crackle with an occasional crack). Played by `sound.js`; volumes in `CONFIG.sound`.
- `logo.png`: full "Hungry Forge: Idle Smith" logo with the flame mascot, made in Layer: for the store and ads (not used in the game).
- `logo-text.png`: the same logo without the flame (Layer edit), shown on the loading screen above the live flame.
