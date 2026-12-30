/* global process */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const result = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "run_lite.mjs")], { input: JSON.stringify({ action: "validate" }), encoding: "utf8", shell: false });
process.stdout.write(result.stdout ?? ""); process.stderr.write(result.stderr ?? ""); process.exitCode = result.status ?? 1;
