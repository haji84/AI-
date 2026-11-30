import test from "node:test";
import assert from "node:assert/strict";
import { createCognitiveProxy } from "../src/orchestrator/cognitive-proxy.ts";
test("cognitive ingress requires owner, prevents target/scope injection and streams a bounded body", async () => {
  let calls = 0, cancelled = false;
  const broker = async (_p: string, init?: RequestInit) => { calls++; assert.ok(init?.signal); return Response.json({ mode: "LOCAL" }); };
  const denied = createCognitiveProxy(async () => false, broker);
  assert.equal((await denied.GET(new Request("http://localhost/api/jarvis/cognitive"))).status, 401);
  assert.equal((await denied.POST(new Request("http://localhost", { method: "POST", body: "{}" }))).status, 401);
  assert.equal(calls, 0);
  const proxy = createCognitiveProxy(async () => true, broker);
  for (const payload of [{ goalId: "goal-0000000000000000", dataRoot: "/" }, { goalId: "wrong" }, { goalId: "goal-0000000000000000", allowExternalAI: true }]) {
    assert.equal((await proxy.POST(new Request("http://localhost", { method: "POST", body: JSON.stringify(payload) }))).status, 400);
  }
  const body = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array(513)); }, cancel() { cancelled = true; } });
  const request = new Request("http://localhost", { method: "POST", body, duplex: "half" } as RequestInit);
  assert.equal((await proxy.POST(request)).status, 400); assert.equal(cancelled, true); assert.equal(calls, 0);
  assert.equal((await proxy.POST(new Request("http://localhost", { method: "POST", body: '{"goalId":"goal-0000000000000000"}' }))).status, 200);
  assert.equal(calls, 1);
});

test("only the owner's progress GET is forwarded in saved-progress mode", async () => {
  const paths: string[] = [];
  const broker = async (path: string) => { paths.push(path); return Response.json({ mode: "LOCAL" }); };
  const request = (query: string) => new Request("http://localhost/api/jarvis/cognitive" + query);
  const denied = createCognitiveProxy(async () => false, broker);
  assert.equal((await denied.GET(request("?view=progress"))).status, 401);
  const proxy = createCognitiveProxy(async () => true, broker);
  assert.equal((await proxy.GET(request(""))).status, 200);
  assert.equal((await proxy.GET(request("?view=progress"))).status, 200);
  for (const query of ["?view=progress&view=progress", "?view=anything-else"]) {
    assert.equal((await proxy.GET(request(query))).status, 400);
  }
  assert.deepEqual(paths, ["/api/jarvis/admin/cognitive", "/api/jarvis/admin/cognitive?view=progress"]);
});

test("cancelling the owner's progress GET cancels the pending Broker read", async () => {
  const client = new AbortController();
  const received = Promise.withResolvers<AbortSignal>();
  const finish = Promise.withResolvers<Response>();
  const proxy = createCognitiveProxy(async () => true, async (_path, init) => {
    assert.ok(init?.signal);
    received.resolve(init.signal);
    return finish.promise;
  });
  const pending = proxy.GET(new Request("http://localhost/api/jarvis/cognitive?view=progress", { signal: client.signal }));
  const forwarded = await received.promise;
  assert.equal(forwarded.aborted, false);
  client.abort();
  const cancelled = forwarded.aborted;
  finish.resolve(Response.json({ mode: "LOCAL" }));
  await pending;
  assert.equal(cancelled, true);
});
