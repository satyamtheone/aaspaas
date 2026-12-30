import express from "express";
import {
  messages,
  users,
  changes,
  requests,
  media,
  mongo,
  pins,
  roomMembers,
} from "../database.mjs";
import {
  fail,
  str,
  validPoint,
  roomFor,
  excluded,
  publicUser,
  complete,
} from "../domain.mjs";
import { randomUUID } from "node:crypto";
const app = express.Router();
const onlineWindowMs = 120000;
app.post("/rooms/:room/presence", async (req, res) => {
  await roomFor(req);
  const room = req.params.room,
    user = req.user._id;
  await roomMembers.updateOne(
    { room, user },
    { $set: { seen: new Date() } },
    { upsert: true },
  );
  res.json({ ok: true });
});
app.get("/rooms/:room", async (req, res) => {
  const row = await roomFor(req);
  const filter = {
    room: req.params.room,
    author: { $nin: await excluded(req.user) },
  };
  const list = await messages
    .find(filter)
    .sort({ created: -1 })
    .limit(50)
    .toArray();
  const authors = await messages.distinct("author", filter);
  const visits = await roomMembers
    .find({ room: req.params.room, user: filter.author })
    .project({ _id: 0, user: 1, seen: 1 })
    .toArray();
  const lastSeen = new Map(visits.map((v) => [v.user, v.seen]));
  const ids = [
    ...new Set([...authors, ...lastSeen.keys(), ...(row ? [row.author] : [])]),
  ];
  const members = await users
    .find({ _id: { $in: ids } })
    .project({ _id: 1, name: 1, username: 1 })
    .toArray();
  const online = members.filter(
    (m) => Date.now() - lastSeen.get(m._id) < onlineWindowMs,
  ).length;
  const posted = new Set(authors);
  const pin = await pins.findOne({ _id: req.params.room });
  res.json({
    pinned: pin
      ? await messages.findOne({ ...filter, _id: pin.message })
      : null,
    request: row,
    messages: list.reverse(),
    creator: row ? members.find((m) => m._id === row.author) : null,
    presence: {
      connected: members.length,
      online,
      inactive: members.length - online,
    },
    helpers: row
      ? members.filter((m) => m._id !== row.author && posted.has(m._id))
      : [],
  });
});
app.post("/rooms/:room", async (req, res) => {
  const row = await roomFor(req);
  if (row?.closed || !complete(req.user))
    fail(
      403,
      row?.closed ? "Request closed." : "Complete your profile to message.",
    );
  const type = req.body.type || "text",
    body = str(req.body.body);
  if (!["text", "image", "video", "location", "link"].includes(type) || !body)
    fail(400, "Enter a message.");
  if (type === "link" && !/^https?:\/\//i.test(body))
    fail(400, "Use an HTTP or HTTPS link.");
  if (
    ["image", "video"].includes(type) &&
    !(await media.findOne({
      _id: body,
      author: req.user._id,
      room: req.params.room,
    }))
  )
    fail(400, "Attachment unavailable.");
  if (type === "location" && !validPoint(req.body.point))
    fail(400, "Location unavailable.");
  const reply = req.body.reply
    ? await messages.findOne({
        _id: str(req.body.reply),
        room: req.params.room,
        author: { $nin: await excluded(req.user) },
      })
    : null;
  const m = {
    _id: randomUUID(),
    author: req.user._id,
    name: req.user.name,
    room: req.params.room,
    type,
    body,
    reply: reply
      ? { id: reply._id, text: reply.type === "text" ? reply.body : reply.type }
      : null,
    point: type === "location" ? req.body.point : null,
    created: new Date(),
  };
  if (row)
    await mongo.withSession((session) =>
      session.withTransaction(async () => {
        const updated = await requests.updateOne(
          { _id: row._id, closed: false },
          { $inc: { messageCount: 1 } },
          { session },
        );
        if (!updated.modifiedCount) fail(409, "Request already closed.");
        await messages.insertOne(m, { session });
      }),
    );
  else await messages.insertOne(m);
  changes.emit(req.params.room);
  res.json(m);
});
app.post("/rooms/:room/close", async (req, res) => {
  const row = await roomFor(req);
  if (!row || row.author !== req.user._id || row.closed)
    fail(403, "Only the owner can close an open request.");
  const helpers = await messages.distinct("author", {
    room: row._id,
    author: { $nin: [row.author, ...(await excluded(req.user))] },
  });
  const { helper, rating } = req.body,
    comment = str(req.body.comment);
  if (
    helpers.length &&
    (!helpers.includes(helper) || ![1, 2, 3, 4, 5].includes(rating) || !comment)
  )
    fail(400, "Choose a participant and leave a rating and feedback.");
  const result = await requests.updateOne(
    {
      _id: row._id,
      closed: false,
      messageCount: row.messageCount ?? { $exists: false },
    },
    {
      $set: {
        closed: true,
        feedback: helpers.length ? { helper, rating, comment } : null,
      },
    },
  );
  if (!result.modifiedCount)
    fail(409, "Request changed. Refresh and try again.");
  changes.emit(req.params.room);
  res.json({ ok: true });
});
app.post(
  "/media/:room",
  express.raw({
    type: ["image/jpeg", "image/png", "video/mp4", "video/quicktime"],
    limit: "12mb",
  }),
  async (req, res) => {
    if (req.params.room !== "avatar") await roomFor(req);
    if (!Buffer.isBuffer(req.body) || !req.body.length)
      fail(400, "Unsupported attachment.");
    const id = randomUUID();
    await media.insertOne({
      _id: id,
      room: req.params.room,
      author: req.user._id,
      type: req.get("content-type"),
      bytes: req.body,
    });
    res.json({ id });
  },
);
app.get("/media/:id", async (req, res) => {
  const row = await media.findOne({
    _id: req.params.id,
    author: { $nin: await excluded(req.user) },
  });
  if (!row) fail(404, "Attachment unavailable.");
  if (!["community", "avatar"].includes(row.room)) {
    req.params.room = row.room;
    await roomFor(req);
  }
  res.type(row.type).send(Buffer.from(row.bytes.buffer));
});

app.get("/rooms/:room/messages/:id", async (req, res) => {
  await roomFor(req);
  const m = await messages.findOne({
    _id: req.params.id,
    room: req.params.room,
    author: { $nin: await excluded(req.user) },
  });
  if (!m) fail(404, "Referenced message unavailable.");
  res.json(m);
});
app.get("/rooms/:room/messages/:id/context", async (req, res) => {
  await roomFor(req);
  const filter = {
    room: req.params.room,
    author: { $nin: await excluded(req.user) },
  };
  const target = await messages.findOne({ ...filter, _id: req.params.id });
  if (!target) fail(404, "Original message unavailable.");
  const [older, newer] = await Promise.all(
    [
      ["$lt", -1],
      ["$gt", 1],
    ].map(([operator, order]) =>
      messages
        .find({
          ...filter,
          $or: [
            { created: { [operator]: target.created } },
            { created: target.created, _id: { [operator]: target._id } },
          ],
        })
        .sort({ created: order, _id: order })
        .limit(15)
        .toArray(),
    ),
  );
  res.json([...older.reverse(), target, ...newer]);
});
app.delete("/rooms/:room/pin/:id", async (req, res) => {
  const row = await roomFor(req);
  if (row?.closed || !complete(req.user))
    fail(403, "Select an open chat and complete your profile.");
  await pins.deleteOne({ _id: req.params.room, message: req.params.id });
  changes.emit(req.params.room);
  res.json({ ok: true });
});
app.get("/rooms/:room/updates", async (req, res) => {
  await roomFor(req);
  const key = req.params.room;
  const stop = () => {
    clearTimeout(timer);
    changes.off(key, send);
  };
  const send = () => {
    stop();
    res.json({ changed: true });
  };
  const timer = setTimeout(() => {
    stop();
    res.json({ changed: false });
  }, 20000);
  changes.once(key, send);
  res.once("close", stop);
});
app.post("/rooms/:room/pin", async (req, res) => {
  const row = await roomFor(req);
  if (row?.closed || !complete(req.user))
    fail(403, "Select an open chat and complete your profile.");
  const message = await messages.findOne({
    _id: str(req.body.id),
    room: req.params.room,
    author: { $nin: await excluded(req.user) },
  });
  if (!message) fail(404, "Message unavailable.");
  await pins.updateOne(
    { _id: req.params.room },
    { $set: { message: message._id } },
    { upsert: true },
  );
  changes.emit(req.params.room);
  res.json({ ok: true });
});

export default app;
