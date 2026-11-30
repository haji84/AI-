"use client";
import CognitiveGoalCriteria from "./CognitiveGoalCriteria";
import CognitiveMaterials, { type MaterialSnapshot } from "./CognitiveMaterials";
import CognitiveLearning, { type LearningSnapshot } from "./CognitiveLearning";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { PublicResearchWaitView } from "../../../orchestrator/work-run-state";
import "./requirements-panel.css";

type Successor = {
  id: string; afterGoalId: string; targetGoalId: string; expiresAt: string;
  status: "QUEUED" | "PROMOTED" | "STARTED" | "HELD";
  holdReason?: string;
};
type WorkKind = "owner-material" | "owner-public-research";
type StatusView = "live" | "progress";
type Snapshot = MaterialSnapshot & LearningSnapshot & {
  goalRefinementAvailable?: boolean; ownerMaterialGoal?: boolean; ownerPublicResearchGoal?: boolean;
  goalId: string | null; goalTitle: string | null; busy: boolean; goalComplete: boolean; mode: string;
  attempts: number; nextAction: string | null; blockers: string[]; externalAIEnabled: boolean; localActionsConfigured: boolean;
  materialSuccessors?: Successor[] | null; publicResearchRequests?: string[]; publicResearchRefreshRequest?: string | null;
  publicResearchSuccessors?: Successor[] | null; publicResearchWait?: PublicResearchWaitView;
  workInProgress?: boolean; publicResearchSnapshotOnly?: boolean;
  executionHold?: { reason: "TRACKED_REPAIR_SCOPE_EXPIRED"; expiresAt: string };
  metrics: { goals: number; completedGoals: number; externalAiFreeCompletionRate: number | null; externalAiCallsPerGoal: number | null };
};

const workNames: Record<WorkKind, string> = { "owner-material": "材料作業", "owner-public-research": "公開調査" };
const refreshResearchChoice = "refresh";
const researchRequestRequired = "承認済みの調査依頼を選んでください。候補が変わった場合は状態を更新してください。";
const researchTargetExists = "同じ公開調査の案件が保存済みです。利用できる別の調査を選んでください。";

const nextWorkErrors: Record<string, string> = {
  NEXT_WORK_PUBLIC_RESEARCH_ALREADY_RESERVED: "この調査には次の作業が予約済みです。状態を更新してください。",
  NEXT_WORK_EXPIRED: "予約期限が過ぎています。入力を確認して予約し直してください。",
  NEXT_WORK_PREDECESSOR_MISMATCH: "現在のGoalが変わりました。最新の状態を確認してください。",
  NEXT_WORK_SAME_GOAL: "現在のGoalと同じ内容です。次の作業内容や完了条件を確認してください。",
  NEXT_WORK_TARGET_ALREADY_EXISTS: "同じ依頼文の案件が保存済みです。対象日や資料名を加えて、新しい作業として入力してください。",
  NEXT_WORK_INVALID: "Issue番号、作業内容、完了条件を確認してください。作業内容の例「材料からWordの報告書を作成して」",
  NEXT_WORK_MATERIAL_REQUEST_REQUIRED: "材料から成果物を1回作る依頼を入力してください。例「材料からWordの報告書を作成して」",
  NEXT_WORK_STORAGE_REVIEW_REQUIRED: "予約を追加できる件数に達しました。保存済みの予約を確認してください。",
  NEXT_WORK_STATE_INVALID: "予約の保存状態を確認できません。状態を更新してください。",
  NEXT_WORK_IDEMPOTENCY_CONFLICT: "この予約とは異なる内容が記録されています。最新の状態を確認してください。",
};

function nextWorkStatus(row: Successor, now: number, goalComplete: boolean, currentId: string | null | undefined, workKind: WorkKind) {
  switch (row.status) {
    case "STARTED": return row.targetGoalId === currentId ? `次の${workNames[workKind]}が現在のGoalになりました。` : "次のGoalへ切替中です。";
    case "HELD":
      if (row.holdReason !== "TARGET_GOAL_ALREADY_EXISTS") return "引き継ぎは保留中です。現在のGoalの状態を確認してください。";
      return workKind === "owner-material" ? nextWorkErrors.NEXT_WORK_TARGET_ALREADY_EXISTS : researchTargetExists;
    case "PROMOTED": return "次のGoalへ切替中です。";
    case "QUEUED":
      if (Date.parse(row.expiresAt) <= now) return "予約は期限切れです。";
      return goalComplete ? "予約済み · 次のGoalへの切替待ち" : "予約済み · 現在のGoalの検証完了待ち";
  }
}

