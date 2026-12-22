---
name: studio-review
description: Review checklists and scoring rubrics for qa and playtester. Load when reviewing a batch.
---

# Review rubrics

Thresholds come from `docs/studio/quality-bar.md`. Where the bar has no line, use judgement and
say so.

## Functional QA checklist

Run what applies to the diff, and say which items you ran and which you only read in code.

- **Real build**: the changed flow works in the production build, not only in tests or dev mode.
- **Saves**: fresh save; an older save from before this batch; a save at the start, the middle and
  the end of the game; reload in the middle of the changed flow.
- **Unhappy paths**: wrong then right, cancel and retry, back navigation, replaying the same
  day or level, doing it twice fast.
- **Devices**: primary device size, smallest supported size, one larger size; touch and keyboard.
- **Layout**: no horizontal overflow, tap targets meet the bar, nothing hidden under notches or
  bars, primary action visible without scrolling.
- **Network and lifecycle**: slow network, offline, a new version deployed over a cached old
  one, tab sent to the background and back, audio and microphone released when hidden.
- **Data**: content loads for every stage, no empty lists, counters and labels still correct
  after content was added.
- **Regressions**: one unrelated screen that shares code or styles with the change.
- **Console**: no errors or failed requests.

Severity: **blocker** (cannot play, or data is lost), **major** (wrong behavior a normal player
will hit), **minor** (cosmetic or rare).

## Playtest rubric

Score each 1 to 5 with one sentence of reason:

- **Clarity**: the player knows what to do and why within the first seconds.
- **Fun**: the core action feels good; rewards arrive at the right time.
- **Pacing**: no waiting, no wall of text, session fits the planned length.
- **Difficulty**: fair; choices are not obvious from tone or length; failure teaches something.
- **Content**: natural language, consistent characters, jokes that land and do not repeat.
- **Truth**: matches the real world or domain the game depicts.
- **Usefulness** (learning or training games): the player can reuse what they practiced.

Then the fixes, ranked by impact, each with the file, the spot and the exact proposed change.
