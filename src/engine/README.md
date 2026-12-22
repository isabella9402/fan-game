# Engine notes for the UI

State: `useGame(s => s.save | s.notice | s.locked | s.dispatch | s.newGame)` from `src/store.ts`.
`dispatch(action)` runs `step` and autosaves. An illegal action changes nothing.
`notice === 'stale'` (with `locked`): another tab saved since this one loaded. Nothing more is
written, `newGame` included; say "the game is open in another tab, reload".

Save (`types.ts` SaveV1): `at {week, phase, ref, step}`, `energy`, `money`, `bond.c`, `plan`,
`ticket` (pending|won|lost), `rush`, `choices`, `seen`, `flags` (`week.energy|money|bond` are
the start-of-week values for the recap; `ticket.friend` = won the friend's seat).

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
  removes only that slot, so a shift may be left without energy: disable confirm and say why
  (slots run in order: remove the shift, rest, add it again).
- live/chat: `currentEvent` / `currentChat` give the step or message and `picked`. With
  `choices` and nothing picked: `choose {choice}` (`canAfford`). Show `reply`, then `continue`.
  `continue` advances one step or message. `feed()` is the whole timeline.

## Ticket rush (`phase === 'milestone'`, `save.rush`)
Two clocks: `press` uses `event.timeStamp` (`at` and `zeroAt` alike). `openMap`, `pick`,
`enter` and `tick` take `at = Date.now()`: the map time is saved, so never pass timeStamp there.
1. `choose`: `ticket/choose {tier}` (`tripCost(tier, rush.close)`), or `ticket/proxy` when
   even normal is too dear. The proxy hunts a seat for **Tess**, not Jo (flag names keep
   `friend`). Won once only: `nothingToBuy(save)` in the week-6 recap means no rush this week.
2. `countdown` (first round only): pick `zeroAt = now + COUNTDOWN_MS`, then
   `ticket/press {at, zeroAt}`. One press counts; early and late count the same.
3. `queue`: your waiting animation, then `ticket/openMap {at, relaxed}`. Also the state after
   the friend's tab kicks in (`tabUsed`). The back of the queue gets no map: `openMap` goes
   straight to `lost`, reason `sold-out-before-turn` ("sold out before your turn").
4. `map`: draw `SEAT_GRID` cells, free = `freeSeats(rush, Date.now())` each frame; `ticket/pick`.
5. `code`: show `rush.code`, own keypad, `ticket/enter {at, code}`. Still `code` = wrong code.
6. In `map`/`code`, dispatch `ticket/tick {at}` as soon as `freeSeats` is empty or the picked
   seat leaves it (a miss raises `rush.misses`).
7. `won` / `lost`: show result, `continue`.
Prototype button: `ticket/fakeLose`.
Explain with `rushReport(save)`: `group`, `offsetMs` (negative = early, null = no press),
`windows` {front, middle} in ms (front 400, or 600 practiced), `seatsAtStart`, `lossPerSec`,
`reason` (`sold-out-before-turn`, `seats-gone`, `faked`; null unless lost).
Content `when` keys: did, bond.c, ticket, path (from the end of the week-6 round), tier.
Reload or hidden tab: the SAME map carries on, time away included; there is no pause or retry.
The store ticks on load, `main.tsx` ticks when the tab comes back. Opening the game may land
on `map`, `code`, `queue` or `lost`: draw whatever `rush.stage` says.

## The UI must never
Compute rules (prices, locks, groups, seats), call `Math.random`, or edit the save directly.