function NextWorkForm({ goalId, workKind, presets, refreshRequest, disabled, onAccepted, onCurrentChanged }:{
  goalId: string; workKind: WorkKind; presets?: string[]; refreshRequest?: string | null; disabled: boolean; onAccepted: (row: Successor) => void; onCurrentChanged: () => void;
}) {
  const id = useId();
  const [issue, setIssue] = useState("");
  const [text, setText] = useState("");
  const [criteria, setCriteria] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef<{ fingerprint: string; idempotencyKey: string; expiresAt: string } | null>(null);
  const research = workKind === "owner-public-research";
  const refreshSelected = research && text === refreshResearchChoice && Boolean(refreshRequest);
  const researchText = refreshSelected ? refreshRequest : presets?.find(request => "preset:" + request === text);
  function reset() {
    setIssue("");
    setText("");
    setCriteria("");
  }
  async function reserve() {
    if (busy || disabled) return;
    setError("");
    const successCriteria = criteria.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (research && !researchText) {
      setError(researchRequestRequired);
      return;
    }
    if (!research && (!successCriteria.length || successCriteria.length > 16 || new Set(successCriteria).size !== successCriteria.length || successCriteria.some(line => line.length > 500))) {
      setError("完了条件を1行に1件、重複なしで入力してください。最大16件、1件500文字です。");
      return;
    }
    const input = {
      afterGoalId: goalId, taskScopeId: `issue:${issue}`, workKind, text: research ? researchText : text.trim(),
      ...(refreshSelected ? { refreshResearch: true } : {}),
      ...(research ? {} : { goalContract: { successCriteria, constraints: [] } }),
    };
    const fingerprint = JSON.stringify(input);
    if (pending.current?.fingerprint !== fingerprint) {
      pending.current = { fingerprint, idempotencyKey: crypto.randomUUID(), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() };
    }
    const { idempotencyKey, expiresAt } = pending.current;
    setBusy(true);
    try {
      const response = await fetch("/api/jarvis/work", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ ...input, idempotencyKey, expiresAt }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status >= 400 && response.status < 500) pending.current = null;
        const rejected = response.status === 401 ? "オーナー認証が必要です。" :
          response.status === 400 ? research ? researchRequestRequired : nextWorkErrors.NEXT_WORK_MATERIAL_REQUEST_REQUIRED :
            response.status === 409 ? "予約できません。現在のGoalの状態を確認してください。" :
              "予約の状態を確認できませんでした。同じ入力で再試行できます。";
        setError(research && result.message === "NEXT_WORK_INVALID" ? researchRequestRequired :
          research && result.message === "NEXT_WORK_TARGET_ALREADY_EXISTS" ? researchTargetExists :
            nextWorkErrors[result.message] ?? rejected);
        if (result.message === "NEXT_WORK_PREDECESSOR_MISMATCH") onCurrentChanged();
        return;
      }
      if (result.accepted !== true || result.action !== "QUEUED_SUCCESSOR" || result.afterGoalId !== goalId ||
          typeof result.successorId !== "string" || typeof result.targetGoalId !== "string" ||
          !["QUEUED", "PROMOTED", "STARTED", "HELD"].includes(result.status)) throw Error("Invalid reservation response");
      onAccepted({ id: result.successorId, afterGoalId: goalId, targetGoalId: result.targetGoalId, expiresAt, status: result.status });
      pending.current = null;
      reset();
    } catch {
      setError("予約の状態を確認できませんでした。同じ入力で再試行できます。");
    } finally { setBusy(false); }
  }

  return <form className="requirements-input jarvis-task-form" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}
    onSubmit={event => { event.preventDefault(); void reserve(); }}>
    <label htmlFor={id + "-issue"}>承認対象のIssue番号</label>
    <input id={id + "-issue"} type="text" inputMode="numeric" pattern="[1-9][0-9]{0,9}" maxLength={10} required
      value={issue} disabled={busy || disabled} onChange={event => setIssue(event.target.value)} />
    {research ? <>
      <label htmlFor={id + "-request"}>承認済みの調査依頼</label>
      <select id={id + "-request"} value={researchText ? text : ""} required disabled={busy || disabled}
        onChange={event => setText(event.target.value)}>
        <option value="">調査依頼を選ぶ</option>
        {presets?.map(request => <option key={request} value={"preset:" + request}>{request}</option>)}
        {refreshRequest && <option value={refreshResearchChoice}>同じ調査を更新</option>}
      </select>
      {refreshSelected && <p className="muted">承認済みの公開元から最新の情報を取得し、前回の成果物も残します。</p>}
    </> : <>
      <label htmlFor={id + "-request"}>次の作業内容</label>
      <textarea id={id + "-request"} rows={2} maxLength={4000} required placeholder="例　材料からWordの報告書を作成して"
        value={text} disabled={busy || disabled} onChange={event => setText(event.target.value)} />
      <label htmlFor={id + "-criteria"}>完了条件（1行に1件）</label>
      <textarea id={id + "-criteria"} rows={3} maxLength={8015} required
        value={criteria} disabled={busy || disabled} onChange={event => setCriteria(event.target.value)} />
    </>}
    <p className="muted">この予約は送信から24時間有効です。現在のGoalの検証が終わるまで待機します。</p>
    <button className="button secondary" type="submit" disabled={busy || disabled || !/^[1-9]\d{0,9}$/.test(issue) || (research ? !researchText : !text.trim() || !criteria.trim())}>{busy ? "受付確認中…" : "このIssueの作業を予約"}</button>
    {error && <p className="jarvis-alert" role="alert">{error}</p>}
  </form>;
}

