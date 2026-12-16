import { rankMemory } from "../gai/memory-search.ts";
import { isYesterdayContinuation, japanDay, previousJapanDay } from "../jarvis/yesterday.ts";

export { isYesterdayContinuation };

export type ChatMemory = {
  correctionSources?: Pick<PersistedChatMessage, "id" | "createdAt" | "text">[];
  decisions: string[];
  constraints: string[];
  unfinished: string[];
  references: string[];
};

export type PersistedChatMessage = {
  id: string;
  role: "owner" | "ai" | "system";
  text: string;
  meta?: string;
  createdAt: string;
  attachments?: Array<{ name: string; type: string; size: number; pathname?: string }>;
};

export type ChatGithubBridgeState = {
  pendingOwnerMessageId: string | null;
  pendingAt: string | null;
  lastAiMessageId: string | null;
  lastSyncedAt: string | null;
  pendingOwnerPayload?: PersistedChatMessage | null;
};

export type ConversationMeta = {
  version: 1;
  pinned: boolean;
  project: string | null;
  memory: ChatMemory;
  githubBridge?: ChatGithubBridgeState;
};

const META_START = "<!-- ai-chat-conversation:v1\n";
const META_END = "\n-->";
const ENTRY_START = "<!-- ai-chat-entry:v1\n";
const ENTRY_END = "\n-->";

function defaultGithubBridge(): ChatGithubBridgeState {
  return { pendingOwnerMessageId: null, pendingAt: null, lastAiMessageId: null, lastSyncedAt: null, pendingOwnerPayload: null };
}

function normalizedGithubBridge(meta: ConversationMeta): ChatGithubBridgeState {
  return { ...defaultGithubBridge(), ...(meta.githubBridge ?? {}) };
}

export function defaultConversationMeta(): ConversationMeta {
  return {
    version: 1,
    pinned: false,
    project: null,
    memory: { decisions: [], constraints: [], unfinished: [], references: [] },
    githubBridge: defaultGithubBridge(),
  };
}

function bounded(values: string[], value: string, limit = 16): string[] {
  const clean = value.replace(/\s+/g, " ").trim().slice(0, 240);
  if (!clean) return values;
  return [clean, ...values.filter((item) => item !== clean)].slice(0, limit);
}

export function isAiReplyForPending(message: PersistedChatMessage, pendingOwnerMessageId: string | null, pendingAt: string | null): boolean {
  if (message.role !== "ai" || !message.id || !message.text.trim()) return false;
  // Older clients persisted global command snapshots as AI messages with this metadata.
  if (/^状態:[\s\S]*\/\s*リスク:[\s\S]*\/\s*Human Gate:/.test(message.meta ?? "")) return false;
  const correlation = message.meta?.match(/(?:^|\s)pending-owner-message-id:([^\s]+)/)?.[1];
  if (correlation && correlation !== pendingOwnerMessageId) return false;
  if (pendingAt) {
    const requestedAt = Date.parse(pendingAt);
    const repliedAt = Date.parse(message.createdAt);
    if (!Number.isFinite(requestedAt) || !Number.isFinite(repliedAt) || repliedAt < requestedAt) return false;
  }
  return true;
}

export function findAiReplyAfterPending(pending: PersistedChatMessage, messages: PersistedChatMessage[]): PersistedChatMessage | null {
  const index = messages.findIndex((message) => message.role === "owner" && message.id === pending.id);
  if (index < 0) return null;
  for (const message of messages.slice(index + 1)) {
    if (message.role === "owner") break;
    if (isAiReplyForPending(message, pending.id, pending.createdAt)) return message;
  }
  return null;
}

// Only an explicit, single-topic owner correction supersedes a factual value.
// Do not infer permission changes or rewrite history, constraints or references.
function fact(text: string) {
  const value = text.trim();
  if (value.length > 240 || /[?!？！\n]|[。；;].+|今回|一時|仮に|条件|制約|禁止|しない|必須|承認|許可|権限|停止|無断|must|never/i.test(value)) return;
  const match = /^(?:(決定|訂正)[\s:：]+)?([^は。]{1,80})は(.+?)。?$/u.exec(value);
  if (!match || !match[3].trim() || /は|ですか$/.test(match[3])) return;
  return { topic: match[2].trim(), correction: match[1] === "訂正" };
}

