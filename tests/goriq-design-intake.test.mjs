import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, URL } from "node:url";
import { prepareDesignSubmission, submitDesignRequest } from "../src/app/jarvis/new-development/design-submission.ts";
import { createOwnerSessionToken, OWNER_SESSION_COOKIE } from "../src/app/owner-auth.ts";
import { CompassStore } from "../src/compass/store.ts";
import { ownerRequirementRecords } from "../src/orchestrator/owner-requirement-intake.ts";

const designRoute = "/api/jarvis/confirmed-development-work";
const brokerDesignRoute = "/api/jarvis/admin/confirmed-development-work";
const { AbortSignal, Request, Response, fetch, structuredClone } = globalThis;

function design(name = "読書メモ") {
  const fields = [
    ["goal", "Goal", "自分の読書メモを題名から検索できる画面を作る"],
    ["spec", "仕様", "複数冊の日本語の書名と読書メモを登録する。".repeat(45) + "旧記録も検索できる。"],
    ["design", "設計", "入力欄と検索結果を同じ画面に表示する。"],
    ["technology", "技術", "ブラウザのローカルストレージに保存する。"],
    ["done", "完了条件", "登録した書名を部分一致で検索できる\n再読み込みでメモが復元される"],
  ];
  return { version: 1, projectName: name, items: fields.map(([key, label, text]) => ({ key, label, text, status: "confirmed" })) };
}

test("the board submits all confirmed Japanese text and binds its stable key to the whole design", async () => {
  const board = design();
  const request = await prepareDesignSubmission(board);
  assert.ok(request.text.length > 500);
  for (const item of board.items) {
    for (const line of item.text.split("\n")) assert.ok(request.text.includes(line));
  }
  assert.deepEqual(request.goalContract.successCriteria, board.items.at(-1).text.split("\n"));
  assert.equal(request.goalTarget, "confirmed-design");
  assert.match(request.idempotencyKey, /^design-[a-f0-9]{64}$/);
  assert.deepEqual(await prepareDesignSubmission(structuredClone(board)), request);
  const changed = await prepareDesignSubmission(design("別の案件"));
  assert.notEqual(changed.idempotencyKey, request.idempotencyKey);
  assert.deepEqual(changed.goalContract.successCriteria, request.goalContract.successCriteria);
  board.items[1].status = "tentative";
  await assert.rejects(prepareDesignSubmission(board));
});

test("a 202 clarification never displays as a confirmed Goal and a lost reply retries with identical content", async () => {
  const request = await prepareDesignSubmission(design());
  const clarification = "どの設計を使用するか選んでください";
  const denied = await submitDesignRequest(request, async () => Response.json({
    accepted: false, goalId: "pre-existing-goal", conversation: { message: clarification },
  }, { status: 202 }));
  assert.deepEqual(denied, { accepted: false, goalId: null, goalDigest: null, message: clarification });
  const submissions = [];
  const received = await submitDesignRequest(request, async (url, init) => {
    assert.equal(url, designRoute);
    assert.equal(init.method, "POST");
    submissions.push(init.body);
    if (submissions.length === 1) throw Error("Lost receipt");
    return Response.json({ accepted: true, action: "CONTINUE_GOAL", goalId: "goal-0000000000000001", goalDigest: "a".repeat(64), executionScheduled: true }, { status: 202 });
  });
  assert.deepEqual(submissions, [JSON.stringify(request), JSON.stringify(request)]);
  assert.equal(received.goalId, "goal-0000000000000001");
  const missingRoutes = [];
  const stale = await submitDesignRequest(request, async url => {
    missingRoutes.push(url);
    return new Response("Not found", { status: 404 });
  });
  assert.equal(stale.accepted, false);
  assert.deepEqual(missingRoutes, [designRoute]);
});

