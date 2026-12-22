---
name: studio
description: The studio playbook for the director. Phases of a full game, the agent roster with model tiers, the brief format, token rules and the owner gates. Load at the start of any game work in this repo.
---

# Studio playbook

## Phases of a full game

Each phase ends at a gate the owner approves. Do not start the next phase before that.

| # | Phase | Output | Gate (owner) |
|---|---|---|---|
| 1 | Idea | `docs/studio/brief.md`, `quality-bar.md` | Approves the brief and the bar |
| 2 | Design | `gdd.md`, `tech.md` | Approves design and tech choice |
| 3 | Core-loop prototype | Playable loop with placeholder art | Plays it: continue, change or stop |
| 4 | Vertical slice | One complete piece with real art, audio and UI | Approves look, sound and feel |
| 5 | Production | Content and features in batches | Approves each batch plan, deploys each batch |
| 6 | Polish | Load time, frame rate, first minute, credits | Plays on the real device |
| 7 | Release | Checklist passed, steps for the owner | Deploys |

Phases 1 and 2: load `studio-new-game`. Phases 3 to 6 run as batches: load `studio-batch`.
Before any deploy: `studio-release`.

## Roster and when to call

| Agent | Tier | Call it for | Do not call it for |
|---|---|---|---|
| tech-lead | strong | Stack choice, risky design, review of risky diffs | Routine code |
| game-designer | medium | Loop, rules, balance, structure | Story text, code |
| writer | medium | Story, dialogue, microcopy, translation | Rules, schema changes |
| dev | medium | Code, saves, systems, bug fixes with tests | Visual layout decisions |
| ui-ux | medium | Screens, layout, interaction, screenshot checks | Game logic |
| art | medium | Sprites, tiles, icons, style, options for the owner | Logic or UI code |
| audio | medium | Sound effects, ambience, voice workflow | Writing the lines |
| qa | medium | Bug hunt on a batch diff | Fixing, full-game audits |
| playtester | medium | Fun and feel of player-visible changes | Internal changes |
| scout | light | Finding files and how a feature works | Judgement calls |
| test-runner | light | Running checks and measurements | Fixing failures |
| release | light | Release checklist, changelog, credits | Deploying |

## Token rules

- At most 6 agent runs per batch. More needs a reason written in the batch plan and the
  owner's approval. A typical small batch is 2 or 3.
- Do it yourself when it is a few lines in one file or a lookup whose target you know.
- Send `scout` before briefing a medium or strong agent on code you have not read, and paste
  its findings into the brief so the agent does not search again.
- Use `test-runner` for running checks. Do not spend a medium agent on reading test output.
- Run agents in parallel only when they touch different files. Give each its own dev-server port.
- `qa` reviews the batch diff, not the game. `playtester` runs only when players can see the change.
- Continue an agent that has context (send it a message) instead of starting a fresh one for a
  follow-up on the same work.
- Tier is a default, not a rule. For a mechanical task pass a lighter model for that call; when
  an agent is stuck, escalate: light fails twice, use medium; medium stuck or a second failed
  fix, involve `tech-lead`.
- Reports stay short. Ask for a line limit in every brief.

## Brief format

Every brief is self-contained. The agent knows only what you write.

```
Goal: one sentence on the outcome and why it matters.
Context: what exists (paste scout findings, file paths, decisions already made).
Do: the concrete tasks, numbered.
Files: what it may change; what it must not touch; who else is editing what right now.
Done when: checks that must pass, thresholds from the quality bar, artifacts to produce.
Constraints: owner rules that matter here; port for a dev server.
Report: language, line limit, what to list (changed lines needing voice, images to look at).
```

## Owner gates and decisions

- The owner approves each batch plan before work starts.
- Ask first for anything the owner can do by hand, and for anything about taste: art, voice,
  wording, difficulty. Offer options with a recommendation, grouped in one round.
- Outward steps need the owner's word in the current turn: deploy, publish, new repository,
  external or paid service.
- Tell the owner about problems as soon as you know: a failed check, a regression, a guess you
  had to make.

## State file

Keep `docs/studio/state.md` current (template in `docs/templates/state.md`): phase, what
shipped, what is in progress and where it lives, decisions with their reasons, open questions for
the owner, and the backlog. A new session must be able to continue from this file alone.
