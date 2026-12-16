# Hungry Forge: Idle Smith (was Hungry Ember)

Playable tests for Hungry Ember (Notion: Product / Idea / Game Ideation Backlog).

Game design: see `GDD.md`.

- `fire.js`: the procedural pixel-art fire character (`EmberFire.create`). Eyes and mouth are holes
  in the fire; it blinks and can chew. Built for phones: a tiny pixel grid recomputed ~20 times a
  second from precomputed tables, about 0.06 ms per update.
- `foods.js`: the 8 metal objects (tin can, copper pan, bronze bell, horseshoe, wrench, silver teapot,
  gold trophy, meteorite). Their art is in `assets/food-<metal>.png`; foods.js cuts the 4 bite frames and
  keeps the old pixel-built wooden foods only as a fallback.
- `room.js`: the cozy living room in one-point perspective (vanishing point at the flame), raycast pixel
  by pixel: teal walls, cream brick hood, stone surround, deep red-brick firebox, mantel, hearth. Its
  flickering firelight layer, and
  the Fury look (red room, manga speed lines). No settings on purpose.
- `index.html` + `game.js`: a test scene. Tap to feed (chew). Every value is in ⚙, the art in 🎨,
  test shortcuts in 🕹 (Fill Fury, Next food, Food stage).
