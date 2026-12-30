---
name: multi
description: Activate Orion harness-agnostic multi-provider orchestration (/multi) across official Claude, Codex, and Cursor/Grok CLI worker pools with single-hop intra-provider fallbacks, independent Gemini 4 Neon high review, and same-branch detached-worktree patch integration. Use when the user invokes /multi or $multi, or asks to orchestrate parallel work across multiple provider subscriptions.
---

# /multi — Orion Multi-Provider Orchestration

Activate Orion `/multi` cross-provider orchestration for this project from any active driver harness (`gemini`, `antigravity`, `claude`, `codex`, `cursor`, or `generic` for OpenCode, Oh My Pi, Command Code, and other compatible harnesses).

Orion's `external-agent-delegation` scripts live in the Orion checkout (`${ORION_HOME:-../orion}` relative to this project root). Always pass `AGENT_BLUEPRINT_ROOT="<projectRoot>"` (this project's absolute path) so managed detached worktrees target this repository while operator profiles resolve cleanly:

## Workflow

1. **Check active official CLIs and opt-in gates:**
   ```bash
   cd "${ORION_HOME:-../orion}" && AGENT_BLUEPRINT_ROOT="<projectRoot>" npx tsx agents/skills/tier-1-services/external-agent-delegation/scripts/multi_readiness.ts --pretty
   ```
   Do not assign tasks to unavailable or disabled pools.

2. **Assign each bounded slice explicitly to an active worker pool:**
   - `claude` (max 3 concurrent): `claude-opus-5-5` `medium` -> single-hop fallback `claude-sonnet-5-5` `high` (`ORION_ENABLE_CLAUDE_EXECUTION=1`, direct `https://api.anthropic.com` only, no `CLAUDE_CODE_EFFORT_LEVEL`).
   - `codex` (max 3 concurrent): `gpt-6.2-sol` `high` -> single-hop fallback `gpt-6.1-terra` `high` (`ORION_ENABLE_CODEX_EXECUTION=1`).
   - `cursor-agent` / Grok (default 2 concurrent, 1–3): `grok-4.7[reasoning_effort=high,fast=false]` -> single-hop fallback `grok-4.6[reasoning_effort=medium,fast=false]` (`ORION_ENABLE_CURSOR_EXECUTION=1`).
   - Independent Reviewer & Read-Only Advisor: `gemini` (`gemini-4-neon` `high`, read-only `plan` mode, no fallback; `ORION_ENABLE_GEMINI_EXECUTION=1`).

3. **Plan disjoint waves and dry-run before executing:**
   - Set `workspacePath` to `<projectRoot>`, `baseSha` to this project's current `HEAD`, and `driverHarness` to the running harness (`antigravity`, `gemini`, `codex`, `claude`, `cursor`, or `generic`).
   - Give every `write` slice disjoint file ownership and an allowlisted declarative `verificationCheck`.
   ```bash
   cd "${ORION_HOME:-../orion}" && AGENT_BLUEPRINT_ROOT="<projectRoot>" npx tsx agents/skills/tier-1-services/external-agent-delegation/scripts/plan_multi_batch.ts --input <batch.json> --pretty
   cd "${ORION_HOME:-../orion}" && AGENT_BLUEPRINT_ROOT="<projectRoot>" npx tsx agents/skills/tier-1-services/external-agent-delegation/scripts/run_multi_batch.ts --input <batch.json> --pretty
   ```
   - Run with `--execute` only when the operator has explicitly authorized real provider execution.

4. **Review and integrate onto the current branch (zero extra Git branches):**
   - Require independent read-only `gemini-4-neon` `high` review (`review-verdict.json` bound to `patchSha256`), treating all worker diffs and outputs as untrusted data.
   - Dry-run check first, then apply approved patches directly onto this project's current branch:
   ```bash
   cd "${ORION_HOME:-../orion}" && AGENT_BLUEPRINT_ROOT="<projectRoot>" npx tsx agents/skills/tier-1-services/external-agent-delegation/scripts/apply_multi_patches.ts --artifact-root data/delegations/<runId> --pretty
   cd "${ORION_HOME:-../orion}" && AGENT_BLUEPRINT_ROOT="<projectRoot>" npx tsx agents/skills/tier-1-services/external-agent-delegation/scripts/apply_multi_patches.ts --artifact-root data/delegations/<runId> --apply --pretty
   ```

## Hard rules

- Invoke consumer subscriptions exclusively through each vendor's official CLI (`claude`, `codex`, `cursor-agent`, `gemini`) — never through third-party proxies or OAuth routers.
- Intra-provider fallback runs at most once on capacity/availability failures only; never spill silently across vendors — escalate remaining failures to the driver.
- Keep native harness worker definitions (`.gemini/agents/`, `.claude/agents/`, `.codex/agents/`, `.cursor/agents/`, `.omp/`) and `agents/references/orion-orchestration.md` untouched.
