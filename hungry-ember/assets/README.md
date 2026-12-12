# Hungry Ember assets

Drop art here with these exact file names (WebP or PNG). Anything missing uses the built-in pixel art.

| File | What it is | Size |
| --- | --- | --- |
| `food-match` | Food 1: match. **4 frames side by side**: normal, bitten once, twice, three times | 4 frames of 30×8 |
| `food-paper` | Food 2: crumpled paper ball, 4 frames | 4 frames of 20×19 |
| `food-pencil` | Food 3: pencil, 4 frames | 4 frames of 44×9 |
| `food-spoon` | Food 4: wooden spoon, 4 frames | 4 frames of 44×14 |
| `food-book` | Food 5: book, 4 frames | 4 frames of 30×27 |
| `food-log` | Food 6: log, 4 frames | 4 frames of 42×24 |
| `food-box` | Food 7: cardboard box, 4 frames | 4 frames of 36×33 |
| `food-chair` | Food 8: wooden chair, 4 frames | 4 frames of 34×46 |
| `room` | The living room background. **In the repo**: `room.png` (the cozy stone fireplace) | 90×140 (shown at 360×560), any scale |
| `roomLight` | Optional. The room's firelight: only the bright pixels, transparent elsewhere, added on top with a flickering opacity. Leave it out: the game makes it from `room` | Same size as `room` |

Food sizes are in sprite pixels (3 per game pixel): keep the same density so a match stays small and a chair big.
Add `.webp` or `.png` to the names. Easiest way to get them right: in the game, open 🎨, tap **Replace** to try your art, then **Download**.

Font: `Jersey10-Regular.ttf` (pixel font Jersey 10, SIL Open Font License, see `Jersey10-OFL.txt`). Replace it in 🎨 → Game font.

`button.png`: the Chew button, a 25×27 pixel-art 9-slice (borders: 3 left, 3 top, 3 right, 6 bottom, in ⚙ button.slice). Taken from the RefUI sheet (Sprout Lands UI pack): check its licence before shipping.
