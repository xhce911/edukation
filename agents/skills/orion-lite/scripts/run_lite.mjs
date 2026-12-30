/* global process, console */
import { readdirSync, existsSync, readFileSync } from "node:fs";
import { hash } from "node:crypto";
import { basename, dirname, join, resolve } from "node:path";

const root = resolve(process.cwd());
const skillsRoot = join(root, "agents", "skills");

function manifestErrors() {
  try {
    const value = JSON.parse(readFileSync(join(root, "agents/skills/orion-lite/project.json"), "utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).sort().join(",") !== "primaryAudience,projectClass,projectId,specVersion") return ["invalid_project_manifest_shape"];
    if (value.specVersion !== 1 || typeof value.projectId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value.projectId) || value.projectId.includes("..")) return ["invalid_project_identity"];
    if (!["internal", "external"].includes(value.projectClass) || !["internal_orion", "external_client", "public_end_user"].includes(value.primaryAudience) || (value.projectClass === "internal") !== (value.primaryAudience === "internal_orion")) return ["invalid_project_audience"];
    const parent = dirname(root);
    if (basename(dirname(parent)) === "apps" && ["internal", "external"].includes(basename(parent)) && value.projectClass !== basename(parent)) return ["project_class_path_mismatch"];
    return [];
  } catch { return ["missing_or_invalid_project_manifest"]; }
}

const skills = existsSync(skillsRoot) ? readdirSync(skillsRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name !== "orion-lite").map((entry) => { const path = join(skillsRoot, entry.name); const metadataPath = join(path, "skill.json"); if (!existsSync(metadataPath)) return { name: entry.name, valid: false, errors: ["missing_skill_json"] }; try { const metadata = JSON.parse(readFileSync(metadataPath, "utf8")); const valid = typeof metadata.name === "string" && typeof metadata.description === "string" && typeof metadata.version === "string" && typeof metadata.entrypoint === "object" && metadata.input && metadata.input.format === "json" && metadata.output && metadata.output.format === "json"; return { name: entry.name, valid, errors: valid ? [] : ["invalid_skill_contract"] }; } catch { return { name: entry.name, valid: false, errors: ["invalid_json"] }; } }).sort((a, b) => a.name.localeCompare(b.name)) : [];
function setupStatus() {
  const receiptPath = join(root, "agents/orion-installation.json");
  const required = ["agents/skills/orion-lite/SKILL.md", "agents/skills/orion-lite/context.md", "agents/skills/orion-lite/skill.json", "agents/skills/orion-lite/project.json", "agents/skills/orion-lite/scripts/run_lite.mjs", "agents/skills/orion-lite/scripts/run_skill.mjs", "agents/skills/orion-lite/scripts/validate_project.mjs", "agents/skills/prompt-templates/SKILL.md", "agents/skills/prompt-templates/context.md", "agents/skills/prompt-templates/skill.json", "agents/skills/prompt-templates/scripts/run.mjs", "agents/skills/prompt-templates/scripts/maintain.mjs"];
  const missing = required.filter(path => !existsSync(join(root, path)));
  const changed = [];
  let receipt = null;
  if (existsSync(receiptPath)) {
    receipt = JSON.parse(readFileSync(receiptPath, "utf8"));
    for (const [path, expected] of Object.entries(receipt.files ?? {})) {
      if (!required.includes(path) && !path.startsWith("agents/skills/orion-lite/fixtures/") && !path.startsWith("agents/skills/orion-lite/tests/")) continue;
      if (path.includes("..")) continue;
      if (!existsSync(join(root,path)) || hash("sha256", readFileSync(join(root,path)), "hex") !== expected) changed.push(path);
    }
  }
  const untracked = required.filter(path => !receipt?.files?.[path]);
  const identityErrors = manifestErrors();
  return { ok: missing.length === 0 && changed.length === 0 && untracked.length === 0 && identityErrors.length === 0 && receipt?.schemaVersion === 1, action: "setup_status", version: "0.2.0", managed: receipt !== null, missing, changed, untracked, identityErrors, comparedWith: "installed receipt only; Core update_project reports newest available release" };
}
const packageScripts = (() => { try { return JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts ?? {}; } catch { return {}; } })();
process.stdin.setEncoding("utf8");
let input = "";
process.stdin.on("data", (chunk) => { input += chunk; });
process.stdin.on("end", () => {
  try { const payload = input.trim() ? JSON.parse(input) : {}; const action = typeof payload.action === "string" ? payload.action : "discover"; if (action === "setup_status") { const result = setupStatus(); console.log(JSON.stringify(result)); process.exitCode = result.ok ? 0 : 1; return; } const errors = [...manifestErrors(), ...skills.flatMap((skill) => skill.errors.map((error) => `${skill.name}:${error}`))]; if (errors.length) process.exitCode = 1; if (action === "verify_operation") { const checks = ["test", "typecheck", "lint"].map((name) => ({ id: `${name}-command`, status: packageScripts[name] ? "pass" : "warning", evidence: [packageScripts[name] ?? `package.json:scripts.${name} missing`] })); console.log(JSON.stringify({ ok: checks.every((check) => check.status === "pass"), action, checks })); return; } if (action === "verify_functionality") { console.log(JSON.stringify({ ok: errors.length === 0 && skills.length > 0, action, skills, errors })); return; } if (action === "propose_improvements") { const recommendations = errors.map((error) => `revisar ${error}`); ["test", "typecheck", "lint"].filter((name) => !packageScripts[name]).forEach((name) => recommendations.push(`declarar package.json:scripts.${name}`)); console.log(JSON.stringify({ ok: true, action, recommendations })); return; } console.log(JSON.stringify({ ok: errors.length === 0, action, root, skills, errors })); }
  catch { console.log(JSON.stringify({ ok: false, error: "invalid_input" })); process.exitCode = 1; }
});
