// Shared by Vercel middleware and Node API handlers.
async function redisCommand(command) {
  const url = new URL(process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "");
  const token = process.env.UPSTASH_REDIS_REST_URL
    ? process.env.UPSTASH_REDIS_REST_TOKEN : process.env.KV_REST_API_TOKEN;
  if (url.protocol !== "https:" || !token) throw new Error("Session store unavailable");
  const response = await fetch(url, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error("Session store unavailable");
  const data = await response.json();
  if (!Object.hasOwn(data, "result") || data.error) throw new Error("Invalid session store response");
  return data.result;
}

function revokedSessionKey(signature) {
  return "glabs:v1:revoked:" + signature;
}

async function sessionRevoked(signature) {
  const result = await redisCommand(["EXISTS", revokedSessionKey(signature)]);
  if (result !== 0 && result !== 1) throw new Error("Invalid revocation result");
  return result === 1;
}

module.exports = { redisCommand, revokedSessionKey, sessionRevoked };
