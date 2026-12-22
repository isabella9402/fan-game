---
name: studio-batch
description: The director's loop for one batch of work, from plan to owner deploy (phases 3 to 6). Load when planning or running a batch.
---

# One batch

A batch is the smallest slice the owner can play and judge. One batch, one deploy.

## 1. Plan (owner approves)

Write `docs/studio/batches/NN-name.md` from the template and show the owner a summary:

- Goal in one line, and which quality-bar line or phase gate it serves.
- What changes for the player.
- Agents in order, which run in parallel, and the count (at most 6, or the reason for more).
- What the owner will need to do: choose options, generate voice, playtest, deploy.
- Decisions needed now, as questions with options and a recommendation.

## 2. Build

Typical order; skip what the batch does not need:

1. `scout`, when the code area is unfamiliar.
2. `game-designer` or `writer`: rules and text first, because code and layout depend on them.
3. `dev`, `ui-ux`, `art`, `audio`: in parallel only on different files.
4. `tech-lead` review, only when the diff touches saves, loading, offline or performance.

Commit work in progress to the feature branch after each agent you have checked, so nothing is lost.

## 3. Check

1. `test-runner`: type check, tests, build, and the measurement scripts for this batch.
2. `qa` on the batch diff. `playtester` if players can see the change. Run both in parallel.
3. Triage the findings: fix blockers and majors now (send them to the agent that still has
   the context), apply cheap high-impact suggestions, list the rest in the state file.
4. Re-run the checks after fixes. A fix is not verified by the agent that wrote it.

## 4. Hand over

1. `release` runs the checklist when the batch will be deployed.
2. Report to the owner in their language: what changed for the player, what was measured against
   the bar, what is still open, what you need from them, and the exact deploy steps.
3. Send images when the change is visual. For art, the owner picks before assets are replaced.
4. Update `docs/studio/state.md`.

## When things go wrong

- An agent reports `blocked` or `needs-decision`: decide if you can from the brief and the design
  docs; otherwise ask the owner. Do not let an agent guess about taste or scope.
- A check fails after the fix: escalate one tier instead of retrying the same way a third time.
- The owner rejects the result: ask what exactly is wrong, turn it into concrete criteria, and
  for art or wording produce options before replacing anything again.
- Two agents need the same file: run them one after the other.
