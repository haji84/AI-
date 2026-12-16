import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";

import { exportMemorySyncEnvelope, importMemorySyncEnvelope, GaiMemoryContextSource } from "../src/gai/memory-integration.ts";
import { rankMemory } from "../src/gai/memory-search.ts";
import { PersistentMemoryStore, type MemoryInput } from "../src/gai/memory-store.ts";

async function isolated(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "gai-memory-v11-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "memory.json");
  return { file, store: new PersistentMemoryStore(file) };
}

function entry(id: string, content = id, confidence = 0.9): MemoryInput {
  return { id, content, confidence, kind: "semantic", tags: ["test", id] };
}

test("negated safety constraints are not negative search terms in the Goal collector", async t => {
  const { store } = await isolated(t);
  await store.upsert(entry("budget", "研究費の上限はゼロ円"));
  for (const constraint of ["外部送信禁止", "no external API"]) {
    const goal = { title: "研究費の上限はいくら？", successCriteria: ["回答"], constraints: [constraint] };
    const result = await new GaiMemoryContextSource(store).collect({ goal });
    assert.match(JSON.stringify(result), /研究費の上限はゼロ円/);
  }
});

test("polite affirmative and negative questions prefer the matching polarity", async t => {
  const { store } = await isolated(t);
  await store.upsert(entry("negative", "温室の扉を施錠しない", 1));
  await store.upsert(entry("positive", "温室の扉を施錠する", 0.7));
  assert.equal((await store.query({ text: "温室の扉を施錠しますか？" }))[0]?.id, "positive");
  assert.equal((await store.query({ text: "温室の扉を施錠しませんか？" }))[0]?.id, "negative");
});

async function worker(t: TestContext, file: string, action: { input?: MemoryInput; queries?: string[]; crash?: boolean }) {
  const child = fork(new URL("./fixtures/gai-memory-v11-worker.mjs", import.meta.url), [file, JSON.stringify(action)],
    { execArgv: [], silent: true, timeout: 15000 });
  let out = "", err = "";
  child.stdout!.setEncoding("utf8").on("data", chunk => { out += chunk; });
  child.stderr!.setEncoding("utf8").on("data", chunk => { err += chunk; });
  const closed = once(child, "close");
  t.after(() => { if (child.exitCode === null) child.kill(); });
  // Both processes have loaded one shared snapshot before either may write.
  assert.equal(await Promise.race([once(child, "message").then(([msg]) => msg), closed.then(() => err)]), "ready");
  return async () => {
    child.send("go");
    const [code] = await closed;
    assert.equal(code, action.crash ? 73 : 0, err);
    return out;
  };
}

const corrected = "研究費の上限はゼロ円";

test("M-01: Japanese correction survives a process restart, unrelated questions abstain", async t => {
  const { file, store } = await isolated(t);
  await store.upsert(entry("noise", "動画の素材は四秒", 1));
  await store.upsert(entry("budget", "研究費の上限は千円"));
  await store.upsert(entry("budget", corrected));
  const queries = [corrected, "研究費", "研究費の上限はいくら？", "天気"];
  const ask = await worker(t, file, { queries });
  const start = performance.now();
  const actual = JSON.parse(await ask());
  t.diagnostic(JSON.stringify({ queries, actual, elapsedMs: performance.now() - start }));
  assert.deepEqual(actual, ["budget", "budget", "budget", null]);
});

test("M-01: unfiltered list, IDs, tags, deletion and independent owner/project paths", async t => {
  const { file, store } = await isolated(t);
  for (const other of ["same-owner-other-project", "other-owner-same-project"]) {
    await new PersistentMemoryStore(file + other).upsert(entry(other, corrected, 1));
  }
  await store.upsert(entry("local", corrected));
  await store.upsert(entry("note", "unrelated", 1));
  assert.deepEqual((await store.query()).map(r => r.id), ["note", "local"]);
  assert.deepEqual((await store.query({ tags: ["local"] })).map(r => r.id), ["local"]);
  assert.deepEqual((await store.query({ text: corrected })).map(r => r.id), ["local"]);
  assert.equal((await store.get("local"))?.content, corrected);
  assert.equal(await store.remove("local"), true);
  assert.equal(await new PersistentMemoryStore(file).get("local"), null);
  assert.deepEqual(await store.query({ text: corrected }), []);
});

