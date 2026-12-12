export type DesignItem = {
  key: "goal" | "spec" | "design" | "technology" | "done";
  label: string;
  text: string;
  status: "undecided" | "tentative" | "confirmed";
};
export type DesignBoard = { version: 1; projectName: string; items: DesignItem[] };
export type DesignReceipt = { accepted: boolean; goalId: string | null; goalDigest: string | null; message: string };

const fields = ["goal", "spec", "design", "technology", "done"] as const;

export async function prepareDesignSubmission(board: DesignBoard) {
  if (board.projectName.length > 80) throw new Error("プロジェクト名は80文字以内で入力してください。");
  const items = fields.map(key => {
    const item = board.items.find(entry => entry.key === key);
    if (!item || item.status !== "confirmed" || !item.text.trim()) throw new Error("Goal・仕様・設計・技術・完了条件をすべて確定してください。");
    if (item.text.length > 3000) throw new Error(`${item.label}は3,000文字以内で入力してください。`);
    return item;
  });
  const successCriteria = items[4].text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (successCriteria.length > 16 || successCriteria.some(line => line.length > 500)) {
    throw new Error("完了条件は1行に1件、各500文字以内、合計16件まで指定できます。");
  }
  if (new Set(successCriteria).size !== successCriteria.length) throw new Error("完了条件に同じ行が複数あります。");
  const text = [
    "新規開発を開始してください。",
    ...(board.projectName.trim() ? [`プロジェクト名: ${board.projectName.trim()}`] : []),
    ...items.map(item => `${item.label}:\n${item.text}`),
  ].join("\n");
  const encoder = new TextEncoder();
  if (encoder.encode(text).length > 16_000) throw new Error("設計ボードの合計が16,000バイトを超えています。内容を整理してください。");
  const request = { goalTarget: "confirmed-design" as const, text, goalContract: { successCriteria, constraints: [] as string[] } };
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(JSON.stringify(request)));
  const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  return { ...request, idempotencyKey: `design-${hex}` };
}

type DesignSubmission = Awaited<ReturnType<typeof prepareDesignSubmission>>;

export async function submitDesignRequest(request: DesignSubmission, fetchImpl: typeof fetch = fetch): Promise<DesignReceipt> {
  const body = JSON.stringify(request);
  for (let attempt = 0; attempt < 2; attempt++) {
    let response: Response;
    let result;
    try {
      response = await fetchImpl("/api/jarvis/confirmed-development-work", {
        method: "POST", headers: { "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(20_000),
      });
      result = await response.json().catch(error => {
        if (response.ok) throw error;
        return null;
      });
    } catch {
      if (attempt === 0) continue;
      break;
    }
    if (!response.ok || result?.accepted === false) {
      const reason = result?.conversation?.message ?? result?.message ?? result?.nextAction;
      return { accepted: false, goalId: null, goalDigest: null, message: typeof reason === "string" && reason.trim()
        ? reason : `開発依頼を受け付けられませんでした (HTTP ${response.status})。` };
    }
    if (result?.accepted !== true || result.action !== "CONTINUE_GOAL" || typeof result.executionScheduled !== "boolean"
      || typeof result.goalId !== "string" || !result.goalId.trim() || result.goalId.length > 200
      || typeof result.goalDigest !== "string" || !/^[a-f0-9]{64}$/.test(result.goalDigest)) break;
    const message = result.executionScheduled
      ? "開発依頼を受け付け、実行を予約しました。"
      : "開発依頼を受け付けました。実行は今回予約されていません。";
    return { accepted: true, goalId: result.goalId, goalDigest: result.goalDigest, message };
  }
  throw new Error("受付結果を確認できません。設計を変えずに再送すると、同じ受付キーで照合します。");
}
