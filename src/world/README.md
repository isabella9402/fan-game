# The walkable world

`types.ts` data and state, `grid.ts` collision, `data.ts` the files (`STREET`, `CAST`, `BUBBLES`),
`schema.ts` zod shapes (tests only). No DOM, canvas, React, `Date` or `Math.random` in this folder.

## Files
- `content/areas/town.street.json`: the neighborhood, 32 x 36 tiles of 16 art px (8 screens of
  about 8 x 17). Albums at the top middle, the road with a crossing under the start spot, the
  cupsleeve cafe below (the approved concept `art/concept/03_street.png`), bus stop, park.
- `content/walk/cast.json`: who stands where and how many walk each route.
- `content/walk/bubbles.json` (writer): `[{ "id": "walk.b01", "who": "jo"|"tess"|"leti"|"passer",
  "en": "...", "ko": "..." }]`, at most 90 English and 45 Korean characters.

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
in front (albums door over columns 17-18, cafe door over 18-19).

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
| `passer.05`-`passer.27` | walking the 8 routes, counts in `cast.json` | `passer.a`-`f` |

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
  A person is their 26 x 40 drawn body, widened to the thumb size; of bodies under the finger the
  front one wins.