export default function CognitivePanel({ onCurrentGoal }: { onCurrentGoal: (goalId: string | null) => void }) {
  const [state, setState] = useState<Snapshot | null>(null);
  const [message, setMessage] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ row: Successor; workKind: WorkKind } | null>(null);
  const [lastCompletedGoal, setLastCompletedGoal] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const refreshSequence = useRef(0);
  const liveRefresh = useRef<number | null>(null);
  const observedReceipt = useRef<typeof receipt>(null);
  const refresh = useCallback(async (cancel?: AbortSignal, view: StatusView = "live") => {
    if (view === "progress" && liveRefresh.current !== null) return false;
    const sequence = ++refreshSequence.current;
    if (view === "live") liveRefresh.current = sequence;
    const timeout = AbortSignal.timeout(8000);
    const path = view === "progress" ? "/api/jarvis/cognitive?view=progress" : "/api/jarvis/cognitive";
    try {
      const r = await fetch(path, { cache: "no-store", signal: cancel ? AbortSignal.any([cancel, timeout]) : timeout });
      const b = await r.json();
      if (cancel?.aborted || sequence !== refreshSequence.current) return false;
      if (!r.ok) throw Error(b.message || "認知状態を取得できません");
      setState(b); setRefreshError(""); return true;
    } catch (e) {
      if (!cancel?.aborted && sequence === refreshSequence.current) setRefreshError(e instanceof Error ? e.message : "認知状態を取得できません");
      return false;
    } finally {
      if (liveRefresh.current === sequence) liveRefresh.current = null;
      if (!cancel?.aborted && sequence === refreshSequence.current) setNow(Date.now());
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);
  const selectedGoalId = state ? state.goalId : refreshError ? null : undefined;
  useEffect(() => {
    if (selectedGoalId !== undefined) onCurrentGoal(selectedGoalId);
  }, [selectedGoalId, onCurrentGoal]);

  const currentId = state?.goalId;
  const workTypes = [
    { workKind: "owner-material", enabled: state?.ownerMaterialGoal && state.materialIntakeEnabled, successors: state?.materialSuccessors, presets: undefined, refreshRequest: undefined },
    { workKind: "owner-public-research", enabled: state?.ownerPublicResearchGoal === true, successors: state?.publicResearchSuccessors, presets: state?.publicResearchRequests ?? [], refreshRequest: state?.publicResearchRefreshRequest },
  ] as const;
  const relatedReceipt = receipt && (receipt.row.afterGoalId === currentId || receipt.row.targetGoalId === currentId) ? receipt : null;
  const reservations = workTypes.map(type => {
    const rows = type.successors ?? [];
    return {
      ...type,
      rows: relatedReceipt?.workKind === type.workKind && !rows.some(row => row.id === relatedReceipt.row.id) ? [...rows, relatedReceipt.row] : rows,
    };
  });
  const rows = reservations.flatMap(type => type.rows);
  const followingResult = state?.workInProgress === true && !state.goalComplete && !state.blockers.length;
  const pollRows = rows.filter(row => Date.parse(row.expiresAt) > now
    && (row.status === "QUEUED" || row.status === "PROMOTED"
      || (row.status === "STARTED" && (row.targetGoalId !== currentId || followingResult))));
  const justFinished = Boolean(state?.publicResearchRefreshRequest)
    || ((state?.goalComplete || lastCompletedGoal === currentId) && !state?.blockers.length);
  const pollDelay = !pollRows.length ? 0 : justFinished || pollRows.some(row => row.status !== "QUEUED") ? 4000 : 30000;
  const pollUntil = Math.max(0, ...pollRows.map(row => Date.parse(row.expiresAt)));
  useEffect(() => {
    const newReceipt = receipt !== null && observedReceipt.current !== receipt;
    if (!pollDelay && !newReceipt) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const schedule = (delay: number) => { timer = setTimeout(poll, delay); };
    async function poll() {
      const checkReceipt = receipt !== null && observedReceipt.current !== receipt;
      const remaining = pollUntil - Date.now();
      if (!checkReceipt && remaining <= 0) {
        setNow(Date.now());
        return;
      }
      if (checkReceipt) observedReceipt.current = receipt;
      await refresh(controller.signal, "progress");
      if (pollDelay && !controller.signal.aborted) {
        schedule(Math.max(0, Math.min(pollDelay, pollUntil - Date.now())));
      }
    }
    schedule(newReceipt ? 0 : Math.max(0, Math.min(pollDelay, pollUntil - Date.now())));
    return () => { clearTimeout(timer); controller.abort(); };
  }, [pollDelay, pollUntil, receipt, refresh]);

  function reserveAccepted(row: Successor, workKind: WorkKind) {
    setReceipt({ row, workKind });
    setMessage(`次の${workNames[workKind]}の予約を受け付けました。`);
  }
  const approvalExpired = !state?.goalComplete && state?.executionHold?.reason === "TRACKED_REPAIR_SCOPE_EXPIRED";
  const continueDisabled = busy || state?.busy || state?.goalComplete || state?.goalRefinementAvailable
    || state?.publicResearchWait?.paused || !state?.goalId || (state.ownerMaterialGoal && !state.materials) || approvalExpired;
  async function continueGoal() {
    if (!state?.goalId || continueDisabled) return;
    setBusy(true); setMessage("ローカルの記憶・候補・検証結果を確認しています…");
    try {
      const r = await fetch("/api/jarvis/cognitive", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ goalId: state.goalId }) });
      const b = await r.json();
      if (!r.ok) {
        if (r.status === 409 && b.code === "TRACKED_REPAIR_SCOPE_EXPIRED" && typeof b.expiresAt === "string") {
          // Keep the confirmed hold even if an earlier status request finishes later.
          refreshSequence.current++;
          setState(previous => previous?.goalId === state.goalId
            ? { ...previous, executionHold: { reason: "TRACKED_REPAIR_SCOPE_EXPIRED", expiresAt: b.expiresAt } }
            : previous);
        }
        throw Error(b.message || "処理を開始できません");
      }
      if (b.stopReason === "goal_complete") setLastCompletedGoal(state.goalId);
      setMessage(b.stopReason === "goal_complete" ? "完了条件を検証しました" : b.stopReason === "approval_required" ? "この操作には承認が必要です" : "今回の処理を保存しました。次の作業と不足条件を確認できます。");
      await refresh();
    } catch (e) { setMessage(e instanceof Error ? e.message : "状態を確認してください。自動では再送しません。"); }
    finally { setBusy(false); }
  }
  const researchWait = state?.publicResearchWait;
  async function controlResearchWait() {
    if (!state?.goalId || !researchWait || busy) return;
    const { paused, runId, revision } = researchWait;
    setBusy(true);
    try {
      const response = await fetch("/api/jarvis/work/" + encodeURIComponent(state.goalId), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: paused ? "resume-research-wait" : "pause-research-wait", runId, revision }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.message || "公開調査の状態を確認してください。");
      await refresh();
      setMessage(paused ? "公開調査の待機を再開しました。" : "公開調査の待機を一時停止しました。");
    } catch (error) {
      await refresh();
      setMessage(error instanceof Error ? error.message : "公開調査の状態を確認してください。");
    } finally { setBusy(false); }
  }
  const rate = state?.metrics.externalAiFreeCompletionRate;
  return <section className="panel jarvis-section" aria-label="GORIQ Cognitive Core">
    <div className="jarvis-screen-heading compact"><div><p className="eyebrow">COGNITIVE CORE</p><h2>考える・試す・学ぶ</h2>
      <p className="muted">{state?.goalTitle || "現在のGoalはありません"}</p></div>
      <button className="button secondary" disabled={busy} onClick={() => void refresh()}>状態を更新</button></div>
    <dl><dt>動作状態</dt><dd>{approvalExpired ? "実行承認の期限切れ" : state?.goalComplete ? (state.publicResearchSnapshotOnly ? "保存済みの検証結果" : "完了条件を検証済み") : state?.mode === "DEGRADED" ? "利用できるローカル機能で継続" : state?.mode ?? "取得中"}</dd>
      <dt>外部AIなしの完了率</dt><dd>{rate === null || rate === undefined ? "未計測" : Math.round(rate * 100) + "%"}{state ? "（対象 " + state.metrics.goals + " Goal）" : ""}</dd>
      <dt>次の作業</dt><dd>{approvalExpired ? "再開には新しい承認が必要です。" : state?.nextAction ?? "受付待ち"}</dd></dl>
    {state?.blockers.length ? <p className="jarvis-alert">{state.blockers.join(" / ")}</p> : null}
    {state && !state.localActionsConfigured && <p className="muted">現在は状態確認が利用できます。ファイル処理には対象・成果物・検証条件を設定した作業が必要です。</p>}
    {state && <CognitiveGoalCriteria key={`criteria:${state.goalDigest}`} state={state} disabled={busy || state.busy} onSaved={refresh}/> }
    {state && <CognitiveMaterials key={`materials:${state.goalDigest}`} state={state} disabled={busy} onSaved={refresh}/> }
    <button className="button" disabled={continueDisabled} onClick={() => void continueGoal()}>{state?.goalComplete ? "このGoalは完了しました" : busy ? "処理中…" : "現在のGoalを続ける"}</button>
    {researchWait && <div>
      <p role="status">{researchWait.paused ? "公開調査の取得待ちは一時停止中です。" : <>次の取得 <time dateTime={researchWait.retryAt}>{new Date(researchWait.retryAt).toLocaleString("ja-JP")}</time></>}</p>
      <button className="button secondary" type="button" disabled={busy || state?.busy} onClick={() => void controlResearchWait()}>
        {researchWait.paused ? "取得待ちを再開" : "取得待ちを一時停止"}
      </button>
    </div>}
    {state && reservations.map(({ workKind, enabled, successors, presets, refreshRequest, rows }) => {
      if (!(enabled && currentId) && rows.length === 0) return null;
      const name = workNames[workKind];
      const canReserve = enabled &&
        !rows.some(row => row.afterGoalId === currentId && (row.status === "PROMOTED" || (row.status === "QUEUED" && Date.parse(row.expiresAt) > now)));
      return <section key={workKind} aria-label={`次の${name}`}>
        <h3>{enabled ? `次の${name}を予約` : `予約した次の${name}`}</h3>
        {rows.length > 0 && <ul aria-live="polite">{rows.map(row => <li key={row.id}>
          {nextWorkStatus(row, now, state.goalComplete, currentId, workKind)}{" "}
          <small>予約期限 <time dateTime={row.expiresAt}>{new Date(row.expiresAt).toLocaleString("ja-JP")}</time></small>
        </li>)}</ul>}
        {successors === null && <p role="status">予約の保存状態を取得できません。状態を更新してください。</p>}
        {currentId && canReserve && (presets?.length === 0 && !refreshRequest
          ? successors !== null && <p className="muted">予約できる承認済みの公開調査はありません。</p>
          : <NextWorkForm key={currentId} goalId={currentId} workKind={workKind} presets={presets} refreshRequest={refreshRequest} disabled={busy || successors === null}
              onAccepted={row => reserveAccepted(row, workKind)}
              onCurrentChanged={() => { setMessage(nextWorkErrors.NEXT_WORK_PREDECESSOR_MISMATCH); void refresh(); }} />)}
      </section>;
    })}
    {state && <CognitiveLearning key={`learning:${state.goalDigest}`} state={state} disabled={busy || state.busy} onSaved={refresh}/> }
    <p role="status" aria-live="polite">{message}</p>
    {refreshError && <p className="jarvis-alert" role="alert">{refreshError}</p>}
  </section>;
}
