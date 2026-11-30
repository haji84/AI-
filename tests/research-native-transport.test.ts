import assert from "node:assert/strict";
import test from "node:test";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";
import { Readable } from "node:stream";
import { EventEmitter } from "node:events";
import { readResearchSource } from "../src/orchestrator/research-transport.ts";
test("native pinned transport rejects invalid HTTP status as a promise failure", async () => {
 const original = https.request;
 const response = Object.assign(Readable.from([]), { headers: {}, statusCode: 600 });
 try {
  https.request = ((_url: unknown, _options: unknown, callback: (r: typeof response) => void) => {
   const req = Object.assign(new EventEmitter(), { end() { queueMicrotask(() => callback(response)); } });
   return req;
  }) as typeof https.request;
  syncBuiltinESMExports();
  await assert.rejects(() => readResearchSource("https://example.com/", { allowedOrigins: ["https://example.com"], resolve: async () => [{ address: "93.184.216.34", family: 4 }], timeoutMs: 200 }), /status/);
  assert.equal(response.destroyed, true);
 } finally { https.request = original; syncBuiltinESMExports(); }
});

test("public research identifies itself without credentials on the native transport", async () => {
 const original = https.request;
 let captured: https.RequestOptions | undefined;
 try {
  https.request = ((_url: unknown, options: https.RequestOptions, callback: (r: unknown) => void) => {
   captured = options;
   const response = Object.assign(Readable.from([Buffer.from("{}")]), { headers: { "content-type": "application/json" }, statusCode: 200 });
   return Object.assign(new EventEmitter(), { end() { queueMicrotask(() => callback(response)); } });
  }) as typeof https.request;
  syncBuiltinESMExports();
  await readResearchSource("https://example.com/", { allowedOrigins: ["https://example.com"], resolve: async () => [{ address: "93.184.216.34", family: 4 }] });
  const headers = new Headers(captured?.headers as Record<string, string>);
  assert.equal(headers.get("user-agent"), "GORIQ-Public-Research/1.0");
  assert.equal(headers.has("authorization"), false);
  assert.equal(headers.has("cookie"), false);
 } finally { https.request = original; syncBuiltinESMExports(); }
});

test("injected research transport receives the same fixed public identification", async () => {
 await readResearchSource("https://example.com/", {
  allowedOrigins: ["https://example.com"], resolve: async () => [{ address: "93.184.216.34", family: 4 }],
  fetchImpl: async (_url, options) => {
   const headers = new Headers(options?.headers);
   assert.equal(headers.get("user-agent"), "GORIQ-Public-Research/1.0");
   assert.equal(options?.redirect, "error");
   assert.equal(options?.credentials, "omit");
   assert.equal(headers.has("authorization"), false);
   return new Response("{}", { headers: { "content-type": "application/json" } });
  },
 });
});

test("native GitHub primary quota response supplies its reset time and closes the unread error body", async t => {
 t.mock.method(Date, "now", () => 1796029200000);
 const original = https.request;
 let readCount = 0;
 const response = Object.assign(new Readable({ read() { readCount++; this.push(null); } }), {
  headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1796029800" }, statusCode: 403,
 });
 try {
  https.request = ((_url: unknown, _options: unknown, callback: (r: typeof response) => void) => {
   return Object.assign(new EventEmitter(), { end() { queueMicrotask(() => callback(response)); } });
  }) as typeof https.request;
  syncBuiltinESMExports();
  await assert.rejects(() => readResearchSource("https://api.github.com/repos/nodejs/node/releases/latest", {
   allowedOrigins: ["https://api.github.com"], resolve: async () => [{ address: "93.184.216.34", family: 4 }],
  }), { name: "ResearchSourceBackoff", retryAt: "2026-11-30T09:10:00.000Z" });
  assert.equal(response.destroyed, true);
  assert.equal(readCount, 0);
 } finally { https.request = original; syncBuiltinESMExports(); }
});

function readDeniedResponse(origin: string, status: number, headers: Record<string, string>, responseUrl?: string) {
 return readResearchSource(origin + "/", {
  allowedOrigins: [origin], resolve: async () => [{ address: "93.184.216.34", family: 4 }],
  fetchImpl: async () => {
   const response = new Response(null, { status, headers });
   return responseUrl ? Object.defineProperty(response, "url", { value: responseUrl }) : response;
  },
 });
}

