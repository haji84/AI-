import assert from "node:assert/strict";
import test from "node:test";
import * as chat from "../src/app/chat-memory.ts";
import { readChatHistory } from "../src/app/chat-history.ts";
import type { PersistedChatMessage } from "../src/app/chat-memory.ts";

const owner = (id: string, text: string): PersistedChatMessage =>
  ({ id, text, role: "owner", createdAt: "2026-12-15T02:00:00.000Z" });
const rows = [owner("1", "決定 動画の素材は四秒"), owner("2", "決定 研究費の上限は千円"),
  owner("3", "訂正 研究費の上限はゼロ円")];

test("a body-only correction stays searchable with its source after acknowledgement and restart", () => {
  const backup = chat.withPendingOwnerFallback(meta(rows.slice(0, 2)), rows[2]);
  const ack = { ...owner("4", "記録しました"), role: "ai" as const, createdAt: "2026-12-15T02:01:00.000Z" };
  const saved = chat.decodeConversationBody(chat.encodeConversationBody(chat.evolveMemory(backup, ack)));
  assert.equal(saved.githubBridge!.pendingOwnerPayload, null);
  assert.equal(saved.githubBridge!.pendingOwnerMessageId, null);
  const restored = chat.mergePendingOwnerFallback(saved, [rows[1], ack]);
  assert.deepEqual(chat.searchChatMemory(restored, "研究費"), [rows[2]]);
  assert.deepEqual(chat.mergePendingOwnerFallback(saved, restored), restored);
  assert.doesNotMatch(chat.buildMemoryContext(saved, restored), /千円/);
});

test("later pages retain genuine corrections and reject a forged owner marker", async () => {
  const urls: string[] = [];
  const comment = (index: number, login = "Owner") => ({ user: { login }, body: chat.encodeChatComment(rows[index]) });
  const result = await readChatHistory("owner/test", 7, async url => {
    urls.push(url);
    if (urls.length === 1) return Response.json([comment(1)], { headers: { link: '<https://other.invalid/?page=2>; rel="next"' } });
    return Response.json([comment(2), comment(1, "other"), { body: chat.encodeChatComment(rows[1]) }]);
  });
  assert.equal(urls[1], "https://api.github.com/repos/owner/test/issues/7/comments?per_page=100&page=2");
  assert.deepEqual(result, rows.slice(1));
  assert.deepEqual(chat.searchChatMemory(result, "研究費"), [rows[2]]);
  await assert.rejects(readChatHistory("owner/test", 7, async () => Response.json([], {
    headers: { link: '<https://other.invalid/?page=1>; rel="next"' },
  })), /ページ/);
});
const meta = (messages: PersistedChatMessage[]) => chat.decodeConversationBody(
  chat.encodeConversationBody(messages.reduce(chat.evolveMemory, chat.defaultConversationMeta())));

test("reloading keeps owner correction active, retains source history and unrelated decisions", () => {
  const state = meta(rows);
  const context = chat.buildMemoryContext(state, rows);
  assert.doesNotMatch(context, /千円/);
  assert.match(context, /ゼロ円/);
  assert.match(context, /四秒/);
  assert.match(rows[1].text, /千円/);
  assert.doesNotMatch(state.memory.decisions.join(" "), /千円/);
  assert.doesNotMatch(chat.buildMemoryContext(meta(rows.slice(0, 2)), rows), /千円/);
});

test("lookup in the loaded conversation returns owner evidence and no irrelevant fallback", () => {
  const history = rows.map(row => chat.decodeChatComment(chat.encodeChatComment(row))!);
  for (const question of ["研究費の上限はゼロ円", "研究費", "研究費の上限はいくら？"]) {
    assert.deepEqual(chat.searchChatMemory(history, question).map(x => x.id), ["3"]);
    assert.deepEqual(chat.searchChatMemory([rows[0]], question), []);
  }
  assert.deepEqual(chat.searchChatMemory(history, "天気"), []);
  assert.deepEqual(chat.searchChatMemory(history, "  "), []);
  assert.deepEqual(chat.searchChatMemory([owner("x","研究費の上限は千円"), rows[2]],"研究費"),[rows[2]]);
});

test("AI text, tentative exceptions and different subjects cannot supersede an owner decision", () => {
  for (const other of [{ ...rows[2], role: "ai" as const }, owner("4", "訂正 研究費の上限はゼロ円？"),
    owner("5", "今回だけ 訂正 研究費の上限はゼロ円"), owner("6","訂正 参加費の上限はゼロ円")]) {
    const history = [...rows.slice(0, 2), other];
    assert.match(meta(history).memory.decisions.join(" "), /千円/);
    assert.ok(chat.searchChatMemory(history, "研究費").some(x => x.id === "2"));
  }
});

test("corrections never drop constraints or grant execution", () => {
  const history = [owner("1", "決定 外部送信は禁止"), owner("2", "訂正 外部送信は許可")];
  const state = meta(history);
  assert.match(chat.buildMemoryContext(state, history), /禁止/);
  assert.deepEqual(state.memory.constraints, ["決定 外部送信は禁止"]);
});

test("questions and AI echoes cannot displace newer owner facts after a correction", () => {
  const history = [rows[1], { ...owner("ai", "研究費の上限は千円です。"), role: "ai" as const },
    rows[2], owner("4", "研究費の上限はいくら？")];
  assert.doesNotMatch(chat.buildMemoryContext(meta(history), history), /千円/);
  assert.equal(chat.searchChatMemory(history, history[3].text)[0].id, "3");
  const newer = meta([...history, owner("5", "訂正 研究費の上限は百円")]);
  const context = chat.buildMemoryContext(newer, history);
  assert.match(context, /百円/);
  assert.doesNotMatch(context, /ゼロ円/);
  const newerHistory = [...history, owner("5", "訂正 研究費の上限は百円")];
  assert.doesNotMatch(chat.buildMemoryContext(meta(history), newerHistory), /ゼロ円/);
});
