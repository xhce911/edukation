---
description: Activate Orion harness-agnostic multi-provider orchestration (/multi) across official Claude, Codex, and Cursor/Grok CLI worker pools with Gemini 4 Neon high review on the current branch.
---

Activate Orion `/multi` cross-provider orchestration for this project using `driverHarness: "generic"`:

$ARGUMENTS

Follow `.agents/skills/multi/SKILL.md` and `agents/references/orion-orchestration.md`. Run Orion's delegation scripts from `${ORION_HOME:-../orion}` with `AGENT_BLUEPRINT_ROOT="<projectRoot>"` (this project's absolute path):

1. Run `cd "${ORION_HOME:-../orion}" && AGENT_BLUEPRINT_ROOT="<projectRoot>" npx tsx agents/skills/tier-1-services/external-agent-delegation/scripts/multi_readiness.ts --pretty` to inspect active official CLIs and opt-in gates.
2. Assign each bounded slice explicitly to an active worker pool (`claude` max 3: `claude-opus-5-5` `medium` -> `claude-sonnet-5-5` `high`; `codex` max 3: `gpt-6.2-sol` `high` -> `gpt-6.1-terra` `high`; `cursor-agent`/Grok default 2, 1–3: `grok-4.7[reasoning_effort=high,fast=false]` -> `grok-4.6[reasoning_effort=medium,fast=false]`).
3. Plan with `plan_multi_batch.ts`, dry-run with `run_multi_batch.ts`, execute with `--execute` only when authorized, require independent read-only `gemini-4-neon` `high` review, and apply approved patches directly onto the current branch via `apply_multi_patches.ts --apply` (zero extra Git branches).
4. Never route consumer subscriptions through proxies or third-party OAuth harnesses, and keep native harness agent definitions untouched.
