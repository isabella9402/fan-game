# Engine notes for the UI

## The pixel-world game (stage 3 onward)

The old prototype below is unchanged; the two share nothing, save keys included.

**Store** (`src/stage-store.ts`): `useStage(s => s.save | s.notice | s.locked | s.dispatch | s.restart)`.
`dispatch` runs `stageStep` and writes the save before anyone re-renders; a refused action changes
nothing. `notice`: `newer`/`stale` come with `locked` (nothing is written), `corrupt` (the old text is
kept aside, a new game started), `write-failed` (playing on in memory). `restart` needs a confirm box.
Content: `STAGE3` from `src/content/stage.ts`; every helper takes it as `game`.

**What to draw** (`engine/stage-view.ts`): `screenOf(save, game).kind` is one of

| kind | show | actions |
|---|---|---|
| `roam` | the world, quest strip `questsOf`, pointers `guideOf`, HUD (`save.money`, `items`, `cards`) | `use` `exit` `at` `phone/*` |
| `name` | text box, no `maxLength` (it cuts emoji in half); button off while `cleanName(text)` is '' | `name {name}` |
| `bias` | the five `members` | `bias {bias}` |
| `dialogue` | `who`, `speakerName`, `text` or `choices` (`enabled`) | `next`, or `choose {choice}` |
| `album` | three `cards`, `lines[i]` at flip i, `preorder`, `flipped` | `album/flip` ×3, `album/close` |
| `swap` | the world plus trades `left`, `target`, a stop button; `at`: the sign panel | see below |
| `clear` | `title`, `result`, `text`, `next`, `ui.stageclear` | `clear/close` |

All text goes through `say(save, game, text, lang, vars?)`, which returns parts; a part with `term`
opens `terms[term]` on tap and dispatches `term {id}`. `cardName(game, card, lang)` names a card.
Quest titles and choice texts carry variables too.

**Swap meet:** walking up to a trader (`use`) sets `at`: `sign` (say it with `at.vars[lang]`), `reply`
(yes, no or bye), `confirm` + Trade button when `canTrade` (`swap/trade`), Close (`swap/leave`).
`swap/stop` gives up (ask first). It ends by itself on `swap/leave` once the target is in hand
(won), or no trade is left or possible (missed). Losing the only chain does not end it early.
People can still be talked to, and a side job offered and done; the swap stays as it was. The door
is held: `exit` then plays `swap.leave` (the view turns to `dialogue`) and she does not move.
`keptIn(save, game)` (`engine/stage`) says so beforehand, to skip the fade.

**World:** `worldOf(save, game)` gives `{area, cast}` for `createWorld(area, cast, BUBBLES, seed)`;
rebuild only when `worldKey` changes. On `arrived`: `arrival(save, game, event)` is the action (use,
exit or null). Dispatch `at {area, x, y, dir}` when she stops, every 2 s while walking, and on
`visibilitychange` and `pagehide`; do it before the arrival's action. Stop the loop unless `roam` or
`swap`. A tap on someone with nothing to say does nothing. `guideOf` also works while swapping (side
job only), so draw its marks then too. `guideOf`: `here` gets a "!", `offers` a
side job mark, `door` is the area to leave for (`doorTile`), `post` is waiting on the phone.

**Phone:** list `feedOf(save, game)` as it comes (no sorting of your own): her unsent post, posts
that appeared with the swap's result, then the rest. Text is `textPob` when `pullOf(save) === 'bias'`;
`phone/post {id}` sends the `me` post. `chatState(save, game, id)`: `messages` and the `waiting`
choice (`phone/choose {chat, line, choice}`). `phone/seen {id}` clears an unread mark (`save.seen`).

---

# The grey-box prototype

State: `useGame(s => s.save | s.notice | s.locked | s.dispatch | s.newGame)` from `src/store.ts`.
`dispatch(action)` runs `step` and autosaves. An illegal action changes nothing.
`notice === 'stale'` (with `locked`): another tab saved since this one loaded. Nothing more is
written, `newGame` included; say "the game is open in another tab, reload".

