"use client";
import { useEffect, useState } from "react";
import type { YesterdayWork } from "../../orchestrator/yesterday-work";

export type ResumeTarget = { goalId?: string; day?: string };
type OpenWork = Extract<YesterdayWork, { action: "RESUME_WORK" }>["resume"];
const time = (stamp: string) => new Date(stamp).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" });

export default function YesterdayWorkPanel({ target, select, close, follow }:
  { target: ResumeTarget; select: (value: ResumeTarget) => void; close: () => void; follow: (work: OpenWork) => void }) {
  const [view, setView] = useState<YesterdayWork | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    let sequence = 0;
    let timer: number;
    const load = async () => {
      const request = ++sequence;
      window.clearTimeout(timer);
      if (document.hidden) return;
      try {
        const response = await fetch("/api/jarvis/work/yesterday", {
          method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
          body: JSON.stringify({ text: "昨日の続き", goalHint: target.goalId }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw Error(response.status === 401 ? "本人認証が必要です。" : "履歴を取得できません。");
        const result = await response.json() as YesterdayWork;
        if (cancelled || sequence !== request) return;
        if (result.executionScheduled !== false || (target.day && target.day !== result.day) ||
            (result.action === "RESUME_WORK" && target.goalId && result.goalId !== target.goalId)) {
          throw Error("日付または案件が変わりました。もう一度「昨日の続き」と入力してください。");
        }
        if (result.action === "RESUME_WORK" && !target.goalId) {
          select({ goalId: result.goalId, day: result.day });
          return;
        }
        setView(result);
        setError("");
        // Observe the one existing run. Reconnects never replay the owner's work command.
        if (result.action === "RESUME_WORK" && !result.resume.blocked) timer = window.setTimeout(load, 10000);
      } catch (err) {
        if (cancelled || sequence !== request) return;
        setView(null);
        setError(err instanceof Error ? err.message : "履歴を確認できません。");
      }
    };
    const hide = () => { ++sequence; setView(null); window.clearTimeout(timer); };
    const refresh = () => { if (document.hidden) hide(); else void load(); };
    void load();
    window.addEventListener("online", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [target, select]);

  const work = view?.action === "RESUME_WORK" ? view.resume : null;
  return <section className="jarvis-command jarvis-resume" aria-label="昨日の続き">
    <strong>昨日の続き{view && " · " + view.day + "（日本時間）"}</strong>
    <p role="status">{error || (!view ? "仕事の履歴を照合中…" : view.action === "RESUME_WORK" ? view.resume.title : view.message)}</p>
    {view?.action === "CHOOSE_WORK" && view.choices.map(item =>
      <button type="button" key={item.goalId} onClick={() => select({ goalId: item.goalId, day: view.day })}>
        {item.title} · {time(item.matchedAt)} · {item.phase} · {item.goalId}
      </button>)}
    {work && <>
      <p>{work.current ? "現在の案件" : "過去の案件・閲覧のみ"} · {work.phase}
        {work.totalJobs !== null && " · " + work.completedJobs + " / " + work.totalJobs + " 件完了"}</p>
      {work.currentWork && work.currentWork !== work.nextAction && <p>作業 {work.currentWork}</p>}
      {work.nextAction && <p><strong>次の作業</strong> {work.nextAction}</p>}
      {work.blocked && work.phase !== "COMPLETED" && <p>実行は保留中です。{work.paused && "一時停止中。"}{work.hold && "承認期限切れ。"}</p>}
      {work.blockers.length > 0 && <p>{work.blockers.join(" / ")}</p>}
      {work.requirements.length > 0 && <details open>
        <summary>有効な要件と訂正（新しい順）</summary>
        {work.requirements.map(r => <p key={r.id}>{r.statement}<br/><small>{time(r.recordedAt)} · {r.id}</small></p>)}
      </details>}
      <details><summary>履歴の根拠</summary>
        <p>{work.runId}<br/>前日の記録 {time(work.matchedAt)}<br/>最終更新 {time(work.updatedAt)}<br/>照合値 {work.revision}</p>
      </details>
      {!work.blocked && <button type="button" onClick={() => follow(work)}>この案件に指示する</button>}
    </>}
    <small>履歴を開いても新しい実行や承認は行いません。</small>
    {target.goalId && <button type="button" onClick={() => select({})}>昨日の仕事を再検索</button>}
    {error && <button type="button" onClick={() => select({ ...target })}>再接続</button>}
    <button type="button" onClick={close}>通常の入力に戻る</button>
  </section>;
}
