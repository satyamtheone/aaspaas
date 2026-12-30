import { createHash } from "node:crypto";
import { users, requests } from "./database.mjs";
const digest = (value) => createHash("sha256").update(value).digest("hex");
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const str = (v, max = 1000) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
const validPoint = (p) =>
  Array.isArray(p) &&
  p.length === 2 &&
  p.every(Number.isFinite) &&
  Math.abs(p[0]) <= 180 &&
  Math.abs(p[1]) <= 90;
const publicUser = (u) => ({
  online: !!u.seen && Date.now() - u.seen.getTime() < 120000,
  _id: u._id,
  name: u.name,
  username: u.username,
  avatar: u.avatar,
  emoji: u.emoji,
  gender: u.gender,
  social: u.social,
  age: u.age,
});
const me = (u) => ({
  ...publicUser(u),
  complete: complete(u),
  requirements: requirements(u),
  email: u.email,
  shareContact: !!u.shareContact,
  phone: u.phone,
  home: u.home,
  current: u.current,
  accepted: u.accepted,
  blocked: u.blocked,
  moderator: !!u.moderator,
});
function requirements(u) {
  const name = u.name?.trim() || "";
  return [
    {
      label: "Legal full name",
      valid:
        name.length >= 2 &&
        /^[\p{L}\p{M}][\p{L}\p{M}'’.-]*(?:\s+[\p{L}\p{M}][\p{L}\p{M}'’.-]*)*$/u.test(
          name,
        ),
    },
    {
      label: "Mobile number",
      valid:
        /^[+()\d .-]+$/.test(u.phone || "") &&
        /^\d{7,15}$/.test((u.phone || "").replace(/\D/g, "")),
    },
    {
      label: "Home or current address",
      valid: Math.max(u.home?.length || 0, u.current?.length || 0) >= 5,
    },
    {
      label: "Instagram or Facebook",
      valid: !!(u.social?.instagram || u.social?.facebook),
    },
  ];
}
const complete = (u) => requirements(u).every((item) => item.valid);
const excluded = async (u) => [
  ...u.blocked,
  ...(await users.distinct("_id", { blocked: u._id })),
];
function distance(a, b) {
  if (!a || !b) return null;
  const [lng, lat] = a.coordinates,
    [x, y] = b.coordinates,
    rad = (n) => (n * Math.PI) / 180;
  const h =
    Math.sin(rad(y - lat) / 2) ** 2 +
    Math.cos(rad(lat)) * Math.cos(rad(y)) * Math.sin(rad(x - lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
const near = (location, radius = 10000) => ({
  $near: { $geometry: location, $maxDistance: radius },
});
async function roomFor(req) {
  const id = req.params.room;
  if (id === "community") return null;
  const row = await requests.findOne({
    _id: id,
    author: { $nin: await excluded(req.user) },
  });
  if (!row) fail(404, "Request unavailable.");
  return row;
}
export {
  digest,
  fail,
  str,
  validPoint,
  publicUser,
  me,
  complete,
  excluded,
  distance,
  near,
  roomFor,
};