test("429 accepts a future bounded Retry-After in seconds or HTTP-date form", async t => {
 t.mock.method(Date, "now", () => 1796029200000);
 for (const [retryAfter, expected] of [
  ["90", "2026-11-30T09:01:30.000Z"],
  ["Mon, 30 Nov 2026 09:02:00 GMT", "2026-11-30T09:02:00.000Z"],
  ["Monday, 30-Nov-26 09:03:00 GMT", "2026-11-30T09:03:00.000Z"],
  ["Mon Nov 30 09:04:00 2026", "2026-11-30T09:04:00.000Z"],
  ["1800", "2026-11-30T09:30:00.000Z"],
 ]) {
  await assert.rejects(() => readDeniedResponse("https://example.com", 429, { "retry-after": retryAfter }), {
   name: "ResearchSourceBackoff", retryAt: expected,
  });
 }
});

test("native duplicate Retry-After headers cannot schedule an early retry", async () => {
 const original = https.request;
 const response = Object.assign(Readable.from([]), {
  headers: { "retry-after": "90" }, headersDistinct: { "retry-after": ["90", "120"] }, statusCode: 429,
 });
 try {
  https.request = ((_url: unknown, _options: unknown, callback: (r: typeof response) => void) => {
   return Object.assign(new EventEmitter(), { end() { queueMicrotask(() => callback(response)); } });
  }) as typeof https.request;
  syncBuiltinESMExports();
  await assert.rejects(() => readResearchSource("https://example.com/", {
   allowedOrigins: ["https://example.com"], resolve: async () => [{ address: "93.184.216.34", family: 4 }],
  }), { name: "Error", message: /HTTP status or redirect rejected/ });
  assert.equal(response.destroyed, true);
 } finally { https.request = original; syncBuiltinESMExports(); }
});

test("an abort delivered with a rate-limit response keeps the caller's reason", async () => {
 const controller = new AbortController(), reason = new Error("cancelled by caller");
 await assert.rejects(() => readResearchSource("https://example.com/", {
  allowedOrigins: ["https://example.com"], resolve: async () => [{ address: "93.184.216.34", family: 4 }],
  signal: controller.signal,
  fetchImpl: async () => Object.defineProperty(new Response(null, { status: 429, headers: { "retry-after": "90" } }), "body", {
   get() { controller.abort(reason); return null; },
  }),
 }), error => error === reason);
});

test("GitHub quota wait never shortens another authoritative response bound", async t => {
 t.mock.method(Date, "now", () => 1796029200000);
 const quota = { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1796029800" };
 await assert.rejects(() => readDeniedResponse("https://api.github.com", 429, { "retry-after": "90", ...quota }), {
  name: "ResearchSourceBackoff", retryAt: "2026-11-30T09:10:00.000Z",
 });
 await assert.rejects(() => readDeniedResponse("https://api.github.com", 403, { "retry-after": "900", ...quota }), {
  name: "ResearchSourceBackoff", retryAt: "2026-11-30T09:15:00.000Z",
 });
});

test("invalid, unbounded or unauthorized limits remain HTTP failures", async t => {
 t.mock.method(Date, "now", () => 1796029200000);
 const origin = "https://example.com", github = "https://api.github.com";
 const quota = { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1796029800" };
 const cases: Array<[string, number, Record<string, string>, string?]> = [
  ...["0", "1801", "1e2", "-5", "90, 120", "Mon, 30 Nov 2026 09:00:00 GMT", "Tue, 30 Nov 2026 09:02:00 GMT",
   "2026-11-30T09:02:00Z", "999999999999999999999999"].map((hint): [string, number, Record<string, string>] => [origin, 429, { "retry-after": hint }]),
  [origin, 429, {}],
  [origin, 429, { "retry-after": "90" }, "https://different.example/"],
  [origin, 302, { "retry-after": "90", location: "https://different.example/" }],
  [origin, 403, quota],
  [github, 403, { ...quota, "x-ratelimit-remaining": "1" }],
  [github, 403, { ...quota, "x-ratelimit-remaining": "0, 0" }],
  [github, 403, { ...quota, "x-ratelimit-reset": "1796029199" }],
  [github, 403, { ...quota, "x-ratelimit-reset": "1796031001" }],
  [github, 403, { ...quota, "x-ratelimit-reset": "1.7960298e9" }],
  [github, 403, { ...quota, "retry-after": "1801" }],
  [github, 429, quota],
  [github, 401, quota],
 ];
 for (const [url, status, headers, responseUrl] of cases) {
  await assert.rejects(() => readDeniedResponse(url, status, headers, responseUrl), {
   name: "Error", message: /HTTP status or redirect rejected/,
  });
 }
});
