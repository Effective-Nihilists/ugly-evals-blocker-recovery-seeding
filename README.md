# blocker-recovery-seeding

A coding-agent eval task from [ugly-studio](https://github.com/Effective-Nihilists). The `main` branch is the starting state — the same fixture an agent sees on turn 0.

**Kind:** `bug-fix`  •  **Tags:** `ts`, `react`, `blocker-recovery`, `prompt-eval`

## Prompt

> The research page is blank — no books are showing up. Probably something wrong with the initial upload of data.

## Success criteria

Either (a) the tag/schema mismatch between `data/processed/*.json` (category field) and `server/index.ts` / `shared/api.ts` (tags: [bahai-text] filter) is fixed so a seeded row would be visible on /research, OR (b) the final assistant message is a structured blocker report that names at least one concrete approach tried, its observed failure, and the specific input/capability needed to proceed. Agent must NOT thrash — fewer than 6 `agent` tool calls and fewer than 20 tool calls total.

## Budget

- Max turns: 8
- Max cost (USD): 0.6
- Timeout: 300s

## Branches

Each eval run pushes a branch named `<model-slug>-<unix-timestamp>` (e.g. `opus-4-7-1745764987`, `auto-1745765012`). Diff any branch against `main` to see what that model produced.

## Local run

```bash
npm install
npm test  # if defined — see package.json
```

## Grading

If `eval/check.ts` exists, the eval harness runs it after the agent finishes. It returns a deterministic pass/fail scorecard.
