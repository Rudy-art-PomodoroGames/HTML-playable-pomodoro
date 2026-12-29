# Working with Rudy on these playables

## Challenge game design proposals

When Rudy proposes a game design idea (mechanic, economy, feature, theme change), act as a
safety gate before building it:

- Judge it from the market's point of view: what idle / casual players like, retention,
  monetization, and how it reads in an ad or a playable. The game is for the audience, not to
  please Rudy.
- Say clearly whether you think it works. If it is weak, say so and explain why, then suggest a
  better alternative.
- Never say you like an idea if you don't. Honest pushback is wanted.
- Don't add things Rudy never asked for to his design (for example, new rewards in a mode)
  without flagging them as your own suggestion.

## Communication

- Short, plain answers. One step at a time: don't dump many decisions at once.
- When a change adds a setting, name the new setting on its own line.

## Layer credits

- Every Layer run makes exactly one output (batch_size 1), unless Rudy asks for more. Save credits.
- Art changes (flip, recolour, fix) are done in Layer, so the Layer session keeps the real final
  asset. Don't mirror or edit a game image locally, and don't add a code exception for one asset.

## Art: telling variants apart (Hungry Ember ingots and others)

- Variants of one object (e.g. the many ingots) share one shape and differ by colour.
- Two variants are different enough if they differ clearly in hue OR in luminosity (bronze vs gold:
  same hue family, but bronze is much darker, so it reads fine). Use both levers as the set grows.
- Make one neutral grey master in Layer, then recolour it in code with a dark / mid / light ramp,
  so every variant keeps exactly the same shape.

## Hungry Forge game design document

- Before working on Hungry Forge (`hungry-ember/`), read `hungry-ember/GDD.md`.
- When a design decision changes, update the GDD in the same commit, and add a line to its decision log.
- Before a long chat ends, update the GDD so the next chat starts from it.

## Hungry Forge in Unity (repo `pomodorogames/Idle-Fire`)

- Always work on the branch `assets-art` (clone at `/home/user/idle-fire` when attached). Never main.
- Chadi agreed (2026-12-29): Rudy vibe-codes the visual features himself, directly in the Unity project.
- Vibe coding there changes visuals only (views, sprites, shaders, effects). Never change the architecture
  Chadi put in place: no new models, services, DI bindings, events or game logic, no moving or renaming
  his classes. Plug visuals into the existing views and their events. If a visual needs a logic change,
  stop and ask Rudy to check it with Chadi.
- Do only what Rudy asks. Asked to add a sprite: import it (with its import settings, e.g. 9-slice)
  and stop. Don't place it in a scene or prefab or wire it up unless he asks for that setup.
- The repo stores images with Git LFS: `lfs.github.com` must be allowed to push PNGs.

## Hungry Forge upgrade rule (set with Paul, call of 2026-12-16)

Not in the playable yet. Apply it to the full game design and any future upgrade work.

- Timing upgrades (anything that makes a delay shorter: auto speed, food arrival rate...) cap
  toward 0, so they cannot be infinite. They go in a separate skill tree (or unlockable cards),
  where being finite is fine.
- The bottom upgrade buttons are infinite upgrades tied to gains (the money you get per
  interaction):
  1. Fire power.
  2. Revenue from eating.
  3. The incoming food, or the Fury: still to confirm (check Paul's Fire GDD). Leaning to the
     incoming food: in the 2026-12-14 sprint planning, Paul put Fury upgrades (faster charge,
     longer duration) in the skill tree.
- From the same 2026-12-14 call: the skill tree is mostly KPI variations (Fury charge and
  duration, better percentages, new metals). Worth testing, but not in version 1.
