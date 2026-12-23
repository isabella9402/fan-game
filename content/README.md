# Writing a stage

Files: `content/kpop/y1/s3/{stage,scenes,phone}.json`, `content/ui.json`, `content/terms.json`.
Types: `src/engine/content.ts`. Check: `npx vitest run tests/stage-content.test.ts`.

**Text** is always `{ "en": "...", "ko": "..." }`: US spelling; at most 90 (en) / 45 (ko) characters
per box; at most 6 boxes per scene, 12 if `tone` is `touching`.

**Variables:** `{name}` `{bias}` `{have}` `{want}` `{give}` `{get}` `{price}` `{n}`, the same ones in both
languages. A Korean particle goes inside, "after a consonant / after a vowel": `{name:은/는}`,
`{name:이/가}`, `{bias:을/를}`, `{bias:과/와}`, `{name:아/야}`, `{bias:으로/로}`, `{bias:이랑/랑}`,
`{name:이에요/예요}`, and `{name:이/}` for the filler 이 (`{name:이/}요`, `{name:이/}네`).

**Terms:** `[[bias]]` shows the term's own word and opens `terms.json` on tap; `[[bias|biases]]` shows
"biases". Do not explain the word in the line.

**Ids:** lowercase, digits, `.`, `-`; never reused after release. Line ids are unique in their scene.
**Speakers:** `narr`, `you`, `keeper`, `tess`, `jo`, `leti`, `trader.1`-`trader.6`, `stranger.1`-`stranger.3`;
each but `narr` and `you` needs `name.<who>` in `ui.json`. **Members:** `seoju yeoun hwimo dodam raon`.
**Items:** `album sleeves toploader sticker note card.<member>.std card.<member>.pob`.

**Conditions** `when`: `"quest.q1": "todo|active|done"`, `"bias": "raon"`, `"pull": "bias|other"`,
`"result": "won|missed"`, `"money": ">=5"`, `"item.sleeves": "<1"`, `"flag.x": ">=1"`.
**Effects** `effect`: `"money": -5`, `"bond.tess": 1`, `"item.note": 1`, `"flag.x": 1`,
`"memory": "id"`, `"quest.side": "start"`.

**When the albums already gave the bias** (`"pull": "bias"`, the target is then the preorder card): a
quest may add `titlePob`, `clear` may add `wonPob`, a post may add `textPob`. Lines of the won/missed
scenes and of chats use `when` instead.

**Steps** `do` → `target`: `go` area, `talk` person, `use` thing, `carry` thing or person (+`item`),
`phone` post id. `scene` plays on doing it, `after` on finishing, `give` adds items, `open` is
`album` or `swap`, `cost` with `short` (scene when the wallet is too small).

**Special scenes:** a member's `pull` and `hit` have 3 lines (one per card; `hit` = it is the bias).
A trader's `talk` has lines `sign` (with `{have}` `{want}`), `yes`, `no`, `bye`.

## How the engine plays it

- Stage start: `intro.askName`, name box, `named`, `askBias`, bias choice, that member's `pick`, `wake`.
- Talking to someone: the main step waiting on them; else a side quest they offer (they speak the first
  line of its `offer`, and one choice has `"quest.<x>": "start"`); else their cast `talk`. A thing: the
  step waiting on it; else its `things` scene.
- Album step: the step's `scene`, the three card lines, `album.same` or `album.hit`, then `after`.
- Swap step (`"open": "swap"`): the step's `scene` if any, then the engine itself plays
  `challenge.intro` (or `introPob`), then the swapping, then `won` or `missed`. `confirm` is the one line
  shown in the trade panel with `{give}` `{get}`; a trader's `sign/yes/no/bye` are shown there too.
- A cast `talk` scene may have lines with `when`; with none holding, a tap does nothing.
- `challenge.leave`: scene played when she tries the door during the swap.
- A post with `"when": {"result": …}` appears after the swap, listed above the others.
- A choice line needs one choice with no `when` and no cost. A `go` step cannot have a `cost`.
- `enter` scenes play once each, as soon as the player is in the area and `when` holds.
- STAGE CLEAR shows when the last main quest is done, after any `enter` scene, so a "head home" quest
  may follow the swap.

