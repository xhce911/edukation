# Prompt template service

## Ownership and execution

Core maintains canonical TypeScript under its Tier 1 prompt-templates skill. build_portable.ts bundles the implementation and schema dependency into the Orionify distribution. Installed projects need Node >=22 only, not tsx, Zod, npm install, Core paths or network access. The portable files are identical across projects. Do not customize them; project requirements live in metadata. Core uses the same engine against its own templates directory.

A root with no templates returns an empty list without creating files. Installation never distributes prompts or replaces catalogs. `get`/`render` return content and hashes, not execution. Rendering business-specific instructions is not authorization to act on them.

## JSON interface

Read-only run.mjs supports list (optional query, tags, status active/deprecated/all), get (id), render (id, values) and validate. All write one JSON result; errors exit nonzero. Missing render inputs return missing_variables and the missing names. Discovery ordering is by ID. Deprecated entries can be retrieved, but not rendered.

Maintenance: send `{"action":"sync"}` to `node agents/skills/prompt-templates/scripts/maintain.mjs`. In Core use `npm run --silent templates:maintenance`. It atomically rebuilds templates/catalog.json, requires a version increase when prompt bytes change, rejects downgrades and does not rewrite prompt sources. Repeated sync is byte-identical. Index history is not version history; use repository history once commit is authorized. The read-only entrypoint rejects sync.

## Project-local format

Only directories containing template.json are registered prompt templates; unrelated existing starter/template directories are ignored and never modified. Each templates/<id>/ has template.json and a prompt file named prompt.md or prompt.<language>.md. Metadata schemaVersion is 1.0; required fields are id (directory name), version (numeric semver), title, description, language, tags, aliases, status active/deprecated, owner, updated YYYY-MM-DD, prompt, documentation (existing relative project paths), variables. workflowVersion is optional.

Variables: name (uppercase placeholder key), description, type string/boolean/integer, required, optional default, optional string choices, optional regex pattern and absolutePath. Every {{PLACEHOLDER}} must be declared exactly once and used. Non-required variables need defaults. Integers are nonnegative. Render values cannot introduce new placeholder expressions. Values are literal text, never shell-evaluated.

Optional declarative rules express project requirements without putting domain code in Core:

```json
{"when":{"variable":"MODE","equals":"replay"},"variable":"SOURCE","absolutePath":true}
```

A rule may require absolutePath, numeric minimum or literal equals. Both variable names must be declared. Rules are checked after resolving defaults. They do not execute project scripts. Paths and symlinks used for catalog sources must stay inside the project. Rendering an absolute path variable does not access that path.

Catalog metadata and prompt hashes detect stale indexes. Documentation existence is checked; semantic workflow compatibility still requires review. Keep workflow templates in their owning project; do not place business names, colors or domain-specific rules in the Core engine.

## Installation and upgrades

Orionify installs the skill with full Lite installation, or --prompt-templates-only for existing Lite projects. It preserves existing files and reports differences as conflicts. Resolve upgrades explicitly with backups; never silently overwrite local modifications. Core discovery and project loaders route template requests to this skill; project agents also discover the flat skill through Orion Lite.
