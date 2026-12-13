"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CompletionCycle } from '../../../orchestrator/completion-path';
import type { DevelopmentJobPhase } from "../../../orchestrator/development-job";
import type { DevelopmentReview } from "../../../orchestrator/development-review-summary";
import { developmentReason } from "./development-reason.ts";

type WorkRun = {
  runId: string;
  goalId: string;
  phase: string;
  currentWork: string | null;
  completedJobs: number;
  totalJobs: number | null;
  recoveryCount: number;
  blockers: string[];
  nextAction: string | null;
  evidenceRefs: string[];
  updatedAt: string;
};
type WorkResponse = {
  run?: WorkRun;
  completion?: CompletionCycle | null;
  progress?: { determinate: boolean; value: number | null };
  goalAuthority?: { kind: "CURRENT_COMPASS_GOAL" | "HISTORICAL_WORK_RUN"; goalId: string; current: boolean };
  jobReadback?: { kind: string; goalId: string; goalDigest: string | null; jobs: unknown };
  developmentReview?: DevelopmentReview;
  executionHold?: { reason: string; expiresAt: string };
  message?: string;
};
type Readback = { goalId: string; result: WorkResponse | null; error: string; loading: boolean };

const jobPhaseLabels: Record<DevelopmentJobPhase, string> = {
  QUEUED: "受付済み", PLANNING: "計画中", IMPLEMENTING: "実装中",
  WAITING_FOR_CONNECTIVITY: "接続待ち", WAITING_FOR_RESOURCE: "リソース待ち", VERIFYING: "検証中",
  RECOVERING: "復旧中", READY_TO_PUBLISH: "公開準備済み", PUBLISHING: "公開中",
  HUMAN_GATE: "承認待ち", BLOCKED: "進行停止", COMPLETED: "完了", CANCELLED: "取消済み",
};
type LocalJob = { jobId: string; phase: DevelopmentJobPhase; approvalScope?: { expiresAt?: unknown } };

function isCurrentGoal(result: WorkResponse | null | undefined, goalId: string): boolean {
  const authority = result?.goalAuthority;
  return result?.run?.goalId === goalId && authority?.kind === "CURRENT_COMPASS_GOAL"
    && authority.current === true && authority.goalId === goalId;
}

function isLocalJob(value: unknown): value is LocalJob {
  return value != null && typeof value === "object"
    && "jobId" in value && typeof value.jobId === "string" && value.jobId.trim().length > 0 && value.jobId.length <= 128
    && "phase" in value && typeof value.phase === "string" && Object.hasOwn(jobPhaseLabels, value.phase);
}

function observedLocalJobs(result: WorkResponse, goalId: string): LocalJob[] | null {
  const readback = result.jobReadback;
  if (!isCurrentGoal(result, goalId) || !readback || readback.goalId !== goalId
    || typeof readback.goalDigest !== "string" || !/^[a-f0-9]{64}$/.test(readback.goalDigest)
    || !Array.isArray(readback.jobs)) return null;
  const { jobs } = readback;
  if (readback.kind === "LOCAL_JOBS_NOT_OBSERVED" && jobs.length === 0) return [];
  if (readback.kind !== "LOCAL_PERSISTED_JOBS" || jobs.length === 0 || jobs.length > 32 || !jobs.every(isLocalJob)
    || new Set(jobs.map(job => job.jobId)).size !== jobs.length) return null;
  return jobs;
}

