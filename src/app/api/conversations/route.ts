import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  buildMemoryContext,
  decodeConversationBody,
  defaultConversationMeta,
  encodeChatComment,
  encodeConversationBody,
  evolveMemory,
  hasOwnerActivity,
  mergePendingOwnerFallback,
  withPendingOwnerFallback,
  type ConversationMeta,
  type PersistedChatMessage,
} from "../../chat-memory.ts";
import { isOwnerChatIssue, readChatHistory } from "../../chat-history.ts";
import { isYesterdayContinuation, japanDay, previousJapanDay } from "../../../jarvis/yesterday.ts";
import { OWNER_SESSION_COOKIE } from "../../owner-auth.ts";
import { verifyOwnerSessionAccess } from "../jarvis/broker.ts";

const CHAT_PREFIX = "[AI Chat] ";

async function ownerContext() {
  const ownerSecret = process.env.AI_COMPANY_OWNER_SECRET?.trim() || "";
  const githubToken = process.env.AI_COMPANY_GITHUB_TOKEN?.trim() || "";
  const repository = process.env.AI_COMPANY_GITHUB_REPOSITORY?.trim() || "haji84/AI-";
  if (!ownerSecret || !githubToken) return { error: NextResponse.json({ message: "操作機能の設定が不足しています" }, { status: 503 }) };
  const cookieStore = await cookies();
  if (!await verifyOwnerSessionAccess(ownerSecret, cookieStore.get(OWNER_SESSION_COOKIE)?.value)) {
    return { error: NextResponse.json({ message: "オーナー認証が必要です" }, { status: 401 }) };
  }
  return { githubToken, repository };
}

