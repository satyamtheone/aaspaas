import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

try {
  loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url)));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

process.env.NODE_ENV = "production";
process.env.SERVE_WEB = "true";
await import("./index.mjs");
