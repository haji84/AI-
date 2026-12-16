import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultConversationMeta, hasOwnerActivity, mergePendingOwnerFallback, withPendingOwnerFallback, yesterdayChat,
  type PersistedChatMessage,
} from "../src/app/chat-memory.ts";

const day = "2026-12-16";
const now = new Date("2026-12-16T15:00:01Z");
const owner: PersistedChatMessage = {
  id: "start", role: "owner", text: "決定 研究費は千円", createdAt: "2026-12-15T15:00:00Z",
};
const correction = { ...owner, id: "current", text: "訂正 研究費はゼロ円", createdAt: "2026-12-16T15:00:00Z" };

test("JST activity requires the owner's substantive message, independent of issue metadata", () => {
  assert.ok(hasOwnerActivity([owner], day));
  assert.ok(hasOwnerActivity([{ ...owner, createdAt: "2026-12-16T23:59:59.999+09:00" }], day));
  assert.equal(hasOwnerActivity([
    { ...owner, createdAt: "2026-12-15T14:59:59Z" }, correction,
    { ...owner, role: "system" }, { ...owner, role: "ai" },
    { ...owner, createdAt: "invalid" }, { ...owner, text: "昨日の続き" }, { ...owner, text: " " },
  ], day), false);
});

test("pending correction after midnight survives lookup without modifying the bridge, source or stop", () => {
  const state = withPendingOwnerFallback(defaultConversationMeta(), correction);
  const initial = JSON.stringify(state);
  const hold = { ...owner, id: "hold", text: "停止　公開は承認待ち" };
  const history = mergePendingOwnerFallback(state, [owner, hold]);
  const result = yesterdayChat(history, day, now);
  assert.deepEqual(result?.active, [hold, correction]);
  assert.equal(result?.correction?.id, correction.id);
  assert.equal(result?.status?.id, hold.id);
  assert.equal(JSON.stringify(state), initial);
  assert.equal(history[0].id, owner.id);
});

test("wrong day, future owner updates, and untrusted corrections cannot supersede the owner", () => {
  assert.equal(yesterdayChat([owner], "2026-12-15", now), null);
  assert.throws(() => yesterdayChat([owner, { ...correction, createdAt: "2026-12-17T00:00:00Z" }], day, now));
  const result = yesterdayChat([owner, { ...correction, role: "ai" }], day, now);
  assert.equal(result?.correction, undefined);
  assert.equal(result?.active[0].id, owner.id);
});