## Places (for `spot`, `route`, `from`, `things`)

- `home.room` 9×12. Spots `bed desk door`. Things `room.bed room.desk room.binder room.poster
  room.lightstick room.albums room.cat`.
- `town.shop` 10×14. Spots `keeper counter door tess trader.1`-`trader.6 wait.1`-`wait.3`; route
  `browse`. The keeper stands behind the counter: give them `"from": "counter"`. Things `shop.counter`
  (the sign) `shop.standee shop.tv shop.tradeboard shop.shelf shop.trashbin`.
- `town.street`: doors `home-door` and `albums-door`.
- A room is smaller than the screen: it sits centred both ways, the rest filled with its `surround`.

## Who the artist draws (one describable feature each)

`keeper` apron, pencil behind the ear · `tess` **orange hair in two buns, pink dress, backpack** (nobody
else has all three) · `trader.1` round glasses, binder with colored index tabs · `trader.2` school uniform, big
backpack · `trader.3` beige blazer, lanyard, coffee · `trader.4` pink beret, sticker-covered toploader ·
`trader.5` small kid, yellow hoodie, two hair ties · `trader.6` gray ponytail, denim vest, worn binder ·
`stranger.1` = `passer.g` two buns, no backpack · `stranger.2` = `passer.h` pink dress and backpack, other hair ·
`stranger.3` = `passer.i` denim jacket, holding a postcard · `passer.j` tote covered in badges.

## Example (valid as it stands; scenes are shared only to keep it short)

`stage.json`
```json
{ "id": "kpop.y1.s3", "status": "draft", "title": { "en": "Album day", "ko": "앨범 오는 날" },
  "coins": 60, "start": ["home.room", "bed"],
  "members": [
    { "id": "seoju", "name": { "en": "SEOJU", "ko": "서주" }, "pick": "d.one", "pull": "d.three", "hit": "d.three" },
    { "id": "yeoun", "name": { "en": "YEOUN", "ko": "여운" }, "pick": "d.one", "pull": "d.three", "hit": "d.three" },
    { "id": "hwimo", "name": { "en": "HWIMO", "ko": "휘모" }, "pick": "d.one", "pull": "d.three", "hit": "d.three" },
    { "id": "dodam", "name": { "en": "DODAM", "ko": "도담" }, "pick": "d.one", "pull": "d.three", "hit": "d.three" },
    { "id": "raon", "name": { "en": "RAON", "ko": "라온" }, "pick": "d.one", "pull": "d.three", "hit": "d.three" }
  ],
  "items": [{ "id": "album", "name": { "en": "Album", "ko": "앨범" } }],
  "intro": { "askName": "d.one", "named": "d.one", "askBias": "d.one", "wake": "d.one" },
  "cast": [{ "who": "keeper", "area": "town.shop", "spot": "keeper", "from": "counter", "facing": "down" },
    { "who": "tess", "area": "town.shop", "spot": "tess", "when": { "quest.q1": "done" } }],
  "crowd": [{ "area": "town.shop", "route": "browse", "count": 2 }],
  "things": [{ "id": "room.cat", "name": { "en": "Cat", "ko": "고양이" }, "scene": "d.one" }],
  "enter": [{ "area": "town.street", "scene": "d.one" }],
  "quests": [{ "id": "kpop.y1.s3.q1", "kind": "main", "title": { "en": "Get your preorder", "ko": "예약 앨범 찾기" },
    "source": "Preorder pickup at an album shop",
    "steps": [{ "id": "a", "do": "talk", "target": "keeper", "scene": "d.one", "give": { "album": 3 } }] }],
  "album": { "same": "d.one", "hit": "d.one" },
  "challenge": { "id": "kpop.y1.s3.x", "kind": "swap", "swaps": 3, "intro": "d.one", "introPob": "d.one",
    "confirm": "d.one", "won": "d.one", "missed": "d.one", "traders": [
      { "who": "trader.1", "talk": "d.trader" }, { "who": "trader.2", "talk": "d.trader" },
      { "who": "trader.3", "talk": "d.trader" }, { "who": "trader.4", "talk": "d.trader" },
      { "who": "trader.5", "talk": "d.trader" }, { "who": "trader.6", "talk": "d.trader" }] },
  "clear": { "won": { "en": "{bias} is home.", "ko": "{bias} 입주 완료." },
    "missed": { "en": "One slot empty.", "ko": "빈칸 하나." }, "next": { "en": "Next: a cafe", "ko": "다음: 생카" } },
  "opens": ["town.cafe"] }
```