function headers(token: string) {
  return { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" };
}

async function githubError(response: Response, fallback: string): Promise<string> {
  const payload = await response.clone().json().catch(() => null) as { message?: string } | null;
  return `${fallback} (GitHub ${response.status}${payload?.message ? `: ${payload.message}` : ""})`;
}

async function createPendingContinuation(
  repository: string,
  token: string,
  conversation: { id: number; title: string },
  meta: ConversationMeta,
): Promise<number> {
  const response = await fetch(`https://api.github.com/repos/${repository}/issues`, {
    method: "POST",
    headers: headers(token),
    body: JSON.stringify({
      title: `${CHAT_PREFIX}${conversation.title}`.slice(0, 120),
      body: `${encodeConversationBody(meta)}\n\ncontinuation-of: #${conversation.id}`,
    }),
  });
  const issue = await response.json().catch(() => null) as { number?: number; message?: string } | null;
  if (!response.ok || !issue?.number) {
    throw new Error(issue?.message || await githubError(response, "pending継続会話の作成に失敗しました"));
  }
  return issue.number;
}

async function readConversation(repository: string, token: string, id: number) {
  const [issueResponse, commentMessages] = await Promise.all([
    fetch(`https://api.github.com/repos/${repository}/issues/${id}`, { headers: headers(token), cache: "no-store" }),
    readChatHistory(repository, id, url => fetch(url, { headers: headers(token), cache: "no-store" })),
  ]);
  if (!issueResponse.ok) throw new Error(await githubError(issueResponse, "会話Issueの取得に失敗しました"));
  const issue = await issueResponse.json() as { user?: { login?: string }; number: number; title: string; body?: string | null; created_at: string; updated_at: string };
  if (!isOwnerChatIssue(repository, issue) || !issue.title.startsWith(CHAT_PREFIX)) throw new Error("指定された会話はAI Chat会話ではありません");
  const meta = decodeConversationBody(issue.body);
  const messages = mergePendingOwnerFallback(meta, commentMessages);
  return {
    id: issue.number,
    title: issue.title.slice(CHAT_PREFIX.length),
    createdAt: issue.created_at,
    updatedAt: issue.updated_at,
    pinned: meta.pinned,
    project: meta.project,
    memory: meta.memory,
    githubBridge: meta.githubBridge,
    memoryContext: buildMemoryContext(meta, messages),
    messages,
  };
}

export async function GET(request: Request) {
  const context = await ownerContext();
  if ("error" in context) return context.error;
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id") || 0);
  try {
    const now = new Date();
    const day = url.searchParams.get("yesterday") === "1" ? previousJapanDay(now) : null;
    // GitHub's exclusive, second-resolution cursor must include midnight JST.
    const since = day ? `&since=${new Date(Date.parse(day + "T00:00:00+09:00") - 1000).toISOString()}` : "";
    const noStore = { headers: { "Cache-Control": "no-store" } };
    if (Number.isSafeInteger(id) && id > 0) {
      const detail = await readConversation(context.repository, context.githubToken, id);
      return NextResponse.json(day ? { ...detail, day, now: now.toISOString() } : detail, noStore);
    }
    const response = await fetch(`https://api.github.com/repos/${context.repository}/issues?state=all&sort=updated&direction=desc&per_page=100${since}`, { headers: headers(context.githubToken), cache: "no-store" });
    if (!response.ok) throw new Error(await githubError(response, "会話一覧の取得に失敗しました"));
    const issues = await response.json() as Array<{ user?: { login?: string }; number: number; title: string; body?: string | null; created_at: string; updated_at: string; pull_request?: unknown }>;
    const chats = issues.filter((issue) => isOwnerChatIssue(context.repository, issue) && issue.title.startsWith(CHAT_PREFIX));
    if (day) {
      // Never infer uniqueness from a partial list. Bound discovery to one
      // issue page and one recent comment page per eligible chat.
      const narrow = "候補を絞れません。履歴から会話を開いて「昨日の続き」をお試しください。";
      const eligible = chats.filter(issue => {
        const created = japanDay(issue.created_at);
        const updated = japanDay(issue.updated_at);
        if (!created || !updated) throw new Error(narrow);
        return created <= day && updated >= day;
      });
      if (eligible.length > 8 || /rel="next"/i.test(response.headers.get("link") ?? "")) throw new Error(narrow);
      const conversations = [];
      for (const issue of eligible) {
        const meta = decodeConversationBody(issue.body);
        const comments = await readChatHistory(context.repository, issue.number, async address => {
          const page = await fetch(address + since, { headers: headers(context.githubToken), cache: "no-store" });
          if (/rel="next"/i.test(page.headers.get("link") ?? "")) throw new Error(narrow);
          return page;
        });
        if (hasOwnerActivity(mergePendingOwnerFallback(meta, comments), day)) {
          conversations.push({ id: issue.number, title: issue.title.slice(CHAT_PREFIX.length), project: meta.project });
        }
      }
      return NextResponse.json({ day, conversations }, noStore);
    }
    const items = chats.map((issue) => {
      const meta = decodeConversationBody(issue.body);
      return { id: issue.number, title: issue.title.slice(CHAT_PREFIX.length), createdAt: issue.created_at, updatedAt: issue.updated_at, pinned: meta.pinned, project: meta.project, memory: meta.memory };
    }).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
    return NextResponse.json({ conversations: items }, noStore);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "会話の取得に失敗しました" }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const context = await ownerContext();
  if ("error" in context) return context.error;
  const payload = await request.json().catch(() => null) as Record<string, unknown> | null;
  const action = typeof payload?.action === "string" ? payload.action : "";
  const requested = action === "create" ? payload?.title : action === "message" && payload?.role === "owner" ? payload.text : null;
  if (typeof requested === "string" && isYesterdayContinuation(requested)) {
    return NextResponse.json({ message: "昨日の履歴は画面を更新してから開いてください。" }, { status: 409 });
  }
  try {
    if (action === "create") {
      const rawTitle = typeof payload?.title === "string" ? payload.title.trim() : "";
      const title = (rawTitle || "新しい会話").slice(0, 90);
      const project = typeof payload?.project === "string" && payload.project.trim() ? payload.project.trim().slice(0, 80) : null;
      const meta = { ...defaultConversationMeta(), project };
      const response = await fetch(`https://api.github.com/repos/${context.repository}/issues`, {
        method: "POST", headers: headers(context.githubToken), body: JSON.stringify({ title: `${CHAT_PREFIX}${title}`, body: encodeConversationBody(meta) }),
      });
      const issue = await response.json().catch(() => null) as { number?: number; message?: string } | null;
      if (!response.ok || !issue?.number) throw new Error(issue?.message || await githubError(response, "会話の作成に失敗しました"));
      return NextResponse.json({ id: issue.number, title, pinned: false, project, messages: [], memory: meta.memory, memoryContext: "" });
    }

    const id = Number(payload?.conversationId || 0);
    if (!Number.isInteger(id) || id < 1) return NextResponse.json({ message: "会話IDが不正です" }, { status: 400 });
    const conversation = await readConversation(context.repository, context.githubToken, id);

    if (action === "message") {
      const role = payload?.role;
      const text = typeof payload?.text === "string" ? payload.text.trim() : "";
      if (!text || !["owner", "ai", "system"].includes(String(role))) return NextResponse.json({ message: "会話メッセージが不正です" }, { status: 400 });
      const attachments = Array.isArray(payload?.attachments) ? payload.attachments.slice(0, 20).map((item) => {
        const value = item && typeof item === "object" ? item as Record<string, unknown> : {};
        return { name: String(value.name ?? "file").slice(0, 180), type: String(value.type ?? "application/octet-stream").slice(0, 160), size: Number(value.size ?? 0), pathname: typeof value.pathname === "string" ? value.pathname.slice(0, 300) : undefined };
      }) : undefined;
      const message: PersistedChatMessage = { id: randomUUID(), role: role as PersistedChatMessage["role"], text: text.slice(0, 8000), meta: typeof payload?.meta === "string" ? payload.meta.slice(0, 1000) : undefined, createdAt: new Date().toISOString(), attachments };
      const currentMeta: ConversationMeta = { version: 1, pinned: conversation.pinned, project: conversation.project, memory: conversation.memory, githubBridge: conversation.githubBridge };
      const comment = await fetch(`https://api.github.com/repos/${context.repository}/issues/${id}/comments`, { method: "POST", headers: headers(context.githubToken), body: JSON.stringify({ body: encodeChatComment(message) }) });

      let nextMeta: ConversationMeta;
      let storage: "comment" | "issue_body_fallback" | "continuation_issue_fallback" | "best_effort_comment" | "skipped" = "comment";
      let persistenceWarning: string | undefined;
      if (comment.ok) {
        nextMeta = evolveMemory(currentMeta, message);
      } else if (message.role === "owner") {
        nextMeta = withPendingOwnerFallback(currentMeta, message);
        storage = "issue_body_fallback";
        persistenceWarning = await githubError(comment, "Issue Comment保存に失敗したためIssue本文fallbackへ切替");
      } else {
        return NextResponse.json({ message, memory: currentMeta.memory, memoryContext: buildMemoryContext(currentMeta, conversation.messages), storage: "skipped", persistenceWarning: await githubError(comment, "補助メッセージ保存をスキップ") });
      }

      const patch = await fetch(`https://api.github.com/repos/${context.repository}/issues/${id}`, { method: "PATCH", headers: headers(context.githubToken), body: JSON.stringify({ body: encodeConversationBody(nextMeta) }) });
      if (!patch.ok) {
        const patchWarning = await githubError(patch, "会話状態PATCHに失敗");
        if (message.role === "owner") {
          const fallbackMeta = withPendingOwnerFallback(currentMeta, message);
          const continuationId = await createPendingContinuation(context.repository, context.githubToken, conversation, fallbackMeta);
          const nextMessages = mergePendingOwnerFallback(fallbackMeta, conversation.messages);
          return NextResponse.json({
            message,
            conversationId: continuationId,
            memory: fallbackMeta.memory,
            memoryContext: buildMemoryContext(fallbackMeta, nextMessages),
            storage: "continuation_issue_fallback",
            persistenceWarning: [persistenceWarning, patchWarning].filter(Boolean).join(" / "),
          });
        }
        const bestEffortMessages = comment.ok ? [...conversation.messages, message] : conversation.messages;
        return NextResponse.json({ message, memory: currentMeta.memory, memoryContext: buildMemoryContext(currentMeta, bestEffortMessages), storage: comment.ok ? "best_effort_comment" : "skipped", persistenceWarning: patchWarning });
      }
      const nextMessages = mergePendingOwnerFallback(nextMeta, [...conversation.messages, ...(storage === "comment" ? [message] : [])]);
      return NextResponse.json({ message, conversationId: id, memory: nextMeta.memory, memoryContext: buildMemoryContext(nextMeta, nextMessages), storage, persistenceWarning });
    }

    if (["toggle_pin", "set_project", "rename"].includes(action)) {
      const meta: ConversationMeta = { version: 1, pinned: conversation.pinned, project: conversation.project, memory: conversation.memory, githubBridge: conversation.githubBridge };
      if (action === "toggle_pin") meta.pinned = !meta.pinned;
      if (action === "set_project") meta.project = typeof payload?.project === "string" && payload.project.trim() ? payload.project.trim().slice(0, 80) : null;
      const patch: Record<string, unknown> = { body: encodeConversationBody(meta) };
      if (action === "rename") {
        const title = typeof payload?.title === "string" ? payload.title.trim().slice(0, 90) : "";
        if (!title) return NextResponse.json({ message: "タイトルを入力してください" }, { status: 400 });
        patch.title = `${CHAT_PREFIX}${title}`;
      }
      const response = await fetch(`https://api.github.com/repos/${context.repository}/issues/${id}`, { method: "PATCH", headers: headers(context.githubToken), body: JSON.stringify(patch) });
      if (!response.ok) throw new Error(await githubError(response, "会話設定の保存に失敗しました"));
      return NextResponse.json({ ok: true, pinned: meta.pinned, project: meta.project });
    }

    return NextResponse.json({ message: "未対応の会話操作です" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "会話操作に失敗しました" }, { status: 502 });
  }
}
