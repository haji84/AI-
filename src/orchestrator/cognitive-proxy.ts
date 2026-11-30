import { boundedText } from "./requirements-proxy.ts";
type BrokerFetch = (path: string, init?: RequestInit) => Promise<Response>;
export type CognitiveStatusView = "live" | "progress";

export function cognitiveStatusView(url?: string): CognitiveStatusView | null {
  const requested = new URL(url ?? "", "http://localhost").searchParams.getAll("view");
  if (!requested.length) return "live";
  if (requested.length !== 1 || (requested[0] !== "live" && requested[0] !== "progress")) return null;
  return requested[0];
}

export function createCognitiveProxy(owner: () => Promise<boolean>, broker: BrokerFetch) {
  const denied = () => Response.json({ message: "オーナー認証が必要です" }, { status: 401 });
  const relay = async (init: RequestInit, view: CognitiveStatusView = "live") => {
    try {
      const path = view === "progress" ? "/api/jarvis/admin/cognitive?view=progress" : "/api/jarvis/admin/cognitive";
      const deadline = AbortSignal.timeout(view === "progress" ? 8_000 : 100_000);
      const signal = init.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
      const response = await broker(path, { ...init, signal });
      return Response.json(JSON.parse(await boundedText(response.body, 64_000)), { status: response.status });
    } catch { return Response.json({ message: "処理状態を確認してください。自動では再送しません。" }, { status: 503 }); }
  };
  return {
    async GET(request: Request) {
      if (!await owner()) return denied();
      const view = cognitiveStatusView(request.url);
      if (!view) return Response.json({ message: "状態の取得条件が不正です" }, { status: 400 });
      return relay({ method: "GET", signal: request.signal }, view);
    },
    async POST(request: Request) {
      if (!await owner()) return denied();
      let payload;
      try {
        payload = JSON.parse(await boundedText(request.body, 512));
        if (!payload || typeof payload !== "object" || Array.isArray(payload) || Object.keys(payload).some(k => k !== "goalId") ||
            typeof payload.goalId !== "string" || !/^goal-[a-f0-9]{16}$/.test(payload.goalId)) throw Error("Invalid Goal ID");
      } catch { return Response.json({ message: "入力が不正または上限超過です" }, { status: 400 }); }
      return relay({ method: "POST", body: JSON.stringify({ goalId: payload.goalId }) });
    },
  };
}
