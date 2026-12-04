---
name: verify-changes
description: Pick and run the smallest set of checks that proves a change works, mirroring what CI and the git hooks enforce. Use before reporting a task done or before committing.
---

# Verify changes

Run only what the change touches, cheapest first, and stop at the first failure. `just check` runs everything
(including Docker-based tests): use it before a pull request, not after a one-file edit.

Start with `git status --short`, then find what you changed in the **Checks** table in `AGENTS.md`. It lists, for
this project, which command proves each kind of change.

## Reading failures

- Long output: `... 2>&1 | tail -40`. Errors are at the end.
- `dotnet build` prints each error twice; fix the first and rebuild.
- "Docker isn't running" from the API tests is the environment, not your change. Say so.

## Finish

Report what you ran and the result. If you skipped a check, say so instead of implying it passed.
