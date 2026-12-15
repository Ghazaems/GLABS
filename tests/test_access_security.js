const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const unlock = require("../web/api/unlock");
const logout = require("../web/api/logout");
const security = require("../web/lib/security");

async function checkGate() {
  const secret = "local-test-secret";
  process.env.ACCESS_CODE = "2048";
  process.env.SESSION_SECRET = secret;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  process.env.KV_REST_API_URL = "https://redis.example.test";
  process.env.KV_REST_API_TOKEN = "test-only";
  const failures = new Map();
  const revoked = new Set();
  let total = 0;
  let storeDown = false;
  global.fetch = async (url, options) => {
    assert.equal(url.hostname, "redis.example.test");
    assert.equal(options.headers.Authorization, "Bearer test-only");
    if (storeDown) throw new Error("offline");
    const request = JSON.parse(options.body);
    if (request[0] === "SET") {
      assert.equal(request[3], "EX");
      assert(request[4] > 0);
      revoked.add(request[1]);
      return { ok: true, json: async () => ({ result: "OK" }) };
    }
    if (request[0] === "EXISTS") {
      return { ok: true, json: async () => ({ result: Number(revoked.has(request[1])) }) };
    }
    const [command, , keyCount, key, globalKey, correct] = request;
    assert.equal(command, "EVAL");
    assert.equal(keyCount, 2);
    assert.match(globalKey, /^glabs:v1:login-global:/);
    const count = failures.get(key) || 0;
    let result;
    if (count === 3 || total >= 30) result = [0, 0, 900000];
    else if (correct === "1") {
      failures.delete(key);
      result = [1, 3, 0];
    } else {
      failures.set(key, count + 1);
      total += 1;
      result = total === 30 ? [0, 0, 900000] : [0, 2 - count, count === 2 ? 900000 : 0];
    }
    return { ok: true, json: async () => ({ result }) };
  };
  function makeResponse() {
    return {
      headers: {},
      setHeader(name, value) { this.headers[name] = value; },
      status(status) { this.code = status; return this; },
      json(body) { this.body = body; },
    };
  }
  async function request(code, ip = "192.0.2.10") {
    const res = makeResponse();
    await unlock({ method: "POST", headers: { "x-vercel-forwarded-for": ip }, body: { code } }, res);
    return res;
  }
  assert.equal((await request("invalid")).code, 400);
  for (const remaining of [2, 1]) {
    const result = await request("1024");
    assert.equal(result.code, 401);
    assert.equal(result.body.remaining, remaining);
  }
  const thirdFailure = await request("1024");
  assert.equal(thirdFailure.code, 429);
  assert.equal(thirdFailure.headers["Retry-After"], "900");
  assert.equal((await request("2048")).code, 429);
  const otherClient = await request("2048", "192.0.2.20");
  assert.equal(otherClient.code, 200);
  assert.ok(security.verifiedSession(otherClient.headers["Set-Cookie"], secret));
  const secondCookie = (await request("2048", "192.0.2.20")).headers["Set-Cookie"];
  assert.notEqual(otherClient.headers["Set-Cookie"], secondCookie);
  const expiry = String(Math.floor(Date.now() / 1000) + 60);
  const legacy = "gk_session=" + expiry + "." + security.sessionSignature(secret, expiry);
  assert.equal(security.verifiedSession(legacy, secret), expiry);
  assert.equal(security.verifiedSession(legacy, "different-secret"), null);
  assert.equal(security.verifiedSession(legacy, secret, (Number(expiry) + 1) * 1000), null);
  const middlewareSource = fs.readFileSync(path.join(__dirname, "../web/middleware.js"), "utf8")
    .replace(/^import .*?;$/m, "").replace("export const config", "const config").replace("export default async function", "async function");
  const { sessionRevoked } = require("../web/lib/redis");
  const context = vm.createContext({ process, crypto: global.crypto, Request, Response, TextEncoder, URL, sessionRevoked });
  vm.runInContext(middlewareSource, context);
  for (const asset of ["login-ascii.webp", "login-ascii.js"]) {
    const response = await context.middleware(new Request("https://glabs.example.test/assets/" + asset));
    assert.equal(response.headers.get("x-middleware-next"), "1");
  }
  const privateAsset = await context.middleware(new Request("https://glabs.example.test/assets/private.json"));
  assert.equal(privateAsset.status, 401);
  for (const cookie of [legacy, otherClient.headers["Set-Cookie"]]) {
    const page = await context.middleware(new Request("https://glabs.example.test/dashboard", { headers: { cookie } }));
    assert.equal(page.headers.get("x-middleware-next"), "1");
  }
  const logoutResponse = makeResponse();
  const cookie = otherClient.headers["Set-Cookie"];
  await logout({ method: "POST", headers: { cookie } }, logoutResponse);
  assert.equal(logoutResponse.code, 200);
  assert.match(logoutResponse.headers["Set-Cookie"], /Max-Age=0/);
  for (const [sessionCookie, expectedStatus] of [[cookie, 401], [secondCookie, 200]]) {
    const reply = await context.middleware(new Request("https://glabs.example.test/dashboard_overview.json", {
      headers: { cookie: sessionCookie },
    }));
    assert.equal(reply.status, expectedStatus);
  }
  for (let i = 1; i <= 27; i++) await request("1024", "198.51.100." + i);
  assert.equal((await request("2048", "203.0.113.19")).code, 429);
  storeDown = true;
  const unavailable = await request("2048");
  assert.equal(unavailable.code, 503);
  assert.equal(unavailable.headers["Set-Cookie"], undefined);
  const unavailablePage = await context.middleware(new Request("https://glabs.example.test/dashboard", {
    headers: { cookie: secondCookie },
  }));
  assert.equal(unavailablePage.status, 503);
  const retryLogout = makeResponse();
  await logout({ method: "POST", headers: { cookie: secondCookie } }, retryLogout);
  assert.equal(retryLogout.code, 503);
  assert.equal(retryLogout.headers["Set-Cookie"], undefined);
}

function checkMarkdown() {
  const html = fs.readFileSync(path.join(__dirname, "../web/index.html"), "utf8");
  const functions = html.slice(html.indexOf("function escapeHtml("), html.indexOf("function renderMarkdown("))
    + html.match(/function renderMarkdown\(text\) \{[\s\S]*?\n\}/)[0];
  const context = vm.createContext({ marked: { parse: () => "<em>example</em>" } });
  vm.runInContext(functions, context);
  assert.equal(context.renderMarkdown("<b>line</b>\nnext"), "&lt;b&gt;line&lt;/b&gt;<br>next");
  context.DOMPurify = { isSupported: true, sanitize: () => "<em>sanitized</em>" };
  assert.equal(context.renderMarkdown("example"), "<em>sanitized</em>");
  context.DOMPurify.sanitize = () => { throw new Error("unavailable"); };
  assert.equal(context.renderMarkdown("<b>line</b>"), "&lt;b&gt;line&lt;/b&gt;");
}

checkGate().then(() => {
  checkMarkdown();
  console.log("Login limit, session compatibility, and safe chat rendering passed.");
}).catch(error => { console.error(error); process.exitCode = 1; });
