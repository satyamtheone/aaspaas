// Run each service directly so Ctrl+C and failures clean up both children.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const children = new Set();
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill("SIGTERM");
}
function run(args, env = {}, ipc = false) {
  const child = spawn(process.execPath, args, {
    env: { ...process.env, ...env },
    stdio: ipc ? ["inherit", "inherit", "inherit", "ipc"] : "inherit",
  });
  children.add(child);
  child.on("error", error => { console.error(error.message); stop(1); });
  child.once("exit", (code, signal) => {
    children.delete(child);
    stop(code ?? (signal === "SIGINT" ? 0 : 1));
  });
  return child;
}

if (process.env.NODE_ENV === "production") {
  await import("../server/production.mjs");
} else {
  process.once("SIGINT", () => stop(0));
  process.once("SIGTERM", () => stop(0));
  const api = run(["--env-file=.env", "server/index.mjs"], { AASPAAS_DEV_LAUNCHER: "1" }, true);
  api.once("message", message => {
    if (message?.type === "ready" && !stopping) {
      run([require.resolve("expo/bin/cli"), "start", ...process.argv.slice(2)], { EXPO_PUBLIC_API_PORT: String(message.port) });
    }
  });
}
