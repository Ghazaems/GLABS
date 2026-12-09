const { createHmac, timingSafeEqual } = require("node:crypto");
const { isIP } = require("node:net");

const SESSION_DAYS = 7;

function sessionSignature(secret, payload) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function verifiedSession(cookie, secret, now = Date.now()) {
  if (!secret || typeof cookie !== "string") return null;
  const match = cookie.match(/(?:^|;\s*)gk_session=(\d{10,11})(\.[a-f0-9]{32})?\.([a-f0-9]{64})(?=;|$)/);
  if (!match || Number(match[1]) <= now / 1000) return null;
  const payload = match[1] + (match[2] || "");
  const expected = sessionSignature(secret, payload);
  return timingSafeEqual(Buffer.from(match[3], "hex"), Buffer.from(expected, "hex")) ? payload : null;
}

function clientAddress(req) {
  // Vercel sets this header at its edge. Do not trust alternate client headers.
  const ip = req.headers?.["x-vercel-forwarded-for"];
  return typeof ip === "string" && isIP(ip) ? ip : null;
}

function rateKey(secret, scope, identity) {
  return "glabs:v1:" + scope + ":" + createHmac("sha256", secret).update(identity).digest("hex");
}

const LOGIN_LIMIT = `
local count = tonumber(redis.call('GET', KEYS[1]) or '0')
if count >= 3 then return {0, 0, redis.call('PTTL', KEYS[1])} end
if ARGV[1] == '1' then redis.call('DEL', KEYS[1]); return {1, 3, 0} end
count = count + 1
redis.call('SET', KEYS[1], count, 'EX', 900)
return {0, 3 - count, count == 3 and 900000 or 0}
`;

// Both counters are updated together. A rejected request consumes neither budget.
const CHAT_LIMIT = `
for i = 1, 2 do
  if tonumber(redis.call('GET', KEYS[i]) or '0') >= tonumber(ARGV[i]) then
    return {0, redis.call('PTTL', KEYS[i])}
  end
end
for i = 1, 2 do
  if redis.call('INCR', KEYS[i]) == 1 then redis.call('EXPIRE', KEYS[i], ARGV[i + 2]) end
end
return {1, 0}
`;

async function evaluate(script, keys, args) {
  const url = new URL(process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "");
  const token = process.env.UPSTASH_REDIS_REST_URL
    ? process.env.UPSTASH_REDIS_REST_TOKEN : process.env.KV_REST_API_TOKEN;
  if (url.protocol !== "https:" || !token) throw new Error("Limiter unavailable");
  const response = await fetch(url, {
    method: "POST",
    redirect: "error",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(["EVAL", script, keys.length, ...keys, ...args]),
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error("Limiter unavailable");
  const { result } = await response.json();
  if (!Array.isArray(result) || !result.every(Number.isFinite)) throw new Error("Invalid limiter response");
  return result;
}

async function checkLogin(ip, correct, secret) {
  const result = await evaluate(LOGIN_LIMIT, [rateKey(secret, "login", ip)], [correct ? "1" : "0"]);
  if (result.length !== 3 || ![0, 1].includes(result[0])) throw new Error("Invalid login decision");
  return result;
}

async function checkChat(session, secret, now = Date.now()) {
  const day = Math.floor(now / 86_400_000);
  const secondsUntilTomorrow = Math.ceil(((day + 1) * 86_400_000 - now) / 1000);
  const result = await evaluate(CHAT_LIMIT, [
    rateKey(secret, "chat", session),
    rateKey(secret, "chat-day", String(day)),
  ], [12, 250, 60, secondsUntilTomorrow]);
  if (result.length !== 2 || ![0, 1].includes(result[0])) throw new Error("Invalid chat decision");
  return result;
}

module.exports = { SESSION_DAYS, sessionSignature, verifiedSession, clientAddress, checkLogin, checkChat };
