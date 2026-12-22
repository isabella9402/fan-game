# Engine notes for the UI

State: `useGame(s => s.save | s.notice | s.locked | s.dispatch | s.newGame)` from `src/store.ts`.
`dispatch(action)` runs `step` and autosaves. An illegal action changes nothing.

Save (`types.ts` SaveV1): `at {week, phase, ref, step}`, `energy`, `money`, `bond.c`, `plan`,
`ticket` (pending|won|lost), `rush`, `choices`, `seen`, `flags` (`week.energy|money|bond` are
the start-of-week values for the recap; `ticket.friend` = won the friend's seat).

## Week flow
`news` (show `unreadPosts`) -continue-> `plan` -> `live` -> `chat` -> [`milestone` rush ->
`live` -> `chat`] -> `recap` (show `unreadPosts` again) -continue-> next week.
Week 7: `news` -> `chat` -> `live` -> `recap` -> `milestone` with `at.ref === 'end'`.

- plan: `plan {id}`, `unplan {slot}`, `confirmPlan` (3 slots). `canPlan(save,id)`, `preview(save)`.
  Ids: browse, msg, content, rest, work, practice.
- live/chat: `currentEvent` / `currentChat` give the step or message and `picked`. With
  `choices` and nothing picked: `choose {choice}` (`canAfford`). Show `reply`, then `continue`.
  `continue` advances one step or message. `feed()` is the whole timeline.

## Ticket rush (`phase === 'milestone'`, `save.rush`); pass `event.timeStamp` as `at`
1. `choose`: `ticket/choose {tier}` (`tripCost(tier, rush.close)`), or `ticket/proxy` when
   even normal is too dear.
2. `countdown` (first round only): pick `zeroAt = now + COUNTDOWN_MS`, then
   `ticket/press {at, zeroAt}`. One press counts; early and late count the same.
3. `queue`: your waiting animation, then `ticket/openMap {at, relaxed}`. Also the state after
   the friend's tab kicks in (`tabUsed`) and after an interruption.
4. `map`: draw `SEAT_GRID` cells, free = `freeSeats(rush, now)` each frame; `ticket/pick`.
5. `code`: show `rush.code`, own keypad, `ticket/enter {at, code}`. Still `code` = wrong code.
6. In `map`/`code`, dispatch `ticket/tick {at}` as soon as `freeSeats` is empty or the picked
   seat leaves it (a miss raises `rush.misses`).
7. `won` / `lost`: show result, `continue`.
Prototype button: `ticket/fakeLose`. `main.tsx` sends `ticket/interrupt` when the tab hides.

## The UI must never
Compute rules (prices, locks, groups, seats), call `Math.random`, or edit the save directly.
