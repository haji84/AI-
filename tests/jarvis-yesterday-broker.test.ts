import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { registerHooks } from "node:module";
import { createOwnerSessionToken, OWNER_SESSION_COOKIE } from "../src/app/owner-auth.ts";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { CompassStore } from "../src/compass/store.ts";
import { CompassGoalRegistryAdapter } from "../src/orchestrator/compass-goal-controller.ts";
import { CompassWorkRunStore } from "../src/orchestrator/compass-work-run-store.ts";
import { OwnerRequirementIntake } from "../src/orchestrator/owner-requirement-intake.ts";
import { createQueuedWorkRun } from "../src/orchestrator/work-run-state.ts";

const owner = "yesterday-fixture-owner";
const script = fileURLToPath(new URL("../scripts/jarvis-broker.ts", import.meta.url));

async function withBroker(dir: string, client: string, check: (url: string) => Promise<void>) {
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = (probe.address() as { port: number }).port;
  await new Promise<void>(resolve => probe.close(() => resolve()));
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [script], {
    cwd: dir, windowsHide: true, stdio: ["ignore", "ignore", "pipe"],
    env: {
      PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: dir, TEMP: dir, TMP: dir,
      NODE_ENV: "test", JARVIS_BROKER_HOST: "127.0.0.1", JARVIS_BROKER_PORT: String(port),
      JARVIS_OWNER_TOKEN: owner, JARVIS_DB_PATH: join(dir, "broker.sqlite"),
      JARVIS_COMPASS_DB_PATH: join(dir, "compass.sqlite"),
    },
  });
  let stderr = "";
  child.stderr.on("data", chunk => { stderr = (stderr + String(chunk)).slice(-4000); });
  try {
    const until = Date.now() + 15000;
    while (child.exitCode === null && Date.now() < until) {
      const ready = await fetch(base + "/health", { signal: AbortSignal.timeout(500) }).catch(() => null);
      if (ready?.ok) return await check(base + "/api/jarvis/admin/work");
      await delay(50);
    }
    assert.fail(`Broker startup failed for ${client}: ${stderr}`);
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, "exit");
      child.kill();
      await exited;
    }
  }
}

function post(url: string, client: string, payload: unknown, token = owner) {
  return fetch(url, {
    method: "POST", signal: AbortSignal.timeout(5000), body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json", "User-Agent": client, Authorization: `Bearer ${token}` },
  });
}