function activeMessages(messages: PersistedChatMessage[]) {
  const corrected = new Map<string, string>();
  const active = messages.slice().reverse().filter(message => {
    const item = fact(message.text);
    if (!item) return true;
    if (corrected.has(item.topic)) return false;
    if (message.role === "owner" && item.correction) corrected.set(item.topic, message.text.trim());
    return true;
  }).reverse();
  return { active, corrected };
}

// The authenticated history reader verifies authorship before this projection.
// A later correction may supersede yesterday's only fact, but not its activity.
export function hasOwnerActivity(messages: PersistedChatMessage[], day: string) {
  return messages.some(m => m.role === "owner" && m.text.trim() && !isYesterdayContinuation(m.text)
    && japanDay(m.createdAt) === day);
}

export function yesterdayChat(messages: PersistedChatMessage[], day: string, now: Date) {
  if (!Number.isFinite(now.getTime()) || day !== previousJapanDay(now) || !hasOwnerActivity(messages, day)) return null;
  if (messages.some(m => !japanDay(m.createdAt) || (m.role === "owner" && Date.parse(m.createdAt) > now.getTime()))) {
    throw new Error("発言の日時を確認できません。履歴から会話を確認してください。");
  }
  const { active } = activeMessages([...messages].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)));
  const recent = active.filter(m => m.role === "owner").reverse();
  const correction = recent.find(m => fact(m.text)?.correction);
  const status = recent.find(m => /^(?:未完了|残り|次に|次は|保留|中断|停止|承認待ち|完了|中止|取消|解決|todo\b|done\b)/i.test(m.text.trim()));
  return { active, correction, status };
}

export function searchChatMemory(messages: PersistedChatMessage[], text: string) {
  if (!text.trim()) return [];
  const score = rankMemory({ text });
  return activeMessages(messages).active.reverse().flatMap(message => {
    if (message.role !== "owner") return [];
    const rank = score({ content: message.text, tags: [], confidence: 1 });
    return rank === null ? [] : [{ message, rank, question: /[?？]\s*$/.test(message.text) }];
  }).sort((a, b) => Number(a.question) - Number(b.question) || b.rank - a.rank).map(x => x.message);
}

export function evolveMemory(meta: ConversationMeta, message: PersistedChatMessage): ConversationMeta {
  const memory = { ...meta.memory };
  const text = message.text.replace(/\s+/g, " ").trim();
  const item = message.role === "owner" ? fact(message.text) : undefined;
  if (item?.correction) {
    memory.decisions = bounded(memory.decisions.filter(old => fact(old)?.topic !== item.topic), text);
  } else if (/(決定|採用|これでいく|方針|確定|decided|decision)/i.test(text)) memory.decisions = bounded(memory.decisions, text);
  if (/(条件|制約|禁止|しない|必須|追加料金なし|must|constraint|never)/i.test(text)) memory.constraints = bounded(memory.constraints, text);
  if (/(未完了|次に|次は|残り|待ち|進める|todo|next|pending)/i.test(text)) memory.unfinished = bounded(memory.unfinished, text);
  const refs = text.match(/(?:Issue|PR)\s*#\d+|https?:\/\/[^\s)]+/gi) ?? [];
  for (const ref of refs) memory.references = bounded(memory.references, ref, 24);
  for (const attachment of message.attachments ?? []) memory.references = bounded(memory.references, `file:${attachment.name}`, 24);

  let githubBridge = { ...normalizedGithubBridge(meta) };
  if (message.role === "owner") {
    githubBridge = { ...githubBridge, pendingOwnerMessageId: message.id, pendingAt: message.createdAt };
  } else if (isAiReplyForPending(message, githubBridge.pendingOwnerMessageId, githubBridge.pendingAt ?? githubBridge.lastSyncedAt)
    && (!githubBridge.pendingOwnerMessageId || message.id !== githubBridge.lastAiMessageId)) {
    githubBridge = {
      pendingOwnerMessageId: null,
      pendingAt: null,
      lastAiMessageId: message.id,
      lastSyncedAt: message.createdAt,
      pendingOwnerPayload: null,
    };
  }

  return { ...meta, memory, githubBridge };
}

export function withPendingOwnerFallback(meta: ConversationMeta, message: PersistedChatMessage): ConversationMeta {
  const next = evolveMemory(meta, message);
  // Acknowledgement clears the dispatch payload. Keep a minimal source for
  // body-only corrections, without retaining attachments or scheduling a retry.
  const item = fact(message.text);
  if (message.role === "owner" && item?.correction) {
    const prior = next.memory.correctionSources ?? [];
    next.memory.correctionSources = [
      { id: message.id, text: message.text.trim(), createdAt: message.createdAt },
      ...prior.filter(x => fact(x.text)?.topic !== item.topic),
    ].slice(0, 16);
  }
  return {
    ...next,
    githubBridge: {
      ...normalizedGithubBridge(next),
      pendingOwnerPayload: message.role === "owner" ? message : null,
    },
  };
}

export function mergePendingOwnerFallback(meta: ConversationMeta, messages: PersistedChatMessage[]): PersistedChatMessage[] {
  const bridge = normalizedGithubBridge(meta);
  const fallback = bridge.pendingOwnerPayload;
  const known = new Set(messages.filter(m => m.role === "owner").map(m => m.id));
  const extra: PersistedChatMessage[] = [];
  if (fallback?.role === "owner" && fallback.id && fallback.text && fallback.createdAt && !known.has(fallback.id)) {
    extra.push(fallback);
    known.add(fallback.id);
  }
  for (const source of (meta.memory.correctionSources ?? []).slice().reverse()) {
    if (known.has(source.id)) continue;
    extra.push({ ...source, role: "owner" });
    known.add(source.id);
  }
  return extra.length ? [...messages, ...extra].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) : messages;
}

