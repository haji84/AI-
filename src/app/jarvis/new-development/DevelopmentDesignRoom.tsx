"use client";

import { useEffect, useRef, useState } from "react";
import CommandChat from "../../CommandChat";
import GoalBridgeStatus from "../tasks/GoalBridgeStatus";
import { prepareDesignSubmission, submitDesignRequest, type DesignBoard, type DesignItem, type DesignReceipt } from "./design-submission";

const STORAGE_KEY = "goriq-new-development-board-v1";
const DEFAULT_ITEMS: DesignItem[] = [
  { key: "goal", label: "Goal", text: "", status: "undecided" },
  { key: "spec", label: "仕様", text: "", status: "undecided" },
  { key: "design", label: "設計", text: "", status: "undecided" },
  { key: "technology", label: "技術", text: "", status: "undecided" },
  { key: "done", label: "完了条件", text: "", status: "undecided" },
];

function normalize(value: unknown): DesignBoard {
  const candidate = value && typeof value === "object" ? value as Partial<DesignBoard> : {};
  const source = Array.isArray(candidate.items) ? candidate.items : [];
  return {
    version: 1,
    projectName: typeof candidate.projectName === "string" ? candidate.projectName : "",
    items: DEFAULT_ITEMS.map((fallback) => {
      const found = source.find((item) => item && typeof item === "object" && item.key === fallback.key);
      const status = found?.status === "confirmed" || found?.status === "tentative" ? found.status : "undecided";
      return { ...fallback, text: typeof found?.text === "string" ? found.text : "", status };
    }),
  };
}

export default function DevelopmentDesignRoom({ enabled }: { enabled: boolean }) {
  const [board, setBoard] = useState<DesignBoard>(() => normalize(null));
  const [message, setMessage] = useState("");
  const [receipt, setReceipt] = useState<DesignReceipt | null>(null);
  const goalId = receipt?.goalId;
  const [submitting, setSubmitting] = useState(false);
  const pending = useRef(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setBoard(normalize(JSON.parse(raw)));
    } catch { /* Browser-local persistence may be unavailable in restricted/private mode. */ }
    setReady(true);
  }, []);

  function save(next: DesignBoard) {
    if (pending.current) return;
    const normalized = normalize(next);
    setBoard(normalized);
    setReceipt(null);
    setMessage("");
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized)); } catch { /* Browser-local persistence may be unavailable in restricted/private mode. */ }
  }

  function updateItem(key: DesignItem["key"], patch: Partial<DesignItem>) {
    save({ ...board, items: board.items.map((item) => item.key === key ? { ...item, ...patch } : item) });
  }

  const allConfirmed = board.items.every((item) => item.status === "confirmed" && item.text.trim().length > 0);

  async function startDevelopment() {
    if (!enabled || !ready || !allConfirmed || goalId || pending.current) return;
    pending.current = true;
    setSubmitting(true);
    setMessage("既存Goal Controllerに受付を確認しています。");
    try {
      const request = await prepareDesignSubmission(board);
      const receipt = await submitDesignRequest(request);
      setMessage(receipt.message);
      setReceipt(receipt);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "受付結果を確認できません。");
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="goriq-development-room" aria-busy={!ready}>
      <section className="goriq-development-chat">
        <CommandChat enabled={enabled} contextPath="/jarvis/new-development" />
      </section>
      <aside className="goriq-development-board" aria-label="現在の仕様と設計">
        <div className="goriq-development-board-heading">
          <div><p className="eyebrow">DESIGN BOARD</p><h2>現在の仕様・設計</h2></div>
          <button className="button secondary" type="button" disabled={!ready || submitting} onClick={() => save({ version: 1, projectName: "", items: DEFAULT_ITEMS })}>初期化</button>
        </div>
        <label className="goriq-development-project-name">プロジェクト名
          <input value={board.projectName} maxLength={80} disabled={!ready || submitting} onChange={(event) => save({ ...board, projectName: event.target.value })} placeholder="任意" />
        </label>
        <div className="goriq-development-items">
          {board.items.map((item) => (
            <article className={`goriq-development-item ${item.status}`} key={item.key}>
              <header><strong>{item.label}</strong><span>{item.status === "confirmed" ? "確定" : item.status === "tentative" ? "仮決め" : "未決定"}</span></header>
              <textarea aria-label={item.label} value={item.text} rows={4} maxLength={3000} disabled={!ready || submitting} onChange={(event) => updateItem(item.key, { text: event.target.value, status: "undecided" })} placeholder={item.key === "done" ? "1行に1件、各500文字以内、最大16件" : `${item.label}を会話で決めたらここへ整理`} />
              <div className="jarvis-button-row">
                <button className="button secondary" type="button" disabled={!ready || submitting} onClick={() => updateItem(item.key, { status: "undecided" })}>未決定</button>
                <button className="button secondary" type="button" disabled={!ready || submitting} onClick={() => updateItem(item.key, { status: "tentative" })}>仮決め</button>
                <button className="button" type="button" disabled={submitting || !item.text.trim()} onClick={() => updateItem(item.key, { status: "confirmed" })}>確定</button>
              </div>
            </article>
          ))}
        </div>
        <button className="button goriq-development-start" type="button" disabled={!enabled || !ready || !allConfirmed || submitting || Boolean(goalId)} onClick={startDevelopment}>
          {submitting ? "受付を確認中…" : goalId ? "受付済み" : "仕様・設計を確定して開発開始"}
        </button>
        <p className="control-message" role="status">{message}</p>
        {goalId && receipt?.goalDigest && <GoalBridgeStatus key={goalId + receipt.goalDigest} currentGoalId={goalId} expectedGoalDigest={receipt.goalDigest} />}
        <p className="jarvis-boundary-note">確定操作はGoal/仕様の意図を整理するためのものです。権限、課金、秘密情報、破壊的操作、Human Gateを自動承認しません。</p>
      </aside>
    </div>
  );
}