test("confirmed designs reach the authenticated work route and persist exactly once in the isolated paused Broker", { timeout: 30000 }, async t => {
  const directory = await mkdtemp(join(tmpdir(), "goriq-design-intake-"));
  const statePath = join(directory, "compass.sqlite");
  const compass = new CompassStore(statePath);
  compass.updateState({ status: "PAUSED" });
  const socket = createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const base = "http://127.0.0.1:" + port;
  const token = "isolated-design-intake-owner";
  const secret = "public-design-intake-session-secret";
  const child = spawn(process.execPath, [fileURLToPath(new URL("../scripts/jarvis-broker.ts", import.meta.url))], {
    cwd: directory, windowsHide: true, stdio: ["ignore", "ignore", "pipe"],
    env: {
      PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: directory, TMP: directory, HOME: directory, LOCALAPPDATA: directory,
      NODE_ENV: "test", JARVIS_BROKER_HOST: "127.0.0.1", JARVIS_BROKER_PORT: String(port), JARVIS_OWNER_TOKEN: token,
      JARVIS_DB_PATH: join(directory, "broker.sqlite"), JARVIS_COMPASS_DB_PATH: statePath,
    },
  });
  const stopped = once(child, "close");
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await stopped;
    compass.close();
    await rm(directory, { recursive: true, force: true });
  });
  let diagnostics = "";
  child.stderr.on("data", chunk => { diagnostics = (diagnostics + chunk).slice(-1500); });
  let healthy = false;
  for (let attempt = 0; attempt < 100 && child.exitCode === null; attempt++) {
    healthy = await fetch(base + "/health", { signal: AbortSignal.timeout(400) }).then(r => r.ok, () => false);
    if (healthy) break;
    await delay(50);
  }
  assert.ok(healthy, diagnostics || "Disposable Broker failed to start");
  const hooks = registerHooks({ resolve(specifier, context, nextResolve) {
    const nextEntry = specifier === "next/headers" || specifier === "next/server";
    return nextResolve(nextEntry ? specifier + ".js" : specifier, context);
  } });
  t.after(() => hooks.deregister());
  Object.assign(globalThis, { AsyncLocalStorage });
  const { workAsyncStorage } = await import("next/dist/server/app-render/work-async-storage.external.js");
  const { workUnitAsyncStorage } = await import("next/dist/server/app-render/work-unit-async-storage.external.js");
  const { POST } = await import("../src/app/api/jarvis/confirmed-development-work/route.ts");
  const env = { JARVIS_OWNER_SECRET: secret, JARVIS_OWNER_TOKEN: token, JARVIS_BROKER_URL: base };
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
  const session = createOwnerSessionToken(secret, { nonce: "A".repeat(24) });
  const invoke = (payload, authenticated = true, origin = base) => workAsyncStorage.run(
    { route: designRoute, isStaticGeneration: false },
    () => workUnitAsyncStorage.run(
      { type: "request", phase: "render", cookies: new Map(authenticated ? [[OWNER_SESSION_COOKIE, { value: session }]] : []) },
      () => POST(new Request(base + designRoute, { method: "POST", headers: { Origin: origin }, body: JSON.stringify(payload) })),
    ),
  );
  const request = await prepareDesignSubmission(design());
  assert.equal((await invoke(request, false)).status, 401);
  assert.equal((await invoke(request, true, "https://example.invalid")).status, 403);
  const mixed = { ...request, goalHint: "unrelated-existing-goal" };
  assert.equal((await invoke(mixed)).status, 400);
  const ownerHeaders = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
  const postBroker = (path, body) => fetch(base + path, { method: "POST", headers: ownerHeaders, body: JSON.stringify(body) });
  const directMixed = await postBroker(brokerDesignRoute, mixed);
  assert.equal(directMixed.status, 400);
  assert.equal((await postBroker("/api/jarvis/admin/work", request)).status, 400);
  const { goalTarget, ...unmarked } = request;
  assert.equal(goalTarget, "confirmed-design");
  assert.equal((await postBroker(brokerDesignRoute, unmarked)).status, 400);
  assert.equal(compass.getGoal(), null);
  const throughRoute = (url, init) => {
    assert.equal(url, designRoute);
    return invoke(JSON.parse(init.body));
  };
  const ack = await submitDesignRequest(request, throughRoute);
  assert.equal(ack.accepted, true, ack.message);
  assert.match(ack.goalId, /^goal-[a-f0-9]{16}$/);
  assert.match(ack.message, /予約されていません/);
  const saved = compass.getGoal();
  assert.equal(saved?.description, request.text);
  assert.deepEqual(saved.successCriteria, request.goalContract.successCriteria);
  const active = compass.getState().active;
  assert.deepEqual(ownerRequirementRecords(active), []);
  assert.deepEqual(active.filter(x => x?.kind === "jarvis-work-runs").flatMap(x => x.runs.map(run => run.goalId)), [ack.goalId]);
  assert.deepEqual(await submitDesignRequest(request, throughRoute), ack);
  const other = await prepareDesignSubmission(design("異なる開発案件"));
  const conflict = await submitDesignRequest(other, throughRoute);
  assert.equal(conflict.accepted, false);
  assert.equal(conflict.goalId, null);
  for (const extras of [{ releaseAuthority: true }, { afterGoalId: ack.goalId }, { goalHint: ack.goalId }]) {
    const response = await invoke({ ...other, ...extras });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).accepted, false);
  }
  assert.equal(compass.getState().status, "PAUSED");
  assert.deepEqual(compass.getState().active, active);
  assert.deepEqual(compass.getGoal(), saved);
  const status = await fetch(base + "/api/jarvis/admin/work/" + ack.goalId, { headers: ownerHeaders });
  assert.equal(status.status, 200);
  assert.equal((await status.json()).run.phase, "QUEUED");
  const consultation = await postBroker("/api/jarvis/admin/work", { text: "この語の意味は何ですか？" });
  assert.equal(consultation.status, 202);
  const answer = await consultation.json();
  assert.equal(answer.action, "ANSWER");
  assert.equal(answer.goalId, null);
  assert.equal(answer.executionScheduled, false);
  assert.deepEqual(compass.getGoal(), saved);
});
