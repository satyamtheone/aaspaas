import express from "express";
import { users, requests } from "../database.mjs";
import {
  fail,
  str,
  validPoint,
  publicUser,
  excluded,
  distance,
  near,
} from "../domain.mjs";
import { randomUUID } from "node:crypto";
const app = express.Router();
app.get("/nearby", async (req, res) => {
  if (!req.user.location) return res.json([]);
  const rows = await users
    .find({
      _id: { $nin: [req.user._id, ...(await excluded(req.user))] },
      location: near(
        req.user.location,
        req.query.radius === "2" ? 2000 : 10000,
      ),
    })
    .limit(100)
    .toArray();
  res.json(
    rows.map((u) => ({
      ...publicUser(u),
      point: u.location.coordinates,
      distance: distance(req.user.location, u.location),
    })),
  );
});
app.get("/users/:id", async (req, res) => {
  const u = await users.findOne({ _id: req.params.id });
  if (!u || (await excluded(req.user)).includes(u._id))
    fail(404, "Member unavailable.");
  res.json({
    ...publicUser(u),
    lastSeen: u.seen,
    ...(u.shareContact || u._id === req.user._id
      ? { phone: u.phone, home: u.home, current: u.current }
      : {}),
    distance: distance(req.user.location, u.location),
    feedback: await requests
      .find({ "feedback.helper": u._id })
      .project({ _id: 0, feedback: 1 })
      .toArray(),
  });
});
app.post("/block/:id", async (req, res) => {
  if (req.params.id === req.user._id) fail(400, "Choose another member.");
  await users.updateOne(
    { _id: req.user._id },
    req.body.remove
      ? { $pull: { blocked: req.params.id } }
      : { $addToSet: { blocked: req.params.id } },
  );
  res.json({ ok: true });
});
app.get("/requests", async (req, res) => {
  const filter = { author: { $nin: await excluded(req.user) }, closed: false };
  if (req.query.all !== "true") {
    if (!req.user.location) return res.json([]);
    filter.location = near(req.user.location);
  }
  const cursor = requests.find(filter);
  if (!filter.location) cursor.sort({ created: -1 });
  res.json(
    (await cursor.limit(20).toArray()).map((r) => ({
      ...r,
      distance: distance(req.user.location, r.location),
    })),
  );
});
app.post("/requests", async (req, res) => {
  const { category } = req.body,
    message = str(req.body.message);
  if (
    !["Medical", "Food", "Vehicle", "Other"].includes(category) ||
    !message ||
    !validPoint(req.body.point)
  )
    fail(400, "Select a category, describe your request, and enable location.");
  const row = {
    _id: randomUUID(),
    author: req.user._id,
    name: req.user.name || "Neighbor",
    category,
    message,
    urgent: req.body.urgent === true,
    location: { type: "Point", coordinates: req.body.point },
    place: str(req.body.place, 200),
    created: new Date(),
    closed: false,
  };
  await requests.insertOne(row);
  const tokens = await users
    .find({
      _id: { $nin: [req.user._id, ...(await excluded(req.user))] },
      location: near(row.location),
      pushToken: { $type: "string" },
    })
    .project({ pushToken: 1 })
    .limit(100)
    .toArray();
  let warning;
  if (tokens.length)
    try {
      const r = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          tokens.map((u) => ({
            to: u.pushToken,
            title: row.urgent ? "Urgent help nearby" : "Help requested nearby",
            body: category,
            data: { room: row._id },
          })),
        ),
      });
      if (!r.ok || (await r.json()).data?.some((t) => t.status === "error"))
        throw Error();
    } catch {
      warning = "Request posted. Nearby notifications could not be confirmed.";
    }
  res.json({ ...row, warning });
});

export default app;