`scenes.json`
```json
[ { "id": "d.one", "tone": "funny", "source": "Buying sleeves right after unboxing", "lines": [
      { "id": "1", "who": "keeper", "text": { "en": "Your [[bias]]?", "ko": "[[bias]] 누구예요?" } },
      { "id": "2", "choices": [
        { "id": "a", "text": { "en": "{bias}.", "ko": "{bias:이에요/예요}." }, "effect": { "bond.tess": 1 },
          "reply": [{ "id": "r", "who": "keeper", "text": { "en": "Nice.", "ko": "좋죠." } }] },
        { "id": "b", "text": { "en": "Guess.", "ko": "맞혀 보세요." } } ] } ] },
  { "id": "d.three", "tone": "funny", "source": "Opening three albums", "lines": [
      { "id": "1", "who": "narr", "text": { "en": "One.", "ko": "하나." } },
      { "id": "2", "who": "narr", "text": { "en": "Two.", "ko": "둘." } },
      { "id": "3", "who": "narr", "text": { "en": "Three.", "ko": "셋." } } ] },
  { "id": "d.trader", "tone": "plain", "source": "In-person card swap", "lines": [
      { "id": "sign", "who": "trader.1", "text": { "en": "HAVE {have} / WANT {want}", "ko": "보유 {have} / 원해요 {want}" } },
      { "id": "yes", "who": "trader.1", "text": { "en": "Deal!", "ko": "좋아요!" } },
      { "id": "no", "who": "trader.1", "text": { "en": "Not that one.", "ko": "그건 아니에요." } },
      { "id": "bye", "who": "trader.1", "text": { "en": "Bye!", "ko": "안녕히 가세요!" } } ] } ]
```

`phone.json`
```json
{ "posts": [{ "id": "kpop.y1.s3.p.trade", "kind": "trade", "account": "me",
    "text": { "en": "[[wtt|WTT]]: extras. Want {bias}.", "ko": "[[wtt]] 중복 있음. {bias} 원해요." },
    "button": { "en": "Post", "ko": "올리기" },
    "replies": [{ "account": "@tess_sleeves", "text": { "en": "@{name} it's me!!", "ko": "@{name} 나야!!" } }] }],
  "chats": [{ "id": "kpop.y1.s3.c.tess", "with": "tess", "messages": [
    { "id": "1", "who": "tess", "text": { "en": "{name}!! did you pull him", "ko": "{name:아/야}!! 뽑음??" } } ] }] }
```

`ui.json`
```json
{ "ui.continue": { "en": "Next", "ko": "다음" }, "name.keeper": { "en": "Shopkeeper", "ko": "사장님" },
  "name.tess": { "en": "Tess", "ko": "테스" }, "name.trader.1": { "en": "Trader", "ko": "교환러" } }
```

`terms.json`
```json
{ "bias": { "word": { "en": "bias", "ko": "최애" },
    "def": { "en": "Your favorite member.", "ko": "가장 좋아하는 멤버." } },
  "wtt": { "word": { "en": "WTT", "ko": "교환" },
    "def": { "en": "Want to trade: no money.", "ko": "돈 없이 바꾸기." } } }
```
