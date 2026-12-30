/* global process, console, setTimeout, clearTimeout */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

const SAFE_SKILL_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const name = process.argv[2];
if (!name) { console.log(JSON.stringify({ ok: false, error: "skill_name_required" })); process.exitCode = 1; }
else if (!SAFE_SKILL_NAME.test(name) || name.includes("..")) { console.log(JSON.stringify({ ok: false, action: "run_skill", error: "invalid_skill_name" })); process.exitCode = 1; }
else {
  const root = resolve(process.cwd()); const skillRoot = join(root, "agents", "skills", name); const metadataPath = join(skillRoot, "skill.json");
  try {
    if (!existsSync(metadataPath)) throw new Error("skill_not_found");
    /** @type {{ entrypoint: { command: string; args?: string[]; workingDirectory?: string }; sideEffects: string; network: string; timeoutMs: number }} */
    const metadata = JSON.parse(readFileSync(metadataPath, "utf8"));
    if (metadata.sideEffects !== "none" || metadata.network !== "none") throw new Error("approval_required_use_local_approval_boundary");
    const cwd = resolve(root, metadata.entrypoint.workingDirectory ?? "."); const boundary = relative(root, cwd); if (boundary === ".." || boundary.startsWith(`..${sep}`) || isAbsolute(boundary)) throw new Error("working_directory_outside_project");
    let input = ""; process.stdin.setEncoding("utf8"); process.stdin.on("data", (chunk) => { input += chunk; }); process.stdin.on("end", () => { const child = spawn(metadata.entrypoint.command, metadata.entrypoint.args ?? [], { cwd, shell: false, stdio: ["pipe", "pipe", "pipe"], env: process.env }); let stdout = ""; let stderr = ""; let settled = false; const timer = setTimeout(() => child.kill("SIGTERM"), metadata.timeoutMs); child.stdout.setEncoding("utf8"); child.stderr.setEncoding("utf8"); child.stdout.on("data", (chunk) => { stdout += chunk; }); child.stderr.on("data", (chunk) => { stderr += chunk; }); child.stdin.on("error", () => {}); child.on("error", (error) => { if (settled) return; settled = true; clearTimeout(timer); console.log(JSON.stringify({ ok: false, action: "run_skill", skill: name, error: error.message, stdout, stderr })); process.exitCode = 1; }); child.on("close", (status) => { if (settled) return; settled = true; clearTimeout(timer); try { const output = JSON.parse(stdout); console.log(JSON.stringify({ ok: status === 0, action: "run_skill", skill: name, output, stderr })); process.exitCode = status === 0 ? 0 : 1; } catch { console.log(JSON.stringify({ ok: false, action: "run_skill", skill: name, error: "invalid_json_stdout", stdout, stderr })); process.exitCode = 1; } }); child.stdin.end(input.trim() || "{}"); });
  } catch (error) { console.log(JSON.stringify({ ok: false, action: "run_skill", skill: name, error: error instanceof Error ? error.message : "run_failed" })); process.exitCode = 1; }
}
