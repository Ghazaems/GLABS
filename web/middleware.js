// Vercel Routing Middleware: jalan sebelum file statis & fungsi API.
// Tanpa cookie sesi yang valid:
//   - halaman (browser minta HTML)  -> ditampilkan gate.html (URL tetap sama)
//   - semua yang lain (JSON, JS, CSS, /api/chat) -> 401
// Dengan cookie valid: lanjut normal ke dashboard.

import { sessionRevoked } from "./lib/redis.js";

export const config = { matcher: "/((?!_vercel/).*)" };

// boleh dibuka tanpa login
const PUBLIC = new Set(["/gate.html", "/api/unlock", "/api/logout", "/api/cron-screening", "/favicon.ico", "/assets/login-ascii.webp", "/assets/login-ascii.js"]);

const enc = new TextEncoder();

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function hasSession(request) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return false; // belum dikonfigurasi = tertutup
  const match = (request.headers.get("cookie") || "").match(
    /(?:^|;\s*)gk_session=(\d{10,11})(\.[a-f0-9]{32})?\.([a-f0-9]{64})(?=;|$)/
  );
  if (!match || Number(match[1]) <= Date.now() / 1000) return false;
  const payload = match[1] + (match[2] || "");
  if (!safeEqual(match[3], await hmacHex(secret, payload))) return false;
  return !(await sessionRevoked(match[3]));
}

const NO_STORE = {
  "cache-control": "private, no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "same-origin",
  "x-frame-options": "DENY",
};

export default async function middleware(request) {
  const url = new URL(request.url);
  const path = url.pathname;

  const isGate = path === "/gate.html" || path === "/gate";
  if (PUBLIC.has(path) && (!isGate || url.searchParams.has("relock"))) {
    return new Response(null, { headers: { "x-middleware-next": "1" } });
  }

  let authenticated;
  try {
    authenticated = await hasSession(request);
  } catch {
    return new Response("Layanan sesi sementara tidak tersedia.", { status: 503, headers: NO_STORE });
  }
  if (authenticated) {
    // ?relock=1 = tab baru diminta memasukkan kode lagi (cookie tetap, tab lain tidak terganggu)
    if (isGate) {
      return new Response(null, { status: 307, headers: { location: "/", ...NO_STORE } });
    }
    return new Response(null, { headers: { "x-middleware-next": "1", "cache-control": "private, no-store" } });
  }

  if (PUBLIC.has(path)) {
    return new Response(null, { headers: { "x-middleware-next": "1" } });
  }

  const wantsPage =
    request.method === "GET" && (request.headers.get("accept") || "").includes("text/html");
  if (wantsPage) {
    return new Response(null, {
      headers: { "x-middleware-rewrite": new URL("/gate.html", request.url).toString(), ...NO_STORE },
    });
  }

  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { "content-type": "application/json", ...NO_STORE },
  });
}
