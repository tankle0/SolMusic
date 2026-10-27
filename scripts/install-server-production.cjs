const { spawnSync } = require("node:child_process");
const { rmSync } = require("node:fs");
const path = require("node:path");

const serverDir = path.join(__dirname, "..", "server");
rmSync(path.join(serverDir, "node_modules"), { recursive: true, force: true });

const install = spawnSync(
  process.platform === "win32" ? "npm.cmd" : "npm",
  ["install", "--omit=dev", "--no-audit", "--no-fund", "--legacy-peer-deps"],
  {
    cwd: serverDir,
    stdio: "inherit",
    shell: process.platform === "win32",
  },
);

if (install.error) {
  throw install.error;
}

process.exit(install.status === null ? 1 : install.status);
