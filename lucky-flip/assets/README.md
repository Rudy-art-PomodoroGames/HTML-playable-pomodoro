# Lucky Flip assets

Drop art here with these exact file names. Anything missing falls back to the
game's built-in drawn shape (or the default font), so the game never breaks.

| File | What it is | Suggested size |
| --- | --- | --- |
| `background.webp` / `.png` | Battle background, top half (no outlines, so characters pop) | 720×524 |
| `table.webp` / `.png` | Card table, bottom half | 720×596 |
| `hero.webp` / `.png` | Hero, one sprite, facing right, feet at the bottom center | 256×256, transparent |
| `hero_weapon.webp` / `.png` | Sword, pointing up, handle at the bottom center (it rotates around that point) | 64×192, transparent |
| `monster.webp` / `.png` | Monster, one sprite, facing left, feet at the bottom center | 256×256, transparent |
| `card_front.webp` / `.png` | Card front (the number is drawn on top) | 160×232 |
| `card_back.webp` / `.png` | Card back (seen during the flip) | 160×232 |
| `button_flip.webp` / `.png` | FLIP button background (text drawn on top) | 632×264 |
| `button_attack.webp` / `.png` | ATTACK button background (text drawn on top) | 632×264 |
| `button_save.webp` / `.png` | Save hand button background (text drawn on top) | 1040×248 |
| `Nunito-VariableFont_wght.ttf` | Font for all game text | — |

All animation (idle breathing, attack lunge, sword swing, hit flash, death) is
done in code, so the hero and monster only need one image each.

The easiest way to get a file with the right name: in the game, open 🎨, tap
**Replace** to try your art, then **Download**. Upload the downloaded files here
with GitHub's **Add file → Upload files**.