function CandidateReview({ goalId, goalDigest }: { goalId: string; goalDigest: string }) {
  const [review, setReview] = useState<DevelopmentReview | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function load() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setMessage("");
    setReview(null);
    try {
      const response = await fetch(`/api/jarvis/work/${encodeURIComponent(goalId)}?review=1`, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw Error(`変更記録を取得できませんでした (HTTP ${response.status})。`);
      const body: WorkResponse = await response.json();
      const jobs = observedLocalJobs(body, goalId);
      const data = body.developmentReview;
      if (!jobs || body.jobReadback?.goalDigest !== goalDigest || !data || !Array.isArray(data.candidates)
        || data.candidates.length > 32 || !data.candidates.every(candidate => candidate && jobs.some(job => job.jobId === candidate.jobId)
          && typeof candidate.changeSetId === "string" && /^[a-f0-9]{40,64}$/.test(candidate.baseRevision)
          && /^[a-f0-9]{40,64}$/.test(candidate.candidateRevision) && /^[a-f0-9]{64}$/.test(candidate.artifactDigest)
          && /^[a-f0-9]{64}$/.test(candidate.patchDigest) && Array.isArray(candidate.changedPaths)
          && candidate.changedPaths.length > 0 && candidate.changedPaths.length <= 64 && candidate.changedPaths.every(path => typeof path === "string")
          && Array.isArray(candidate.verification) && candidate.verification.length <= 64
          && candidate.verification.every(item => item && typeof item.criterionId === "string" && typeof item.verified === "boolean"))) {
        throw Error("このGoalに対応する変更記録を確認できません。");
      }
      if (!controller.signal.aborted) setReview(data);
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : "変更記録を取得できません。");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  return <section aria-label="開発の変更内容">
    <button className="button secondary" type="button" disabled={loading} onClick={load}>
      {loading ? "読み込み中…" : "変更ファイルと検証記録を確認"}
    </button>
    {message && <p role="alert">{message}</p>}
    {review?.candidates.length === 0 && <p role="status">このGoalのJobに対応する変更候補は、まだ保存されていません。</p>}
    {review?.candidates.map(candidate => <article className="panel" key={candidate.changeSetId} style={{ overflowWrap: "anywhere" }}>
      <h3>変更候補 <code>{candidate.changeSetId}</code></h3>
      <p>Job <code>{candidate.jobId}</code></p>
      <h4>変更ファイル</h4><ul>{candidate.changedPaths.map(path => <li key={path}><code>{path}</code></li>)}</ul>
      <h4>この候補の検証記録</h4>
      {candidate.verification.length
        ? <ul>{candidate.verification.map((entry, index) => <li key={index}>{entry.criterionId} · {entry.verified ? "記録上は検証済み" : "記録上は未確認"}</li>)}</ul>
        : <p>該当する検証記録はありません。</p>}
      <details><summary>変更記録のリビジョンとハッシュ</summary><dl>
        <dt>変更元</dt><dd><code>{candidate.baseRevision}</code></dd>
        <dt>候補</dt><dd><code>{candidate.candidateRevision}</code></dd>
        <dt>差分 SHA-256</dt><dd><code>{candidate.patchDigest}</code></dd>
        <dt>成果物 SHA-256</dt><dd><code>{candidate.artifactDigest}</code></dd>
      </dl></details>
    </article>)}
  </section>;
}

export function GoalWorkDetails({ result, selectedId }: { result: WorkResponse; selectedId: string }) {
  const run = result.run;
  if (!run || run.goalId !== selectedId) return null;
  const jobs = observedLocalJobs(result, selectedId);
  const scopeExpired = isCurrentGoal(result, selectedId) && result.executionHold?.reason === "TRACKED_REPAIR_SCOPE_EXPIRED";
  const workRunCount = run.totalJobs != null ? `${run.completedJobs} / ${run.totalJobs}`
    : run.completedJobs > 0 ? `${run.completedJobs}件` : "Job状態を確認できません";
  return <>
    <div className="jarvis-table-wrap"><table className="jarvis-table"><tbody>
      <tr><th>Goal</th><td>{run.goalId}</td></tr>
      <tr><th>状態</th><td>{scopeExpired ? "実行承認の期限切れ" : run.phase}</td></tr>
      <tr><th>現在の作業</th><td>{run.currentWork ?? "-"}</td></tr>
      {jobs === null
        ? <tr><th>WorkRunの完了Job</th><td>{workRunCount}</td></tr>
        : <tr><th>この端末の完了Job</th><td>{jobs.length ? `${jobs.filter(job => job.phase === "COMPLETED").length}件` : "この端末ではJobを未確認"}</td></tr>}
      <tr><th>Recovery</th><td>{run.recoveryCount}</td></tr>
      <tr><th>停止理由・承認条件</th><td>{run.blockers.length ? run.blockers.map(code => {
        const reason = developmentReason(code);
        return reason === code ? code : `${reason}（${code}）`;
      }).join(" / ") : "なし"}</td></tr>
      <tr><th>次の自律Action</th><td>{scopeExpired ? "再開には新しい承認が必要です。"
        : developmentReason(run.nextAction ?? "-")}</td></tr>
      <tr><th>Evidence</th><td>{run.evidenceRefs.length ? run.evidenceRefs.join(" / ") : "-"}</td></tr>
      <tr><th>最終更新</th><td>{run.updatedAt}</td></tr>
    </tbody></table></div>
    {jobs && jobs.length > 0 && <section aria-label="この端末の保存済みJob"
      style={{ color: "var(--jarvis-theme-text)", background: "var(--jarvis-theme-bg)", borderRadius: "12px", padding: "12px 16px" }}>
      <h3>この端末の保存済みJob</h3>
      <ul>{jobs.map(job => {
        const expiresAt = job.approvalScope?.expiresAt;
        return <li key={job.jobId}>
          <strong>{jobPhaseLabels[job.phase]}</strong>{" "}<code style={{ overflowWrap: "anywhere" }}>{job.jobId}</code>
          {typeof expiresAt === "string" && Number.isFinite(Date.parse(expiresAt)) &&
            <p>実行承認期限 <time dateTime={expiresAt}>{new Date(expiresAt).toLocaleString("ja-JP")}</time></p>}
        </li>;
      })}</ul>
    </section>}
  </>;
}

export function CompletionDetails({ completion }: { completion: CompletionCycle }) {
  const labels = { PREPARED: '未読', DELIVERED: '表示済み・回答待ち', ANSWERED: '回答記録あり' };
  return <div aria-label="完成条件と必要な対応">
    <h3>完成条件</h3>
    <p>{completion.readyForCompletionReview ? '完成判定の確認へ' : '未完了'}：検証済み {completion.verifiedCriteria.length} / 残り {completion.remainingCriteria.length}</p>
    {completion.replanRequired && <p role="status">進捗・証拠に基づく再計画が必要です。</p>}
    {completion.recommendation && <p>次の候補：{completion.recommendation.taskId}<br />根拠：{completion.recommendation.reasons.join(' / ')}</p>}
    {completion.notifications.length > 0 && <h3>あなたに必要な対応</h3>}
    {completion.notifications.map(n => <article key={n.id} className="panel" data-notification-id={n.id}>
      <strong>{n.operation}</strong><span className="count-badge neutral">{labels[n.status]}</span>
      <dl><dt>理由</dt><dd>{n.reason}</dd><dt>対象</dt><dd>{n.target}</dd><dt>期限</dt><dd>{n.deadline ?? '期限未指定'}</dd><dt>進行への影響</dt><dd>{n.impact}</dd></dl>
      {n.response && <p>回答：{n.response.status}（{n.response.at}）</p>}
    </article>)}
    {completion.notifications.length > 0 && <p className="muted">表示・回答の記録は実行許可にはなりません。必要な承認は既存のHuman Gateで確認します。</p>}
  </div>;
}

export default function GoalBridgeStatus({ currentGoalId, expectedGoalDigest }: { currentGoalId: string | null | undefined; expectedGoalDigest?: string }) {
  const [storedGoalId, setStoredGoalId] = useState("");
  const [manual, setManual] = useState<{ input: string; selectedId: string } | null>(null);
  const [readback, setReadback] = useState<Readback | null>(null);
  const [receiptError, setReceiptError] = useState<{ goalId: string; message: string } | null>(null);
  const panel = useRef<HTMLElement>(null);
  const requestSequence = useRef(0);
  // Wait for the owner-authenticated snapshot before falling back to the Home hint.
  const defaultGoalId = currentGoalId === undefined ? "" : currentGoalId ?? storedGoalId;
  const selectedId = expectedGoalDigest !== undefined ? currentGoalId ?? "" : manual?.selectedId ?? defaultGoalId;
  const goalId = expectedGoalDigest !== undefined ? selectedId : manual?.input ?? defaultGoalId;
  const visible = readback?.goalId === selectedId ? readback : null;
  const record = visible?.result;
  const differentDesign = expectedGoalDigest !== undefined && record != null &&
    (!isCurrentGoal(record, selectedId) || record.jobReadback?.goalId !== selectedId || record.jobReadback.goalDigest !== expectedGoalDigest);
  const result = !differentDesign && record?.run?.goalId === selectedId ? record : null;

  const refresh = useCallback(async (value: string) => {
    const id = value.trim();
    if (!id) return;
    const sequence = ++requestSequence.current;
    setReadback(previous => ({ goalId: id, result: previous?.goalId === id ? previous.result : null, loading: true, error: "" }));
    try {
      const response = await fetch(`/api/jarvis/work/${encodeURIComponent(id)}`, { cache: "no-store" });
      const body = await response.json() as WorkResponse;
      if (!response.ok) throw new Error(body.message || `HTTP ${response.status}`);
      if (sequence === requestSequence.current) setReadback({ goalId: id, result: body, loading: false, error: "" });
    } catch (cause) {
      if (sequence === requestSequence.current) setReadback({ goalId: id, result: null, loading: false, error: cause instanceof Error ? cause.message : "Goal状態を取得できません" });
    }
  }, []);

  useEffect(() => {
    try { setStoredGoalId(window.localStorage.getItem("goriq-last-goal-id")?.trim() ?? ""); } catch { /* Manual selection remains available. */ }
  }, []);
  useEffect(() => {
    if (!selectedId) return;
    void refresh(selectedId);
    return () => { requestSequence.current++; };
  }, [selectedId, refresh]);
  const selectedGoal = result?.run?.goalId === selectedId ? selectedId : null;
  useEffect(() => {
    if (!selectedGoal) return;
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void refresh(selectedGoal); }, 10_000);
    return () => window.clearInterval(timer);
  }, [selectedGoal, refresh]);
  useEffect(() => {
    const completion = result?.completion;
    if (!selectedGoal || !completion || !panel.current) return;
    const pending = new Set(completion.notifications.filter(n => !n.delivery).map(n => n.id));
    if (!pending.size) return;
    const observer = new IntersectionObserver(entries => {
      if (document.visibilityState !== 'visible') return;
      const ids = entries.filter(e => e.isIntersecting).map(e => (e.target as HTMLElement).dataset.notificationId!).filter(id => pending.has(id));
      if (!ids.length) return;
      ids.forEach(id => pending.delete(id));
      void fetch(`/api/jarvis/work/${encodeURIComponent(selectedGoal)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cycleId: completion.cycleId, notificationIds: ids.slice(0, 64) }) })
        .then(response => {
          if (!response.ok) throw Error('通知の表示記録を保存できませんでした');
          setReceiptError(previous => previous?.goalId === selectedGoal ? null : previous);
        })
        .catch(() => setReceiptError({ goalId: selectedGoal, message: '通知の表示記録を保存できませんでした。次の状態確認で再試行します。' }));
    });
    panel.current.querySelectorAll('[data-notification-id]').forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [selectedGoal, result?.completion]);

  const run = result?.run;
  const authority = result?.goalAuthority;
  const authorityCurrent = isCurrentGoal(result, selectedId);
  const confirming = visible?.loading && selectedId === goalId.trim();
  function showGoal() {
    const input = goalId.trim();
    if (!input) return;
    if (input === selectedId) void refresh(input);
    else setManual({ input: goalId, selectedId: input });
  }
  return <section ref={panel} className="panel jarvis-section">
    <div className="section-heading">
      <div><p className="section-kicker">DIRECT GOAL BRIDGE</p><h2>ChatGPT / GORIQ Goal状態</h2></div>
      <span className="count-badge neutral">{authorityCurrent && result?.executionHold?.reason === "TRACKED_REPAIR_SCOPE_EXPIRED"
        ? "実行承認の期限切れ" : run?.phase ?? "未選択"}</span>
    </div>
    <p className="muted">同じGoal IDで、外部入口から受けた仕事の実行状態・Recovery・Evidence・次の自律ActionをGORIQ側にも表示します。</p>
    <div className="jarvis-task-form">
      <label htmlFor="goriq-goal-id">Goal ID</label>
      <input id="goriq-goal-id" value={goalId} readOnly={expectedGoalDigest !== undefined} onChange={(event) => setManual({ input: event.target.value, selectedId })} placeholder="Goal ID" />
      <button className="button secondary" type="button" disabled={confirming || !goalId.trim()} onClick={showGoal}>{confirming ? "確認中…" : "状態を表示"}</button>
    </div>
    {visible?.error && <p className="jarvis-alert" role="alert">{visible.error}</p>}
    {differentDesign && <p className="jarvis-alert" role="status">現在のGoalが確定した設計と一致することを確認できません。</p>}
    {receiptError?.goalId === selectedId && <p className="jarvis-alert" role="alert">{receiptError.message}</p>}
    {run && !authorityCurrent && <p className="jarvis-alert" role="status">
      {authority?.kind === "HISTORICAL_WORK_RUN"
        ? "過去のWorkRunの記録です。現在のGoalや実行許可を示しません。"
        : "Compass正本Goalとの照合が未確認です。記録を実行許可として扱わないでください。"}
    </p>}
    {result?.completion && <CompletionDetails completion={result.completion} />}
    {result && <GoalWorkDetails result={result} selectedId={selectedId} />}
    {result && observedLocalJobs(result, selectedId) && result.jobReadback?.goalDigest &&
      <CandidateReview key={selectedId + result.jobReadback.goalDigest} goalId={selectedId} goalDigest={result.jobReadback.goalDigest} />}
  </section>;
}