export function encodeConversationBody(meta: ConversationMeta): string {
  const githubBridge = normalizedGithubBridge(meta);
  const normalized = { ...meta, githubBridge };
  const bridgeStatus = githubBridge.pendingOwnerMessageId ? "pending" : "synced";
  const pendingId = githubBridge.pendingOwnerMessageId ?? "none";
  return `${META_START}${JSON.stringify(normalized)}${META_END}\n\nAI会社コントロールセンターの長期会話記憶。本文のJSONはUI/APIから管理します。\n\nCHATGPT-GITHUB-BRIDGE: ${bridgeStatus}\npending-owner-message-id: ${pendingId}`;
}

export function decodeConversationBody(body: string | null | undefined): ConversationMeta {
  if (!body) return defaultConversationMeta();
  const start = body.indexOf(META_START);
  if (start < 0) return defaultConversationMeta();
  const end = body.indexOf(META_END, start + META_START.length);
  if (end < 0) return defaultConversationMeta();
  try {
    const value = JSON.parse(body.slice(start + META_START.length, end)) as Partial<ConversationMeta>;
    const base = defaultConversationMeta();
    const bridge = value.githubBridge && typeof value.githubBridge === "object" ? value.githubBridge : defaultGithubBridge();
    const pendingOwnerPayload = bridge.pendingOwnerPayload && typeof bridge.pendingOwnerPayload === "object"
      && bridge.pendingOwnerPayload.role === "owner"
      && typeof bridge.pendingOwnerPayload.id === "string"
      && typeof bridge.pendingOwnerPayload.text === "string"
      && typeof bridge.pendingOwnerPayload.createdAt === "string"
      ? bridge.pendingOwnerPayload
      : null;
    return {
      version: 1,
      pinned: value.pinned === true,
      project: typeof value.project === "string" && value.project.trim() ? value.project.trim().slice(0, 80) : null,
      memory: {
        ...(Array.isArray(value.memory?.correctionSources) ? {
          correctionSources: value.memory.correctionSources.slice(0, 16).flatMap(source => {
            if (typeof source?.text !== "string" || !fact(source.text)?.correction ||
                typeof source.id !== "string" || !source.id || source.id.length > 128 ||
                typeof source.createdAt !== "string" || !Number.isFinite(Date.parse(source.createdAt))) return [];
            return [{ id: source.id, createdAt: source.createdAt, text: source.text.trim() }];
          }),
        } : {}),
        decisions: Array.isArray(value.memory?.decisions) ? value.memory!.decisions.filter((x): x is string => typeof x === "string").slice(0, 16) : base.memory.decisions,
        constraints: Array.isArray(value.memory?.constraints) ? value.memory!.constraints.filter((x): x is string => typeof x === "string").slice(0, 16) : base.memory.constraints,
        unfinished: Array.isArray(value.memory?.unfinished) ? value.memory!.unfinished.filter((x): x is string => typeof x === "string").slice(0, 16) : base.memory.unfinished,
        references: Array.isArray(value.memory?.references) ? value.memory!.references.filter((x): x is string => typeof x === "string").slice(0, 24) : base.memory.references,
      },
      githubBridge: {
        pendingOwnerMessageId: typeof bridge.pendingOwnerMessageId === "string" ? bridge.pendingOwnerMessageId : null,
        pendingAt: typeof bridge.pendingAt === "string" ? bridge.pendingAt : null,
        lastAiMessageId: typeof bridge.lastAiMessageId === "string" ? bridge.lastAiMessageId : null,
        lastSyncedAt: typeof bridge.lastSyncedAt === "string" ? bridge.lastSyncedAt : null,
        pendingOwnerPayload,
      },
    };
  } catch {
    return defaultConversationMeta();
  }
}