Save (`types.ts` `Save`, version 3; `SaveV1`/`SaveV2` are old aliases still imported by screens): `at {week, phase,
ref, step}`, `energy`, `money`, `bond.c`, `plan`, `ticket` (pending|won|lost), `rush`, `choices`,
`seen`, `flags`: `week.energy|money|bond` (start of week, for the recap), `ticket.friend` (won
Tess's seat), `ticket.near`, `pay.saved` (1 card, 2 bank), `log.<week>.captchaMs` and
`log.<week>.firstTapMs` (stats panel; written when that week's rush ends).

## Week flow
`news` (show `unreadPosts`) -continue-> `plan` -> `live` -> `chat` -> [`milestone` rush ->
`live` -> `chat`] -> `recap` (show `unreadPosts` again) -continue-> next week.
Week 7: `news` -> `chat` -> `live` -> `recap` -> `milestone` with `at.ref === 'end'`.
`live` = the week's fixed events plus at most one side event (what the plan unlocked).

- plan: `plan {id}`, `unplan {slot}`, `confirmPlan` (3 slots). `preview(save)`.
  Ids: browse, msg, content, rest, work, practice (once per game).
  `lockReason(save,id)`: null, `already-practiced`, `week-full`, `once-a-week`, `too-tired`,
  `not-planning`. `canPlan` = no reason.
  `confirmReason(save)`: null, `week-not-full`, `plan-too-tiring`, `not-planning`. `unplan`
  removes only that slot, so a shift may be left without energy: disable confirm and say why.
- live/chat: `currentEvent` / `currentChat` give the step or message and `picked`. With
  `choices` and nothing picked: `choose {choice}` (`canAfford`). Show `reply`, then `continue`.
  `continue` advances one step or message. `feed()` is the whole timeline.

## Ticket rush (`phase === 'milestone'`, `save.rush`)
Spec: `docs/studio/ticketing.md`. Draw from `rushView(save, Date.now())`, explain from
`rushReport(save)` (both exported by `step.ts`). `round`: `first` = the sale (week 5),
`returns` = the night (week 6). `proxy` = hunting for **Tess** with her card (too little money):
no queue difference, floor greyed, nothing paid, no ticket for yourself. Won once only:
`nothingToBuy(save)` in week 6 means no night round.

**Time.** Every action takes `at = Date.now()` read in the tap handler (one clock for all of them;
do not mix in `performance.now()` or `event.timeStamp`). While the rush is not `won`/`lost`, redraw
often and dispatch `ticket/tick {at}` about every 100 ms, not while `document.hidden`. A tick with
nothing to do writes at most 4 times a second (the latest time seen).

Session time only moves forward (`rush.seenAt`, `rush.shiftMs`): a device clock turned back resumes
from the latest moment seen and keeps running from there; a clock turned forward is time passed.
So times inside `rush` are session time: get what is left from `rushView`, never by subtracting a
rush field from `Date.now()`.

### Stages and actions
| stage | screen | actions |
|---|---|---|
| `sit` | 0 sit down (or "Tap for Tess") | `ticket/sit {relaxed}`: fixes everything random; relaxed is locked here |
| `prep` | 1 and 2 | `ticket/login`, `ticket/method {method:'card'\|'bank'}`, `ticket/clock`, `ticket/book`, `ticket/refresh` (only after "not open") |
| `queue` | 3 | `ticket/refresh` **only after your "are you sure?" confirm**: back of the line |
| `captcha` | 4 (and the start of the night) | `ticket/captcha {text}` once 4 keys are typed; keep the typed letters in the screen |
| `map` | 5: `section === null` is the list, else the seat map | `ticket/section {section \| null}`, `ticket/pick {seat}`, `ticket/refresh` |
| `night` | night watch | `ticket/section {section}` (same section = refresh), `ticket/refresh`, `ticket/pick`, `ticket/jo-alert` (tap on the banner) |
| `pay` | 6 | `ticket/method` (unsaved card only), `ticket/agree`, `ticket/pay` |
| `jo-offer` | Jo: "use my tab" | `ticket/jo-tab` (her clock starts at this tap) |
| `won`, `lost` | 7 | `continue` |

Prototype button in any running stage: `ticket/fakeLose`. A night payment that times out goes back
to `night`. There is no action for choosing a tier: the section tapped is the tier (A `near`,
B and C `normal`).

### `rushView(save, now)` (null outside a rush)
- always: `stage`, `round`, `proxy`, `relaxed`, `notice`, `onJoTab`, `openClock` ("20:00").
- clocks (sale only): `phoneClock` "19:59:41" (server time plus the phone's error); only after
  `ticket/clock`, during prep: `serverClock` "19:59:40.3", `phoneSkewS` (positive = fast), `ring`
  1→0 over the last 5 s. Show nothing else that tells how long until opening.
- prep: `loggedIn`, `method`, `clockOpen`, `needsLogin` (pressed without logging in), `notOpen`,
  `refreshing`, `canBook`.
- queue: `queueNumber` (counts to 0), `queueProgress` 0→1.
- captcha: `captcha {code, keys[9], distorted}` (null otherwise).
- map and night: `sections[{section, tier, price, cost, canBuy, seatsLeft}]` (`seatsLeft` only on
  the sale map, as of the snapshot; `cost` includes travel; `canBuy` false = grey "not enough
  money"), `section`, `loading`, `grid` (30 cells `'free'|'taken'`, 6 per row, row 1 by the stage;
  null on the list or while loading; the seat index to send is the cell index), `firstHit` (show
  the "pick back rows" hint).
- night: `nightSecondsLeft` (also on the night's captcha), `cooldownS`, `joSection` (banner
  "Jo: X!!", or null).
- pay: `pay {section, row, seat, secondsLeft, cost, saved, method, agreed, verifying, canPay}`.
  `saved` = two taps (agree, pay); otherwise choose, agree, pay, then `verifying`.
- `lost`: the reason, in `jo-offer` and `lost`.

Notices: `not-open` (예매 오픈 전입니다), `captcha-wrong`, `taken` (이미 선택된 좌석입니다),
`no-seats` (잔여석이 없습니다), `too-soon` (잠시 후 다시 시도해 주세요), `bank-refused`,
`pay-timeout`. A notice stays until the next action that replaces it.

### `rushReport(save)` (null before sitting down)
`round`, `proxy`, `relaxed`, `practiced`; `reason` (null unless `lost`): `slow-clock`,
`early-press`, `late-login`, `late-press`, `reloaded`, `captcha-slow`, `seats-gone`,
`payment-timeout`, `tab-reloaded` (reload on Jo's tab), `night-elsewhere`, `night-stale` (up in a
section you had open, never on your snapshot), `night-slow`, `faked`, `earlier-version`; `ownReason` (why your own machine
failed when Jo's tab was offered); `number`, `pressedAfterS`, `joinedAfterS`, `phoneSkewS`,
`openedServerClock`, `earlyByS`, `earlyCount`, `reloaded`, `captchaS`, `firstTapS`,
`seatsAtEntry`, `hitTaken` (these three: your own machine only), `tab {seatsAtEntry, firstTapS,
hitTaken}` (null unless Jo's tab was used), `crowd` (`busy`|`quiet`|null), `joTabUsed`, `night
{tickets, unwatched, slowByS, stale, joWatching}`, `win {section, row, seat, queueNumber, paid}` (`queueNumber` null at night
and on Jo's tab).
Add "practice forgives 0.5 s" to `late-press` only when `practiced` is false.

`legacy {tier, paid}` (else null) marks a result carried over from an older save: `win`, numbers,
times, `crowd` and `night` are null, a miss has reason `earlier-version`. Show `earlierWin(report)`
from `minigames/ticket/explain.ts` for a legacy win. Label lines through `happened()`, which says
"On your own screen" or "On Jo's tab" when both are on the page.

### Leaving (the engine enforces it)
- Before the booking press: reload keeps the opening time and the phone's error.
- Queue to seat map: reload, close, back or a second tab gives a new queue number as if pressed at
  that moment. At night: type the characters again, the night keeps its timetable.
- Payment: the seat stays held and the deadline keeps running. Jo's tab: a reload ends it.
- Switching apps without a reload: the place is kept, time runs.
The store stamps a per-page-load `page` id on every ticket action and ticks on load; `main.tsx`
ticks when the tab comes back and calls `newPage` after a back/forward cache restore. Screens
never set `page`. Opening the game may land on any stage: draw whatever `rushView` says.
The UI should also block pull-to-refresh (`overscroll-behavior`).

Content `when` keys: did, bond.c, ticket, path (from the end of the week-6 round), tier.

## The UI must never
Compute rules (prices, locks, seats, numbers, clocks), call `Math.random`, keep its own countdown
as the truth, show the server time before `serverClock` is given, offer any "retry", or edit the
save directly.
