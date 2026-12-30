import { networkInterfaces } from "node:os";
const allowed = new Set(
  (process.env.WEB_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);
if (process.env.NODE_ENV !== "production") {
  const hosts = [
    "localhost",
    "127.0.0.1",
    ...Object.values(networkInterfaces())
      .flat()
      .filter((n) => n?.family === "IPv4")
      .map((n) => n.address),
  ];
  for (const host of hosts)
    for (const port of [8081, 19006])
      allowed.add("http://" + host + ":" + port);
}
export function browserOrigins(req, res, next) {
  res.vary("Origin");
  const origin = req.get("Origin");
  if (!origin || !allowed.has(origin)) return next();
  res.set("Access-Control-Allow-Origin", origin);
  if (req.method !== "OPTIONS") return next();
  res.set("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.set("Access-Control-Allow-Headers", "Authorization,Content-Type");
  res.sendStatus(204);
}
