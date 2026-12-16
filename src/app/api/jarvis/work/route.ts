import { NextResponse } from "next/server";
import { jarvisBrokerFetch, requireJarvisOwner } from "../broker.ts";
import { isYesterdayContinuation } from "../../../../jarvis/yesterday.ts";

export async function POST(request: Request) {
  if (!(await requireJarvisOwner())) return NextResponse.json({ message: "オーナー認証が必要です" }, { status: 401 });
  const payload = await request.json().catch(() => null) as { text?: unknown; idempotencyKey?: unknown; goalHint?: unknown; goalContract?: unknown; requirementReferenceId?: unknown; requirement?: unknown; afterGoalId?: unknown; taskScopeId?: unknown; expiresAt?: unknown; workKind?: unknown; refreshResearch?: unknown } | null;
  const text = typeof payload?.text === "string" ? payload.text.trim() : "";
  const followPath = new URL(request.url).pathname.replace(/\/+$/, "").endsWith("/work/follow");
  const pinned = !!payload && Object.hasOwn(payload, "resumeRevision");
  if (followPath !== pinned) return NextResponse.json({ message: "再開する案件の版を確認してください。" }, { status: 400 });
  if (!text) return NextResponse.json({ message: "仕事の内容を入力してください" }, { status: 400 });
  // Never forward a resume to an older Broker's general-purpose command handler.
  if (isYesterdayContinuation(text) || new URL(request.url).pathname.replace(/\/+$/, "").endsWith("/work/yesterday")) {
    if (!isYesterdayContinuation(text) || !payload ||
        Object.keys(payload).some(k => !["text", "idempotencyKey", "goalHint", "revision"].includes(k))) {
      return NextResponse.json({ message: "再開と別の操作は分けてください。" }, { status: 400 });
    }
    try {
      const response = await jarvisBrokerFetch("/api/jarvis/admin/work/yesterday", {
        method: "POST", body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (response.status !== 200 || result?.executionScheduled !== false ||
          !["RESUME_WORK", "CHOOSE_WORK", "NO_WORK"].includes(result.action)) {
        throw Error("unavailable");
      }
      return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
    } catch {
      return NextResponse.json({ message: "昨日の履歴を取得できません。仕事の再送はしていません。" }, { status: 503 });
    }
  }
  const idempotencyKey = typeof payload?.idempotencyKey === "string" ? payload.idempotencyKey.trim() : undefined;
  const goalHint = typeof payload?.goalHint === "string" ? payload.goalHint.trim() : undefined;
  const successor = payload && Object.hasOwn(payload, "afterGoalId");
  const refreshProvided = payload && Object.hasOwn(payload, "refreshResearch");
  if ((payload && Object.hasOwn(payload, "workKind") && !successor)
    || (refreshProvided && (!successor || payload.workKind !== "owner-public-research" || payload.refreshResearch !== true))) {
    return NextResponse.json({ message: "NEXT_WORK_INVALID" }, { status: 400 });
  }
  const bodyForBroker = successor
    ? {
        afterGoalId: payload.afterGoalId, taskScopeId: payload.taskScopeId, text: payload.text,
        goalContract: payload.goalContract, idempotencyKey: payload.idempotencyKey, expiresAt: payload.expiresAt,
        workKind: payload.workKind, ...(payload.refreshResearch === true ? { refreshResearch: true } : {}),
      }
    : { text, ...(idempotencyKey ? { idempotencyKey } : {}), ...(goalHint ? { goalHint } : {}), ...(payload?.goalContract !== undefined ? { goalContract: payload.goalContract } : {}), ...(payload?.requirement !== undefined ? { requirement: payload.requirement } : {}), ...(payload?.requirementReferenceId !== undefined ? { requirementReferenceId: payload.requirementReferenceId } : {}) };
  try {
    const response = pinned
      ? await jarvisBrokerFetch("/api/jarvis/admin/work-follow", { method: "POST", body: JSON.stringify(payload) })
      : await jarvisBrokerFetch("/api/jarvis/admin/work", { method: "POST", body: JSON.stringify(bodyForBroker) });
    const body = await response.json().catch(() => ({ message: "JARVISから不正な応答を受信しました" }));
    return NextResponse.json(body, { status: response.status });
  } catch (error) {
    return NextResponse.json({ message: "JARVIS Runtimeに接続できません", detail: error instanceof Error ? error.message : "unknown error" }, { status: 503 });
  }
}
