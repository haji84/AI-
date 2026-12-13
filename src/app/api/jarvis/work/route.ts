import { NextResponse } from "next/server";
import { jarvisBrokerFetch, requireJarvisOwner } from "../broker.ts";

export async function POST(request: Request) {
  if (!(await requireJarvisOwner())) return NextResponse.json({ message: "オーナー認証が必要です" }, { status: 401 });
  const payload = await request.json().catch(() => null) as { text?: unknown; idempotencyKey?: unknown; goalHint?: unknown; goalTarget?: unknown; goalContract?: unknown; requirementReferenceId?: unknown; requirement?: unknown; afterGoalId?: unknown; taskScopeId?: unknown; expiresAt?: unknown; workKind?: unknown; refreshResearch?: unknown } | null;
  const text = typeof payload?.text === "string" ? payload.text.trim() : "";
  if (!text) return NextResponse.json({ message: "仕事の内容を入力してください" }, { status: 400 });
  const idempotencyKey = typeof payload?.idempotencyKey === "string" ? payload.idempotencyKey.trim() : undefined;
  const goalHint = typeof payload?.goalHint === "string" ? payload.goalHint.trim() : undefined;
  const successor = payload && Object.hasOwn(payload, "afterGoalId");
  const refreshProvided = payload && Object.hasOwn(payload, "refreshResearch");
  if ((payload && Object.hasOwn(payload, "workKind") && !successor)
    || (refreshProvided && (!successor || payload.workKind !== "owner-public-research" || payload.refreshResearch !== true))) {
    return NextResponse.json({ message: "NEXT_WORK_INVALID" }, { status: 400 });
  }
  if (payload && Object.hasOwn(payload, "goalTarget")) {
    return NextResponse.json({ accepted: false, message: "設計ボードの専用受付を使用してください。" }, { status: 400 });
  }
  const bodyForBroker = successor
    ? {
        afterGoalId: payload.afterGoalId, taskScopeId: payload.taskScopeId, text: payload.text,
        goalContract: payload.goalContract, idempotencyKey: payload.idempotencyKey, expiresAt: payload.expiresAt,
        workKind: payload.workKind, ...(payload.refreshResearch === true ? { refreshResearch: true } : {}),
      }
    : { text, ...(idempotencyKey ? { idempotencyKey } : {}), ...(goalHint ? { goalHint } : {}), ...(payload?.goalContract !== undefined ? { goalContract: payload.goalContract } : {}), ...(payload?.requirement !== undefined ? { requirement: payload.requirement } : {}), ...(payload?.requirementReferenceId !== undefined ? { requirementReferenceId: payload.requirementReferenceId } : {}) };
  try {
    const response = await jarvisBrokerFetch("/api/jarvis/admin/work", {
      method: "POST",
      body: JSON.stringify(bodyForBroker),
    });
    const body = await response.json().catch(() => ({ message: "JARVISから不正な応答を受信しました" }));
    return NextResponse.json(body, { status: response.status });
  } catch (error) {
    return NextResponse.json({ message: "JARVIS Runtimeに接続できません", detail: error instanceof Error ? error.message : "unknown error" }, { status: 503 });
  }
}