test("M-01 held-out: different topic, polarity, English, width and unknowns", async t => {
  const { store } = await isolated(t);
  await store.upsert(entry("negative", "温室の扉を施錠しない", 1));
  await store.upsert(entry("positive", "温室の扉を施錠する", 0.7));
  await store.upsert(entry("ordinary", "展示会の集合時刻は正午", 0.6));
  await store.upsert(entry("latin", "Quarterly project status", 0.6));
  const queries = ["展示会", "集合時刻はいつ？", "扉を施錠する？", "施錠しない", "ＱＵＡＲＴＥＲＬＹ", "project", "projectile", "彗星の周期は何年？"];
  const actual = [];
  const start = performance.now();
  for (const text of queries) actual.push((await store.query({ text }))[0]?.id ?? null);
  t.diagnostic(JSON.stringify({ queries, actual, elapsedMs: performance.now() - start }));
  assert.deepEqual(actual, ["ordinary", "ordinary", "positive", "negative", "latin", "latin", null, null]);
});

for (const order of ["AB", "BA", "simultaneous"]) {
  test("M-02 independent processes retain different IDs: " + order, async t => {
    const { file } = await isolated(t);
    const [a, b] = await Promise.all([worker(t, file, { input: entry("A") }), worker(t, file, { input: entry("B") })]);
    if (order === "AB") { await a(); await b(); }
    else if (order === "BA") { await b(); await a(); }
    else await Promise.all([a(), b()]);
    assert.deepEqual((await new PersistentMemoryStore(file).query()).map(r => r.id).sort(), ["A", "B"]);
  });
}

test("M-02 simultaneous cross-process corrections yield one durable winner and a visible conflict", async t => {
  const { file, store } = await isolated(t);
  await store.upsert(entry("x", "original"));
  const [a, b] = await Promise.all(["left", "right"].map(content => worker(t, file, { input: entry("x", content) })));
  const results = await Promise.all([a(), b()]);
  assert.equal(results.filter(r => r === "conflict").length, 1);
  assert.equal((await new PersistentMemoryStore(file).get("x"))?.content, results.find(r => r !== "conflict"));
});

test("M-02 stale reads and query touches cannot silently authorize an overwrite or delete", async t => {
  const { file, store } = await isolated(t);
  await store.upsert(entry("x", "old"));
  const stale = new PersistentMemoryStore(file);
  await stale.load();
  await store.upsert(entry("x", "current"));
  assert.equal((await stale.query())[0]?.content, "current");
  await stale.upsert(entry("unrelated"));
  await assert.rejects(stale.upsert(entry("x", "delayed")), /conflict/);
  await assert.rejects(stale.remove("x"), /conflict/);
  await stale.load();
  await stale.upsert(entry("x", "reviewed"));
  assert.equal((await store.get("x"))?.content, "reviewed");
});

test("M-02 deleted values stay deleted across stale writers, delayed sync and restoring a snapshot", async t => {
  const { store, file } = await isolated(t);
  await store.upsert(entry("gone", "obsolete"));
  const delayed = await exportMemorySyncEnvelope(store);
  const stale = new PersistentMemoryStore(file);
  await stale.load();
  await store.remove("gone");
  await assert.rejects(stale.upsert(entry("gone", "return")), /conflict/);
  const restored = new PersistentMemoryStore(file + ".restore");
  await importMemorySyncEnvelope(restored, await exportMemorySyncEnvelope(new PersistentMemoryStore(file)));
  delayed.records.unshift({ ...delayed.records[0], id: "partial" });
  for (const target of [new PersistentMemoryStore(file), restored]) {
    await assert.rejects(importMemorySyncEnvelope(target, delayed), /conflict/);
    assert.deepEqual(await target.query(), []);
  }
});

