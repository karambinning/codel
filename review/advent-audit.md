# Advent audit: 25 doors, getting harder, door 25 is the calendar

Branch `dev`, 7 December 2026 (door 7 is live today).

## How difficulty is measured

`scripts/advent-metrics.mjs` scores each door from its reference solution and target:

- **ref chars**: characters in the reference code (spaces and comments free, same count as the game);
- **size**: canvas cells, a quarter point each;
- **glyphs**: distinct characters in the picture, 12 points each (each one is another rule to find);
- **techniques**: loops/finds, trig, distance (hypot/sqrt), repeats (%), lookup tables, symmetry (abs), 25 points each.

score = ref chars + cells/4 + 12·glyphs + 25·techniques. Run `node scripts/advent-metrics.mjs` for the live table.

## The ramp now

| door | title | size | ref chars | glyphs | techniques | score |
|---|---|---|---|---|---|---|
| 1 | Frosted Window | 25x11 | 194 | 6 | 1 | 360 |
| 2 | Let It Snow | 27x11 | 163 | 4 | 1 | 310 |
| 3 | O Tannenbaum | 25x13 | 151 | 6 | 1 | 329 |
| 4 | Wrapped Up | 27x13 | 432 | 9 | 1 | 653 |
| 5 | Candy Cane | 23x16 | 166 | 2 | 2 | 332 |
| 6 | Little Candle | 23x16 | 386 | 12 | 1 | 647 |
| 7 | Snowflake | 41x19 | 446 | 4 | 3 | 764 |
| 8 | Wreath | 35x17 | 331 | 8 | 5 | 701 |
| 9 | Gingerbread | 31x19 | 427 | 7 | 2 | 708 |
| 10 | Fairy Lights | 45x13 | 321 | 11 | 5 | 724 |
| 11 | Bauble | 29x16 | 428 | 10 | 3 | 739 |
| 12 | Holly | 45x18 | 366 | 5 | 6 | 779 |
| 13 | Jingle Bell | 31x16 | 511 | 9 | 2 | 793 |
| 14 | Crescent Moon | 41x17 | 410 | 9 | 6 | 842 |
| 15 | Star of Wonder | 47x21 | 424 | 6 | 5 | 868 |
| 16 | Snowman | 31x18 | 582 | 9 | 2 | 880 |
| 17 | Christmas Pudding | 49x22 | 399 | 11 | 5 | 926 |
| 18 | Stocking | 29x18 | 598 | 15 | 3 | 984 |
| 19 | Hot Cocoa | 37x19 | 521 | 14 | 5 | 990 |
| 20 | Gingerbread House | 43x20 | 572 | 13 | 2 | 993 |
| 21 | Northern Lights | 57x20 | 503 | 9 | 5 | 1021 |
| 22 | Village at Night | 61x22 | 578 | 13 | 3 | 1145 |
| 23 | Snow Globe | 45x22 | 655 | 16 | 3 | 1170 |
| 24 | Fireplace | 59x24 | 698 | 11 | 6 | 1334 |
| 25 | The Advent Calendar | 57x27 | 750 | 20 | 3 | 1450 |

Weekly averages climb: doors 1–7, 8–14, 15–21, 22–25 (the test checks this).

## What changed

- **Doors 1–7 are open and unchanged** (ids, titles, pictures). They don't ramp cleanly: door 4 Wrapped Up (653) and door 6 Little Candle (647) are harder than door 5 Candy Cane (332). Changing them would change puzzles people have already played and scored, so they stay; the test pins their titles.
- **Doors 8–24 (all still locked) were reordered** easiest to hardest. Ids stay `advent-2026-NN`; only which picture sits behind each locked door moved. Nobody can have played these yet (the API refuses doors before their date).
- **Five pictures got richer** so no locked door is easier than the open ones:
  - Stocking: redrawn as an outline (leg + rounded foot), cuff with "NOEL", stripes, heel and toe patches;
  - Bauble: stars above the band, dots below;
  - Jingle Bell: holly sprig on the loop, ringing lines that follow the flare;
  - Crescent Moon: two pine trees on the hills;
  - Fairy Lights: a glint under every other bulb.
- **Door 25 is now "The Advent Calendar"** (57x27): the star (\ | / - * - / | \), rows of 1, 2, 3, 4, 5, 6 and 4 numbered doors in the home tree's order (25 on top, then 1–24), the tree's sides, the |#####| trunk and the ground, with snow. Hardest door (score 1450 vs 1334 for door 24), reference solution 750 chars. It replaces "The Grand Tree".

## Solvability

Advent doors have no budget (only the 5000-char code limit). Every reference solution runs in the player's runtime and scores 100%, is under the code limit, and fits the canvas (`tests/advent.test.mjs`).

## Follow-ups (not done here)

- `marketing/LAUNCH_KIT.md` still names door 25 "The Grand Tree" for 25 Dec, and `marketing/targets.json` holds an older, smaller set of doors. Update them before posting.
