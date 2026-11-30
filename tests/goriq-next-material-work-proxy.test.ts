import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { registerHooks } from "node:module";
import test from "node:test";
import { createOwnerSessionToken, OWNER_SESSION_COOKIE } from "../src/app/owner-auth.ts";

test("owner Work proxy keeps successor reservations separate from ordinary intake", async t => {
  const hooks = registerHooks({ resolve(specifier, context, nextResolve) {
    const nextEntry = specifier === "next/headers" || specifier === "next/server";
    return nextResolve(nextEntry ? specifier + ".js" : specifier, context);
  } });
  t.after(() => hooks.deregister());
  Object.assign(globalThis, { AsyncLocalStorage });
  const oldSecret = process.env.JARVIS_OWNER_SECRET;
  const oldToken = process.env.JARVIS_OWNER_TOKEN;
  const oldUrl = process.env.JARVIS_BROKER_URL;
  const secret = "public-successor-proxy-test-secret";
  const owner = "public-successor-proxy-test-token";
  const brokerUrl = "http://127.0.0.1:10443";
  Object.assign(process.env, { JARVIS_OWNER_SECRET: secret, JARVIS_OWNER_TOKEN: owner, JARVIS_BROKER_URL: brokerUrl });
  t.after(() => {
    for (const [name, old] of Object.entries({ JARVIS_OWNER_SECRET: oldSecret, JARVIS_OWNER_TOKEN: oldToken, JARVIS_BROKER_URL: oldUrl })) {
      if (old === undefined) delete process.env[name];
      else process.env[name] = old;
    }
  });
  const { workUnitAsyncStorage } = await import("next/dist/server/app-render/work-unit-async-storage.external.js");
  const { workAsyncStorage } = await import("next/dist/server/app-render/work-async-storage.external.js");
  const { POST } = await import("../src/app/api/jarvis/work/route.ts");
  const token = createOwnerSessionToken(secret, { nonce: "A".repeat(24) });
  const calls: unknown[] = [];
  let response = { accepted: true, action: "QUEUED_SUCCESSOR", status: "QUEUED" };
  let responseStatus = 202;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, brokerUrl + "/api/jarvis/admin/work");
    assert.equal(init.method, "POST");
    assert.equal(new Headers(init.headers).get("authorization"), `Bearer ${owner}`);
    calls.push(JSON.parse(String(init.body)));
    return Response.json(response, { status: responseStatus });
  });
  const invoke = (payload: object, authenticated = true) => workAsyncStorage.run(
    { route: "/api/jarvis/work", isStaticGeneration: false } as Parameters<typeof workAsyncStorage.run>[0],
    () => workUnitAsyncStorage.run(
      { type: "request", phase: "render", cookies: new Map(authenticated ? [[OWNER_SESSION_COOKIE, { value: token }]] : []) } as unknown as Parameters<typeof workUnitAsyncStorage.run>[0],
      () => POST(new Request("http://localhost/api/jarvis/work", { method: "POST", body: JSON.stringify(payload) })),
    ),
  );
  const reserved = { afterGoalId: "goal-0123456789abcdef", taskScopeId: "issue:1944", text: "材料から新しい文書を作成して",
    goalContract: { successCriteria: ["見出しと本文を保存する"], constraints: [] },
    idempotencyKey: "fixed-key", expiresAt: "2026-12-01T05:10:03.000Z", workKind: "owner-material" };
  assert.equal((await invoke(reserved, false)).status, 401);
  assert.equal((await invoke({ ...reserved, afterGoalId: undefined })).status, 400);
  assert.deepEqual(calls, []);
  const result = await invoke(reserved);
  assert.equal(result.status, 202);
  assert.deepEqual(await result.json(), response);
  assert.deepEqual(calls.shift(), reserved);
  response = { accepted: false, action: "REJECTED", status: "NEXT_WORK_PREDECESSOR_MISMATCH" };
  responseStatus = 409;
  assert.equal((await invoke({ ...reserved, afterGoalId: null, goalHint: "wrong-route", requirement: "unrelated-payload" })).status, 409);
  assert.deepEqual(calls.shift(), { ...reserved, afterGoalId: null });
  const ordinary = { text: " 通常の依頼 ", goalHint: " keep-current ", requirementReferenceId: "existing-id" };
  assert.equal((await invoke(ordinary)).status, 409);
  assert.deepEqual(calls.shift(), { text: "通常の依頼", goalHint: "keep-current", requirementReferenceId: "existing-id" });
  assert.deepEqual(calls, []);
});