test("M-02: an unsigned deletion cannot erase a peer's live record", async t => {
  const { file, store } = await isolated(t);
  await store.upsert(entry("x"));
  const peer = new PersistentMemoryStore(file + ".peer");
  await importMemorySyncEnvelope(peer, await exportMemorySyncEnvelope(store));
  await store.remove("x");
  const deleted = await exportMemorySyncEnvelope(store);
  await assert.rejects(importMemorySyncEnvelope(peer, deleted), /conflict/);
  assert.equal((await peer.get("x"))?.content, "x");
});

test("M-02 crash before commit preserves legacy v1 and permits the next writer", async t => {
  const { file, store } = await isolated(t);
  const original = JSON.stringify({ version: 1, records: [{ ...entry("first"), createdAt: new Date().toISOString() }] });
  await writeFile(file, original);
  await (await worker(t, file, { input: entry("uncommitted"), crash: true }))();
  assert.equal(await readFile(file, "utf8"), original);
  await store.upsert(entry("second"));
  const restored = new PersistentMemoryStore(file);
  assert.deepEqual((await restored.query()).map(r => r.id).sort(), ["first", "second"]);
});

test("M-02 multi-record working replacement is all-or-nothing, including conflicts", async t => {
  const { store, file } = await isolated(t);
  await store.replaceWorkingSet([entry("old")]);
  const stale = new PersistentMemoryStore(file);
  await stale.load();
  await assert.rejects(store.replaceWorkingSet([entry("new"), entry("invalid", " ")]), /content/);
  assert.deepEqual((await new PersistentMemoryStore(file).query()).map(r => r.id), ["old"]);
  await store.replaceWorkingSet([entry("new")]);
  await assert.rejects(stale.replaceWorkingSet([entry("different")]), /conflict/);
  assert.deepEqual((await new PersistentMemoryStore(file).query()).map(r => r.id), ["new"]);
});

test("M-02 unchanged timestamps and ABA cannot hide a conflicting edit", async t => {
  const { file, store } = await isolated(t);
  const first = await store.upsert(entry("x", "same"));
  const stale = new PersistentMemoryStore(file);
  await stale.get("x");
  await store.upsert({ ...first, content: "middle" });
  await store.upsert(first);
  await assert.rejects(stale.upsert({ ...first, content: "late" }), /conflict/);
});

test("M-02 same-instance concurrent writes preserve different IDs, conflicting corrections are rejected", async t => {
  const { file, store } = await isolated(t);
  await Promise.all([store.upsert(entry("a")), store.upsert(entry("b"))]);
  const outcomes = await Promise.allSettled([store.upsert(entry("a", "one")), store.upsert(entry("a", "two"))]);
  assert.equal(outcomes.filter(r => r.status === "rejected" && /conflict/.test(String(r.reason))).length, 1);
  assert.deepEqual((await new PersistentMemoryStore(file).query()).map(r => r.id).sort(), ["a", "b"]);
});

test("M-02 invalid snapshots fail closed and an unsuccessful save cannot pollute a later commit", async t => {
  const { file, store } = await isolated(t);
  await store.upsert(entry("x"));
  const original = await readFile(file, "utf8");
  await writeFile(file, JSON.stringify({ version: 2, records: [] }));
  await assert.rejects(store.upsert(entry("should-not-commit")));
  await writeFile(file, original);
  await store.upsert(entry("y"));
  assert.equal(await new PersistentMemoryStore(file).get("should-not-commit"), null);
});

test("M-01: a shared attribute cannot substitute for the Japanese subject", () => {
  const score = rankMemory({ text: "印刷費の上限はいくら？" });
  assert.equal(score({ content: "参加費の上限は二百円", confidence: 1, tags: [] }), null);
  assert.ok(score({ content: "印刷費の上限は五百円", confidence: 0.5, tags: [] }));
});
