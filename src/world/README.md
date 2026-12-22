# The walkable world

`types.ts` data and state, `grid.ts` collision, `data.ts` the files (`STREET`, `CAST`, `BUBBLES`),
`schema.ts` zod shapes (tests only). No DOM, canvas, React, `Date` or `Math.random` in this folder.

## Files
- `content/areas/town.street.json`: the neighborhood, one connected map of 64 x 72 tiles of 16 art
  px. A screen shows about 14 x 30 tiles. Every door reaches every other within 100 tiles (20 s).
- `content/walk/cast.json`: who stands where and how many walk each route (61 people and the player).
- `content/walk/bubbles.json` (writer): `[{ "id": "walk.b01", "who": "jo"|"tess"|"leti"|"passer",
  "en": "...", "ko": "..." }]`, at most 90 English and 45 Korean characters.

## The neighborhood
Two east-west roads (rows 27-28 and 40-41) and one north-south road (columns 49-50). A `z` on the
north-south road is crossed east to west, so its stripes turn.

| Where (tiles) | What |
|---|---|
| north west, y 4-20 | quiet residential street: the fan's home, four houses, a playground |
| north middle, x 30-47 | food street: four eateries, a food cart, outdoor tables |
| north east, x 51-62 | post office and parcel lockers, convenience mart, net cafe on the corner |
| west, y 21-39 | pocket garden; the fans' plaza with notice board, bench ring, dance step |
| middle, x 16-47, y 21-43 | the block of the first walk test: photo booth, albums, print shop, karaoke, cupsleeve cafe and queue, grocery, bus stop. Old tile (x, y) is now (x+16, y+18) |
| south, x 1-47, y 44-69 | the park: pond, gazebo, big screen, winding paths |
| east, y 29-39 | small square with the ad screen, birthday posters and a second shelter |
| south east | bus terminal, the way to far places |

## Map legend
| char | legend name | walkable | what it is |
|---|---|---|---|
| `.` | `pavement` | yes | |
| `z` | `crossing` | yes | zebra stripes on the road |
| `,` | `grass` | yes | park |
| `p` | `park_path` | yes | |
| `=` | `road` | no | |
| `R` | `roof` | no | rooftops and sky behind the first row of shops |
| `B` | `building_lot` | no | under a building front; the front is a prop |
| `H` | `hedge` | no | edges and gaps between fronts |

A prop: `{ id, at: [x, y], art, solid?: [w, h] }`. `at` is the top left tile of its footprint
(1 x 1 without `solid`). The picture is left aligned on `at`, its **bottom edge on the bottom row
of the footprint**, and may rise above it. People and props are drawn back to front by the row of
their feet. Building fronts: `front_albums` 8 x 4, `front_cafe` 8 x 4, `front_home`,
`front_print`, `front_netcafe`, `front_grocery` 9 x 4; the doors are the `*-door` spots, one tile
in front. Draw each door two tiles wide where the spot is: counting the front's columns from 0, the
spot is column 5 of the albums front, 6 of the cafe's, and half the width (rounded down) of every
other: 3 of 7, 2 of 5, 4 of 9, 5 of 11. The albums door covers columns 5-6, the cafe's 6-7.

## Art still to draw
Footprint in tiles, `w x h`. Solid ones block exactly that; the picture may rise above it.

| art | footprint |
|---|---|
| `front_house_a`, `front_house_b`, `front_house_c` | 7 x 4 |
| `front_photobooth`, `front_karaoke`, `front_post`, `front_mart` | 9 x 4 |
| `front_eatery_tteok`, `front_eatery_noodle`, `front_eatery_gimbap` | 5 x 4 |
| `front_eatery_chicken` | 7 x 4 |
| `front_terminal` | 11 x 4 |
| `pond` (rounded edge drawn inside the rectangle) | 10 x 6 |
| `terminal_bus` (parked) | 5 x 2 |
| `gazebo` | 4 x 2 |
| `slide` | 3 x 2 |
| `swing`, `notice_board`, `parcel_locker` | 3 x 1 |
| `food_cart`, `trade_table`, `ticket_kiosk` | 2 x 1 |
| `patio_table`, `luggage_cart` | 1 x 1 |

