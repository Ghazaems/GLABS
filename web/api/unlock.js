// Vercel serverless function (Node.js runtime): POST /api/unlock  { "code": "1234" }
// Env vars (Vercel -> Project Settings -> Environment Variables):
//   ACCESS_CODE     kode akses 4 karakter, contoh: 8586
//   SESSION_SECRET  teks acak panjang (dipakai menandatangani cookie sesi)
// Mengganti SESSION_SECRET = semua sesi yang sedang login langsung tidak berlaku.

const crypto = require("crypto");

const { SESSION_DAYS, sessionSignature, clientAddress, checkLogin } = require("../lib/security");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const accessCode = process.env.ACCESS_CODE;
  const secret = process.env.SESSION_SECRET;
  const ip = clientAddress(req);
  if (!/^\d{4}$/.test(accessCode || "") || !secret || !ip) {
    res.status(503).json({ error: "Layanan akses belum tersedia." });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  const given = body && typeof body.code === "string" ? body.code : "";
  if (!/^\d{4}$/.test(given)) {
    res.status(400).json({ ok: false });
    return;
  }

  // bandingkan lewat hash supaya waktu proses tidak membocorkan isi kode
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(accessCode).digest();
  let decision;
  try {
    decision = await checkLogin(ip, crypto.timingSafeEqual(a, b), secret);
  } catch {
    res.status(503).json({ error: "Layanan akses belum tersedia." });
    return;
  }
  const [allowed, remaining, retryMs] = decision;
  if (allowed !== 1) {
    if (remaining === 0) {
      const retryAfter = Math.max(1, Math.ceil(retryMs / 1000));
      res.setHeader("Retry-After", String(retryAfter));
      res.status(429).json({ ok: false, remaining: 0, retry_after: retryAfter });
      return;
    }
    res.status(401).json({ ok: false, remaining });
    return;
  }

  const exp = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
  const payload = `${exp}.${crypto.randomBytes(16).toString("hex")}`;
  const sig = sessionSignature(secret, payload);
  res.setHeader(
    "Set-Cookie",
    `gk_session=${payload}.${sig}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`
  );
  res.status(200).json({ ok: true });
};
