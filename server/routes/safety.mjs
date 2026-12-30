import express from "express";
import { users, requests, messages, reports } from "../database.mjs";
import { fail, str } from "../domain.mjs";
import { randomUUID } from "node:crypto";
const app = express.Router();
app.post("/reports", async (req, res) => {
  const { kind, target } = req.body,
    reason = str(req.body.reason);
  if (
    !["request", "user", "message"].includes(kind) ||
    typeof target !== "string" ||
    !reason
  )
    fail(400, "Select content and enter a reason.");
  const source = await { request: requests, user: users, message: messages }[
    kind
  ].findOne({ _id: target });
  if (!source) fail(404, "Content unavailable.");
  await reports.insertOne({
    _id: randomUUID(),
    content: source.message || source.body || source.name,
    kind,
    target,
    reason,
    details: str(req.body.details),
    reporter: req.user._id,
    status: "open",
    created: new Date(),
  });
  res.json({ ok: true });
});
app.use("/moderation", (req, res, next) => {
  if (!req.user.moderator) fail(403, "Moderator access required.");
  next();
});
app.get("/moderation", async (req, res) =>
  res.json(await reports.find().sort({ created: -1 }).limit(200).toArray()),
);
app.patch("/moderation/:id", async (req, res) => {
  if (
    !["reviewing", "resolved", "dismissed", "remove"].includes(req.body.status)
  )
    fail(400, "Invalid status.");
  const report = await reports.findOne({ _id: req.params.id });
  if (!report) fail(404, "Report unavailable.");
  if (req.body.status === "remove") {
    if (report.kind === "message")
      await messages.deleteOne({ _id: report.target });
    else if (report.kind === "request")
      await requests.deleteOne({ _id: report.target });
    else fail(400, "Select a message or request.");
  }
  await reports.updateOne(
    { _id: req.params.id },
    {
      $set: {
        status: req.body.status === "remove" ? "resolved" : req.body.status,
      },
    },
  );
  res.json({ ok: true });
});

export default app;
