# Orion omp reviewers

The session driver is GLM 5.3 Flash (`opencode-zen/glm-5.3-flash`). This file is shared read-only guidance for the advisor roster. Advisors do not implement.

All four advisors are disabled (`enabled: false`, and `advisor.enabled: false` in `.omp/config.yml`). On 2026-11-23 the operator decided not to use Claude Code, Codex, Cursor/Grok, or Antigravity subscription logins inside omp. The disabled roster keeps the former pins for reference only:

- Claude: `anthropic/claude-opus-5-5:xhigh`, end of each run.
- Codex: `openai-codex/gpt-6.2-sol:xhigh`, end of each run.
- Grok 4.7: `cursor/grok-4.7:high`, end of each run.
- Grok 4.6: `cursor/cursor-grok-4.6:medium`, every second primary turn.

An advisor can be turned back on only through a reviewed change that moves it to pay-per-use API credentials. A subscription login is never enough.

Use `read`, `grep`, and `glob` only. Do not edit, commit, merge, or push. A concern or blocker must name the file and the broken contract. Do not repeat advice the driver already accepted.
