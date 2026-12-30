---
name: orion-lite
description: Local reduced project operations for a standalone application.
---

# orion-lite

This skill discovers and verifies the flat skills in `agents/skills/<name>`.

It operates locally with bounded commands, local context, and limited project state. It does not administer other projects, deploy systems, or modify the project automatically.

## Functions

- Discover flat project skills.
- Validate skill metadata and JSON contracts.
- Run a declared skill with JSON stdin/stdout.
- Validate declared local operation and functionality.
- Produce evidence-backed improvement proposals.

## Installation status

Use {"action":"setup_status"} to report missing or changed managed files against agents/orion-installation.json. The check is read-only and does not update this project. Orion Core compares this installation with its current release through update_project; use a reviewed plan for upgrades. Project-local prompts are discoverable through the sibling prompt-templates skill.
