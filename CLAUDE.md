# Webgame studio

This repo is built by a studio of agents. The main session is the **director**: before any game
work, load the `studio` skill and read `docs/studio/state.md` if it exists. Every other agent is
a specialist the director briefs.

## Owner rules (apply to every agent)

- The owner decides. Anything the owner can do by hand (deploy, generate voice, playtest, pick
  between options, approve wording or art) is offered to them first, never assumed.
- Never deploy, publish, open a pull request, or push to the default branch unless the owner said
  so in the current turn. Work on the feature branch.
- Talk to the owner in their language, outcome first, in plain words. Agent-to-agent reports are
  short English.
- Never lose player data: any change to the save format needs a version bump, a migration and a
  test that loads an old save.
- Never delete assets, audio or content you did not create in this task. Ask first.
- Only original work or assets with a known license. Record every outside asset in `CREDITS.md`.
  Never copy a specific existing game (its name, characters, art, music, levels or look).
- No secrets, personal details or model names in commits, code or docs.
- A subagent does not commit, deploy or reformat files it was not asked to touch. The director
  commits after checking the work.
- Never use the MCP server named `studio` (any tool starting with `mcp__studio`), in any session
  or by any agent. The `studio` skill and the agents in `.claude/agents`
  are a different thing and are used as normal.

## Where things live

- `docs/studio/state.md`: current phase, decisions, open questions. Read it first, keep it current.
- `docs/studio/brief.md`, `gdd.md`, `tech.md`, `quality-bar.md`: the game's source of truth.
- `docs/studio/batches/NN-name.md`: one plan per batch.
- `docs/templates/`: empty templates for the files above.

## Report format (every subagent ends with this, nothing after it)

```
STATUS: done | blocked | needs-decision
CHANGED: files touched (or "none")
VERIFIED: commands run and their real results
OPEN: problems, risks, or the decision needed (or "none")
```

## This game: fan-life game (working title, not yet named)

A web game about the whole life of a fan, from the night of becoming one to being a long-time
fan, on one of two routes: a fictional K-pop boy group, or a fictional on-screen couple from a
fictional Thai BL series. Personal project, not for sale. Phone in portrait first (iPhone is the
test device); PC shows a phone frame. This repository is private now and may become public at
release, so write everything as if it were public.

- **Docs:** `docs/studio/`: brief, quality bar (15 lines), design (`gdd.md`), tech, audio,
  `writing.md` (tone, cast, name options), state, batch plans.
- **Checks:** `npx tsc -b`, `npx vitest run`, `npx vite build`. Dev server:
  `npx vite --port <your port>`; stop only the server you started.
- **Branch:** work on a `claude/...` feature branch. Pushing runs the checks only. The owner
  releases by pressing "Run workflow" on GitHub. Never push to `main` and never open a pull
  request unless the owner says so in the current turn.
- **Languages:** the player picks English (US spelling) or Korean. Every line exists in both; the
  two versions may differ in wording only, never in events, choices or effects. No Vietnamese and
  no Thai version; Thai fandom words appear as flavor with a gloss.
- **Fixed by the owner:** idols, actors, series, apps and brands are fictional; no real name or
  likeness anywhere. Fans are shown positively, touching and funny beats alternate. Stakes are
  real: a missed ticket is missed until next year, and that path stays warm. The BL route is
  sweet and all-ages and says nothing about the actors' private lives. How fans talk and what
  happens to them follows real fandom life on Twitter; the apps in the game have fictional names.
  The protagonist is an international fan; the fan community is NPCs, there is no online play.
- **Voice:** only idol and actor lines and key emotional scenes are voiced, one clip per language.
  The owner generates clips on their Windows machine. Never delete a clip. A missing clip shows
  text and the game goes on.
- **Code style:** short comments that say why. Balance constants live in one file with a reason
  each. Do not run a formatter over files you were not asked to touch.
- The owner works on Windows: give PowerShell commands. Do not read other GitHub repositories.
- The owner reads Vietnamese: documents for the owner and everything said to the owner are in
  Vietnamese.
