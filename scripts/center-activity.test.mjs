import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";

const APP_NAME = "ShulePro";
const CENTER_ENDPOINT = "https://center.eckson.workers.dev/api/events";

async function loadReporter(source) {
  const match = source.match(/async function reportEamActivity\(eventType,accessToken\)\s*\{[\s\S]*?\n\}/);
  assert.ok(match, "activity reporter must exist");
  const calls = [];
  const warnings = [];
  const context = {
    EAM_ACTIVITY_ENDPOINT: CENTER_ENDPOINT,
    fetch: async (url, options) => { calls.push({ url, options }); return { ok: true, status: 200 }; },
    console: { warn: (...args) => warnings.push(args) },
    JSON,
  };
  const reporter = vm.runInNewContext(`(${match[0]})`, context);
  return { reporter, calls, warnings };
}

test("Center reporter sends a bearer-authenticated, scoped event without putting the token in the body", async () => {
  const source = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(source.includes(`system_id:"${APP_NAME}"`), "exact pilot system ID must be sent");
  const { reporter, calls } = await loadReporter(source);
  await reporter("register", "fake-source-access-token");
  await reporter("login", "fake-source-access-token");
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.url, CENTER_ENDPOINT);
    assert.equal(call.options.method, "POST");
    assert.equal(call.options.headers.Authorization, "Bearer fake-source-access-token");
    const body = JSON.parse(call.options.body);
    assert.deepEqual(body, {
      system_id: APP_NAME,
      event_type: body.event_type,
    });
    assert.ok(["register", "login"].includes(body.event_type));
    assert.equal("access_token" in body, false);
    assert.equal("refresh_token" in body, false);
    assert.equal("password" in body, false);
  }
});

test("reporting is non-blocking when Center is unavailable and does not log the bearer token", async () => {
  const source = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const match = source.match(/async function reportEamActivity\(eventType,accessToken\)\s*\{[\s\S]*?\n\}/);
  assert.ok(match, "activity reporter must exist");
  const warnings = [];
  const context = {
    EAM_ACTIVITY_ENDPOINT: CENTER_ENDPOINT,
    fetch: async () => { throw new Error("offline"); },
    console: { warn: (...args) => warnings.push(args) },
    JSON,
  };
  const reporter = vm.runInNewContext(`(${match[0]})`, context);
  await assert.doesNotReject(() => reporter("login", "fake-source-access-token"));
  assert.ok(warnings.length > 0);
  assert.equal(JSON.stringify(warnings).includes("fake-source-access-token"), false);
});

test("registration and login reports are wired to their own successful auth flows", async () => {
  const source = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const registerFlow = source.match(/async function register\(\)\s*\{[\s\S]*?\n\}/);
  const loginFlow = source.match(/async function login\(\)\s*\{[\s\S]*?\n\}/);
  assert.ok(registerFlow, "registration flow must exist");
  assert.ok(loginFlow, "login flow must exist");
  assert.match(registerFlow[0], /reportEamActivity\('register'/, "successful signup with a session must report register");
  assert.match(loginFlow[0], /reportEamActivity\('login'/, "successful sign-in must report login");
  assert.match(loginFlow[0], /if\s*\(data\.user\?\.user_metadata\?\.shulepro_registration\)\s*void reportEamActivity\('register'/, "email-confirmed signup must be reported on its first successful login only when registration metadata is pending");
});

test("Center activity endpoint is allowed by CSP and the user-approved PWA shell gets a new version", async () => {
  const headers = await readFile(new URL("../_headers", import.meta.url), "utf8");
  const serviceWorker = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.match(headers, /connect-src[^;]*https:\/\/center\.eckson\.workers\.dev/);
  assert.match(serviceWorker, /CACHE_NAME="eam-pwa-shell-v7"/);
  assert.match(serviceWorker, /APPROVE_UPDATE/);
  assert.match(serviceWorker, /ROLLBACK_TO_PREVIOUS/);
});
