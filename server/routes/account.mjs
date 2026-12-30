import express from "express";
import {
  users,
  requests,
  sessions,
  messages,
  media,
  mongo,
  pins,
  roomMembers,
} from "../database.mjs";
import { digest, fail, str, me, validPoint } from "../domain.mjs";
import { randomUUID, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { rateLimit } from "express-rate-limit";
import { sendVerification, verify } from "../verification.mjs";
const derive = promisify(scrypt);
const app = express.Router();
app.post(
  "/auth/:mode",
  rateLimit({ windowMs: 60000, limit: 20 }),
  async (req, res) => {
    const { email, password } = req.body;
    if (
      typeof email !== "string" ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      typeof password !== "string" ||
      password.length > 256
    )
      fail(400, "Enter a valid email and password.");
    const address = email.trim().toLowerCase();
    let u = await users.findOne({ email: address });
    if (req.params.mode === "register") {
      if (password.length < 8)
        fail(400, "Use at least 8 characters for your password.");
      if (u) fail(409, "Email is already registered.");
      const salt = randomBytes(16).toString("hex");
      u = {
        _id: randomUUID(),
        email: address,
        salt,
        hash: (await derive(password, salt, 64)).toString("hex"),
        name: str(req.body.name, 100),
        phone: str(req.body.phone),
        home: str(req.body.home),
        social: {
          instagram: str(req.body.instagram),
          facebook: str(req.body.facebook),
        },
        blocked: [],
        accepted: false,
        verified: false,
      };
      await users.insertOne(u);
    } else if (
      !["login", "verify"].includes(req.params.mode) ||
      !u ||
      !timingSafeEqual(
        await derive(password, u.salt, 64),
        Buffer.from(u.hash, "hex"),
      )
    )
      fail(401, "Invalid sign-in details.");
    if (!u.verified) {
      if (req.params.mode === "verify") {
        if (!(await verify(users, u, req.body.code)))
          fail(400, "Invalid or expired verification code.");
      } else {
        await sendVerification(users, u);
        return res.json({
          verificationRequired: true,
          delivery:
            process.env.DEV_EMAIL_CONSOLE === "true" &&
            process.env.NODE_ENV !== "production"
              ? "console"
              : "email",
        });
      }
    }
    const token = randomBytes(32).toString("hex");
    await sessions.insertOne({
      _id: digest(token),
      user: u._id,
      expires: new Date(Date.now() + 30 * 86400000),
    });
    res.json({ token });
  },
);
app.use(async (req, res, next) => {
  const token = req.get("authorization")?.replace(/^Bearer /, "") || "";
  const s = await sessions.findOne({
    _id: digest(token),
    expires: { $gt: new Date() },
  });
  req.user = s && (await users.findOne({ _id: s.user }));
  if (!req.user) fail(401, "Sign in to continue.");
  req.session = s._id;
  next();
});
app.get("/me", (req, res) => res.json(me(req.user)));
app.post("/logout", async (req, res) => {
  await sessions.deleteOne({ _id: req.session });
  await users.updateOne({ _id: req.user._id }, { $unset: { pushToken: "" } });
  res.json({ ok: true });
});
app.patch("/me", async (req, res) => {
  const patch = {};
  for (const key of [
    "name",
    "username",
    "phone",
    "home",
    "current",
    "gender",
    "age",
    "avatar",
    "emoji",
  ])
    if (key in req.body) patch[key] = str(req.body[key], 250);
  if (req.body.social)
    patch.social = Object.fromEntries(
      ["instagram", "facebook", "linkedin", "twitter", "other"].map((k) => [
        k,
        str(req.body.social[k], 250),
      ]),
    );
  if (typeof req.body.shareContact === "boolean")
    patch.shareContact = req.body.shareContact;
  if (req.body.heartbeat === true) patch.seen = new Date();
  if (req.body.accepted === true) patch.accepted = true;
  if (
    req.body.pushToken &&
    /^Expo(nent)?PushToken\[[\w-]+\]$/.test(req.body.pushToken)
  )
    patch.pushToken = req.body.pushToken;
  if (validPoint(req.body.point)) {
    patch.location = { type: "Point", coordinates: req.body.point };
    patch.seen = new Date();
  }
  if (Object.keys(patch).length)
    await users.updateOne({ _id: req.user._id }, { $set: patch });
  res.json(me({ ...req.user, ...patch }));
});
app.delete("/me", async (req, res) => {
  if (req.body.confirm !== "DELETE") fail(400, "Type DELETE to confirm.");
  const id = req.user._id;
  await mongo.withSession((s) =>
    s.withTransaction(async () => {
      const rooms = await requests.distinct(
        "_id",
        { author: id },
        { session: s },
      );
      for (const [collection, filter] of [
        [messages, { $or: [{ author: id }, { room: { $in: rooms } }] }],
        [requests, { author: id }],
        [sessions, { user: id }],
        [media, { $or: [{ author: id }, { room: { $in: rooms } }] }],
        [pins, { _id: { $in: rooms } }],
        [roomMembers, { $or: [{ user: id }, { room: { $in: rooms } }] }],
        [users, { _id: id }],
      ])
        await collection.deleteMany(filter, { session: s });
      await requests.updateMany(
        { "feedback.helper": id },
        { $unset: { feedback: "" } },
        { session: s },
      );
      await users.updateMany(
        { blocked: id },
        { $pull: { blocked: id } },
        { session: s },
      );
    }),
  );
  res.json({ ok: true });
});
app.use((req, res, next) => {
  if (!req.user.accepted) fail(403, "Accept the community rules to continue.");
  next();
});

export default app;
