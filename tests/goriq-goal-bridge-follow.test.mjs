import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { URL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

test("Goal Bridge follows the authenticated current Goal and projects scoped Job records", async t => {
  const source = new URL("../src/app/jarvis/tasks/GoalBridgeStatus.tsx", import.meta.url);
  const hooks = registerHooks({ load(url, context, nextLoad) {
    if (url !== source.href) return nextLoad(url, context);
    const compiled = ts.transpileModule(readFileSync(source, "utf8"), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX },
    });
    return { format: "module", source: compiled.outputText, shortCircuit: true };
  } });
  t.after(() => hooks.deregister());
  const { default: GoalBridgeStatus, GoalWorkDetails } = await import(source.href);
  const predecessor = "goal-1111111111111111";
  const successor = "goal-2222222222222222";
  await t.test("default selection follows the current Goal across changes", () => {
    const render = currentGoalId => renderToStaticMarkup(createElement(GoalBridgeStatus, { currentGoalId }));
    assert.match(render(predecessor), /id="goriq-goal-id"[^>]*value="goal-1111111111111111"/);
    const after = render(successor);
    assert.match(after, /id="goriq-goal-id"[^>]*value="goal-2222222222222222"/);
    assert.ok(!after.includes(predecessor));
    assert.match(render(null), /id="goriq-goal-id"[^>]*value=""/);
  });

  const periodEnd = "2099-01-02T03:04:05.000Z";
  const sample = () => ({
    run: { runId: "run-fixture", goalId: successor, phase: "RUNNING", currentWork: null,
      completedJobs: 0, totalJobs: null, recoveryCount: 0, blockers: [], nextAction: "verification_wait",
      evidenceRefs: [], updatedAt: "2026-11-30T12:00:00.000Z" },
    goalAuthority: { kind: "CURRENT_COMPASS_GOAL", goalId: successor, current: true },
    jobReadback: { kind: "LOCAL_PERSISTED_JOBS", goalId: successor, goalDigest: "f".repeat(64),
      remoteAuthorityVerified: false, jobs: [
        { jobId: "job-validated", phase: "COMPLETED" },
        { jobId: "job-awaiting-evidence", phase: "VERIFYING", approvalScope: { expiresAt: periodEnd } },
        { jobId: "job-awaiting-owner", phase: "HUMAN_GATE" },
      ] },
  });
  const details = (result, selectedId = successor) =>
    renderToStaticMarkup(createElement(GoalWorkDetails, { result, selectedId }));

  await t.test("saved stages, known completions, and actual verification wait are visible together", () => {
    const html = details(sample());
    assert.match(html, /この端末の保存済みJob/);
    assert.match(html, /aria-label="この端末の保存済みJob"[^>]*color:var\(--jarvis-theme-text\);background:var\(--jarvis-theme-bg\)/);
    assert.match(html, /job-awaiting-evidence/);
    assert.match(html, /検証中/);
    assert.match(html, /承認待ち/);
    assert.match(html, /独立検証の証拠待ち/);
    assert.match(html, /<th>この端末の完了Job<\/th><td>1件<\/td>/);
    assert.match(html, /datetime="2099-01-02T03:04:05\.000Z"/i);
    assert.doesNotMatch(html, /1\s*[/／]\s*3/);
    assert.doesNotMatch(html, /<button|verification_wait/);
  });

  await t.test("an expired execution scope replaces the active wait without erasing the saved Job", () => {
    const result = sample();
    result.executionHold = { reason: "TRACKED_REPAIR_SCOPE_EXPIRED", expiresAt: periodEnd };
    const html = details(result);
    assert.match(html, /実行承認の期限切れ/);
    assert.match(html, /再開には新しい承認が必要です/);
    assert.match(html, /job-awaiting-evidence/);
    assert.doesNotMatch(html, /独立検証の証拠待ち/);
  });

  await t.test("historical, wrong-Goal, malformed, and unobserved snapshots stay distinct", () => {
    const historical = sample();
    historical.goalAuthority = { kind: "HISTORICAL_WORK_RUN", goalId: successor, current: false };
    assert.doesNotMatch(details(historical), /job-awaiting-evidence/);
    assert.equal(details(sample(), predecessor), "");
    const otherJobGoal = sample();
    otherJobGoal.jobReadback.goalId = predecessor;
    assert.doesNotMatch(details(otherJobGoal), /job-awaiting-evidence/);
    assert.match(details(otherJobGoal), /Job状態を確認できません/);
    const duplicate = sample();
    duplicate.jobReadback.jobs.push(duplicate.jobReadback.jobs[0]);
    assert.doesNotMatch(details(duplicate), /この端末の保存済みJob/);
    const malformed = sample();
    malformed.jobReadback.jobs[0].phase = "unrecognized-value";
    assert.doesNotMatch(details(malformed), /この端末の保存済みJob|unrecognized-value/);
    assert.match(details(malformed), /Job状態を確認できません/);
    const previousBroker = sample();
    delete previousBroker.jobReadback;
    assert.match(details(previousBroker), /Job状態を確認できません/);
    previousBroker.run.completedJobs = 2;
    previousBroker.run.totalJobs = 4;
    assert.match(details(previousBroker), /<th>WorkRunの完了Job<\/th><td>2 \/ 4<\/td>/);
    const notObserved = sample();
    notObserved.jobReadback.kind = "LOCAL_JOBS_NOT_OBSERVED";
    notObserved.jobReadback.jobs = [];
    assert.match(details(notObserved), /この端末ではJobを未確認/);
  });
});
