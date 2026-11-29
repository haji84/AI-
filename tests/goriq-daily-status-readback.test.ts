import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { CompassStore } from "../src/compass/store.ts";
import { JarvisControlPlane } from "../src/jarvis/control-plane.ts";
import { JarvisSqliteStateStore } from "../src/jarvis/sqlite-state-store.ts";
import type { JarvisNode } from "../src/jarvis/types.ts";
import { canonicalWorkerRequest } from "../src/jarvis/worker-auth.ts";

for (const scenario of ["stale", "low-battery", "expired", "legacy-queued", "legacy-expired", "fresh-among-stale"] as const) {
  test(`authenticated Daily Driver status with ${scenario} workers`, { timeout: 12_000 }, async t => {
    const root = await mkdtemp(join(tmpdir(), "goriq-daily-status-"));
    const brokerPath = join(root, "broker.sqlite");
    const compassPath = join(root, "compass.sqlite");
    const token = "daily-status-test-owner";
    const plane = new JarvisControlPlane();
    const persisted = new JarvisSqliteStateStore(brokerPath);
    const reachable = scenario === "fresh-among-stale";
    const keys = generateKeyPairSync("ed25519");
    const publicKeyPem = keys.publicKey.export({ type: "spki", format: "pem" }).toString();
    function register(id: string, ageMs: number, batteryPercent: number,
      kind: JarvisNode["kind"] = "android", capabilities: JarvisNode["capabilities"] = ["device-status"]) {
      const lastSeenAt = new Date(Date.now() - ageMs).toISOString();
      plane.fleet.register({
        id, label: id, kind, status: "ready", capabilities, enrollment: "full", lastSeenAt,
        policy: { allowPaidServices: false, allowDestructiveActions: false, allowExternalPublication: false, allowRemoteControl: false, requireHumanForLockedDevice: true },
        telemetry: { checkedAt: lastSeenAt, batteryPercent },
      });
      persisted.saveWorkerIdentity({ nodeId: id, publicKeyPem, enrolledAt: lastSeenAt });
    }
    if (scenario === "low-battery") register("android-low", 0, 10);
    else if (scenario === "expired") register("android-expired-request", 0, 80);
    else register("android-stale", 120_000, 100);
    if (reachable) register("android-fresh", 0, 25);
    const idempotencyKey = "daily-status-test";
    const previous = ["legacy-queued", "legacy-expired", "expired"].includes(scenario) ? plane.enqueueTask({
      idempotencyKey, type: "device-status", payload: {}, requiredCapabilities: ["device-status"],
      preferredKinds: ["android"], priority: "normal", requiresOnline: true, maxAttempts: 3,
      ...(scenario === "expired" ? { dispatchBefore: new Date(Date.now() - 1000).toISOString() } : {}),
    }, new Date(Date.now() - (scenario === "legacy-expired" ? 120_000 : 0))) : undefined;
    const notification = scenario === "legacy-expired" ? plane.enqueueTask({
      idempotencyKey: "existing-notification", type: "show-notification", payload: { title: "Saved notification" },
      requiredCapabilities: ["show-notification"], preferredKinds: ["android"], priority: "normal", requiresOnline: true, maxAttempts: 1,
    }) : undefined;
    if (notification) register("notification-worker", 0, 80, "macos", ["show-notification"]);
    persisted.save(plane.snapshot());
    persisted.close();
    const compass = new CompassStore(compassPath);
    const originalGoal = compass.setGoal({ title: "Existing owner work remains active", successCriteria: ["Retain its state"] });
    compass.close();
    const listen = createServer();
    listen.listen(0, "127.0.0.1");
    await once(listen, "listening");
    const address = listen.address();
    assert.ok(address && typeof address !== "string");
    await new Promise<void>(resolve => listen.close(() => resolve()));
    const endpoint = `http://127.0.0.1:${address.port}`;
    const child = spawn(process.execPath, ["scripts/jarvis-broker.ts"], {
      stdio: "ignore", windowsHide: true,
      env: {
        NODE_ENV: "test", PATH: process.env.PATH, SystemRoot: process.env.SystemRoot,
        NODE_OPTIONS: process.env.NODE_OPTIONS,
        JARVIS_BROKER_HOST: "127.0.0.1", JARVIS_BROKER_PORT: String(address.port),
        JARVIS_OWNER_TOKEN: token, JARVIS_DB_PATH: brokerPath, JARVIS_COMPASS_DB_PATH: compassPath,
      },
    });
    t.after(async () => {
      if (child.exitCode === null && child.signalCode === null) {
        const exited = once(child, "exit");
        child.kill();
        await exited;
      }
      await rm(root, { recursive: true, force: true });
    });
    const headers = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
    let started = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      const response = await fetch(endpoint + "/health", { signal: AbortSignal.timeout(500) }).catch(() => null);
      if (response?.ok) { started = true; break; }
      await delay(50);
    }
    assert.ok(started);
    const body = JSON.stringify({ text: "端末の状態を確認して", idempotencyKey });
    const work = endpoint + "/api/jarvis/admin/work";
    const send = (requestHeaders: Record<string, string>) =>
      fetch(work, { method: "POST", headers: requestHeaders, body, signal: AbortSignal.timeout(2500) });
    assert.equal((await send({ "Content-Type": "application/json" })).status, 401);
    const response = await send(headers);
    const result = await response.json();
    assert.equal(result.action, reachable ? "DEVICE_ACTION" : "DEVICE_STATUS_OBSERVATION");
    assert.equal(response.status, reachable ? 202 : 200);
    assert.equal(result.executionScheduled, reachable);
    assert.equal(result.goalId, null);
    const readState = () => fetch(endpoint + "/api/jarvis/admin/state", { headers, signal: AbortSignal.timeout(2500) }).then(data => data.json());
    const workerPost = (nodeId: string, path: string, input: Record<string, unknown> = {}) => {
      const body = JSON.stringify(input);
      const unsigned = { nodeId, path, method: "POST", timestamp: new Date().toISOString(),
        nonce: randomBytes(16).toString("hex"), bodySha256: createHash("sha256").update(body).digest("hex") };
      return fetch(endpoint + path, { method: unsigned.method, body, signal: AbortSignal.timeout(2500), headers: {
        "Content-Type": "application/json", "X-Jarvis-Node-Id": nodeId, "X-Jarvis-Timestamp": unsigned.timestamp,
        "X-Jarvis-Nonce": unsigned.nonce, "X-Jarvis-Body-Sha256": unsigned.bodySha256,
        "X-Jarvis-Signature": sign(null, Buffer.from(canonicalWorkerRequest(unsigned)), keys.privateKey).toString("base64"),
      } });
    };
    const nextPath = "/api/jarvis/worker/next";
    if (notification && previous) {
      const poll = await workerPost("notification-worker", nextPath);
      assert.equal(poll.status, 200);
      assert.equal((await poll.json()).task?.id, notification.id);
      assert.match(result.message, /期限/u);
      const snapshot = await readState();
      assert.equal(snapshot.tasks.find((task: { id: string }) => task.id === previous.id)?.status, "cancelled");
    } else if (previous) {
      assert.match(result.message, scenario === "expired" ? /期限/u : /応答できるAndroid端末はありません/u);
      const poll = await workerPost(scenario === "expired" ? "android-expired-request" : "android-stale", nextPath);
      assert.equal(poll.status, 200);
      assert.equal((await poll.json()).task, null);
      assert.deepEqual((await readState()).tasks.map((task: { id: string }) => task.id), [previous.id]);
      const replay = await send(headers);
      assert.equal(replay.status, 200);
      assert.equal((await replay.json()).executionScheduled, false);
    } else if (!reachable) {
      assert.match(result.message, /応答できるAndroid端末はありません.*登録1台/u);
      assert.equal(result.task, undefined);
      assert.equal((await readState()).tasks.length, 0);
    } else {
      const stale = await workerPost("android-stale", nextPath);
      assert.equal(stale.status, 200);
      assert.equal((await stale.json()).task, null);
      const fresh = await workerPost("android-fresh", nextPath);
      assert.equal(fresh.status, 200);
      const { task: assigned } = await fresh.json();
      assert.equal(assigned?.id, result.task.id);
      assert.equal(assigned?.status, "running");
      const completed = await workerPost("android-fresh", "/api/jarvis/worker/result", { taskId: assigned.id, ok: true });
      assert.equal(completed.status, 200);
      assert.deepEqual((await readState()).tasks.map((task: { id: string; status: string }) => [task.id, task.status]), [[assigned.id, "completed"]]);
      const replay = await send(headers);
      assert.equal(replay.status, 200);
      const replayed = await replay.json();
      assert.equal(replayed.task.id, assigned.id);
      assert.equal(replayed.executionScheduled, false);
    }
    const restored = new CompassStore(compassPath);
    try {
      assert.deepEqual(restored.getGoal(), originalGoal);
    } finally {
      restored.close();
    }
  });
}
