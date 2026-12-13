import { NextResponse } from "next/server";
import { jarvisBrokerFetch, requireJarvisOwner } from "../broker.ts";
import { isOwnerSameOrigin } from "../../../owner-auth.ts";

// A separate path lets a newer dashboard safely detect an older Broker.
export async function POST(request: Request) {
  if (!(await requireJarvisOwner())) return NextResponse.json({ message: "オーナー認証が必要です" }, { status: 401 });
  if (!isOwnerSameOrigin(request)) return NextResponse.json({ message: "同じ画面からの操作が必要です" }, { status: 403 });
  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object" || !("goalTarget" in payload) || payload.goalTarget !== "confirmed-design") {
    return NextResponse.json({ accepted: false, message: "開発依頼の受付情報を確認してください。" }, { status: 400 });
  }
  try {
    const response = await jarvisBrokerFetch("/api/jarvis/admin/confirmed-development-work", {
      method: "POST", body: JSON.stringify(payload),
    });
    if (response.status === 404) {
      return NextResponse.json({ accepted: false, message: "現在のGORIQ Runtimeは設計ボードからの受付に対応していません。" }, { status: 503 });
    }
    return NextResponse.json(await response.json(), { status: response.status });
  } catch {
    return NextResponse.json({ accepted: false, message: "GORIQ Runtimeの受付結果を確認できません。" }, { status: 503 });
  }
}
