# Hungry Ember

Playable tests for Hungry Ember (Notion: Product / Idea / Game Ideation Backlog).

- `fire.js`: the procedural pixel-art fire character (`EmberFire.create`). Eyes and mouth are holes
  in the fire; it blinks and can chew. Built for phones: a tiny pixel grid recomputed ~20 times a
  second from precomputed tables, about 0.06 ms per update.
- `foods.js`: the 8 foods of level 1 (the house), pixel art built in code: match, paper ball, pencil,
  wooden spoon, book, log, cardboard box, wooden chair. Each has 4 bite frames.
- `room.js`: the cozy living room (fireplace, window, bookshelf), its flickering firelight layer, and
  the Fury look (red room, manga speed lines). No settings on purpose.
- `index.html` + `game.js`: a test scene. Tap to feed (chew). Every value is in ⚙, the art in 🎨,
  test shortcuts in 🕹 (Fill Fury, Next food, Food stage).