export function encodeChatComment(message: PersistedChatMessage): string {
  const safe = { ...message, text: message.text.slice(0, 8000), meta: message.meta?.slice(0, 1000) };
  const bridgeLine = message.role === "owner"
    ? `\n\nCHATGPT-GITHUB-BRIDGE-MESSAGE: pending:${message.id}`
    : message.role === "ai"
      ? `\n\nCHATGPT-GITHUB-BRIDGE-MESSAGE: ai:${message.id}`
      : "";
  return `${ENTRY_START}${JSON.stringify(safe)}${ENTRY_END}\n\n${message.role === "owner" ? "**あなた**" : message.role === "ai" ? "**AI会社**" : "**システム**"}: ${message.text}${bridgeLine}`;
}

export function decodeChatComment(body: string | null | undefined): PersistedChatMessage | null {
  if (!body) return null;
  const start = body.indexOf(ENTRY_START);
  const end = body.indexOf(ENTRY_END, start + ENTRY_START.length);
  if (start < 0 || end < 0) return null;
  try {
    const value = JSON.parse(body.slice(start + ENTRY_START.length, end)) as Partial<PersistedChatMessage>;
    if (typeof value.id !== "string" || !value.id || typeof value.createdAt !== "string" || !value.createdAt ||
        typeof value.text !== "string" || !value.text || !["owner", "ai", "system"].includes(value.role ?? "")) return null;
    return value as PersistedChatMessage;
  } catch {
    return null;
  }
}

export function buildMemoryContext(meta: ConversationMeta, messages: PersistedChatMessage[]): string {
  const { active, corrected } = activeMessages(messages);
  // A pending body fallback can be newer than the last synchronized comment.
  const decisions = meta.memory.decisions.map(text => {
    const item = fact(text);
    if (item?.correction && !messages.some(m => m.role === "owner" && m.text.trim() === text)) {
      corrected.set(item.topic, text);
    }
    return item ? corrected.get(item.topic) ?? text : text;
  });
  const recent = active.filter(m => {
    const item = fact(m.text);
    return !item || !corrected.has(item.topic) || corrected.get(item.topic) === m.text.trim();
  }).slice(-12).map((m) => `${m.role}: ${m.text.replace(/\s+/g, " ").slice(0, 600)}`);
  const sections = [
    meta.project ? `Project: ${meta.project}` : "",
    decisions.length ? `Decisions: ${[...new Set(decisions)].join(" | ")}` : "",
    meta.memory.constraints.length ? `Constraints: ${meta.memory.constraints.join(" | ")}` : "",
    meta.memory.unfinished.length ? `Unfinished: ${meta.memory.unfinished.join(" | ")}` : "",
    meta.memory.references.length ? `References: ${meta.memory.references.join(" | ")}` : "",
    recent.length ? `Recent conversation:\n${recent.join("\n")}` : "",
  ].filter(Boolean);
  return sections.join("\n").slice(0, 12000);
}
