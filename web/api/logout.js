const { sessionSignature, verifiedSession } = require("../lib/security");
const { redisCommand, revokedSessionKey } = require("../lib/redis");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false });
  }

  const secret = process.env.SESSION_SECRET;
  const session = verifiedSession(req.headers?.cookie, secret);
  if (session) {
    const expires = Number(session.split(".")[0]);
    const ttl = Math.max(1, expires - Math.floor(Date.now() / 1000));
    try {
      const result = await redisCommand(["SET", revokedSessionKey(sessionSignature(secret, session)), "1", "EX", ttl]);
      if (result !== "OK") throw new Error("Revocation failed");
    } catch {
      return res.status(503).json({ ok: false });
    }
  }

  res.setHeader("Set-Cookie", "gk_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict");
  return res.status(200).json({ ok: true });
};
