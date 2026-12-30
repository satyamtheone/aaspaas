import { randomInt, createHash, timingSafeEqual } from "node:crypto";
const hash = (value) => createHash("sha256").update(value).digest();
export async function sendVerification(users, user) {
  const code = String(randomInt(100000, 1000000));
  await users.updateOne(
    { _id: user._id },
    {
      $set: {
        verification: hash(code).toString("hex"),
        validUntil: new Date(Date.now() + 10 * 60000),
        attempts: 0,
      },
    },
  );
  if (
    process.env.DEV_EMAIL_CONSOLE === "true" &&
    process.env.NODE_ENV !== "production"
  ) {
    console.info("Development verification code for", user.email, code);
    return;
  }
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM)
    throw Object.assign(
      Error("Email verification service is not configured."),
      { status: 503 },
    );
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to: [user.email],
      subject: "Verify your Nearby Aid Now account",
      text: "Your verification code is " + code + ". It expires in 10 minutes.",
    }),
  });
  if (!r.ok)
    throw Object.assign(
      Error("Could not deliver verification email. Sign in to retry."),
      { status: 503 },
    );
}
export async function verify(users, user, code) {
  if (
    typeof code !== "string" ||
    !user.verification ||
    !timingSafeEqual(hash(code), Buffer.from(user.verification, "hex"))
  ) {
    await users.updateOne({ _id: user._id }, { $inc: { attempts: 1 } });
    return false;
  }
  const r = await users.updateOne(
    {
      _id: user._id,
      verification: user.verification,
      validUntil: { $gt: new Date() },
      attempts: { $lt: 5 },
    },
    {
      $set: { verified: true },
      $unset: { verification: "", validUntil: "", attempts: "" },
    },
  );
  return !!r.modifiedCount;
}