Not solid (no footprint: `at` is the bottom left tile of the picture, sizes are a suggestion):
`stage_step` (flat, 6 x 3), `bay_lines` (flat, 5 x 2), `ad_screen` (6 x 4), `birthday_poster`
(1 x 2), `parasol` (on the table of the same tile, 2 x 2), `mailbox` (1 x 1), `cat` (1 x 1).
Everything else uses the art already drawn (`front_home`, `front_netcafe`, `front_grocery`,
`bus_shelter` among them), moved.

## Art may change / must stay
- May change: `art` names, `legend` names, adding or moving props **without** `solid`, adding a tile
  character for variety as long as it is as walkable as the one it replaces (put it in `legend`,
  and in `solid` if it blocks).
- Must stay: `spots`, `routes`, `exits`, every `solid`, and which tiles are walkable. A snapshot
  test fails if they move; a change there is the developer's, with `vitest -u`.
- No story text in pictures; decorative shop signs are fine.

## Sprite sheet
One sheet, one person per row, 9 frames of 26 x 40 art px (`SPRITE` in `types.ts`), left to right:
down stand, step1, step2; side (facing **right**) stand, step1, step2; up stand, step1, step2.
Left is the side frame mirrored. Soles stand on frame row 37, middle axis at column 13. A person
on tile (x, y) is drawn at `left = x*16 + 8 - 13`, `top = y*16 + 13 - 37` (between tiles while
walking: use `progress` from `tile` to `next`).

Rows, in order (`SPRITES`): `you`, `jo`, `tess`, `leti`, `passer.a`, `passer.b`, `passer.c`,
`passer.d`, `passer.e`, `passer.f`. Suggested file: `src/assets/chars/street.png`.

## People (ids)
| id | where | sprite |
|---|---|---|
| `you` | starts at `start` | `you` |
| `jo` | by the bus stop | `jo` |
| `tess` | at the album shop window | `tess` |
| `leti` | beside the cafe queue | `leti` |
| `passer.01`-`passer.04` | the queue at the cafe (`queue-1`..`4`) | `passer.a`-`d` |
| `passer.05`-`passer.58` | walking the 17 routes, counts in `cast.json` | `passer.a`-`f` |

A tapped person says the lines of their `who` in turn (`passer` lines for any passer).

## Where the player stops
- No order ends on a tile where someone stands, or on a queue spot: she takes the nearest free
  tile she can reach. She still walks through people who are on the move.
- Sent to a person, she stops at their side (left or right, the cheaper way), else below, and above
  only when nothing else is reachable. Both turn to face each other, and `world.bubble.side`
  (`'left' | 'right' | 'below' | 'above'`) says where she stands, seen from the speaker.

## For the screen builder
`World` / `Walker` / `Tap` / `WorldEvent` in `types.ts` are fixed now; step 1 adds, in this folder:
`createWorld(area, cast, lines, seed, crowd?)`, `tick(world, ms): WorldEvent[]` (changes `world` in
place, fixed 1/60 s steps), `hit(world, xPx, yPx): Tap` (world art pixels; reach widened for a
thumb), `tap(world, hit)`, `feet(walker): [xPx, yPx]`, `frame(walker): { column, mirrored }`.
The walk test has no save: do not import `store.ts` from `walk.html`.

- `free(world, tx, ty): boolean`: walkable, on the map, and nobody standing or queueing on the tile.
  Ask it before a keyboard or d-pad step.
- `hit` takes an optional fourth argument, CSS px per art px (zoom / devicePixelRatio, default 3).
  It answers, in order: the person whose seen body is under the finger (the front one wins); one
  just above a head; then, on floor the player can stand on, a walk; elsewhere anybody within a
  thumb (44 CSS px).
- `body(walker)`: that seen box around the feet. It is measured from the sprite sheet (`BODIES` in
  `tune.ts`, checked by a test), cut to 10 px either side of the middle.

## Footprints and doors
- Whatever stands on the ground has a `solid`. Only flat things and things strung overhead are
  walked over or under (`tests/world-map.test.ts` lists them).
- Nobody stands, queues or waits on a `*-door` spot or the tile below it. The cupsleeve queue runs
  left of the cafe door, along the window.