test("昨日の続き reads the corrected Goal across Broker restart and asks before choosing between runs", { timeout: 60000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), "jarvis-yesterday-"));
  const db = new CompassStore(join(dir, "compass.sqlite"));
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });
  const snapshot = () => ({ goal: db.getGoal(), state: db.getState(), history: db.getHistory() });
  const { goalId, goal } = await new CompassGoalRegistryAdapter(db).create({
    title: "研究費の集計", description: "明細から集計する", successCriteria: ["合計を検算"], constraints: [],
  });
  // At 00:30 JST the UTC calendar still shows the preceding date.
  const day = new Date(Date.now() + (9 - 24) * 3600000).toISOString().slice(0, 10);
  const yesterday = new Date(day + "T00:30:00+09:00").toISOString();
  const runs = new CompassWorkRunStore(db);
  const nextAction = "明細を照合する";
  await runs.put({ ...createQueuedWorkRun(goalId, yesterday), updatedAt: new Date().toISOString(),
    phase: "BLOCKED", blockers: ["verification_pending"], nextAction });
  const other = { ...createQueuedWorkRun("goal-aaaaaaaaaaaaaaaa", "2020-01-01T00:00:00.000Z"),
    phase: "HUMAN_GATE" as const, blockers: ["approval_required"], nextAction: "承認を待つ" };
  await runs.put(other);
  const intake = new OwnerRequirementIntake(db);
  const original = intake.capture(intake.prepare("初期条件", "initial", { decision: "accept", statement: "上限は千円" }), null, [])!;
  intake.bindGoal(original.id, goalId);
  intake.capture(intake.prepare("別件", "other", { decision: "accept", statement: "別件の交通費" }), other.goalId, []);
  const statement = "上限はゼロ円";
  const request = { text: "昨日の続き", idempotencyKey: "owner-resume" };

  await withBroker(dir, "PC", async url => {
    const response = await post(url, "PC", { text: "研究費の上限を訂正して", idempotencyKey: "pc-correction",
      requirement: { decision: "accept", statement, supersedes: original.id } });
    assert.equal(response.status, 202);
    assert.equal((await response.json()).requirement.goalId, goalId);
    assert.equal(intake.list().find(r => r.id === original.id)?.state, "SUPERSEDED");
    const before = snapshot();
    const resume = await post(url, "PC", request);
    assert.equal(resume.status, 200);
    assert.equal((await resume.json()).goalId, goalId);
    assert.deepEqual(snapshot(), before);
  });

  const beforeRestart = snapshot();
  await withBroker(dir, "phone", async url => {
    const corrected = intake.list().find(r => r.supersedes.includes(original.id))!;
    assert.equal((await post(url, "phone", request, "invalid")).status, 401);
    const checkResume = async (payload: unknown, endpoint = url) => {
      const response = await post(endpoint, "phone", payload);
      assert.equal(response.status, 200);
      const result = await response.json();
      assert.equal(result.action, "RESUME_WORK");
      assert.equal(result.goalId, goalId);
      assert.equal(result.executionScheduled, false);
      assert.equal(result.resume.title, goal.title);
      assert.equal(result.resume.day, day);
      assert.equal(result.resume.phase, "BLOCKED");
      assert.equal(result.resume.blocked, true);
      assert.equal(result.resume.nextAction, nextAction);
      assert.deepEqual(result.resume.requirements, [{ id: corrected.id, statement, recordedAt: corrected.source.recordedAt }]);
      assert.doesNotMatch(JSON.stringify(result), /上限は千円|別件の交通費/);
      assert.ok(result.resume.revision);
      return result.resume.revision;
    };
    await checkResume(request);
    assert.deepEqual(snapshot(), beforeRestart, "no new Goal, decision, reservation, run or changed gate");

    // Make the held run eligible by its update date alone.
    await runs.put({ ...other, updatedAt: yesterday });
    const beforeChoice = snapshot();
    const choice = await post(url, "phone", { ...request, idempotencyKey: "choose" });
    assert.equal(choice.status, 200);
    const result = await choice.json();
    assert.equal(result.action, "CHOOSE_WORK");
    assert.equal(result.executionScheduled, false);
    assert.deepEqual(result.choices.map((item: { goalId: string }) => item.goalId).sort(), [goalId, other.goalId].sort());
    const revision = await checkResume({ ...request, idempotencyKey: "selected", goalHint: goalId });
    const endpoint = url + "/yesterday";
    const selection = { text: request.text, goalHint: goalId, revision };
    const follow = { text: "続けて", goalHint: goalId, resumeRevision: revision, idempotencyKey: "blocked-follow" };
    assert.equal((await post(url + "-follow", "phone", follow)).status, 409);
    assert.equal((await post(url + "-follow", "phone", { ...follow, text: "端末を再起動して" })).status, 400);
    assert.equal((await post(url, "phone", follow)).status, 400);
    assert.equal((await post(endpoint, "phone", selection, "invalid")).status, 401);
    assert.equal((await post(endpoint, "phone", { ...selection, afterGoalId: goalId })).status, 400);
    assert.equal(await checkResume(selection, endpoint), revision);
    assert.deepEqual(snapshot(), beforeChoice);

    const current = await runs.getByGoal(goalId);
    assert.ok(current);
    await runs.put({ ...current, nextAction: "明細を再確認する" });
    const afterChange = snapshot();
    const stale = await post(endpoint, "phone", selection);
    assert.equal(stale.status, 200);
    const rejected = await stale.json();
    assert.equal(rejected.action, "NO_WORK");
    assert.equal(rejected.executionScheduled, false);
    assert.deepEqual(snapshot(), afterChange);
  });
});

