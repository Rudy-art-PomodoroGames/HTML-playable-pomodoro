# Flip Quest assets

Drop art here with these exact file names. Anything missing falls back to the
game's built-in drawn shape (or the default font), so the game never breaks.

| File | What it is | Suggested size |
| --- | --- | --- |
| `background.webp` / `.png` | Battle background, top half (no outlines, so characters pop) | 720×524 |
| `table.webp` / `.png` | Card table, bottom half | 720×596 |
| `hero.webp` / `.png` | Hero sprite sheet: 3 square frames in a row (idle, attack, hurt), facing right, feet at the bottom center of each frame | 840×280, transparent |
| `hero_weapon.webp` / `.png` | Sword, pointing up, handle at the bottom (held at `hero.weaponGrip`, drawn behind the fist) | 68×200, transparent |
| `logo.webp` | Flip Quest: Idle Card RPG logo, loading screen (loaded on its own, not in the 🎨 panel) | 640×395, transparent |
| `icon_attack.webp` | Sword + impact icon: hero attack points (under his HP bar) and the score panel | 128×128, transparent |
| `icon_cards.webp` | Two cards icon under the AUTO button, the "stop at N" number is drawn on it | 123×128, transparent |
| `coin.webp` / `.png` | Coin icon: coin counter, flying coins, save cost | 128×128, transparent |
| `fx_star.webp` / `.png` | Impact star, shown where a hit lands | 200×200, transparent |
| `monster.webp` / `.png` | Monster 1: Green Slime (stage 1). One sprite, facing left, feet at the bottom center | 341×256, transparent |
| `monster_2.webp` | Monster 2: Mushroom Imp (stage 2) | about 256 px tall, transparent |
| `monster_3.webp` | Monster 3: Cave Bat (stage 3) | about 256 px tall, transparent |
| `monster_4.webp` | Monster 4: Goblin (stage 4) | about 256 px tall, transparent |
| `monster_5.webp` | Monster 5: Grey Wolf (stage 5) | about 256 px tall, transparent |
| `monster_6.webp` | Monster 6: Skeleton Warrior (stage 6) | about 256 px tall, transparent |
| `monster_7.webp` | Monster 7: Orc Brute (stage 7) | about 256 px tall, transparent |
| `monster_8.webp` | Monster 8: Angry Treant (stage 8) | about 256 px tall, transparent |
| `monster_9.webp` | Monster 9: Stone Golem (stage 9) | about 256 px tall, transparent |
| `monster_10.webp` | Monster 10: Baby Dragon (boss) (stage 10) | about 256 px tall, transparent |
| `card_front.webp` / `.png` | Card front, neutral grey master: tinted per number with `ui.numberColors`, number drawn on top | 160×246 |
| `card_back.webp` / `.png` | Card back (seen during the flip) | 160×232 |
| `score_badge.webp` / `.png` | Gold badge behind the damage preview (number drawn on top) | 440×138, transparent |
| `stage_plate.webp` / `.png` | Plate behind the stage number, top center | 320×101, transparent |
| `button_flip.webp` / `.png` | FLIP button background (text drawn on top) | 632×264 |
| `button_attack.webp` / `.png` | ATTACK button background (text drawn on top) | 632×264 |
| `button_save.webp` / `.png` | Save hand button background (text drawn on top) | 1040×248 |
| `Nunito-VariableFont_wght.ttf` | Font for all game text | — |

All animation (idle breathing, attack lunge, sword swing, hit flash, death) is
done in code, so the monster needs one image and the hero one 3-pose sheet.

The easiest way to get a file with the right name: in the game, open 🎨, tap
**Replace** to try your art, then **Download**. Upload the downloaded files here
with GitHub's **Add file → Upload files**.
