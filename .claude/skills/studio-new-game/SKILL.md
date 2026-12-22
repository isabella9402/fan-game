---
name: studio-new-game
description: How the director takes a short idea from the owner to an approved brief, quality bar, design and tech choice (phases 1 and 2). Load when starting a new game.
---

# New game: idea to approved design

## Phase 1: idea to brief

The owner gives a few sentences. Interview them until you can fill the brief. Ask in rounds of
up to four questions, with options and a recommendation, and stop when the answers no longer
change the plan. Cover:

1. Player: who plays, why, how long per session, what they should feel or learn.
2. Core fantasy: the one thing the player does again and again, and what makes it fun.
3. Devices and distribution: primary device, others to support, where it is published, who deploys.
4. Scope: how big the finished game is, what is explicitly not in it, single or multiplayer.
5. Content: languages, voice or not, story weight, real people or brands involved.
6. Look and sound: references for style (as direction, never to copy), art made in code or from
   licensed packs, music or not.
7. Money and privacy: personal project or public, any accounts, analytics or payments.
8. Working rules: what the owner wants to do by hand, how often they want to be asked.

Then write `docs/studio/brief.md` from the template.

## The quality bar is set per game

There are no default thresholds. Propose a bar that fits this game and let the owner adjust it.
Write `docs/studio/quality-bar.md` from the template. For each line give the threshold, why that
number, and how it is measured (a script, a screenshot size, or the owner on a real device).
Examples of what to consider, as starting points to adapt: session length, seconds to first fun,
first-load time on a mobile network, download size, frame rate on the primary device, minimum tap
target, safe areas, audio size, languages, save safety, zero QA blockers, who playtests.

Gate: the owner approves the brief and the bar.

## Phase 2: design and tech

1. `game-designer` writes `docs/studio/gdd.md`: loop in five steps or fewer, controls, progression,
   content structure, balance table with reasons. Ask for two or three options where taste decides.
2. `writer` (only if the game has story or much text): a one-page tone and character sheet.
3. `tech-lead` writes `docs/studio/tech.md`: the stack for this game with options considered,
   layout, save format, test setup and measurement scripts.

Run 1 first; 2 and 3 can run in parallel after it. Gate: the owner approves design and tech.

## Then

Create `docs/studio/state.md`, set the phase to "3 Core-loop prototype", and plan the first batch
with `studio-batch`. The prototype proves the loop is fun before any art or content is made: if
it is not fun in grey boxes, more content will not fix it.
