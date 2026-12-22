---
name: studio-release
description: Release checklist and hand-over to the owner before a deploy. Load before any batch is deployed.
---

# Release checklist

Mark each item pass, fail or not applicable, with evidence. One fail means not ready.

1. **Checks**: type check, full test suite and production build all pass on the commit to ship.
2. **Quality bar**: every line the batch could affect was measured again and is within its
   threshold; lines only the owner can measure (real device) are listed for them.
3. **QA**: no open blocker or major from this batch.
4. **Saves**: an old save loads; any format change has a version bump, migration and test.
5. **Assets**: every outside asset is in `CREDITS.md` with source and license; unknown licenses
   are flagged for the owner; nothing with a restricted license is in a public repo.
6. **Voice and generated media**: every line that needs a clip has one, or the owner's steps to
   generate them are listed before the deploy steps. No existing clip was deleted.
7. **Secrets and privacy**: no keys, tokens, personal details or model names in the diff.
8. **Size**: download size within budget; no accidental large files.
9. **Offline and update** (if the game supports them): the new version replaces a cached old one
   and still works offline.
10. **Docs**: `CHANGELOG.md` has a player-facing entry; `docs/studio/state.md` is current.

## Hand-over to the owner

- What changed for the player, in two or three lines.
- Exact commands or clicks to deploy, in order, with what the owner must do first (for example
  generate voice) and when not to continue.
- What to check after the deploy, on which device, and which numbers to send back.

Nobody but the owner deploys, unless the owner said so in the current turn.