test("three private owner sessions use the same Work Run, revoked clients cannot reopen it", { timeout: 45000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), "jarvis-yesterday-owner-"));
  const db = new CompassStore(join(dir, "compass.sqlite"));
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });
  const { goalId } = await new CompassGoalRegistryAdapter(db).create({
    title: "隔離テスト", description: "試験用データのみ", successCriteria: ["一致"], constraints: [],
  });
  const runs = new CompassWorkRunStore(db);
  const initial = createQueuedWorkRun(goalId, new Date(Date.now() - 86400000).toISOString());
  await runs.put({ ...initial, phase: "HUMAN_GATE", nextAction: "承認待ち" });
  const hooks = registerHooks({ resolve(specifier, context, nextResolve) {
    return nextResolve(["next/headers", "next/server"].includes(specifier) ? specifier + ".js" : specifier, context);
  } });
  t.after(() => hooks.deregister());
  Object.assign(globalThis, { AsyncLocalStorage });
  const { workUnitAsyncStorage } = await import("next/dist/server/app-render/work-unit-async-storage.external.js");
  const { workAsyncStorage } = await import("next/dist/server/app-render/work-async-storage.external.js");
  const work = await import("../src/app/api/jarvis/work/yesterday/route.ts");
  const follow = await import("../src/app/api/jarvis/work/follow/route.ts");
  const chat = await import("../src/app/api/conversations/route.ts");
  const command = await import("../src/app/api/command/route.ts");
  await withBroker(dir, "isolated", async url => {
    const base = new URL(url).origin;
    const config = { JARVIS_BROKER_URL: base, JARVIS_OWNER_SECRET: owner, JARVIS_OWNER_TOKEN: owner,
      AI_COMPANY_OWNER_SECRET: owner, AI_COMPANY_GITHUB_TOKEN: "fixture-no-network" };
    const previous = new Map(Object.keys(config).map(key => [key, process.env[key]]));
    Object.assign(process.env, config);
    t.after(() => {
      for (const [key, value] of previous) if (value === undefined) delete process.env[key]; else process.env[key] = value;
    });
    const actual = globalThis.fetch;
    const external: string[] = [];
    t.mock.method(globalThis, "fetch", (address: string, init?: RequestInit) => {
      if (new URL(address).origin !== base) { external.push("denied"); throw Error("external request"); }
      return actual(address, init);
    });
    const history = "/api/jarvis/work/yesterday";
    const clients = ["fixture-zbook-0001", "fixture-macbook-02", "fixture-iphone-003"];
    const tokens = clients.map(deviceId => createOwnerSessionToken(owner, { deviceId }));
    const invoke = (token: string, path = history, payload: object = { text: "昨日の続き" },
      handler: (r: Request) => Promise<Response | undefined> = work.POST) =>
      workAsyncStorage.run({ route: path, isStaticGeneration: false } as Parameters<typeof workAsyncStorage.run>[0],
        () => workUnitAsyncStorage.run({ type: "request", phase: "render", cookies: new Map([[OWNER_SESSION_COOKIE, { value: token }]]) } as unknown as Parameters<typeof workUnitAsyncStorage.run>[0],
        async () => {
          const result = await handler(new Request(base + path, { method: "POST", body: JSON.stringify(payload) }));
          assert.ok(result);
          return result;
        }));
    const registry = base + "/api/jarvis/admin/trusted-devices";
    for (const deviceId of clients) assert.equal((await post(registry, "fixture", { action: "register", deviceId, label: deviceId })).status, 200);
    const before = db.getState();
    const calls = await Promise.all(tokens.map(token => invoke(token)));
    assert.ok(calls.every(r => r.status === 200 && r.headers.get("cache-control")?.includes("no-store")));
    const results = await Promise.all(calls.map(r => r.json()));
    assert.equal(new Set(results.map(r => r.resume.revision)).size, 1);
    assert.ok(results.every(r => r.resume.blocked && r.resume.runId === initial.runId && r.executionScheduled === false));
    assert.equal((await invoke(tokens[0], "/api/jarvis/work/follow", { text: "通常の指示" }, follow.POST)).status, 400);
    assert.equal((await invoke(tokens[0], history, { text: "通常の指示" })).status, 400);
    assert.equal((await invoke(tokens[0], "/api/command", { command: "昨日の続き" }, command.POST)).status, 409);
    assert.equal((await invoke(tokens[0], "/api/conversations", { action: "create", title: "昨日の続き" }, chat.POST)).status, 409);
    assert.equal((await invoke(tokens[0], "/api/conversations", { action: "message", role: "owner", text: "昨日の続き" }, chat.POST)).status, 409);
    assert.equal((await post(registry, "fixture", { action: "revoke", deviceId: clients[2] })).status, 200);
    assert.equal((await invoke(tokens[2])).status, 401);
    assert.equal((await invoke(tokens[0])).status, 200);
    assert.deepEqual(external, []);
    assert.deepEqual(db.getState(), before);

    // A stop arriving after lookup must reject follow-up inside the decision transaction.
    await runs.put(initial);
    const { resume } = await (await invoke(tokens[1])).json();
    assert.equal(resume.blocked, false);
    db.updateState({ blockers: ["different-scope-private-blocker"] });
    const afterStop = db.getState();
    const instruction = { text: "作業を続けて", idempotencyKey: "stale-after-stop", goalHint: goalId, resumeRevision: resume.revision };
    assert.equal((await invoke(tokens[1], "/api/jarvis/work/follow", instruction, follow.POST)).status, 409);
    const latest = await (await invoke(tokens[0])).json();
    assert.equal(latest.resume.blocked, true);
    assert.doesNotMatch(JSON.stringify(latest), /different-scope-private-blocker/);
    assert.deepEqual(db.getState(), afterStop);

    // Restore only this synthetic stop. Two owner devices race on the same snapshot.
    db.updateState({ blockers: [] });
    const valid = await (await invoke(tokens[0])).json();
    const request = { ...instruction, idempotencyKey: "same-follow", resumeRevision: valid.resume.revision };
    const racing = await Promise.all(tokens.slice(0, 2).map(value =>
      invoke(value, "/api/jarvis/work/follow", request, follow.POST)));
    assert.deepEqual(racing.map(r => r.status).sort(), [202, 409]);
    const receipt = await racing.find(r => r.status === 202)!.json();
    assert.equal(receipt.goalId, goalId);
    assert.equal(receipt.executionScheduled, true);
    assert.equal((await invoke(tokens[1], "/api/jarvis/work/follow", request, follow.POST)).status, 409);
    const ordinary = { text: request.text, idempotencyKey: request.idempotencyKey };
    assert.equal((await post(url, "fixture", ordinary)).status, 409);
    const updated = await (await invoke(tokens[1])).json();
    assert.notEqual(updated.resume.revision, valid.resume.revision);
    assert.equal(updated.resume.runId, initial.runId);
    assert.deepEqual(external, []);
  });
});
