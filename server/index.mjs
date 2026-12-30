import express from "express";
import account from "./routes/account.mjs";
import discovery from "./routes/discovery.mjs";
import chat from "./routes/chat.mjs";
import safety from "./routes/safety.mjs";
import { browserOrigins } from "./browserOrigins.mjs";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const app = express();
app.use(browserOrigins);
app.use(express.json({ limit: "100kb" }));
const api = express.Router();
api.use(account, discovery, chat, safety);
app.use("/api", api, (_req,res) => res.status(404).json({message:"API route unavailable."}));

if (process.env.SERVE_WEB === "true") {
  const dist = fileURLToPath(new URL("../dist/", import.meta.url));
  const index = join(dist, "index.html");
  if (!existsSync(index)) throw new Error("Run npm run build before starting the production service.");
  app.use(express.static(dist));
  // Browser navigation can open an app route directly or refresh it.
  app.use((req,res,next) => {
    if (req.method === "GET" && req.get("accept")?.includes("text/html") && !req.path.split("/").pop().includes(".")) {
      return res.sendFile(index);
    }
    next();
  });
}
// Keep the API paths used by existing mobile builds.
app.use(api);
app.use((err, req, res, next) => {
  const status = err.code === 11000 ? 409 : err.status || 500;
  res
    .status(status)
    .json({ message: status < 500 ? err.message : "Service unavailable." });
});
const host = process.env.HOST || "0.0.0.0";
const preferredPort = Number(process.env.PORT || 4000);
function listen(port) {
  const server = app.listen(port, host, (error) => {
    if (error) {
      if (error.code === "EADDRINUSE" && port !== 0 && process.send && process.env.AASPAAS_DEV_LAUNCHER === "1") {
        console.log(`API port ${port} is in use. Selecting a free port for Expo.`);
        listen(0);
        return;
      }
      console.error(`Could not start the API on ${host}:${port} (${error.code || error.message}).`);
      process.exit(1);
    }
    const actualPort = server.address().port;
    console.log("Nearby Aid Now listening on port", actualPort);
    process.send?.({ type: "ready", port: actualPort });
  });
}
listen(preferredPort);
